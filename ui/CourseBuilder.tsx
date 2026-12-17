"use client";
import { useState } from "react";
import { api } from "./api";
import { useT, tx } from "./i18n";
import { ArrowDown, ArrowUp, Plus, Copy, BookOpen, Trash2 } from "lucide-react";
import { lessonModes, programs, type Row, type User } from "../lib/domain";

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
export default function CourseBuilder({
  course: c,
  rows,
  users,
  busy,
  send,
  cancel,
}: {
  course: Row | null;
  rows: Row[];
  users: Omit<User, "epoch">[];
  busy: boolean;
  send: (p: any) => Promise<void>;
  cancel: () => void;
}) {
  const [units, set] = useState(() => organize(c, rows));
  const quizzes = rows.filter(
    (q) => c && q.kind === "quiz" && q.course === c.id && q.ref,
  );
  const [enabled, enable] = useState(() =>
    quizzes.filter((q) => q.status === "Published").map((q) => q.id),
  );
  const [preview, toggle] = useState(false);
  const [student, enroll] = useState("");
  const [title, name] = useState(c?.title || "");
  const [picked, pick] = useState<string[]>([]);
  const [uploading, load] = useState("");
  const [problem, fail] = useState("");
  const t = useT();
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
  const localDate = (v?: string) => {
    if (!v) return "";
    const d = new Date(v);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };
  function change(i: number, patch: Partial<Unit>) {
    set(units.map((u, k) => (k === i ? { ...u, ...patch } : u)));
  }
  const total = units.flatMap((u) => u.lessons);
  return (
    <form
      className="panel stack course-builder"
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        const status = (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
          "value",
        );
        if (!status) return;
        send({
          ...data,
          action: "buildCourse",
          id: c?.id,
          updated: c?.updated,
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
          student: status === "Published" ? student : "",
        });
      }}
    >
      <div className="row between">
        <h2>
          <BookOpen /> {tx("Course Builder")}
        </h2>
        <button type="button" onClick={cancel}>
          {tx("Back to courses")}
        </button>
      </div>
      <div className="columns">
        <label>
          {tx("Course title")}
          <input
            name="title"
            dir="auto"
            maxLength={160}
            value={title}
            required
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <label>
          {tx("Arabic title")}
          <input
            name="titleAr"
            dir="rtl"
            defaultValue={c?.titleAr}
            maxLength={160}
          />
        </label>
        <label>
          {tx("Program")}
          <select name="program" defaultValue={c?.program}>
            {programs.map((p) => (
              <option key={p} value={p}>
                {tx(p)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tx("Level")}
          <input
            name="level"
            defaultValue={c?.level}
            dir="auto"
            maxLength={90}
          />
        </label>
        <label>
          {tx("Instructor")}
          <select required name="teacher" defaultValue={c?.teacher || ""}>
            <option value="">{tx("Select instructor")}</option>
            {active
              .filter((u) => u.role === "teacher")
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {tx("Delivery")}
          <select name="mode" defaultValue={c?.mode}>
            {["Live", "Self-paced", "Hybrid"].map((x) => (
              <option key={x} value={x}>
                {tx(x)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tx("Description")}
          <textarea
            name="body"
            dir="auto"
            defaultValue={c?.body}
            maxLength={8000}
          />
        </label>
        <label>
          {tx("Course language")}
          <input
            name="language"
            maxLength={80}
            dir="auto"
            defaultValue={c?.language}
          />
        </label>
        <label>
          {tx("Prerequisites")}
          <textarea
            name="requirements"
            maxLength={2000}
            dir="auto"
            defaultValue={c?.requirements}
          />
        </label>
        <label>
          {tx("Learning objectives")}
          <textarea
            name="goals"
            dir="auto"
            defaultValue={c?.goals}
            maxLength={1500}
          />
        </label>
      </div>
      <div className="row between">
        <h2>{tx("Curriculum")}</h2>
        <span className="tag">
          {units.length} {tx("units ·")} {total.length} {tx("lessons ·")}{" "}
          {quizzes.length} {tx("quizzes ·")}{" "}
          {total.filter((l) => l.status === "Draft").length} {tx("hidden ·")}{" "}
          {total.reduce((n, l) => n + (l.minutes || 0), 0)} {tx("min")}
        </span>
      </div>
      {units.map((u, i) => {
        const lessons = u.lessons;
        const write = (lessons: Lesson[]) => change(i, { lessons });
        return (
          <details key={i} className="box" open={units.length <= 3 || !u.title}>
            <summary dir="auto">
              {i + 1}. {u.title || tx("New unit")} · {lessons.length}{" "}
              {tx("lessons")}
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
              {!lessons.length && (
                <button
                  type="button"
                  className="icon"
                  title={tx("Remove empty unit")}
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
                <div className="box" key={j}>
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
                          accept="image/jpeg,image/webp,image/png,application/pdf"
                          onChange={async (e) => {
                            const chosen = e.target.files?.[0];
                            if (!chosen) return;
                            const form = new FormData();
                            form.append("file", chosen);
                            load(i + "-" + j);
                            fail("");
                            try {
                              edit({ file: (await api(form)).fileId });
                            } catch (x: any) {
                              fail(tx(x.message));
                            } finally {
                              load("");
                            }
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
                </div>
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
          <h3 dir="auto">{title}</h3>
          <ReadUnits
            units={units.map((u) => ({
              ...u,
              lessons: u.lessons.filter((l) => l.status === "Published"),
            }))}
          />
        </section>
      )}
      {c && (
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
          {c.status === "Published" && (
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
      {problem && <p role="alert">{problem}</p>}
      <label>
        {tx("Enroll on publication")}
        <select value={student} onChange={(e) => enroll(e.target.value)}>
          <option value="">{tx("No additional enrollment")}</option>
          {active
            .filter(
              (u) =>
                u.role === "student" &&
                !rows.some(
                  (r) =>
                    r.kind === "enrollment" &&
                    r.course === c?.id &&
                    r.student === u.id &&
                    r.status === "Active",
                ),
            )
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
        </select>
      </label>
      <div className="row">
        <button className="primary" disabled={busy} value="Published">
          {c?.status === "Published"
            ? tx("Save changes")
            : tx("Publish course")}
        </button>
        <button
          disabled={busy || !!student}
          value="Draft"
          onClick={(e) => {
            if (
              c?.status === "Published" &&
              !confirm("Hide this course from all learners and instructors?")
            )
              e.preventDefault();
          }}
        >
          {c?.status === "Published" ? tx("Unpublish") : tx("Save draft")}
        </button>
      </div>
    </form>
  );
}
