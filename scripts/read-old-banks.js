const { chromium } = require("playwright");
const fs = require("fs");
const OUT = "/tmp/claude-0/s/883808694210/scratchpad/ala-live/";
const FILE = OUT + "old-banks.partial.json";
const H = "https://arabiclightacademy.com";
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ storageState: OUT + "state.json" });
  const p = await ctx.newPage();
  // Parse fetched HTML offline: no network at all for the parsing page.
  await p.route("**/*", (r) => r.abort());
  const get = async (u) => {
    for (let t = 0; t < 3; t++) {
      try {
        const r = await ctx.request.get(H + u, { timeout: 60000 });
        if (r.ok()) return await r.text();
      } catch {}
      await new Promise((x) => setTimeout(x, 2000));
    }
    throw Error("failed " + u);
  };
  const parse = async (html, fn, arg) => { await p.setContent(html.replace(/<script[\s\S]*?<\/script>/gi, ""), { waitUntil: "domcontentloaded" }); return p.evaluate(fn, arg); };
  const done = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : [];
  const have = new Set(done.map((x) => x.id));
  const ids = [];
  for (let page = 1; page <= 20; page++) {
    const found = await parse(await get("/Instructor/QuestionBank?page=" + page), () => [...document.querySelectorAll("a[href*='/QuestionBank/Details/']")].map((x) => x.getAttribute("href").match(/Details\/(\d+)/)[1]));
    const fresh = [...new Set(found)].filter((x) => !ids.includes(x));
    ids.push(...fresh);
    console.log("list page", page, "new", fresh.length);
    if (!fresh.length) break;
  }
  console.log("banks listed:", ids.length, "already saved:", have.size);
  for (const id of ids) {
    if (have.has(id)) continue;
    const meta = await parse(await get("/Instructor/QuestionBank/Edit/" + id), () => {
      const v = (n) => document.querySelector(`[name="${n}"]`);
      const sel = (n) => { const s = v(n); const o = s && [...s.options].find((x) => x.hasAttribute("selected")); return o ? o.textContent.trim() : ""; };
      return { name: v("Name")?.value || "", description: v("Description")?.textContent || v("Description")?.value || "", category: sel("CategoryId"), subcategory: sel("SubCategoryId") };
    });
    const qids = await parse(await get("/Instructor/QuestionBank/Details/" + id), () => [...new Set([...document.querySelectorAll("a[href*='/EditQuestion/']")].map((x) => x.getAttribute("href").match(/EditQuestion\/(\d+)/)[1]))]);
    const questions = [];
    for (const q of qids) {
      const raw = await get("/Instructor/QuestionBank/EditQuestion/" + q + "?bankId=" + id);
      // Options and their marks are written into the page script, once per
      // case; the first case block holds them.
      const block = (raw.match(/case 'SingleChoice': \{([\s\S]*?)break;/) || [])[1] || "";
      const options = [...block.matchAll(/addOption\('((?:[^'\\]|\\.)*)',\s*(true|false)\)/g)].map((m) => ({
        text: m[1].replace(/\\(.)/g, "$1"),
        correct: m[2] === "true",
      }));
      const fields = await parse(raw, () => {
        const f = [...document.querySelectorAll("form")].find((x) => /EditQuestion/.test(x.getAttribute("action") || ""));
        const out = {};
        for (const el of f ? f.querySelectorAll("input,select,textarea") : []) {
          const n = el.getAttribute("name");
          if (!n || n === "__RequestVerificationToken") continue;
          if (el.type === "radio" || el.type === "checkbox") { if (el.hasAttribute("checked")) out[n] = out[n] ? [].concat(out[n], el.value) : el.value; }
          else if (el.tagName === "SELECT") { const o = [...el.options].find((x) => x.hasAttribute("selected")); out[n] = o ? o.value : ""; }
          else if (el.tagName === "TEXTAREA") out[n] = el.textContent;
          else out[n] = el.getAttribute("value") ?? "";
        }
        return out;
      });
      questions.push({ ...fields, options });
    }
    done.push({ id, ...meta, questions });
    fs.writeFileSync(FILE, JSON.stringify(done));
    console.log("bank", id, "| q:", questions.length, "| saved", done.length);
  }
  fs.writeFileSync(OUT + "old-banks.json", JSON.stringify(done, null, 1));
  console.log("DONE banks", done.length, "questions", done.reduce((n, x) => n + x.questions.length, 0));
  await b.close();
})();
