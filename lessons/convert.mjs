// Builds a surah's four interactive lessons straight from its four DOCX books,
// with the shared template (template/lesson.css, lesson.js), word for word:
//   node lessons/convert.mjs <books folder> <out folder> [lesson numbers…]
// Books are named NN-K.docx (NN: lesson, K: 0 student, 1 workbook, 2 grammar,
// 3 i'rab); lessons.json there gives each lesson's surah number and titles.
// Nothing is rewritten: every paragraph of a book must be found in its lesson,
// every multiple-choice question must have a key, and Qur'anic text is checked
// against verified text. What does not agree is listed in report.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cell, read } from "./docx.mjs";
const HERE = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(join(HERE, "template/lesson.css"), "utf8"), JS = readFileSync(join(HERE, "template/lesson.js"), "utf8");
const MUSHAF = {};
for (const l of readFileSync(join(HERE, "../board/data/tanzil-quran-uthmani.txt"), "utf8").split(/\r?\n/)) {
  const m = /^(\d+)\|(\d+)\|(.+)$/.exec(l);
  if (m) (MUSHAF[m[1]] ??= [])[m[2] - 1] = m[3];
}
export const verses = (n) => MUSHAF[n].map((v, i) => {
  let w = v.replace(/\s*۞\s*/g, " ").trim().split(/\s+/);
  if (i === 0 && n > 1 && n !== 9) w = w.slice(4); // the basmala before verse 1
  // A pause or sajdah sign stays with the word it follows.
  return w.reduce((a, x) => (/^[\u06D6-\u06ED]+$/.test(x) && a.length ? a[a.length - 1] += " " + x : a.push(x), a), []);
});
// The only changes to a book's wording: three plain spelling slips in its own
// Arabic (never in a verse, whose text comes from the muṣḥaf file): a sukūn on
// the lām before a sun letter, a missing kasra before hamzat waṣl, and hamzat
// qaṭʿ on a seventh-form maṣdar. Each one is listed in report.json.
const SLIPS = [[/الْ([تثدذرزسشصضطظلن])(?=\u0651)/g, "ال$1"], [/الْلَام/g, "اللَّام"], [/الْا/g, "الِا"], [/الْإِن(?=ْ(?:شِقَاق|فِطَار))/g, "الِان"]];
const slips = (s, say) => String(s).split(/(\s+)/).map((w) => { const x = SLIPS.reduce((a, [r, y]) => a.replace(r, y), w); if (x !== w) say(w + " → " + x); return x; }).join("");
const e = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const AR = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFEFC]/, LATIN = /[A-Za-zĀ-žḀ-ỿ]/;
const ar = (s) => '<span class="ar" dir="rtl" lang="ar">' + e(s) + "</span>";
const num = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
function rich(s) {
  s = String(s).replace(/[ \t]+/g, " ").trim();
  if (AR.test(s) && !LATIN.test(s)) return s.split("\n").map(ar).join("<br/>");
  let out = "", buf = "", is = null;
  const flush = () => { if (buf) out += is ? ar(buf.trimEnd()) + (/\s$/.test(buf) ? " " : "") : e(buf); };
  for (const ch of s) {
    const a = AR.test(ch);
    if (" ،/".includes(ch) && is !== null) { buf += ch; continue; }
    if (is === null) is = a;
    if (a !== is) { flush(); buf = ""; is = a; }
    buf += ch;
  }
  flush();
  return out.replace(/\n/g, "<br/>");
}
const bare = (s) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي").trim();
const isArabic = (s) => AR.test(s) && !LATIN.test(s);
const head = (t) => { const [en, a = ""] = t.split(/\s*\|\s*/); return [en.replace(/\s+/g, " ").trim(), a.trim()]; };
const h = (n, t) => { const [en, a] = head(t); return `<h${n}>` + (isArabic(en) ? ar(en) : rich(en)) + (a ? ' <span class="sep">|</span> ' + rich(a) : "") + `</h${n}>`; };
const Q = /^((?:[A-Z]-)?[A-Z]{1,2}\d{1,3})(?:[.)]\s*|\s{2,}|:\s+)(?=\S)([\s\S]*)$/;
const LINE = /^[_\s.…]{6,}$/;
const ANSWERS = /^(Complete |Final |Full )?(Model )?(Answer|Solution)s?\b|answer (key|guide)|model answers|solutions/i;
const REFS = /reference|sources|further checking/i;
const qid = (s) => s.replace(/([A-Z])0+(?=\d)/g, "$1");
function options(b) {
  let parts;
  if (!b) return null;
  if (b.t === "tbl") parts = b.rows.flat().map(cell).filter((x) => x.trim());
  else if (/^[□☐]\s*A[.)]/.test(b.text)) parts = b.text.split(/[□☐]/).filter((x) => x.trim());
  else if (/^A[.)]\s/.test(b.text)) parts = b.text.split(/\s{2,}(?=[B-F][.)]\s?)|\n(?=[B-F][.)])/);
  else return null;
  const o = parts.map((x) => /^\s*[□☐]?\s*([A-F])[.)]\s*([\s\S]*?)\s*$/.exec(x));
  if (o.some((x) => !x) || o.length < 2 || o.some((x, i) => x[1] !== "ABCDEF"[i])) return null;
  return o.map((x) => x[2]);
}
const icons = [[/overall/i, "◎"], [/grammar/i, "✎"], [/morph|verb/i, "⇄"], [/rhet/i, "✧"], [/benefit/i, "✦"], [/recogn|caution|warning/i, "✓"], [/clause|sentence|syntax|syntactic|cross/i, "⌘"]];

export function convert({ blocks, book, meta, timings, translations, report }) {
  const V = verses(meta.number), count = V.length;
  const say = (kind, detail) => report.push({ lesson: meta.lesson, surah: meta.title, book: book.key, kind, detail });
  const word = (t, v, i) => `<button type="button" class="w say-word" data-v="${v}" data-i="${i + 1}">${e(t)}</button>`;
  const words = (n) => V[n - 1].map((t, i) => word(t, n, i)).join(" ");
  const end = (n) => ` <button type="button" class="end say-verse" data-v="${n}" title="Recite the whole verse">﴿${num(n)}﴾</button>`;
  const verse = (n, tr) => `<figure class="verse" data-verse-box="${n}"><div class="ayah" dir="rtl" lang="ar">${words(n)}${end(n)}</div>` + (tr ? `<figcaption class="trans">${rich(tr)}</figcaption>` : "") +
    `<div class="audio-row"><button type="button" class="play say-verse" data-v="${n}">▷ Recite the verse</button><small>Tap a word or the verse number to hear the verse · Al-Minshawi</small></div></figure>`;
  const whole = '<div class="audio-row surah-bar"><button type="button" class="play" data-surah="1">▷ Recite the whole surah</button><small>Mohamed Siddiq Al-Minshawi · محمد صديق المنشاوي · Murattal</small></div><figure class="verse" data-verse-box="all"><div class="ayah" dir="rtl" lang="ar">' +
    V.map((_, i) => `<span data-verse-box="${i + 1}">${words(i + 1)}</span>${end(i + 1)}`).join(" ") + "</div></figure>";
  const fixed = (w) => say("spelling corrected", w);
  for (const b of blocks) { if (b.t === "tbl") { for (const p of b.rows.flat(2)) if (p.t === "p") p.text = slips(p.text, fixed); } else b.text = slips(b.text, fixed); }
  meta = { ...meta, name: slips(meta.name, () => {}), seal: slips(meta.seal, () => {}) };
  const start = blocks.findIndex((b) => b.style === "Heading1");
  // 1. Answers first: letters for multiple choice, model answers for the rest.
  const letters = {}, models = {}, keyText = {}, keyNotes = [], refs = [], body = [];
  let mode = "body", last = "";
  const pair = /((?:[A-Z]-)?[A-Z]{1,2}\d{1,3})\s*[:.)]?\s*([A-F])(?![\w\u0600-\u06FF'’])/g;
  const setKey = (id, l) => { if (letters[id] && letters[id] !== l) say("two different keys", id + ": " + letters[id] + " / " + l); letters[id] = l; };
  for (const b of blocks.slice(start)) {
    if (/^Heading/.test(b.style || "")) {
      const [en] = head(b.text);
      if (REFS.test(en) && (mode !== "body" || b.style === "Heading2" || /^(teacher |editorial )?(references|sources)/i.test(en))) { mode = "refs"; refs.push(b); continue; }
      if (ANSWERS.test(en)) { mode = "answers"; last = ""; continue; }
      if (mode === "answers" && b.style === "Heading2") { last = ""; if (!/^(Section|Practice|Part|Unit) [A-F\d]|answers?$|key$|review$/i.test(en)) keyNotes.push(b); continue; }
      if (mode === "refs" && b.style === "Heading2") { refs.push(b); continue; }
      mode = "body";
    }
    if (mode === "refs") { refs.push(b); continue; }
    if (mode === "body") { body.push(b); continue; }
    if (b.t === "tbl") {
      const rest = b.rows.map((r) => r.map(cell).join(" | "));
      let hit = 0;
      for (const r of rest) for (const m of r.replace(/S\d+\s*[–-]\s*S?\d+/g, "").matchAll(pair)) { setKey(qid(m[1]), m[2]); hit++; }
      if (!hit) keyNotes.push(b);
      continue;
    }
    if (LINE.test(b.text)) continue;
    const all = [...b.text.matchAll(pair)], q = Q.exec(b.text);
    if (all.length > 1 && b.text.replace(pair, "").replace(/(Section|Final|review|Practice|Part)\s*[A-F]?/gi, "").replace(/[\s:;,.|·•–-]/g, "").length < 4) { for (const m of all) setKey(qid(m[1]), m[2]); last = ""; continue; }
    if (q) { last = qid(q[1]); if (models[last]) say("answer given twice", last); models[last] = q[2].trim(); continue; }
    if (/^Section\s+[A-F]\b.*\s[A-Z]-?M?\d/.test(b.text) || (all.length && all.length === 1 && b.text.length < 12)) { for (const m of all) setKey(qid(m[1]), m[2]); continue; }
    keyNotes.push(b);
  }
  // 2. Sections, one tab per main heading, in the book's order.
  const tabs = [], used = new Set();
  let cur = null, quiz = [], inList = "";
  const put = (x) => { cur.html.push(x); };
  const flushQuiz = () => { if (quiz.length) { put('<div class="quiz">' + quiz.join("") + '<div class="score"><b>Score:</b> <span class="got">0</span> / <span class="of">0</span> answered correctly</div></div>'); quiz = []; } };
  const flushList = () => { if (inList) { put(`</${inList}>`); inList = ""; } };
  const li = (tag, x) => { flushQuiz(); if (inList !== tag) { flushList(); put(`<${tag}>`); inList = tag; } put("<li>" + rich(x) + "</li>"); };
  const flush = () => { flushQuiz(); flushList(); };
  const table = (b, irab) => {
    const [hd, ...rows] = b.rows.map((r) => r.map(cell));
    const lead = rows.length && rows.every((r) => isArabic(r[0]));
    return '<div class="tbl"><table><thead><tr>' + hd.map((x) => "<th>" + rich(x.replace(/\s*\|\s*/g, " · ")) + "</th>").join("") + "</tr></thead><tbody>" +
      rows.map((r) => "<tr>" + r.map((c, j) => {
        const inner = j === 0 && lead ? '<span class="qw" dir="rtl" lang="ar">' + e(c) + "</span>" : rich(c);
        return irab && j === 1 ? '<td class="irab" dir="rtl" lang="ar"><span class="ar">' + (LATIN.test(c) ? rich(c) : e(c)) + "</span></td>" : "<td>" + inner + "</td>";
      }).join("") + "</tr>").join("") + "</tbody></table></div>";
  };
  const checkAyah = (text, n, where) => {
    const t = text.replace(/﴿[^﴾]*﴾/g, "").trim();
    report.quotes.push({ lesson: meta.lesson, surah: meta.number, book: book.key, verse: n, text: t, where });
  };
  for (let i = 0; i < body.length; i++) {
    const b = body[i], next = body[i + 1];
    if (b.style === "Heading1") {
      if (cur) flush();
      const [en, a] = head(b.text), v = /^Verse (\d+)\b/.exec(en);
      if (/continued/i.test(en) && cur) { put(h(3, b.text)); continue; }
      cur = { label: v ? "Verse " + v[1] : en.replace(/\s+/g, " "), verse: v ? +v[1] : 0, html: [h(2, b.text)] };
      tabs.push(cur);
      if (v) {
        // The verse itself, from the verified muṣḥaf text, with the book's translation.
        const n = +v[1], t = body[i + 1];
        if (!t || t.t !== "p" || !isArabic(t.text)) { say("verse text missing under its heading", b.text); continue; }
        checkAyah(t.text, n, "verse page"); i++;
        used.add(t);
        if (/^Qur[ʾ'’]?ān \d|^Qur['’]an \d/.test(body[i + 1]?.text || "")) { const r = /(\d+):(\d+)/.exec(body[i + 1].text); if (!r || +r[1] !== meta.number || +r[2] !== n) say("wrong verse reference", b.text + " → " + body[i + 1].text); used.add(body[++i]); }
        let tr = "";
        const c = body[i + 1];
        if (c?.t === "p" && !c.style && !c.text.includes("  |  ") && !isArabic(c.text) && book.key === "student") { tr = c.text; i++; }
        else if (c?.t === "p" && translations[n] && c.text === translations[n]) { tr = c.text; i++; }
        if (book.key === "student") { if (tr) translations[n] = tr; else say("no translation", b.text); }
        if (n > count) say("verse number beyond the surah", b.text); else put(verse(n, tr || translations[n]));
        if (book.key === "irab") put('<label class="toggle"><input type="checkbox"/> Self-test: hide the Arabic iʿrāb (tap a cell to reveal it)</label>');
      }
      continue;
    }
    if (b.style === "Heading2" || b.style === "Heading3") { flush(); put(h(3, b.text)); continue; }
    if (b.t === "tbl") { flush(); put(table(b, book.key === "irab" && cur.verse && b.rows[0].length >= 3)); continue; }
    const t = b.text;
    if (LINE.test(t)) continue;
    const q = Q.exec(t);
    if (q) {
      const id = qid(q[1]);
      let opts = options(next), n = 1;
      if (!opts && next?.t === "p" && LINE.test(next.text)) n = 0;
      flushList();
      if (opts) {
        const l = letters[id] || /^([A-F])(?:[).]|$)/.exec(models[id] || "")?.[1];
        const k = l ? "ABCDEF".indexOf(l) : -1;
        if (k < 0 || k >= opts.length) say("multiple choice without a valid key", q[1] + " " + t);
        const kt = /^[A-F][).]\s*([\s\S]+)$/.exec(models[id] || "")?.[1];
        const plain = (s) => bare(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
        if (kt && k >= 0 && opts[k] !== undefined && plain(kt) !== plain(opts[k])) say("key text differs from the option", `${q[1]} key “${models[id]}” · option ${l} “${opts[k]}”`);
        if (new Set(opts.map((x) => x.trim())).size !== opts.length) say("two identical options", t + " → " + opts.join(" / "));
        used.add("k:" + id); if (cur.ids?.has(id)) say("question number repeated", t); (cur.ids ??= new Set()).add(id);
        quiz.push(`<div class="mcq" data-answer="${k}"><p class="q"><b>${e(q[1])}.</b> ${rich(q[2])}</p><div class="opts">` + opts.map((o, j) => `<button type="button" class="opt" data-i="${j}"><b>${"ABCDEF"[j]}.</b> ${rich(o)}</button>`).join("") + '</div><p class="fb" aria-live="polite"></p></div>');
        i += n; continue;
      }
      flushQuiz();
      const a = models[id]; used.add("k:" + id);
      if (!a) say("question without a model answer", t);
      put(`<div class="written"><p class="q"><b>${e(q[1])}.</b> ${rich(q[2])}</p><textarea rows="2" aria-label="${e(q[1])} answer" placeholder="Write your answer…"></textarea>` + (a ? `<details class="model"><summary>Show the model answer</summary><p>${rich(a)}</p></details>` : "") + "</div>");
      continue;
    }
    if (options(b)) { say("options without their question", t); }
    if (b.style === "ListBullet" || b.num || /^[•]\s/.test(t)) { li("ul", t.replace(/^•\s*/, "")); continue; }
    flush();
    const card = /^(.+?)\s{2,}\|\s{2,}(\S(?:.*?\S)?)\s{2,}([\s\S]+)$/.exec(t);
    if (card && isArabic(card[2])) { put(`<div class="card-x"><div class="card-h"><span class="ic">${icons.find((x) => x[0].test(card[1]))?.[1] || "✦"}</span><h3>${rich(card[1])} <span class="sep">|</span> ${ar(card[2])}</h3></div><p>${rich(card[3])}</p></div>`); continue; }
    if (isArabic(t) && /[\u064B-\u0652]/.test(t)) {
      const r = next?.t === "p" && /^Qur[ʾ'’]?[aā]n\s+(\d+):(\d+)(?:\s*[–-]\s*(\d+))?/.exec(next.text);
      if (r) checkAyah(t, r[1] + ":" + r[2] + (r[3] ? "-" + r[3] : ""), "quotation");
      put(`<figure class="verse"><div class="ayah" dir="rtl" lang="ar">${e(t)}${r && +r[1] === meta.number && !r[3] && +r[2] <= count ? end(+r[2]) : ""}</div>` + (r ? `<figcaption class="trans">${rich(next.text)}</figcaption>` : "") + "</figure>");
      if (r) i++;
      continue;
    }
    const nt = /^([A-Z][\w ’'-]{2,30} note|Note|Study note|Reading note|Reminder|Tip|Important):\s+([\s\S]+)$/i.exec(t);
    put(nt ? `<aside class="note"><b>${rich(nt[1])}:</b> ${rich(nt[2])}</aside>` : "<p>" + rich(t) + "</p>");
  }
  flush();
  for (const id of Object.keys(models)) if (!used.has("k:" + id)) say("answer without its question", id + ": " + models[id]);
  for (const id of Object.keys(letters)) if (!used.has("k:" + id)) say("key without its question", id + ": " + letters[id]);
  if (tabs[0]) tabs[0].html.push(whole);
  // 3. References, and the book's remarks about its answers.
  cur = { label: "References", html: [] };
  const linked = (s) => s.split(/(https?:\/\/[^\s;,)]+[^\s;,).])/).map((x, k) => (k % 2 ? `<a href="${e(x)}" target="_blank" rel="noopener">${e(x)}</a>` : x.trim() ? (/^\s/.test(x) ? " " : "") + rich(x) + (/\s$/.test(x) ? " " : "") : e(x))).join("");
  if (keyNotes.length) { put("<h2>About the answers</h2>"); for (const b of keyNotes) put(b.t === "tbl" ? table(b) : b.style === "Heading2" ? h(3, b.text) : "<p>" + rich(b.text) + "</p>"); }
  for (const [k, b] of refs.entries()) put(b.t === "tbl" ? table(b) : b.style === "Heading1" || (!k && b.style) ? h(2, b.text) : b.style === "Heading2" ? h(3, b.text) : '<p class="ref">' + linked(b.text) + "</p>");
  if (cur.html.length) tabs.push(cur);
  // 4. The verse pages must be the whole surah, in order.
  if (book.key === "student" || book.key === "irab") { const got = tabs.filter((t) => t.verse).map((t) => t.verse); if (got.join() !== V.map((_, i) => i + 1).join()) say("verse pages do not match the surah", `${got.length} pages of ${count} verses: ${got.join(",")}`); }
  const T = timings;
  const js = JS.replace("__TIMINGS__", JSON.stringify(T)).replaceAll("__SURAH__", String(meta.number));
  const L = String(meta.lesson).padStart(2, "0");
  const htmlDoc = '<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>' +
    `<title>Lesson ${L} · ${e(meta.title)} · ${e(book.en)}</title><link rel="preconnect" href="https://fonts.googleapis.com"/><link href="https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&display=swap" rel="stylesheet"/><style>${CSS}</style></head><body>` +
    `<header class="hero"><div class="seal" aria-hidden="true"><span>${e(meta.seal)}</span><small>LESSON ${L}</small></div><div class="hero-text"><div class="brand">Arabic Light Academy · Qur&#x27;anic Arabic · Juzʾ ʿAmma</div>` +
    `<h1>Lesson ${L} · ${e(meta.title)} ${ar(meta.name)}</h1><div class="facts"><span>Surah ${meta.number}</span><span>${count} verses</span><span>Juzʾ 30</span><span class="book">${e(book.en)} · ${ar(book.ar)}</span></div><p class="sub">${e(book.sub)}</p></div></header>` +
    '<nav class="tabs" aria-label="Lesson sections">' + tabs.map((t) => '<button type="button">' + rich(t.label) + "</button>").join("") + "</nav><main>" +
    tabs.map((t, i) => "<section>" + t.html.join("") + '<div class="pager">' + (i ? '<button type="button" class="btn" data-prev>← ' + rich(tabs[i - 1].label) + "</button>" : "<span></span>") + (i < tabs.length - 1 ? '<button type="button" class="btn" data-next>' + rich(tabs[i + 1].label) + " →</button>" : "<span></span>") + "</div></section>").join("") +
    `</main><footer>© Arabic Light Academy · Qur&#x27;anic Arabic · Lesson ${L}. Verses: Tanzil Qur&#x27;an Text (Uthmani). Recitation: Mohamed Siddiq Al-Minshawi (Murattal), with word timings from the Quran.com audio service; an internet connection is required.</footer><script>${js}</script></body></html>`;
  // 5. Completeness: every paragraph and cell of the book is in the lesson.
  const flat = (s) => s.replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
  const dec = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const out = flat(dec(htmlDoc.slice(htmlDoc.indexOf("<main>"), htmlDoc.indexOf("</main>")).replace(/<[^>]+>/g, "")));
  const lost = (s) => { const f = flat(s); return f && !out.includes(f); };
  let checked = 0;
  for (const b of blocks.slice(start)) {
    const items = b.t === "tbl" ? b.rows.flat().map(cell) : b.text.split(/\s{2,}/);
    for (const x of items) {
      checked++;
      if (!lost(x.replace(/^\s*[□☐•]\s*/, "")) || used.has(b)) continue;
      const src = x.trim(), qa = Q.exec(src);
      if (qa && !lost(qa[2])) continue; // a model answer, shown under its question
      if (src.replace(pair, "").replace(/[\s|:.,;–\-S\d]/g, "") === "" || /^S?\d+\s*[–-]\s*S?\d+$/.test(src)) continue; // answer letters
      const [en] = head(b.text || "");
      if (b.style && /^Heading/.test(b.style) && (ANSWERS.test(en) || /^(Section|Practice|Part) [A-F]|answers?$|key$/i.test(en))) continue; // key headings
      if (/^(Questions?|Question range|Question\(s\)|Correct \w+|Answers|Solutions|Section( [A-F])?|Final review)$/.test(src) || isArabic(src) && /جاب|حلول/.test(bare(src))) continue;
      say("text not found in the lesson", src.slice(0, 160));
    }
  }
  return { html: htmlDoc, tabs: tabs.map((t) => t.label), checked, mcq: (htmlDoc.match(/class="mcq"/g) || []).length, written: (htmlDoc.match(/class="written"/g) || []).length };
}
export const BOOKS = [
  { key: "student", en: "Student Book", ar: "كِتَابُ الطَّالِبِ", sub: "Meaning, vocabulary, grammar, morphology and rhetoric, verse by verse." },
  { key: "workbook", en: "Workbook", ar: "كِتَابُ التَّدْرِيبَاتِ", sub: "Practice for every part of the lesson, with model answers." },
  { key: "grammar", en: "Grammar Book", ar: "كِتَابُ الْقَوَاعِدِ", sub: "The grammar of the surah, explained and practised." },
  { key: "irab", en: "I'rab Book", ar: "كِتَابُ الْإِعْرَابِ", sub: "The grammatical role of every word." },
];
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1].replace(/\//g, "\\") || process.argv[1]?.endsWith("convert.mjs")) {
  const [, , src, dest, ...only] = process.argv;
  const lessons = JSON.parse(readFileSync(join(src, "lessons.json"), "utf8")).filter((l) => !only.length || only.includes(String(l.lesson)));
  const report = []; report.quotes = [];
  const sum = { files: 0, mcq: 0, written: 0, checked: 0, max: 0 };
  for (const meta of lessons) {
    const t = join(src, "timings", meta.number + ".json"), timings = existsSync(t) ? JSON.parse(readFileSync(t, "utf8")) : null, translations = {};
    if (timings) for (const [i, w] of verses(meta.number).entries()) { const s = timings.v[i + 1]?.[2];
      if (s?.length === w.length) s.forEach((x, k) => { x[0] = k + 1; }); // one part per word: in order
      if (!s || new Set(s.map((x) => x[0])).size !== w.length) report.push({ lesson: meta.lesson, surah: meta.title, kind: "recitation words differ from the verse", detail: `verse ${i + 1}: ${s && new Set(s.map((x) => x[0])).size} / ${w.length}` }); }
    const dir = join(dest, String(meta.number).padStart(3, "0") + "-" + meta.slug); mkdirSync(dir, { recursive: true });
    for (const [k, book] of BOOKS.entries()) {
      const r = convert({ blocks: read(join(src, String(meta.lesson).padStart(2, "0") + "-" + k + ".docx")).blocks, book, meta, timings, translations, report });
      writeFileSync(join(dir, book.key + ".html"), r.html);
      sum.files++; sum.mcq += r.mcq; sum.written += r.written; sum.checked += r.checked; sum.max = Math.max(sum.max, r.html.length);
    }
  }
  writeFileSync(join(dest, "report.json"), JSON.stringify({ sum, problems: report, quotes: report.quotes }, null, 1));
  const by = {}; for (const p of report) (by[p.kind] ??= []).push(p);
  console.log(sum); for (const k in by) console.log(by[k].length, k);
}
