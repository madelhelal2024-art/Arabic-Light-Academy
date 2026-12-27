"use client";
// Live classes: counts, a six-month chart, attendance, the meeting platform
// of each class, and recordings added after a class.
import { useState } from "react";
import {
  Video,
  PlayCircle,
  Radio,
  CalendarClock,
  CheckCircle2,
  Film,
  Users,
  UserRound,
} from "lucide-react";
import { tx } from "./i18n";
import { Figure } from "./CountUp";
import type { Row } from "../lib/domain";

type Person = { id: string; name: string; role: string };
// The meeting platform, read from the class link.
export function platformOf(url?: string) {
  if (!url) return "";
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  if (/(^|\.)zoom\.us$/.test(host)) return "Zoom";
  if (host === "meet.google.com") return "Google Meet";
  if (/(^|\.)teams\.(microsoft|live)\.com$/.test(host))
    return "Microsoft Teams";
  if (/(^|\.)webex\.com$/.test(host)) return "Webex";
  return "Other";
}
const when = (v?: string) =>
  v
    ? new Date(v).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";
const minutes = (r: Row) =>
  Math.round((Date.parse(r.end!) - Date.parse(r.start!)) / 60000);

export function LiveSessions({
  rows,
  attendance,
  users = [],
  me,
  busy,
  send,
}: {
  rows: Row[];
  attendance: Row[];
  users?: Person[];
  me: Person;
  busy: boolean;
  send: (p: any) => Promise<boolean>;
}) {
  const courses = rows.filter((r) => r.kind === "course");
  const sessions = rows
    .filter((r) => r.kind === "session" && !r.archived)
    .sort((a, b) => b.start!.localeCompare(a.start!));
  const [course, setCourse] = useState("");
  const [status, setStatus] = useState("");
  const [editing, edit] = useState("");
  const [link, setLink] = useState("");
  const now = Date.now();
  const live = (r: Row) =>
    r.status === "Scheduled" &&
    Date.parse(r.start!) <= now &&
    Date.parse(r.end!) > now;
  const list = sessions.filter(
    (r) =>
      (!course || r.course === course) &&
      (!status || (status === "Live" ? live(r) : r.status === status)),
  );
  const present = attendance.filter((a) => a.status === "Present").length;
  const rate = attendance.length
    ? Math.round((present * 100) / attendance.length)
    : 0;
  // Classes in each of the last six months.
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 5 + i);
    return d.toISOString().slice(0, 7);
  });
  const counts = months.map(
    (m) => sessions.filter((r) => r.start!.startsWith(m)).length,
  );
  const top = Math.max(1, ...counts);
  return (
    <div className="stack course-admin live-sessions">
      <section className="course-hero">
        <div>
          <small className="section-label">{tx("Live sessions")}</small>
          <h2>{tx("Live session management")}</h2>
          <p>{tx("Classes, attendance and recordings in one place.")}</p>
        </div>
      </section>
      <div className="kpi-row six">
        {(
          [
            ["Total sessions", sessions.length, Video, ""],
            ["Live now", sessions.filter(live).length, Radio, "red"],
            [
              "Next 7 days",
              sessions.filter(
                (r) =>
                  r.status === "Scheduled" &&
                  Date.parse(r.start!) > now &&
                  Date.parse(r.start!) < now + 7 * 864e5,
              ).length,
              CalendarClock,
              "amber",
            ],
            [
              "Completed",
              sessions.filter((r) => r.status === "Completed").length,
              CheckCircle2,
              "green",
            ],
            [
              "Attendance rate",
              attendance.length ? rate + "%" : "—",
              CheckCircle2,
              "teal",
            ],
            [
              "Recordings",
              sessions.filter((r) => r.recording).length,
              Film,
              "",
            ],
          ] as [string, string | number, any, string][]
        ).map(([label, value, Icon, tone]) => (
          <div className={"kpi " + tone} key={label}>
            <small>
              <Icon /> {tx(label)}
            </small>
            <b>
                <Figure>{value as any}</Figure>
              </b>
          </div>
        ))}
      </div>
      {me.role === "admin" && (
        <ByTeacher
          rows={rows}
          sessions={sessions}
          attendance={attendance}
          users={users}
        />
      )}
      <section className="panel stack">
        <h3>{tx("Sessions over the last six months")}</h3>
        <div
          className="month-bars"
          role="img"
          aria-label={tx("Sessions per month")}
        >
          {months.map((m, i) => (
            <div key={m}>
              <span style={{ height: (counts[i] * 100) / top + "%" }} />
              <b>{counts[i]}</b>
              <small>{m}</small>
            </div>
          ))}
        </div>
      </section>
      <div className="panel row toolbar-filters">
        <select
          aria-label={tx("Course")}
          value={course}
          onChange={(e) => setCourse(e.target.value)}
        >
          <option value="">{tx("All courses")}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <select
          aria-label={tx("Status")}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">{tx("All statuses")}</option>
          {["Live", "Scheduled", "Completed", "Cancelled"].map((x) => (
            <option key={x} value={x}>
              {tx(x === "Live" ? "Live now" : x)}
            </option>
          ))}
        </select>
      </div>
      <section className="panel stack">
        {!list.length ? (
          <p className="empty">{tx("No sessions match these filters.")}</p>
        ) : (
          <div className="table-scroll">
            <table className="attempts sessions-table">
              <thead>
                <tr>
                  <th>{tx("Title")}</th>
                  <th>{tx("Course")}</th>
                  <th>{tx("Platform")}</th>
                  <th>{tx("Date and time")}</th>
                  <th>{tx("Duration")}</th>
                  <th>{tx("Status")}</th>
                  <th>{tx("Recording")}</th>
                </tr>
              </thead>
              <tbody>
                {list.slice(0, 200).map((r) => (
                  <tr key={r.id}>
                    <td dir="auto">{r.title}</td>
                    <td dir="auto">
                      {courses.find((c) => c.id === r.course)?.title}
                    </td>
                    <td>{r.url ? tx(platformOf(r.url)) : "—"}</td>
                    <td>{when(r.start)}</td>
                    <td>
                      {minutes(r)} {tx("min")}
                    </td>
                    <td>
                      <span className={"tag " + (live(r) ? "Live" : r.status)}>
                        {tx(live(r) ? "Live now" : r.status)}
                      </span>
                    </td>
                    <td>
                      {editing === r.id ? (
                        <form
                          className="row"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (
                              await send({
                                action: "saveRecording",
                                id: r.id,
                                recording: link,
                              })
                            )
                              edit("");
                          }}
                        >
                          <input
                            dir="ltr"
                            type="url"
                            placeholder="https://"
                            aria-label={tx("Recording link")}
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                          />
                          <button className="primary" disabled={busy}>
                            {tx("Save")}
                          </button>
                        </form>
                      ) : r.recording ? (
                        <span className="row">
                          <a
                            href={r.recording}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <PlayCircle /> {tx("Watch")}
                          </a>
                          <button
                            className="plain"
                            onClick={() => {
                              setLink(r.recording || "");
                              edit(r.id);
                            }}
                          >
                            {tx("Change")}
                          </button>
                        </span>
                      ) : Date.parse(r.start!) <= now &&
                        r.status !== "Cancelled" ? (
                        <button
                          className="plain"
                          onClick={() => {
                            setLink("");
                            edit(r.id);
                          }}
                        >
                          {tx("Add recording")}
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// Learners and parents: the recordings of their classes.
export function Recordings({ rows }: { rows: Row[] }) {
  const courses = rows.filter((r) => r.kind === "course");
  const list = rows
    .filter((r) => r.kind === "session" && r.recording)
    .sort((a, b) => b.start!.localeCompare(a.start!));
  return (
    <div className="stack recordings">
      <section className="course-hero">
        <div>
          <small className="section-label">{tx("Live sessions")}</small>
          <h2>{tx("Recordings")}</h2>
          <p>{tx("Watch the classes you missed or want to review.")}</p>
        </div>
      </section>
      {!list.length ? (
        <div className="panel empty-state">
          <Film />
          <p>{tx("No recordings yet")}</p>
        </div>
      ) : (
        <div className="quiz-grid">
          {list.map((r) => (
            <article className="quiz-card" key={r.id}>
              <div className="quiz-title">
                <i>
                  <Film />
                </i>
                <span>
                  <b dir="auto">{r.title}</b>
                  <small dir="auto">
                    {courses.find((c) => c.id === r.course)?.title}
                  </small>
                </span>
              </div>
              <p>{when(r.start)}</p>
              <footer>
                <a
                  className="btn"
                  href={r.recording}
                  target="_blank"
                  rel="noreferrer"
                >
                  <PlayCircle /> {tx("Watch the recording")}
                </a>
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// For the administration: each teacher, then their groups with the number
// of learners and classes in each.
function ByTeacher({
  rows,
  sessions,
  attendance,
  users,
}: {
  rows: Row[];
  sessions: Row[];
  attendance: Row[];
  users: Person[];
}) {
  const now = Date.now();
  const course = (id?: string) => rows.find((r) => r.id === id);
  const teacherOf = (s: Row) => s.teacher || course(s.course)?.teacher || "";
  const groups = new Map<string, Map<string, Row[]>>();
  for (const s of sessions) {
    const t = teacherOf(s);
    if (!groups.has(t)) groups.set(t, new Map());
    const g = groups.get(t)!;
    g.set(s.course!, [...(g.get(s.course!) || []), s]);
  }
  const name = (id: string) =>
    users.find((u) => u.id === id)?.name || tx("No teacher assigned");
  const learners = (c: string) =>
    rows.filter(
      (e) => e.kind === "enrollment" && e.course === c && e.status === "Active",
    ).length;
  const teachers = [...groups.keys()].sort((a, b) =>
    name(a).localeCompare(name(b)),
  );
  if (!teachers.length) return null;
  return (
    <section className="panel stack by-teacher">
      <h3>
        <UserRound /> {tx("By teacher")}
      </h3>
      {teachers.map((t) => {
        const own = groups.get(t)!;
        const list = [...own.values()].flat();
        const ids = new Set(list.map((s) => s.id));
        const marks = attendance.filter((a) => ids.has(a.ref!));
        const present = marks.filter((a) => a.status === "Present").length;
        const done = list.filter(
          (s) => s.status === "Completed" || (s.status !== "Cancelled" && Date.parse(s.end!) <= now),
        ).length;
        // Each learner once, even when they are in several of the groups.
        const people = new Set(
          rows
            .filter(
              (e) =>
                e.kind === "enrollment" &&
                own.has(e.course!) &&
                e.status === "Active",
            )
            .map((e) => e.student),
        ).size;
        return (
          <div className="teacher-block stack" key={t || "none"}>
            <div className="row between">
              <h4 dir="auto">{name(t)}</h4>
              <div className="row">
                <span className="tag">
                  {own.size} {tx("groups")}
                </span>
                <span className="tag">
                  <Users /> {people}
                </span>
                <span className="tag">
                  {done} / {list.length} {tx("classes done")}
                </span>
                <span className="tag">
                  {tx("Attendance rate")}:{" "}
                  {marks.length
                    ? Math.round((present * 100) / marks.length) + "%"
                    : "—"}
                </span>
              </div>
            </div>
            <div className="table-scroll">
              <table className="attempts">
                <thead>
                  <tr>
                    <th>{tx("Group")}</th>
                    <th>{tx("Learners")}</th>
                    <th>{tx("Classes")}</th>
                    <th>{tx("Next class")}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...own.entries()].map(([c, ss]) => {
                    const next = ss
                      .filter(
                        (s) => s.status !== "Cancelled" && Date.parse(s.end!) > now,
                      )
                      .sort((a, b) => a.start!.localeCompare(b.start!))[0];
                    return (
                      <tr key={c}>
                        <td dir="auto">{course(c)?.title || "—"}</td>
                        <td>{learners(c)}</td>
                        <td>{ss.length}</td>
                        <td>{next ? when(next.start) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </section>
  );
}
