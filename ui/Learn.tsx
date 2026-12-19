"use client";
// A learner's courses: the gallery of enrolled courses with their progress,
// and the study page that opens a course one lesson at a time with the
// course's units beside it. Progress comes from the lessons a learner marks
// complete (rows of kind "lessondone", each learner's own).
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  ClipboardList,
  Award,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  Folder,
  Headphones,
  HelpCircle,
  Info,
  LayoutGrid,
  Lock,
  Maximize2,
  PlayCircle,
  Presentation,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Type,
  User as UserIcon,
  Zap,
} from "lucide-react";
import type { Row, User as FullUser } from "../lib/domain";
type User = Omit<FullUser, "epoch">;
import { embedUrl } from "../lib/embed";
import { tx } from "./i18n";
import { LessonBody, organize } from "./CourseBuilder";
import type { Lesson } from "./LessonStudio";

type Send = (p?: any) => Promise<boolean>;
const cover = (id?: string) => (id ? "/api/files/" + encodeURIComponent(id) : "");
const hours = (m: number) =>
  m >= 60 ? Math.round(m / 60) + " " + tx("h") : m + " " + tx("min");
const kindIcon: Record<string, any> = {
  Video: PlayCircle,
  Text: Type,
  Article: FileText,
  PDF: FileText,
  File: FileText,
  Link: ExternalLink,
  Quiz: HelpCircle,
  Assignment: ClipboardList,
  Live: Radio,
  Audio: Headphones,
  Presentation: Presentation,
  Interactive: Code2,
  HTML: Code2,
};
const KindIcon = ({ mode }: { mode?: string }) => {
  const I = kindIcon[mode || "Text"] || Type;
  return <I />;
};

// A course's lessons a learner can see, in order, with what they finished.
export function courseProgress(c: Row, rows: Row[], me: string) {
  const units = organize(c, rows).filter((u) => !u.hidden);
  const lessons = units.flatMap((u) => u.lessons).filter((l) => l.status !== "Draft");
  const done = new Set(
    rows
      .filter((r) => r.kind === "lessondone" && r.course === c.id && r.student === me)
      .map((r) => r.ref),
  );
  // Work handed in for a lesson's quiz or assignment counts as completing it,
  // the same rule the server uses for certificates.
  const handedIn = new Set(
    rows.filter((r) => r.kind === "submission" && r.student === me).map((r) => r.ref),
  );
  for (const r of rows)
    if ((r.kind === "quiz" || r.kind === "assignment") && r.course === c.id && r.ref && handedIn.has(r.id))
      done.add(r.ref);
  const finished = lessons.filter((l) => done.has(l.id)).length;
  const minutes = lessons.reduce((n, l) => n + (l.minutes || 0), 0);
  const pct = lessons.length ? Math.round((finished * 100) / lessons.length) : 0;
  const state =
    !lessons.length || finished === 0
      ? "Not started"
      : finished >= lessons.length
        ? "Completed"
        : "In progress";
  const last = rows
    .filter((r) => r.kind === "lessondone" && r.course === c.id && r.student === me)
    .map((r) => r.created)
    .sort()
    .pop();
  return { units, lessons, done, finished, minutes, pct, state, last };
}

const FILTERS: [string, any][] = [
  ["All", LayoutGrid],
  ["In progress", PlayCircle],
  ["Active", Zap],
  ["Completed", CheckCircle2],
  ["Not started", CircleDashed],
];

export function MyCourses({
  rows,
  users,
  me,
  study,
  goTo,
  initial = "All",
}: {
  rows: Row[];
  users: User[];
  me: User;
  study: (course: string, lesson?: string) => void;
  goTo: (page: string) => void;
  initial?: string;
}) {
  const [filter, setFilter] = useState(initial);
  const [query, setQuery] = useState("");
  const mine = useMemo(() => {
    const ids = new Set(
      rows
        .filter(
          (r) => r.kind === "enrollment" && r.student === me.id && r.status === "Active",
        )
        .map((r) => r.course),
    );
    return rows
      .filter((r) => r.kind === "course" && ids.has(r.id))
      .map((c) => {
        const enrolled = rows.find(
          (r) => r.kind === "enrollment" && r.course === c.id && r.student === me.id,
        );
        return { c, p: courseProgress(c, rows, me.id), since: enrolled?.created || c.created };
      })
      .sort((a, b) => (b.p.last || b.since).localeCompare(a.p.last || a.since));
  }, [rows, me.id]);
  const count = (f: string) =>
    f === "All" || f === "Active" ? mine.length : mine.filter((x) => x.p.state === f).length;
  const shown = mine.filter(
    (x) =>
      (filter === "All" || filter === "Active" || x.p.state === filter) &&
      (!query || x.c.title.toLowerCase().includes(query.toLowerCase())),
  );
  const teacher = (id?: string) => users.find((u) => u.id === id)?.name || "";
  // Courses of the same programmes the learner is not in yet.
  const programs = new Set(mine.map((x) => x.c.program));
  const suggested = rows
    .filter(
      (r) =>
        r.kind === "course" &&
        r.status === "Published" &&
        !mine.some((x) => x.c.id === r.id) &&
        (!programs.size || programs.has(r.program)),
    )
    .slice(0, filter === "Recommended" ? 12 : 3);
  if (filter === "Recommended" || filter === "Browse") {
    const list =
      filter === "Browse"
        ? rows.filter(
            (r) => r.kind === "course" && r.status === "Published" && !mine.some((x) => x.c.id === r.id),
          )
        : suggested;
    return (
      <div className="learn stack">
        <section className="learn-suggest">
          <h3>
            <Sparkles /> {tx(filter === "Browse" ? "Courses you can join" : "Recommended for you")}
          </h3>
          {list.length ? (
            <div className="learn-suggest-grid">
              {list.map((c) => (
                <a key={c.id} href={"/courses/" + c.id} target="_blank" rel="noreferrer">
                  {c.file ? <img src={cover(c.file)} alt="" loading="lazy" /> : <BookOpen />}
                  <span dir="auto">{c.title}</span>
                  {c.program && <small>{tx(c.program)}</small>}
                </a>
              ))}
            </div>
          ) : (
            <p className="empty">{tx("You are enrolled in every course we offer now.")}</p>
          )}
          <a className="more" href="/library/courses" target="_blank" rel="noreferrer">
            {tx("Open the full course catalogue")} →
          </a>
        </section>
      </div>
    );
  }
  return (
    <div className="learn stack">
      <div className="learn-bar">
        <div className="learn-filters" role="tablist">
          {FILTERS.map(([f, I]) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={filter === f ? "on" : ""}
              onClick={() => setFilter(f)}
            >
              <I /> {tx(f)} <b>{count(f)}</b>
            </button>
          ))}
        </div>
        <div className="learn-tools">
          <div className="search">
            <Search />
            <input
              placeholder={tx("Search my courses")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <small>
            {mine.length} {tx(mine.length === 1 ? "course" : "courses")}
          </small>
        </div>
      </div>
      {shown.length ? (
        <div className="learn-grid">
          {shown.map(({ c, p, since }) => {
            const next =
              p.lessons.find((l) => !p.done.has(l.id) && !l.locked) || p.lessons[0];
            return (
              <article className="learn-card" key={c.id}>
                <button
                  type="button"
                  className="learn-cover"
                  onClick={() => study(c.id, next?.id)}
                  aria-label={tx("Open the course")}
                >
                  {c.file ? <img src={cover(c.file)} alt="" loading="lazy" /> : <BookOpen />}
                  <span className={"learn-state s-" + p.state.replace(" ", "-").toLowerCase()}>
                    {p.state === "Completed" ? (
                      <CheckCircle2 />
                    ) : p.state === "In progress" ? (
                      <PlayCircle />
                    ) : (
                      <CircleDashed />
                    )}{" "}
                    {tx(p.state)}
                  </span>
                  <span className="learn-play">
                    <PlayCircle />
                  </span>
                </button>
                <div className="learn-body">
                  <div className="learn-meta">
                    {c.program && (
                      <span className="chip">
                        <Folder /> {tx(c.program)}
                      </span>
                    )}
                    {!!p.minutes && (
                      <span>
                        <Clock /> {hours(p.minutes)}
                      </span>
                    )}
                  </div>
                  <h3 dir="auto">{c.title}</h3>
                  {teacher(c.teacher) && (
                    <p className="learn-teacher">
                      <UserIcon /> <span dir="auto">{teacher(c.teacher)}</span>
                    </p>
                  )}
                  <div className="learn-progress">
                    <div className="row between">
                      <small>{tx("Progress")}</small>
                      <b>{p.pct}%</b>
                    </div>
                    <div
                      className="bar"
                      role="progressbar"
                      aria-valuenow={p.pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span style={{ width: p.pct + "%" }} />
                    </div>
                    <div className="row between">
                      <small>
                        {p.finished} / {p.lessons.length} {tx("lessons")}
                      </small>
                      <small title={tx(p.last ? "Last studied" : "Enrolled on")}>
                        <Clock /> {new Date(p.last || since).toLocaleDateString("en-GB")}
                      </small>
                    </div>
                  </div>
                  <div className="learn-actions">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => study(c.id, next?.id)}
                    >
                      {tx(
                        p.state === "Completed"
                          ? "Review the course"
                          : p.state === "In progress"
                            ? "Continue learning"
                            : "Start the course",
                      )}
                    </button>
                    {rows.some(
                      (r) => r.kind === "certificate" && r.course === c.id && r.student === me.id,
                    ) && (
                      <button
                        type="button"
                        className="icon cert"
                        title={tx("Certificate")}
                        aria-label={tx("Certificate")}
                        onClick={() => goTo("Certificates")}
                      >
                        <Award />
                      </button>
                    )}
                    <a
                      className="button icon"
                      href={"/courses/" + c.id}
                      target="_blank"
                      rel="noreferrer"
                      title={tx("Course details")}
                      aria-label={tx("Course details")}
                    >
                      <Info />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="panel empty-state">
          <BookOpen />
          <p>
            {mine.length
              ? tx("No courses match this filter.")
              : tx("You are not enrolled in a course yet.")}
          </p>
          <a className="button primary" href="/library/courses" target="_blank" rel="noreferrer">
            {tx("Browse courses")}
          </a>
        </div>
      )}
      {!!suggested.length && (
        <section className="learn-suggest">
          <h3>
            <Sparkles /> {tx("Recommended for you")}
          </h3>
          <div className="learn-suggest-grid">
            {suggested.map((c) => (
              <a key={c.id} href={"/courses/" + c.id} target="_blank" rel="noreferrer">
                {c.file ? <img src={cover(c.file)} alt="" loading="lazy" /> : <BookOpen />}
                <span dir="auto">{c.title}</span>
              </a>
            ))}
          </div>
          <a className="more" href="/library/courses" target="_blank" rel="noreferrer">
            {tx("Browse courses")} →
          </a>
        </section>
      )}
    </div>
  );
}

// An embedded lesson (Canva, YouTube, Google, …): reload, full screen and
// open in a new tab, with where it comes from.
function Embedded({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [n, reload] = useState(0);
  let host = "";
  try {
    host = new URL(src).hostname;
  } catch {}
  return (
    <div className="embed-card" ref={box}>
      <header>
        <span className="ic">
          <Code2 />
        </span>
        <div>
          <b>{tx("Embedded content")}</b>
          <small>
            {tx("Served from")} <bdi>{host}</bdi>
          </small>
        </div>
        <div className="row">
          <button type="button" className="icon" title={tx("Reload")} onClick={() => reload(n + 1)}>
            <RefreshCw />
          </button>
          <button
            type="button"
            className="icon"
            title={tx("Full screen")}
            onClick={() => box.current?.querySelector("iframe")?.requestFullscreen?.()}
          >
            <Maximize2 />
          </button>
          <a className="button" href={src} target="_blank" rel="noreferrer">
            <ExternalLink /> {tx("Open in a new tab")}
          </a>
        </div>
      </header>
      <iframe
        key={n}
        src={src}
        title={title}
        allow="fullscreen; encrypted-media; autoplay"
        allowFullScreen
        sandbox="allow-scripts allow-same-origin allow-popups allow-presentation allow-forms"
      />
    </div>
  );
}

export function CoursePlayer({
  course: c,
  rows,
  me,
  lessonId,
  send,
  busy,
  open,
  back,
  goTo,
}: {
  course: Row;
  rows: Row[];
  me: User;
  lessonId?: string;
  send: Send;
  busy: boolean;
  open: (lesson: string) => void;
  back: () => void;
  goTo: (page: string) => void;
}) {
  const p = courseProgress(c, rows, me.id);
  const l: Lesson | undefined =
    p.lessons.find((x) => x.id === lessonId) ||
    p.lessons.find((x) => !p.done.has(x.id) && !x.locked) ||
    p.lessons[0];
  const at = l ? p.lessons.indexOf(l) : -1;
  const prev = at > 0 ? p.lessons[at - 1] : undefined;
  const next = at >= 0 && at < p.lessons.length - 1 ? p.lessons[at + 1] : undefined;
  const unitOf = (x: Lesson) => p.units.findIndex((u) => u.lessons.includes(x));
  const [openUnits, setOpen] = useState<Set<number>>(() => new Set([l ? unitOf(l) : 0]));
  const [panel, showPanel] = useState(true);
  useEffect(() => {
    if (l) setOpen((s) => new Set([...s, unitOf(l)]));
    document.querySelector(".study-main")?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l?.id]);
  const isDone = !!l?.id && p.done.has(l.id);
  const frame = l?.url && l.mode !== "Audio" ? embedUrl(l.url) : "";
  const quiz = l && rows.find((r) => r.kind === "quiz" && r.ref === l.id);
  const task = l && rows.find((r) => r.kind === "assignment" && r.ref === l.id);
  return (
    <div className={"study" + (panel ? "" : " no-panel")}>
      <main className="study-main">
        <div className="study-top">
          <button type="button" className="button" onClick={back}>
            {document.dir === "rtl" ? <ChevronRight /> : <ChevronLeft />} {tx("My courses")}
          </button>
          <button type="button" className="button" onClick={() => showPanel(!panel)}>
            <ClipboardList /> {tx(panel ? "Hide course content" : "Show course content")}
          </button>
        </div>
        {l ? (
          <>
            <header className="study-head">
              <h1 dir="auto">{l.title}</h1>
              <div className="study-tags">
                <span className="chip">
                  <KindIcon mode={l.mode} /> {tx(l.mode === "Text" ? "Text" : l.mode || "Text")}
                </span>
                {!!l.minutes && (
                  <span>
                    <Clock /> {l.minutes} {tx("min")}
                  </span>
                )}
                {isDone && (
                  <span className="done">
                    <CheckCircle2 /> {tx("Completed")}
                  </span>
                )}
              </div>
            </header>
            <div className="study-body">
              {l.locked ? (
                <div className="notice">
                  <Lock /> {tx("This lesson opens on")}{" "}
                  {l.opens ? new Date(l.opens).toLocaleDateString("en-GB") : ""}
                </div>
              ) : (
                <>
                  {frame && <Embedded src={frame} title={l.title} />}
                  <LessonBody l={frame ? { ...l, url: "" } : l} locked={c.noDownload} />
                  {quiz && (
                    <button type="button" className="primary" onClick={() => goTo("Quizzes")}>
                      <HelpCircle /> {tx("Go to the quiz")}
                    </button>
                  )}
                  {task && (
                    <button type="button" className="primary" onClick={() => goTo("Assignments")}>
                      <ClipboardList /> {tx("Go to the assignment")}
                    </button>
                  )}
                </>
              )}
            </div>
            <footer className="study-foot">
              <button
                type="button"
                disabled={!prev}
                onClick={() => prev?.id && open(prev.id)}
              >
                {document.dir === "rtl" ? <ChevronRight /> : <ChevronLeft />} {tx("Previous")}
              </button>
              {!l.locked && l.id && (
                <button
                  type="button"
                  className={isDone ? "done-btn" : "primary"}
                  disabled={busy}
                  onClick={async () => {
                    const ok = await send({ action: "lessonDone", id: l.id, done: !isDone });
                    if (ok && !isDone && next?.id && !next.locked) open(next.id);
                  }}
                >
                  <Check /> {tx(isDone ? "Completed · undo" : "Mark complete and continue")}
                </button>
              )}
              <button
                type="button"
                disabled={!next}
                onClick={() => next?.id && open(next.id)}
              >
                {tx("Next")} {document.dir === "rtl" ? <ChevronLeft /> : <ChevronRight />}
              </button>
            </footer>
          </>
        ) : (
          <div className="panel empty-state">
            <BookOpen />
            <p>{tx("This course has no lessons yet.")}</p>
          </div>
        )}
      </main>
      {panel && (
        <aside className="study-panel" aria-label={tx("Course content")}>
          <div className="study-course">
            <b dir="auto">{c.title}</b>
            <div className="row between">
              <small>{tx("Completed")}</small>
              <small>{p.pct}%</small>
            </div>
            <div className="bar" role="progressbar" aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: p.pct + "%" }} />
            </div>
          </div>
          {p.units.map((u, i) => {
            const doneHere = u.lessons.filter((x) => x.id && p.done.has(x.id)).length;
            const isOpen = openUnits.has(i);
            return (
              <section key={i} className={"study-unit" + (isOpen ? " open" : "")}>
                <button
                  type="button"
                  className="study-unit-head"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setOpen((s) => {
                      const n = new Set(s);
                      if (n.has(i)) n.delete(i);
                      else n.add(i);
                      return n;
                    })
                  }
                >
                  <ChevronDown />
                  <span dir="auto">
                    {String(i + 1).padStart(2, "0")} · {u.title}
                  </span>
                  <small>
                    ({doneHere}/{u.lessons.length})
                  </small>
                </button>
                {isOpen && (
                  <ol>
                    {u.lessons.map((x, j) => {
                      const here = x.id === l?.id;
                      const fin = !!x.id && p.done.has(x.id);
                      return (
                        <li key={x.id || j}>
                          <button
                            type="button"
                            className={"study-lesson" + (here ? " here" : "") + (fin ? " fin" : "")}
                            aria-current={here ? "page" : undefined}
                            onClick={() => x.id && open(x.id)}
                          >
                            <span className="ic">
                              {fin ? <Check /> : x.locked ? <Lock /> : <KindIcon mode={x.mode} />}
                            </span>
                            <span className="t" dir="auto">
                              {x.title}
                            </span>
                            {!!x.minutes && (
                              <small>
                                {x.minutes} {tx("min")}
                              </small>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            );
          })}
        </aside>
      )}
    </div>
  );
}
