"use client";
import { useEffect, useRef, useState } from "react";
import { api, ai } from "./api";
import { useT, tx } from "./i18n";
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Copy,
  BookOpen,
  Trash2,
  Info,
  Layers,
  Image as ImageIcon,
  DollarSign,
  Settings,
  CircleCheck,
  CircleX,
  Sparkles,
  Cloud,
  ChevronLeft,
  ChevronRight,
  Send,
  X,
} from "lucide-react";
import {
  currencies,
  lessonModes,
  programs,
  type Row,
  type User,
} from "../lib/domain";
import { CourseCard } from "./CourseGallery";

type Lesson = Pick<
  Row,
  "title" | "status" | "mode" | "body" | "url" | "minutes" | "required"
> &
  Partial<Pick<Row, "id" | "updated" | "file" | "start">>;
type Unit = {
  title: string;
  body?: string;
  hidden?: boolean;
  lessons: Lesson[];
};
function organize(c: Row | null, rows: Row[]) {
  const list: Unit[] = (c?.units || []).map((title, i) => ({
    title,
    body: c?.unitNotes?.[i] || "",
    hidden: !!c?.unitHidden?.[i],
    lessons: [],
  }));
  const lessons = rows
    .filter((l) => l.kind === "lesson" && l.course === c?.id)
    .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity));
  for (const l of lessons) {
    if (!list.length) list.push({ title: "Curriculum", lessons: [] });
    const { id, updated, title, body, url, file, minutes, status, start } = l;
    const mode = lessonModes.includes(l.mode || "")
      ? l.mode
      : url
        ? "Link"
        : "Text";
    (list[l.unitIndex ?? 0] || list[0]).lessons.push({
      id,
      required: l.required,
      updated,
      title,
      body,
      url,
      file,
      minutes,
      status,
      mode,
      start,
    });
  }
  return list;
}
// An HTML lesson runs in a sandbox with no access to the academy: no
// cookies, storage or same-origin requests, and no navigation of the page.
export function HtmlLesson({ file }: { file: string }) {
  const src = "/api/files/" + file;
  return (
    <div className="html-lesson">
      <iframe
        src={src}
        title={tx("Interactive lesson")}
        sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads"
        allow="fullscreen"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      <a className="button" href={src} target="_blank" rel="noreferrer">
        {tx("Open full screen")}
      </a>
    </div>
  );
}
function ReadUnits({ units }: { units: Unit[] }) {
  return (
    <>
      {units.map((unit, i) =>
        unit.hidden && !unit.lessons.length ? null : (
          <div className="box" key={i}>
            <strong dir="auto">
              {i + 1}. {unit.title}
              {unit.hidden ? tx(" · Hidden from learners") : ""}
            </strong>
            {unit.body && (
              <p dir="auto" className="pre">
                {unit.body}
              </p>
            )}
            {unit.lessons.map((l, j) => (
              <details key={j}>
                <summary dir="auto">
                  {l.title} {l.required ? tx(" · Required") : ""}{" "}
                  {l.minutes ? " · " + l.minutes + " min" : ""}{" "}
                  {l.status === "Draft" ? tx(" · Draft") : ""}
                  {l.mode && l.mode !== "Text" ? " · " + l.mode : ""}
                  {l.mode === "Live" && l.start
                    ? " · " + new Date(l.start).toLocaleString()
                    : ""}
                </summary>
                <p dir="auto" className="pre">
                  {l.body}
                </p>
                {l.url && l.mode === "Video" && (
                  <video
                    controls
                    preload="none"
                    style={{ width: "100%" }}
                    src={l.url}
                  />
                )}
                {l.file && l.mode === "HTML" && <HtmlLesson file={l.file} />}
                {l.file && l.mode === "Audio" && (
                  <audio controls preload="none" src={"/api/files/" + l.file} />
                )}
                {l.url && l.mode === "Audio" && (
                  <audio controls preload="none" src={l.url} />
                )}
                {l.url && l.url.startsWith("https://") && (
                  <a
                    className="button"
                    target="_blank"
                    rel="noreferrer"
                    href={l.url}
                  >
                    {l.mode === "Live"
                      ? tx("Join live lesson")
                      : "Open " + l.mode}
                  </a>
                )}
                {l.file && (
                  <a className="button" href={"/api/files/" + l.file}>
                    {tx("Open attachment")}
                  </a>
                )}
              </details>
            ))}
          </div>
        ),
      )}
    </>
  );
}
export function Outline({ course, lessons }: { course: Row; lessons: Row[] }) {
  return (
    <>
      {course.titleAr && <h3 dir="rtl">{course.titleAr}</h3>}
      {course.goals && (
        <p className="pre" dir="auto">
          {course.goals}
        </p>
      )}
      {course.requirements && (
        <div>
          <strong>{tx("Prerequisites")}</strong>
          <p className="pre" dir="auto">
            {course.requirements}
          </p>
        </div>
      )}
      <ReadUnits units={organize(course, lessons)} />
    </>
  );
}
function move<T>(items: T[], i: number, j: number) {
  const list = [...items];
  list.splice(j, 0, ...list.splice(i, 1));
  return list;
}
function Order({
  i,
  count,
  onMove,
}: {
  i: number;
  count: number;
  onMove: (to: number) => void;
}) {
  return (
    <>
      <button
        type="button"
        className="icon"
        title={tx("Move up")}
        disabled={i === 0}
        onClick={() => onMove(i - 1)}
      >
        <ArrowUp />
      </button>
      <button
        type="button"
        className="icon"
        title={tx("Move down")}
        disabled={i === count - 1}
        onClick={() => onMove(i + 1)}
      >
        <ArrowDown />
      </button>
    </>
  );
}
// ——— Course wizard ———
const levels = ["Beginner", "Intermediate", "Advanced", "All levels"];
const languages = ["Arabic", "English", "French"];
type Info = {
  title: string;
  titleAr: string;
  summary: string;
  body: string;
  program: string;
  level: string;
  language: string;
  mode: string;
  teacher: string;
  outcomes: string[];
  requirements: string[];
  audience: string[];
  cover: string;
  video: string;
  paid: boolean;
  amount: string;
  currency: string;
  salePrice: string;
  saleStart: string;
  saleEnd: string;
  certificate: boolean;
  discussions: boolean;
  reviews: boolean;
  seoTitle: string;
  seoDescription: string;
  keywords: string;
};
const lines = (v?: string) =>
  (v || "")
    .split("\n")
    .map((x) => x.replace(/^\s*[-•*\d.)]+\s*/, "").trim())
    .filter(Boolean);
const localDate = (v?: string) => {
  if (!v) return "";
  const d = new Date(v);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
function start(c: Row | null, me: string, admin: boolean): Info {
  return {
    title: c?.title || "",
    titleAr: c?.titleAr || "",
    summary: c?.summary || "",
    body: c?.body || "",
    program: c?.program || programs[0],
    level: c?.level || levels[0],
    language: c?.language || languages[0],
    mode: c?.mode || "Live",
    teacher: c?.teacher || (admin ? "" : me),
    outcomes: lines(c?.goals),
    requirements: lines(c?.requirements),
    audience: lines(c?.audience),
    cover: c?.file || "",
    video: c?.video || "",
    paid: !!c?.amount,
    amount: c?.amount ? String(c.amount) : "",
    currency: c?.currency || "USD",
    salePrice: c?.salePrice != null ? String(c.salePrice) : "",
    saleStart: localDate(c?.saleStart),
    saleEnd: localDate(c?.saleEnd),
    certificate: c ? !!c.certificate : true,
    discussions: c ? !!c.discussions : true,
    reviews: c ? !!c.reviews : true,
    seoTitle: c?.seoTitle || "",
    seoDescription: c?.seoDescription || "",
    keywords: c?.keywords || "",
  };
}
const steps = [
  ["Basic information", Info],
  ["Learning content", BookOpen],
  ["Build the course", Layers],
  ["Media", ImageIcon],
  ["Pricing", DollarSign],
  ["Settings", Settings],
  ["Review and publish", CircleCheck],
] as const;
export function readiness(info: Info, units: Unit[]) {
  const lessons = units.flatMap((u) => u.lessons);
  const items: [string, boolean, boolean][] = [
    ["Course title", !!info.title.trim(), true],
    ["Short summary", info.summary.trim().length >= 20, true],
    [
      "Full description (100+ characters)",
      info.body.trim().length >= 100,
      true,
    ],
    ["Category", !!info.program, true],
    [
      "Learning outcomes (at least 3)",
      info.outcomes.filter(Boolean).length >= 3,
      true,
    ],
    ["Prerequisites", info.requirements.filter(Boolean).length >= 1, true],
    ["At least one unit", units.length >= 1, true],
    ["At least 3 lessons", lessons.length >= 3, true],
    ["Course image", !!info.cover, true],
    ["Preview video", !!info.video, false],
    ["Pricing", !info.paid || Number(info.amount) > 0, true],
  ];
  const needed = items.filter((x) => x[2]);
  return {
    items,
    percent: Math.round(
      (needed.filter((x) => x[1]).length / needed.length) * 100,
    ),
    ready: needed.every((x) => x[1]),
  };
}
function ListEditor({
  label,
  hint,
  items,
  min,
  set,
}: {
  label: string;
  hint: string;
  items: string[];
  min: number;
  set: (v: string[]) => void;
}) {
  const shown =
    items.length < min
      ? [...items, ...Array(min - items.length).fill("")]
      : items;
  return (
    <fieldset className="stack list-editor">
      <legend>{tx(label)}</legend>
      {shown.map((v, i) => (
        <div className="row" key={i}>
          <span className="tag">{i + 1}</span>
          <input
            dir="auto"
            maxLength={200}
            placeholder={tx(hint)}
            value={v}
            onChange={(e) => {
              const next = [...shown];
              next[i] = e.target.value;
              set(next);
            }}
          />
          {shown.length > 1 && (
            <button
              type="button"
              className="icon"
              title={tx("Remove")}
              onClick={() => set(shown.filter((_, k) => k !== i))}
            >
              <X />
            </button>
          )}
        </div>
      ))}
      <div>
        <button
          type="button"
          className="plain"
          onClick={() => set([...shown, ""])}
        >
          <Plus /> {tx("Add item")}
        </button>
      </div>
    </fieldset>
  );
}
type Proposal = {
  units: {
    title: string;
    description: string;
    lessons: { title: string; mode: string; minutes: number; notes: string }[];
  }[];
  sample?: boolean;
};
// The course architect: Claude proposes a structure, the teacher edits it,
// and it joins the course as hidden lessons until the course is saved.
function Architect({
  info,
  onApply,
  close,
}: {
  info: Info;
  onApply: (units: Unit[]) => void;
  close: () => void;
}) {
  const [brief, setBrief] = useState({
    topic: info.title,
    level: info.level,
    language: /^ar/i.test(info.language) || !info.language ? "ar" : "en",
    audience: info.audience.join("، "),
    units: 6,
    lessons: 5,
  });
  const [plan, setPlan] = useState<Proposal | null>(null);
  const [working, work] = useState(false);
  const [problem, fail] = useState("");
  const edit = (i: number, patch: any) =>
    setPlan(
      (p) =>
        p && {
          ...p,
          units: p.units.map((u, k) => (k === i ? { ...u, ...patch } : u)),
        },
    );
  return (
    <section className="box stack architect">
      <div className="row between">
        <h3>
          <Sparkles /> {tx("Course architect")}
        </h3>
        <button
          type="button"
          className="icon"
          title={tx("Close")}
          onClick={close}
        >
          <X />
        </button>
      </div>
      <small>
        {tx(
          "The assistant proposes a structure, you edit it, then add it to the course. Added lessons stay hidden until you review them and save.",
        )}
      </small>
      <div className="columns">
        <label>
          {tx("Course topic")}
          <input
            dir="auto"
            maxLength={300}
            value={brief.topic}
            onChange={(e) => setBrief({ ...brief, topic: e.target.value })}
          />
        </label>
        <label>
          {tx("Level")}
          <select
            value={brief.level}
            onChange={(e) => setBrief({ ...brief, level: e.target.value })}
          >
            {levels.map((x) => (
              <option key={x} value={x}>
                {tx(x)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tx("Output language")}
          <select
            value={brief.language}
            onChange={(e) => setBrief({ ...brief, language: e.target.value })}
          >
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
        </label>
        <label>
          {tx("Target learners")} {tx("(optional)")}
          <input
            dir="auto"
            maxLength={600}
            value={brief.audience}
            onChange={(e) => setBrief({ ...brief, audience: e.target.value })}
          />
        </label>
        <label>
          {tx("Units")}
          <input
            type="number"
            min={1}
            max={20}
            value={brief.units}
            onChange={(e) =>
              setBrief({ ...brief, units: Number(e.target.value) })
            }
          />
        </label>
        <label>
          {tx("Lessons per unit")}
          <input
            type="number"
            min={1}
            max={12}
            value={brief.lessons}
            onChange={(e) =>
              setBrief({ ...brief, lessons: Number(e.target.value) })
            }
          />
        </label>
      </div>
      <div className="row">
        <button
          type="button"
          className="primary"
          disabled={working || !brief.topic.trim()}
          onClick={async () => {
            work(true);
            fail("");
            try {
              setPlan(
                await ai({
                  task: "outline",
                  ...brief,
                  title: info.title,
                  program: info.program,
                  summary: info.summary,
                }),
              );
            } catch (e: any) {
              fail(tx(e.message));
            } finally {
              work(false);
            }
          }}
        >
          <Sparkles />{" "}
          {working
            ? tx("Generating… this can take a minute")
            : plan
              ? tx("Generate again")
              : tx("Generate proposal")}
        </button>
      </div>
      {problem && <p role="alert">{problem}</p>}
      {plan && (
        <div className="stack">
          {plan.sample && (
            <p className="notice">
              {tx(
                "Sample proposal: the AI key is not set up yet, so this is placeholder content for trying the screens.",
              )}
            </p>
          )}
          {plan.units.map((u, i) => (
            <details className="box" key={i} open={i === 0}>
              <summary dir="auto">
                {i + 1}. {u.title} · {u.lessons.length} {tx("lessons")}
              </summary>
              <div className="row">
                <input
                  dir="auto"
                  value={u.title}
                  onChange={(e) => edit(i, { title: e.target.value })}
                />
                <Order
                  i={i}
                  count={plan.units.length}
                  onMove={(to) =>
                    setPlan({ ...plan, units: move(plan.units, i, to) })
                  }
                />
                <button
                  type="button"
                  className="icon"
                  title={tx("Remove")}
                  onClick={() =>
                    setPlan({
                      ...plan,
                      units: plan.units.filter((_, k) => k !== i),
                    })
                  }
                >
                  <Trash2 />
                </button>
              </div>
              <textarea
                dir="auto"
                rows={2}
                value={u.description}
                onChange={(e) => edit(i, { description: e.target.value })}
              />
              {u.lessons.map((l, j) => {
                const put = (patch: any) =>
                  edit(i, {
                    lessons: u.lessons.map((x, k) =>
                      k === j ? { ...x, ...patch } : x,
                    ),
                  });
                return (
                  <div className="row proposal-lesson" key={j}>
                    <span className="tag">{j + 1}</span>
                    <input
                      dir="auto"
                      value={l.title}
                      title={l.notes}
                      onChange={(e) => put({ title: e.target.value })}
                    />
                    <select
                      value={l.mode}
                      onChange={(e) => put({ mode: e.target.value })}
                    >
                      {lessonModes.map((x) => (
                        <option key={x} value={x}>
                          {tx(x)}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={240}
                      style={{ width: 80 }}
                      value={l.minutes}
                      onChange={(e) => put({ minutes: Number(e.target.value) })}
                    />
                    <Order
                      i={j}
                      count={u.lessons.length}
                      onMove={(to) =>
                        edit(i, { lessons: move(u.lessons, j, to) })
                      }
                    />
                    <button
                      type="button"
                      className="icon"
                      title={tx("Remove")}
                      onClick={() =>
                        edit(i, {
                          lessons: u.lessons.filter((_, k) => k !== j),
                        })
                      }
                    >
                      <X />
                    </button>
                  </div>
                );
              })}
            </details>
          ))}
          <div className="row">
            <button
              type="button"
              className="primary"
              disabled={!plan.units.length}
              onClick={() =>
                onApply(
                  plan.units
                    .filter((u) => u.title.trim())
                    .map((u) => ({
                      title: u.title.trim(),
                      body: u.description,
                      lessons: u.lessons
                        .filter((l) => l.title.trim())
                        .map((l) => ({
                          title: l.title.trim(),
                          mode: l.mode,
                          minutes: l.minutes,
                          body: l.notes,
                          status: "Draft",
                        })),
                    })),
                )
              }
            >
              <Plus /> {tx("Add to course")} ({plan.units.length}{" "}
              {tx("units ·")}{" "}
              {plan.units.reduce((n, u) => n + u.lessons.length, 0)}{" "}
              {tx("lessons")})
            </button>
            <button type="button" onClick={() => setPlan(null)}>
              {tx("Discard proposal")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
// A short AI helper for text fields: generate, look, then use or discard.
function Suggest({
  task,
  info,
  render,
  apply,
}: {
  task: "details" | "seo";
  info: Info;
  render: (r: any) => React.ReactNode;
  apply: (r: any) => void;
}) {
  const [result, keep] = useState<any>(null);
  const [working, work] = useState(false);
  const [problem, fail] = useState("");
  return (
    <div className="stack suggest">
      <div>
        <button
          type="button"
          disabled={working || !info.title.trim()}
          title={info.title.trim() ? "" : tx("Write the course title first.")}
          onClick={async () => {
            work(true);
            fail("");
            try {
              keep(
                await ai({
                  task,
                  title: info.title,
                  topic: info.title,
                  program: info.program,
                  level: info.level,
                  audience: info.audience.join("، "),
                  summary: info.summary || info.body.slice(0, 1200),
                  language: /^ar/i.test(info.language) ? "ar" : "en",
                }),
              );
            } catch (e: any) {
              fail(tx(e.message));
            } finally {
              work(false);
            }
          }}
        >
          <Sparkles />{" "}
          {working
            ? tx("Writing…")
            : task === "seo"
              ? tx("Write search details with AI")
              : tx("Write with AI")}
        </button>
      </div>
      {problem && <p role="alert">{problem}</p>}
      {result && (
        <div className="box stack">
          {result.sample && (
            <p className="notice">
              {tx("Sample text: the AI key is not set up yet.")}
            </p>
          )}
          {render(result)}
          <div className="row">
            <button
              type="button"
              className="primary"
              onClick={() => {
                apply(result);
                keep(null);
              }}
            >
              {tx("Use this")}
            </button>
            <button type="button" onClick={() => keep(null)}>
              {tx("Discard")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default function CourseBuilder({
  course: c,
  rows,
  users,
  me,
  admin,
  busy,
  send,
  cancel,
}: {
  course: Row | null;
  rows: Row[];
  users: Omit<User, "epoch">[];
  me: string;
  admin: boolean;
  busy: boolean;
  send: (p: any) => Promise<unknown>;
  cancel: () => void;
}) {
  const t = useT();
  const key = "course-draft:" + (c?.id || "new");
  const [info, setInfo] = useState(() => start(c, me, admin));
  const [units, set] = useState(() => organize(c, rows));
  const [step, go] = useState(0);
  const [restore, offer] = useState<any>(null);
  const [savedAt, stamp] = useState("");
  const [architect, openArchitect] = useState(false);
  const quizzes = rows.filter(
    (q) => c && q.kind === "quiz" && q.course === c.id && q.ref,
  );
  const [enabled, enable] = useState(() =>
    quizzes.filter((q) => q.status === "Published").map((q) => q.id),
  );
  const [preview, toggle] = useState(false);
  const [student, enroll] = useState("");
  const [picked, pick] = useState<string[]>([]);
  const [uploading, load] = useState("");
  const [problem, fail] = useState("");
  const first = useRef(true);
  const put = (patch: Partial<Info>) => setInfo((v) => ({ ...v, ...patch }));
  // Unsaved work is kept on this device and offered back when the same
  // version of the course is opened again.
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(key) || "null");
      if (d && d.base === (c?.updated || "")) offer(d);
      else if (d) localStorage.removeItem(key);
    } catch {}
  }, []);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            base: c?.updated || "",
            info,
            units,
            at: Date.now(),
          }),
        );
        stamp(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
      } catch {}
    }, 700);
    return () => clearTimeout(id);
  }, [info, units]);
  const active = users.filter((u) => u.enabled);
  const roster = rows.filter(
    (r) =>
      c &&
      r.kind === "enrollment" &&
      r.course === c.id &&
      r.status === "Active",
  );
  const studentName = (id?: string) =>
    users.find((u) => u.id === id)?.name || "";
  function change(i: number, patch: Partial<Unit>) {
    set(units.map((u, k) => (k === i ? { ...u, ...patch } : u)));
  }
  const total = units.flatMap((u) => u.lessons);
  const ready = readiness(info, units);
  const published = c?.status === "Published";
  function submit(status: string) {
    const clean = (v: string[]) =>
      v
        .map((x) => x.trim())
        .filter(Boolean)
        .join("\n");
    send({
      action: "buildCourse",
      id: c?.id,
      updated: c?.updated,
      title: info.title,
      titleAr: info.titleAr,
      summary: info.summary,
      body: info.body,
      program: info.program,
      level: info.level,
      language: info.language,
      mode: info.mode,
      teacher: info.teacher,
      goals: clean(info.outcomes),
      requirements: clean(info.requirements),
      audience: clean(info.audience),
      cover: info.cover,
      video: info.video,
      amount: info.paid ? info.amount : "",
      currency: info.currency,
      salePrice: info.paid ? info.salePrice : "",
      saleStart:
        info.paid && info.salePrice && info.saleStart
          ? new Date(info.saleStart).toISOString()
          : "",
      saleEnd:
        info.paid && info.salePrice && info.saleEnd
          ? new Date(info.saleEnd).toISOString()
          : "",
      certificate: info.certificate,
      discussions: info.discussions,
      reviews: info.reviews,
      seoTitle: info.seoTitle,
      seoDescription: info.seoDescription,
      keywords: info.keywords,
      units: units.map((u) => ({
        ...u,
        lessons: u.lessons.map((l) => ({
          ...l,
          start:
            l.mode === "Live" && l.start
              ? new Date(l.start).toISOString()
              : undefined,
        })),
      })),
      visibleQuizzes: enabled.filter((id) =>
        total.some(
          (l) =>
            l.id &&
            l.status === "Published" &&
            quizzes.some((q) => q.id === id && q.ref === l.id),
        ),
      ),
      status,
      student: admin && status === "Published" ? student : "",
    });
  }
  async function upload(file: File, done: (id: string) => void, tag: string) {
    const form = new FormData();
    form.append("file", file);
    load(tag);
    fail("");
    try {
      done((await api(form)).fileId);
    } catch (x: any) {
      fail(tx(x.message));
    } finally {
      load("");
    }
  }
  const field = (
    label: string,
    input: React.ReactNode,
    hint?: string,
    wide?: boolean,
  ) => (
    <label className={wide ? "wide" : ""}>
      {tx(label)}
      {input}
      {hint && <small>{tx(hint)}</small>}
    </label>
  );
  const pages: React.ReactNode[] = [
    // 1. Basic information
    <div className="stack" key="info">
      <div className="columns">
        {field(
          "Course title",
          <input
            dir="auto"
            maxLength={160}
            value={info.title}
            required
            onChange={(e) => put({ title: e.target.value })}
            placeholder={tx("e.g. Learn Arabic from scratch – Level One")}
          />,
          info.title.length + "/160",
        )}
        {field(
          "Arabic title",
          <input
            dir="rtl"
            maxLength={160}
            value={info.titleAr}
            onChange={(e) => put({ titleAr: e.target.value })}
          />,
        )}
        {field(
          "Category",
          <select
            value={info.program}
            onChange={(e) => put({ program: e.target.value })}
          >
            {programs.map((p) => (
              <option key={p} value={p}>
                {tx(p)}
              </option>
            ))}
          </select>,
        )}
        {field(
          "Level",
          <select
            value={info.level}
            onChange={(e) => put({ level: e.target.value })}
          >
            {[...new Set([...levels, info.level])].map((x) => (
              <option key={x} value={x}>
                {tx(x)}
              </option>
            ))}
          </select>,
        )}
        {field(
          "Course language",
          <select
            value={info.language}
            onChange={(e) => put({ language: e.target.value })}
          >
            {[...new Set([...languages, info.language])].map((x) => (
              <option key={x} value={x}>
                {tx(x)}
              </option>
            ))}
          </select>,
        )}
        {field(
          "Delivery",
          <select
            value={info.mode}
            onChange={(e) => put({ mode: e.target.value })}
          >
            {["Live", "Self-paced", "Hybrid"].map((x) => (
              <option key={x} value={x}>
                {tx(x)}
              </option>
            ))}
          </select>,
        )}
        {admin &&
          field(
            "Instructor",
            <select
              required
              value={info.teacher}
              onChange={(e) => put({ teacher: e.target.value })}
            >
              <option value="">{tx("Select instructor")}</option>
              {active
                .filter((u) => u.role === "teacher")
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>,
          )}
      </div>
      {field(
        "Short summary",
        <textarea
          dir="auto"
          rows={2}
          maxLength={500}
          value={info.summary}
          onChange={(e) => put({ summary: e.target.value })}
          placeholder={tx(
            "A short, clear summary shown on the course card and in search",
          )}
        />,
        info.summary.length + "/500 · " + tx("20 to 500 characters"),
        true,
      )}
      {field(
        "Full description",
        <textarea
          dir="auto"
          rows={8}
          maxLength={8000}
          value={info.body}
          onChange={(e) => put({ body: e.target.value })}
        />,
        info.body.trim().split(/\s+/).filter(Boolean).length +
          " " +
          tx("words") +
          " · " +
          info.body.length +
          " " +
          tx("characters") +
          " · " +
          tx("at least 100 characters"),
        true,
      )}
      <Suggest
        task="details"
        info={info}
        render={(r) => (
          <>
            <b dir="auto">{r.summary}</b>
            <p dir="auto" className="pre">
              {r.description}
            </p>
            <small>
              {tx("Also fills")}: {tx("Learning outcomes")} ({r.outcomes.length}
              ) · {tx("Prerequisites")} ({r.requirements.length}) ·{" "}
              {tx("Target learners")} ({r.audience.length})
            </small>
          </>
        )}
        apply={(r) =>
          put({
            summary: r.summary || info.summary,
            body: r.description || info.body,
            outcomes: r.outcomes.length ? r.outcomes : info.outcomes,
            requirements: r.requirements.length
              ? r.requirements
              : info.requirements,
            audience: r.audience.length ? r.audience : info.audience,
          })
        }
      />
    </div>,
    // 2. Learning content
    <div className="stack" key="content">
      <ListEditor
        label="Learning outcomes (at least 3)"
        hint="e.g. Greet people and introduce yourself in Arabic"
        items={info.outcomes}
        min={3}
        set={(v) => put({ outcomes: v })}
      />
      <ListEditor
        label="Prerequisites"
        hint="e.g. No previous Arabic needed"
        items={info.requirements}
        min={1}
        set={(v) => put({ requirements: v })}
      />
      <ListEditor
        label="Target learners (optional)"
        hint="e.g. Adult beginners"
        items={info.audience}
        min={1}
        set={(v) => put({ audience: v })}
      />
    </div>,
    // 3. Build the course
    <div className="stack" key="build">
      <div className="row between">
        <span className="tag">
          {units.length} {tx("units ·")} {total.length} {tx("lessons ·")}{" "}
          {quizzes.length} {tx("quizzes ·")}{" "}
          {total.filter((l) => l.status === "Draft").length} {tx("hidden ·")}{" "}
          {total.reduce((n, l) => n + (l.minutes || 0), 0)} {tx("min")}
        </span>
        {!architect && (
          <button
            type="button"
            className="primary"
            onClick={() => openArchitect(true)}
          >
            <Sparkles /> {tx("Build with AI")}
          </button>
        )}
      </div>
      {architect && (
        <Architect
          info={info}
          close={() => openArchitect(false)}
          onApply={(added) => {
            set([
              ...units.filter((u) => u.title || u.lessons.length),
              ...added,
            ]);
            openArchitect(false);
          }}
        />
      )}
      {units.map((u, i) => {
        const lessons = u.lessons;
        const write = (lessons: Lesson[]) => change(i, { lessons });
        return (
          <details
            key={i}
            className="box"
            open={units.length <= 3 || !u.lessons.some((l) => l.id)}
          >
            <summary dir="auto">
              {i + 1}. {u.title || tx("New unit")} · {lessons.length}{" "}
              {tx("lessons")}
              {u.hidden ? tx(" · Hidden from learners") : ""}
            </summary>
            <div className="row">
              <label style={{ flex: 1 }}>
                {tx("Unit")} {i + 1}
                <input
                  required
                  dir="auto"
                  value={u.title}
                  onChange={(e) => change(i, { title: e.target.value })}
                />
              </label>
              <Order
                i={i}
                count={units.length}
                onMove={(to) => set(move(units, i, to))}
              />
              {!lessons.some((l) => l.id) && (
                <button
                  type="button"
                  className="icon"
                  title={tx("Remove unit")}
                  onClick={() => set(units.filter((_, k) => k !== i))}
                >
                  <Trash2 />
                </button>
              )}
            </div>
            <label>
              {t("Unit description")} {t("(optional)")}
              <textarea
                dir="auto"
                rows={2}
                maxLength={2000}
                value={u.body || ""}
                onChange={(e) => change(i, { body: e.target.value })}
              />
            </label>
            <label>
              <input
                style={{ width: "auto" }}
                type="checkbox"
                checked={!!u.hidden}
                onChange={(e) => change(i, { hidden: e.target.checked })}
              />{" "}
              {t("Hide this unit from learners")}
            </label>
            {lessons.map((l, j) => {
              const edit = (patch: Partial<Lesson>) =>
                write(
                  lessons.map((v, k) => (k === j ? { ...v, ...patch } : v)),
                );
              return (
                <details className="box lesson-box" key={j} open={!l.id}>
                  <summary dir="auto">
                    {j + 1}. {l.title || tx("New lesson")} ·{" "}
                    {t(l.mode || "Text")}
                    {l.minutes ? " · " + l.minutes + " " + tx("min") : ""}
                    {l.status === "Draft" ? tx(" · Hidden") : ""}
                  </summary>
                  <div className="row">
                    <label style={{ flex: 1 }}>
                      {tx("Lesson title")}
                      <input
                        required
                        dir="auto"
                        value={l.title}
                        onChange={(e) => edit({ title: e.target.value })}
                      />
                    </label>
                    <Order
                      i={j}
                      count={lessons.length}
                      onMove={(to) => write(move(lessons, j, to))}
                    />
                    <button
                      type="button"
                      className="icon"
                      title={tx("Duplicate lesson")}
                      onClick={() =>
                        write([
                          ...lessons,
                          {
                            ...l,
                            id: undefined,
                            updated: undefined,
                            file: undefined,
                            title: l.title + " (copy)",
                            status: "Draft",
                          },
                        ])
                      }
                    >
                      <Copy />
                    </button>
                    {!l.id && (
                      <button
                        type="button"
                        className="icon"
                        title={tx("Remove new lesson")}
                        onClick={() => write(lessons.filter((_, k) => k !== j))}
                      >
                        <Trash2 />
                      </button>
                    )}
                  </div>
                  <div className="columns">
                    <label>
                      {tx("Content type")}
                      <select
                        value={l.mode}
                        onChange={(e) => edit({ mode: e.target.value })}
                      >
                        {lessonModes.map((x) => (
                          <option key={x} value={x}>
                            {t(x)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      {tx("Duration in minutes")}
                      <input
                        type="number"
                        min={0}
                        max={1440}
                        value={l.minutes ?? 0}
                        onChange={(e) =>
                          edit({ minutes: Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      {tx("Visibility")}
                      <select
                        value={l.status}
                        onChange={(e) => edit({ status: e.target.value })}
                      >
                        <option value="Published">
                          {tx("Visible on publication")}
                        </option>
                        <option value="Draft">{tx("Hidden")}</option>
                      </select>
                    </label>
                    <label>
                      {tx("Media URL")}
                      <input
                        dir="ltr"
                        type="url"
                        placeholder={tx("https://")}
                        value={l.url || ""}
                        onChange={(e) => edit({ url: e.target.value })}
                      />
                    </label>
                    {l.mode === "Live" && (
                      <label>
                        {t("Live start")}
                        <input
                          type="datetime-local"
                          value={localDate(l.start)}
                          onChange={(e) =>
                            edit({
                              start: e.target.value
                                ? new Date(e.target.value).toISOString()
                                : undefined,
                            })
                          }
                        />
                      </label>
                    )}
                    {!["Text", "Article", "Live"].includes(l.mode || "") && (
                      <label>
                        {t("Upload file")} {t("(optional)")}
                        <input
                          type="file"
                          accept={
                            l.mode === "HTML"
                              ? ".html,.htm,text/html"
                              : l.mode === "Audio"
                                ? "audio/mpeg,audio/wav,audio/mp4,.mp3,.wav,.m4a"
                                : "image/jpeg,image/webp,image/png,application/pdf"
                          }
                          onChange={(e) => {
                            const chosen = e.target.files?.[0];
                            if (chosen)
                              upload(
                                chosen,
                                (file) => edit({ file }),
                                i + "-" + j,
                              );
                          }}
                        />
                        {uploading === i + "-" + j
                          ? tx("Uploading…")
                          : l.file
                            ? t("Uploaded file attached")
                            : ""}
                      </label>
                    )}
                  </div>
                  <label>
                    <input
                      style={{ width: "auto" }}
                      type="checkbox"
                      checked={!!l.required}
                      onChange={(e) => edit({ required: e.target.checked })}
                    />{" "}
                    {tx("Required lesson")}
                  </label>
                  {l.id &&
                    quizzes
                      .filter((q) => q.ref === l.id)
                      .map((q) => (
                        <details className="box" key={q.id}>
                          <summary dir="auto">
                            {q.title} · {q.questions?.length || 0}{" "}
                            {tx("questions")}
                          </summary>
                          {q.needsReview || !q.questions?.length ? (
                            <p>{tx("Needs review · quiz unavailable")}</p>
                          ) : (
                            <label>
                              <input
                                style={{ width: "auto" }}
                                type="checkbox"
                                disabled={l.status !== "Published"}
                                checked={
                                  l.status === "Published" &&
                                  enabled.includes(q.id)
                                }
                                onChange={(e) =>
                                  enable(
                                    e.target.checked
                                      ? [...enabled, q.id]
                                      : enabled.filter((id) => id !== q.id),
                                  )
                                }
                              />{" "}
                              {tx("Show in Quizzes when lesson is visible")}
                            </label>
                          )}
                          {q.questions?.map((item, n) => (
                            <div key={n} dir="auto">
                              <strong>
                                {n + 1}. {item.prompt}
                              </strong>
                              <ol>
                                {item.options.map((answer, k) => (
                                  <li key={k}>
                                    {answer}{" "}
                                    {rows.find(
                                      (a) =>
                                        a.kind === "quiz-key" && a.ref === q.id,
                                    )?.correct?.[n] === k
                                      ? "✓"
                                      : ""}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          ))}
                        </details>
                      ))}
                  <label>
                    {tx("Lesson content")}
                    <textarea
                      dir="auto"
                      maxLength={8000}
                      value={l.body || ""}
                      onChange={(e) => edit({ body: e.target.value })}
                    />
                  </label>
                </details>
              );
            })}
            <div>
              <button
                type="button"
                onClick={() =>
                  write([
                    ...lessons,
                    {
                      title: "",
                      mode: "Text",
                      minutes: 0,
                      status: "Published",
                    },
                  ])
                }
              >
                <Plus />
                {tx("Add lesson")}
              </button>
            </div>
          </details>
        );
      })}
      <div className="row">
        <button
          type="button"
          onClick={() => set([...units, { title: "", lessons: [] }])}
        >
          <Plus />
          {tx("Add unit")}
        </button>
        <button type="button" onClick={() => toggle(!preview)}>
          {preview ? tx("Close preview") : tx("Preview curriculum")}
        </button>
      </div>
      {preview && (
        <section className="stack">
          <h3 dir="auto">{info.title}</h3>
          <ReadUnits
            units={units.map((u) => ({
              ...u,
              lessons: u.lessons.filter((l) => l.status === "Published"),
            }))}
          />
        </section>
      )}
    </div>,
    // 4. Media
    <div className="stack" key="media">
      <div className="media-pick">
        <div className="cover-preview">
          {info.cover ? (
            <img src={"/api/files/" + info.cover} alt="" />
          ) : (
            <ImageIcon />
          )}
        </div>
        <div className="stack">
          <b>{tx("Course image")}</b>
          <small>
            {tx("Recommended 1280×720 · PNG, JPEG or WebP under 4 MB")}
          </small>
          <input
            type="file"
            accept="image/jpeg,image/webp,image/png"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              if (chosen) upload(chosen, (cover) => put({ cover }), "cover");
            }}
          />
          {uploading === "cover" && <small>{tx("Uploading…")}</small>}
          {info.cover && (
            <div>
              <button
                type="button"
                className="plain"
                onClick={() => put({ cover: "" })}
              >
                {tx("Remove image")}
              </button>
            </div>
          )}
        </div>
      </div>
      {field(
        "Preview video",
        <input
          dir="ltr"
          type="url"
          placeholder="https://youtube.com/watch?v=…"
          value={info.video}
          onChange={(e) => put({ video: e.target.value })}
        />,
        "Optional · a 1–3 minute introduction from YouTube, Vimeo or a direct link",
        true,
      )}
    </div>,
    // 5. Pricing
    <div className="stack" key="price">
      <div className="choice-cards">
        {[
          [false, "Free", "Learners enrol at no cost"],
          [true, "Paid", "Set a price and an optional sale"],
        ].map(([paid, title, note]) => (
          <button
            type="button"
            key={String(paid)}
            className={info.paid === paid ? "selected" : ""}
            onClick={() => put({ paid: paid as boolean })}
          >
            <b>{tx(title as string)}</b>
            <small>{tx(note as string)}</small>
          </button>
        ))}
      </div>
      {info.paid && (
        <div className="columns">
          {field(
            "Currency",
            <select
              value={info.currency}
              onChange={(e) => put({ currency: e.target.value })}
            >
              {currencies.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>,
          )}
          {field(
            "Price",
            <input
              type="number"
              min={0}
              step="0.01"
              value={info.amount}
              onChange={(e) => put({ amount: e.target.value })}
            />,
          )}
          {field(
            "Sale price (optional)",
            <input
              type="number"
              min={0}
              step="0.01"
              value={info.salePrice}
              onChange={(e) => put({ salePrice: e.target.value })}
            />,
            "Must be lower than the price",
          )}
          {info.salePrice &&
            field(
              "Sale starts",
              <input
                type="datetime-local"
                value={info.saleStart}
                onChange={(e) => put({ saleStart: e.target.value })}
              />,
            )}
          {info.salePrice &&
            field(
              "Sale ends",
              <input
                type="datetime-local"
                value={info.saleEnd}
                onChange={(e) => put({ saleEnd: e.target.value })}
              />,
            )}
        </div>
      )}
      <small>
        {tx(
          "Prices are shown on the course card. Online checkout is not connected yet.",
        )}
      </small>
    </div>,
    // 6. Settings
    <div className="stack" key="settings">
      <fieldset className="stack">
        <legend>{tx("Learner features")}</legend>
        {(
          [
            ["certificate", "Certificate of completion"],
            ["discussions", "Course discussions"],
            ["reviews", "Ratings and reviews"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="switch-row">
            <input
              type="checkbox"
              style={{ width: "auto" }}
              checked={info[k]}
              onChange={(e) => put({ [k]: e.target.checked })}
            />{" "}
            {tx(label)}
          </label>
        ))}
      </fieldset>
      <fieldset className="stack">
        <legend>{tx("Search engines")}</legend>
        {field(
          "Search title",
          <input
            dir="auto"
            maxLength={200}
            value={info.seoTitle}
            placeholder={info.title}
            onChange={(e) => put({ seoTitle: e.target.value })}
          />,
          "Leave empty to use the course title",
        )}
        {field(
          "Search description",
          <textarea
            dir="auto"
            rows={3}
            maxLength={500}
            value={info.seoDescription}
            placeholder={info.summary}
            onChange={(e) => put({ seoDescription: e.target.value })}
          />,
        )}
        {field(
          "Keywords",
          <input
            dir="auto"
            maxLength={300}
            value={info.keywords}
            onChange={(e) => put({ keywords: e.target.value })}
          />,
          "Separated by commas",
        )}
        <div className="serp">
          <b dir="auto">{info.seoTitle || info.title || tx("Course title")}</b>
          <small dir="ltr">arabiclightacademy.com › courses</small>
          <p dir="auto">{info.seoDescription || info.summary}</p>
        </div>
        <Suggest
          task="seo"
          info={info}
          render={(r) => (
            <>
              <b dir="auto">{r.title}</b>
              <p dir="auto">{r.description}</p>
              <small dir="auto">{r.keywords}</small>
            </>
          )}
          apply={(r) =>
            put({
              seoTitle: r.title,
              seoDescription: r.description,
              keywords: r.keywords,
            })
          }
        />
      </fieldset>
    </div>,
    // 7. Review and publish
    <div className="stack" key="review">
      <div className="review-grid">
        <CourseCard
          course={
            {
              id: c?.id || "preview",
              kind: "course",
              title: info.title || tx("Course title"),
              titleAr: info.titleAr,
              summary: info.summary,
              status: c?.status || "Draft",
              program: info.program,
              level: info.level,
              file: info.cover,
              amount: info.paid ? Number(info.amount) || 0 : 0,
              salePrice:
                info.paid && info.salePrice
                  ? Number(info.salePrice)
                  : undefined,
              currency: info.currency,
              updated: c?.updated || new Date().toISOString(),
            } as Row
          }
          lessons={total.length}
          units={units.length}
          students={roster.length}
        />
        <div className="stack">
          {[
            ["Level", tx(info.level)],
            ["Course language", tx(info.language)],
            [
              "Pricing",
              info.paid ? info.currency + " " + info.amount : tx("Free"),
            ],
            [
              "Content",
              units.length +
                " " +
                tx("units ·") +
                " " +
                total.length +
                " " +
                tx("lessons"),
            ],
            ["Learning outcomes", String(info.outcomes.filter(Boolean).length)],
            [
              "Features",
              [
                info.certificate && tx("Certificate"),
                info.discussions && tx("Discussions"),
                info.reviews && tx("Reviews"),
              ]
                .filter(Boolean)
                .join(" · ") || "—",
            ],
          ].map(([k, v]) => (
            <div className="pair" key={k}>
              <small>{tx(k)}</small>
              <b dir="auto">{v}</b>
            </div>
          ))}
          {info.outcomes.filter(Boolean).length > 0 && (
            <div>
              <strong>{tx("What learners will learn")}</strong>
              <ul dir="auto">
                {info.outcomes.filter(Boolean).map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <p className={ready.ready ? "notice good" : "notice"}>
        {ready.ready
          ? tx("Everything required is complete. You can publish the course.")
          : tx(
              "Complete the required items in the checklist before publishing.",
            )}
      </p>
      {admin && c && (
        <section className="box stack">
          <h3>{t("Course roster")}</h3>
          {roster.length ? (
            roster.map((r) => (
              <div className="row between" key={r.id}>
                <span dir="auto">{studentName(r.student)}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Withdraw " +
                          studentName(r.student) +
                          " from this course?",
                      )
                    )
                      send({ action: "status", id: r.id, status: "Withdrawn" });
                  }}
                >
                  {t("Withdraw")}
                </button>
              </div>
            ))
          ) : (
            <small>{t("No students enrolled yet.")}</small>
          )}
          {published && (
            <fieldset className="stack roster-pick">
              <legend>{t("Add students to this course")}</legend>
              {active
                .filter(
                  (u) =>
                    u.role === "student" &&
                    !roster.some((r) => r.student === u.id),
                )
                .map((u) => (
                  <label key={u.id}>
                    <input
                      style={{ width: "auto" }}
                      type="checkbox"
                      checked={picked.includes(u.id)}
                      onChange={(e) =>
                        pick(
                          e.target.checked
                            ? [...picked, u.id]
                            : picked.filter((x) => x !== u.id),
                        )
                      }
                    />{" "}
                    {u.name} · {u.email}
                  </label>
                ))}
              <button
                type="button"
                disabled={busy || !picked.length}
                onClick={async () => {
                  await send({
                    action: "enrollMany",
                    course: c.id,
                    students: picked,
                  });
                  pick([]);
                }}
              >
                {t("Enroll selected")} ({picked.length})
              </button>
            </fieldset>
          )}
        </section>
      )}
      {admin && (
        <label>
          {tx("Enroll on publication")}
          <select value={student} onChange={(e) => enroll(e.target.value)}>
            <option value="">{tx("No additional enrollment")}</option>
            {active
              .filter(
                (u) =>
                  u.role === "student" &&
                  !roster.some((r) => r.student === u.id),
              )
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
          </select>
        </label>
      )}
    </div>,
  ];
  const finish = published ? "Save changes" : "Publish course";
  return (
    <div className="wizard">
      <div className="panel wizard-head">
        <div className="row between">
          <h2>
            <BookOpen />{" "}
            {c ? tx("Edit course") + ": " : tx("Create a new course")}
            {c && <span dir="auto">{c.title}</span>}
            {c && <span className={"tag " + c.status}>{tx(c.status)}</span>}
          </h2>
          <div className="row">
            <span className="autosave">
              <Cloud />{" "}
              {savedAt
                ? tx("Saved on this device") + " · " + savedAt
                : tx("Autosave on")}
            </span>
            <button type="button" onClick={cancel}>
              {tx("Back to courses")}
            </button>
          </div>
        </div>
        {restore && (
          <div className="notice row between">
            <span>
              {tx("You have unsaved changes to this course from")}{" "}
              {new Date(restore.at).toLocaleString()}.
            </span>
            <span className="row">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setInfo({ ...start(c, me, admin), ...restore.info });
                  set(restore.units);
                  offer(null);
                }}
              >
                {tx("Restore")}
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem(key);
                  offer(null);
                }}
              >
                {tx("Discard")}
              </button>
            </span>
          </div>
        )}
        <ol className="stepper">
          {steps.map(([label, Icon], i) => (
            <li
              key={label}
              className={i === step ? "current" : i < step ? "done" : ""}
            >
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === step ? "step" : undefined}
              >
                <i>
                  <Icon />
                </i>
                <span>{tx(label)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="wizard-body">
        <section className="panel stack">
          <h2>
            {(() => {
              const Icon = steps[step][1];
              return <Icon />;
            })()}{" "}
            {tx(steps[step][0])}
          </h2>
          {pages[step]}
          {problem && <p role="alert">{problem}</p>}
          <div className="row between wizard-nav">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => go(step - 1)}
            >
              <ChevronLeft /> {tx("Previous step")}
            </button>
            <div className="row">
              {!published && (
                <button
                  type="button"
                  disabled={busy || !info.title.trim()}
                  onClick={() => submit("Draft")}
                >
                  {tx("Save draft")}
                </button>
              )}
              {admin && published && (
                <button
                  type="button"
                  disabled={busy || !!student}
                  onClick={() => {
                    if (
                      confirm(
                        tx(
                          "Hide this course from all learners and instructors?",
                        ),
                      )
                    )
                      submit("Draft");
                  }}
                >
                  {tx("Unpublish")}
                </button>
              )}
              {step < steps.length - 1 ? (
                <button
                  type="button"
                  className="primary"
                  onClick={() => go(step + 1)}
                >
                  {tx("Next step")} <ChevronRight />
                </button>
              ) : (
                <button
                  type="button"
                  className="primary"
                  disabled={
                    busy ||
                    (!published && !ready.ready) ||
                    (admin && !info.teacher)
                  }
                  onClick={() => submit("Published")}
                >
                  <Send /> {tx(finish)}
                </button>
              )}
            </div>
          </div>
        </section>
        <aside className="panel stack readiness">
          <h3>
            <CircleCheck /> {tx("Course readiness")}
          </h3>
          <div className="ring" style={{ ["--p" as any]: ready.percent }}>
            <b>{ready.percent}%</b>
          </div>
          <small>
            {ready.ready
              ? tx("Ready to publish")
              : tx("Complete the required items")}
          </small>
          <ul>
            {ready.items.map(([label, ok, needed]) => (
              <li key={label} className={ok ? "ok" : ""}>
                {ok ? <CircleCheck /> : <CircleX />} <span>{tx(label)}</span>
                {!ok && <em>{needed ? tx("Required") : tx("Optional")}</em>}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
