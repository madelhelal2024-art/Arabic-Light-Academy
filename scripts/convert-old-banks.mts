// Old ASP.NET question banks (arabiclightacademy.com) → Arabic Light Academy bank items.
import fs from "node:fs";
import { cleanItem } from "/home/user/arabic-light-academy/lib/bank.ts";

const src = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…", ndash: "–", mdash: "—", laquo: "«", raquo: "»", middot: "·", rlm: "", lrm: "", zwnj: "\u200c", zwj: "\u200d", shy: "", times: "×", divide: "÷", larr: "←", rarr: "→" };
const unknown = new Set<string>();
export function text(html: unknown) {
  return String(html ?? "")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
      if (e.toLowerCase() in named) return named[e.toLowerCase()];
      unknown.add(e);
      return m;
    })
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
const programOf = (c: string) =>
  /tajweed|تجويد/i.test(c) ? "Qur’an & Tajweed" : /islam/i.test(c) ? "Islamic Studies" : /qur/i.test(c) ? "Qur’anic Arabic" : "Arabic Language";
const bloomOf: Record<string, string> = { Remember: "Remember", Understand: "Understand", Apply: "Apply", Analyze: "Analyse", Analyse: "Analyse", Evaluate: "Evaluate", Create: "Create", "1": "Remember", "2": "Understand", "3": "Apply", "4": "Analyse", "5": "Evaluate", "6": "Create" };
const report: any = { banks: 0, empty: 0, questions: 0, skipped: [] as any[], types: {} as Record<string, number>, media: [] as any[] };
const out = [];
for (const b of src) {
  if (!b.questions.length) { report.empty++; continue; }
  const items = [];
  for (const q of b.questions) {
    const t = q.QuestionType;
    report.types[t] = (report.types[t] || 0) + 1;
    if (q.ImageUrl || q.AudioUrl) report.media.push({ bank: b.name, id: q.Id, image: q.ImageUrl, audio: q.AudioUrl });
    const opts: { text: string; correct: boolean }[] = q.options || [];
    const options = opts.map((o) => text(o.text));
    const marks = opts.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0);
    const base: any = {
      prompt: text(q.QuestionText),
      points: Number(q.Points) || 1,
      difficulty: ["Easy", "Medium", "Hard"].includes(q.DifficultyLevel) ? q.DifficultyLevel : "",
      bloom: bloomOf[q.BloomsTaxonomyLevel] || "",
      tags: q.Tags || "",
      explanation: text(q.Explanation),
      hint: text(q.Hint),
      passage: text(q.PassageText),
    };
    let item: any;
    // A speaking prompt with one model answer becomes a written question.
    if (t === "SingleChoice" && options.length === 1) item = { ...base, type: "essay", explanation: [base.explanation, options[0]].filter(Boolean).join("\n") };
    else if (t === "SingleChoice") item = { ...base, type: "single", options, correct: marks.length === 1 ? marks[0] : -1 };
    else if (t === "TrueFalse") item = { ...base, type: "truefalse", correct: String(q.TrueFalseAnswer).toLowerCase() === "true" ? 0 : 1 };
    else if (t === "MultipleChoice") item = { ...base, type: "multiple", options, correct: marks }; else if (t === "ShortAnswer") item = { ...base, type: "short", accepted: text(q.ExpectedAnswers).split("\n").filter(Boolean) };
    else if (t === "Essay") item = { ...base, type: "essay" };

    if (!item) { report.skipped.push({ bank: b.name, id: q.Id, type: t, why: "type not mapped", fields: Object.keys(q) }); continue; }
    try {
      const clean: any = cleanItem(item);
      if (q.AudioUrl) clean.oldAudio = q.AudioUrl;
      if (q.ImageUrl) clean.oldImage = q.ImageUrl;
      items.push(clean);
    } catch (e: any) {
      report.skipped.push({ bank: b.name, id: q.Id, type: t, why: e.message, prompt: item.prompt.slice(0, 80), options: item.options });
    }
  }
  if (!items.length) continue;
  report.banks++;
  report.questions += items.length;
  out.push({ title: text(b.name).slice(0, 160), body: text(b.description).slice(0, 2000), program: programOf(b.category), level: text(b.subcategory === "-- بدون تصنيف فرعي --" ? "" : b.subcategory).slice(0, 90), status: "Active", oldId: b.id, items });
}
report.unknownEntities = [...unknown];
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
fs.writeFileSync("report.json", JSON.stringify(report, null, 1));
