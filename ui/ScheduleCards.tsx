"use client";
// The class schedule by course: a card per course with its teacher, its
// next class and whether its meeting link is set. Opening a card lists its
// upcoming classes; staff set one meeting link for all of them.
import { useState } from "react";
import { CalendarClock, Link2, AlertTriangle, CheckCircle2, ChevronDown, ExternalLink, Save } from "lucide-react";
import type { Row } from "../lib/domain";
import { activeLocale, tx } from "./i18n";

type Person = { id: string; name: string; role: string };

export default function ScheduleCards({
  rows,
  users,
  staff,
  busy,
  send,
  open,
}: {
  rows: Row[];
  users: Person[];
  staff: boolean;
  busy: boolean;
  send: (p: any) => Promise<boolean>;
  open: (r: Row) => void;
}) {
  const [opened, setOpened] = useState("");
  const [links, setLinks] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState("");
  const locale = activeLocale().startsWith("ar") ? "ar-EG" : "en-GB";
  const now = Date.now();
  const when = (iso: string) => new Date(iso).toLocaleString(locale, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const name = (id?: string) => users.find((u) => u.id === id)?.name || tx("No teacher assigned");
  const sessions = rows.filter((r) => r.kind === "session" && !r.archived && r.start);
  const courses = [...new Set(sessions.map((s) => s.course!))]
    .map((id) => {
      const c = rows.find((r) => r.id === id);
      const all = sessions.filter((s) => s.course === id);
      const upcoming = all.filter((s) => s.status !== "Cancelled" && Date.parse(s.end || s.start!) > now).sort((a, b) => a.start!.localeCompare(b.start!));
      return { id, c, all, upcoming, teacher: all[0]?.teacher || c?.teacher, linked: upcoming.length > 0 && upcoming.every((s) => !!s.url) };
    })
    .filter((x) => x.c)
    .sort((a, b) => (a.upcoming[0]?.start || "9").localeCompare(b.upcoming[0]?.start || "9"));
  if (!courses.length) return null;
  return (
    <section className="sc-cards">
      {courses.map((x) => {
        const on = opened === x.id;
        const next = x.upcoming[0];
        return (
          <article key={x.id} className={"panel sc-card" + (on ? " on" : "")}>
            <button type="button" className="sc-head" aria-expanded={on} onClick={() => setOpened(on ? "" : x.id)}>
              <span className="sc-ic">
                <CalendarClock />
              </span>
              <span className="sc-title">
                <b dir="auto">{x.c!.title}</b>
                <small>
                  {name(x.teacher)} · {x.upcoming.length} {tx("upcoming classes")}
                </small>
              </span>
              <span className="sc-next">
                <small>{tx("Next class")}</small>
                <b>{next ? when(next.start!) : "—"}</b>
              </span>
              <span className={"sc-link " + (x.linked ? "ok" : "missing")}>
                {x.linked ? <CheckCircle2 /> : <AlertTriangle />} {tx(x.linked ? "Link set" : "No link yet")}
              </span>
              <ChevronDown className="sc-chev" />
            </button>
            {on && (
              <div className="sc-body">
                {staff && (
                  <form
                    className="row sc-linkform"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSaved("");
                      if (await send({ action: "meetingLink", course: x.id, url: links[x.id] ?? next?.url ?? "" })) setSaved(x.id);
                    }}
                  >
                    <label>
                      <Link2 /> {tx("Meeting link for all upcoming classes")}
                      <input dir="ltr" type="url" required placeholder="https://zoom.us/j/…" value={links[x.id] ?? next?.url ?? ""} onChange={(e) => setLinks({ ...links, [x.id]: e.target.value.trim() })} />
                    </label>
                    <button className="primary" disabled={busy || !x.upcoming.length}>
                      <Save /> {tx("Save for all classes")}
                    </button>
                    {saved === x.id && <span role="status" className="muted">{tx("Saved")}</span>}
                  </form>
                )}
                <ul className="sc-list">
                  {x.upcoming.slice(0, 12).map((s) => (
                    <li key={s.id}>
                      <button type="button" onClick={() => open(s)}>
                        <b>{when(s.start!)}</b>
                        <span dir="auto">{s.title}</span>
                        {s.url ? <ExternalLink className="ok" aria-label={tx("Link set")} /> : <AlertTriangle className="missing" aria-label={tx("No link yet")} />}
                      </button>
                    </li>
                  ))}
                  {!x.upcoming.length && <li className="empty">{tx("No upcoming classes")}</li>}
                  {x.upcoming.length > 12 && <li className="muted">+{x.upcoming.length - 12}</li>}
                </ul>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
