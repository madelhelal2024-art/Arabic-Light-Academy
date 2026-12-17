// Imports converted banks into the hosted academy as the preview admin.
// Audio is read from the old site (GET), converted to MP3 and stored with us.
const { chromium } = require("playwright");
const fs = require("fs");
const { execFileSync } = require("child_process");
const DIR = "/tmp/claude-0/s/883808694210/scratchpad/bank-import/";
const OLD = "https://arabiclightacademy.com";
const H = "https://arabic-light-academy-studio-prev-git-de91e3-madelhelal2024-8093.vercel.app";
const SHARE = process.env.SHARE, PASS = process.env.ADMIN_PASS;
const banks = JSON.parse(fs.readFileSync(DIR + "out.json", "utf8"));
const MAP = DIR + "done.json";
const done = fs.existsSync(MAP) ? JSON.parse(fs.readFileSync(MAP, "utf8")) : {};
(async () => {
  const b = await chromium.launch();
  const old = await b.newContext({ storageState: "/tmp/claude-0/s/883808694210/scratchpad/ala-live/state.json" });
  const ctx = await b.newContext();
  const p = await ctx.newPage(); p.setDefaultTimeout(60000);
  await p.goto(H + "/?_vercel_share=" + SHARE, { waitUntil: "domcontentloaded" });
  await p.goto(H + "/login"); await p.fill("input[name=email]", "admin@academy.test"); await p.fill("input[name=password]", PASS);
  await p.locator("button.primary").click(); await p.waitForURL(/\/lms\//);
  const call = (body) => p.evaluate(async (body) => {
    const r = await fetch("/api/academy", { method: "POST", headers: { "content-type": "application/json", "X-Academy": "1" }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json() };
  }, body);
  const missing = [];
  const upload = (b64, name, type) => p.evaluate(async ({ b64, name, type }) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const form = new FormData(); form.append("file", new File([bytes], name, { type }));
    const r = await fetch("/api/academy", { method: "POST", headers: { "X-Academy": "1" }, body: form });
    return { status: r.status, json: await r.json() };
  }, { b64, name, type });
  const existing = (await (await ctx.request.get(H + "/api/academy")).json()).rows.filter((r) => r.kind === "bank");
  for (const bank of banks) {
    if (done[bank.oldId] || existing.some((x) => x.title === bank.title)) { console.log("skip", bank.title); continue; }
    const fetchOld = async (path) => {
      const res = await old.request.get(OLD + encodeURI(path), { timeout: 60000 });
      if (!res.ok()) { console.log("missing", res.status(), path); missing.push(path); return null; }
      return res.body();
    };
    for (const q of bank.items) {
      if (q.oldAudio) {
        const raw = await fetchOld(q.oldAudio);
        if (raw) {
          const wav = DIR + "a.in", mp3 = DIR + "a.mp3";
          fs.writeFileSync(wav, raw);
          execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", mp3]);
          const data = fs.readFileSync(mp3);
          const up = await upload(data.toString("base64"), "listening.mp3", "audio/mpeg");
          if (up.status !== 200) throw Error("audio upload failed " + JSON.stringify(up.json));
          q.audio = "/api/files/" + up.json.fileId;
        }
      }
      if (q.oldImage) {
        const raw = await fetchOld(q.oldImage);
        if (raw) {
          const ext = (q.oldImage.match(/\.(webp|png|jpe?g)$/i) || [, "webp"])[1].toLowerCase();
          const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
          const up = await upload(Buffer.from(raw).toString("base64"), "question." + ext, mime);
          if (up.status !== 200) throw Error("image upload failed " + JSON.stringify(up.json));
          q.image = "/api/files/" + up.json.fileId;
        }
      }
    }
    const items = bank.items.map(({ oldAudio, oldImage, ...q }) => ({ ...q, id: "" }));
    const r = await call({ action: "saveBank", title: bank.title, body: bank.body, program: bank.program, level: bank.level, status: "Active", items });
    if (r.status !== 200) throw Error(bank.title + ": " + JSON.stringify(r.json));
    const made = r.json.rows.find((x) => x.kind === "bank" && x.title === bank.title);
    done[bank.oldId] = made.id;
    fs.writeFileSync(MAP, JSON.stringify(done));
    console.log("imported", bank.title, "|", items.length, "questions");
  }
  console.log("TOTAL imported banks", Object.keys(done).length, "| missing media", missing.length);
  fs.writeFileSync(DIR + "missing-media.json", JSON.stringify(missing));
  await b.close();
})();
