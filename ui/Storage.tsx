"use client";
// File storage: everything uploaded to the academy, in folders by who
// uploaded it. The administration sees its own folder and a folder for
// teachers with one folder per teacher; a teacher sees their own folder.
import { useRef, useState } from "react";
import {
  Folder,
  FolderOpen,
  FileText,
  Image as ImageIcon,
  Music,
  FileSpreadsheet,
  Presentation,
  Code2,
  Upload,
  Trash2,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { tx, activeLocale } from "./i18n";
import type { Row } from "../lib/domain";

type Person = { id: string; name: string; role: string };

const kindOf = (mode = "") =>
  mode.startsWith("image/")
    ? "Image"
    : mode.startsWith("audio/")
      ? "Audio"
      : mode === "application/pdf"
        ? "PDF"
        : mode === "text/html"
          ? "HTML"
          : mode.includes("spreadsheet")
            ? "Excel"
            : mode.includes("presentation")
              ? "PowerPoint"
              : mode.includes("word")
                ? "Word"
                : "File";
const icons: Record<string, any> = {
  Image: ImageIcon,
  Audio: Music,
  PDF: FileText,
  HTML: Code2,
  Excel: FileSpreadsheet,
  PowerPoint: Presentation,
  Word: FileText,
  File: FileText,
};
const sizeOf = (n?: number) =>
  !n
    ? "—"
    : n < 1024 * 1024
      ? Math.max(1, Math.round(n / 1024)) + " KB"
      : (n / 1024 / 1024).toFixed(1) + " MB";
const dateOf = (v: string) =>
  new Date(v).toLocaleDateString(activeLocale(), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function FileStorage({
  rows,
  users,
  me,
  busy,
  send,
}: {
  rows: Row[];
  users: Person[];
  me: Person;
  busy: boolean;
  send: (p: any) => Promise<boolean>;
}) {
  const admin = me.role === "admin";
  // The path reads in the page's direction.
  const Sep = activeLocale().startsWith("ar") ? ChevronLeft : ChevronRight;
  const files = rows
    .filter((r) => r.kind === "file")
    .sort((a, b) => b.created.localeCompare(a.created));
  const roleOf = (id: string) => users.find((u) => u.id === id)?.role;
  const nameOf = (id: string) => users.find((u) => u.id === id)?.name || "—";
  // Where we are: "" (top), "admin", "teachers", or a teacher's id.
  const [at, go] = useState(admin ? "" : me.id);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const adminFiles = files.filter((f) => roleOf(f.author) === "admin");
  const teachers = users
    .filter((u) => u.role === "teacher")
    .sort((a, b) => a.name.localeCompare(b.name));
  const ofTeacher = (id: string) => files.filter((f) => f.author === id);
  const own = at === "admin" || at === me.id;

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setError("");
    setUploading(true);
    try {
      for (const f of Array.from(list)) {
        const form = new FormData();
        form.append("file", f);
        if (!(await send(form))) break;
      }
    } catch (e: any) {
      setError(tx(e.message));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }
  const folder = (
    key: string,
    label: string,
    count: number,
    note?: string,
  ) => (
    <button
      type="button"
      className="storage-folder"
      key={key}
      onClick={() => go(key)}
    >
      <Folder />
      <b dir="auto">{label}</b>
      <small>
        {count} {tx("files")}
        {note ? " · " + note : ""}
      </small>
    </button>
  );
  const crumbs: [string, string][] = admin
    ? [["", tx("File storage")]]
    : [[me.id, tx("My files")]];
  if (admin && at === "admin") crumbs.push(["admin", tx("Administration")]);
  if (admin && at && at !== "admin") crumbs.push(["teachers", tx("Teachers")]);
  if (admin && at && !["admin", "teachers"].includes(at))
    crumbs.push([at, nameOf(at)]);
  const list =
    at === "admin" ? adminFiles : at && at !== "teachers" ? ofTeacher(at) : [];
  return (
    <div className="stack storage">
      <section className="panel row between storage-bar">
        <div className="row storage-crumbs" role="group" aria-label={tx("Folders")}>
          {crumbs.map(([k, label], i) => (
            <span key={k + i} className="row">
              {i > 0 && <Sep className="crumb-sep" />}
              <button
                type="button"
                className="plain"
                disabled={i === crumbs.length - 1}
                onClick={() => go(k)}
              >
                {i === crumbs.length - 1 ? <FolderOpen /> : null}{" "}
                <span dir="auto">{label}</span>
              </button>
            </span>
          ))}
        </div>
        {(own || (admin && at === "")) && (
          <>
            <input
              ref={input}
              type="file"
              multiple
              hidden
              aria-label={tx("Upload files")}
              accept=".pdf,.png,.jpg,.jpeg,.webp,.html,.htm,.mp3,.wav,.m4a,.docx,.xlsx,.pptx"
              onChange={(e) => upload(e.target.files)}
            />
            <button
              type="button"
              className="primary"
              disabled={busy || uploading}
              onClick={() => {
                if (admin && at === "") go("admin");
                input.current?.click();
              }}
            >
              <Upload /> {uploading ? tx("Uploading…") : tx("Upload files")}
            </button>
          </>
        )}
      </section>
      <small className="muted-note">
        {tx(
          "PDF, pictures, audio, HTML, Word, Excel and PowerPoint, up to 4 MB each.",
        )}
      </small>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {admin && at === "" && (
        <div className="storage-grid">
          {folder("admin", tx("Administration"), adminFiles.length)}
          {folder(
            "teachers",
            tx("Teachers"),
            files.filter((f) => roleOf(f.author) === "teacher").length,
            teachers.length + " " + tx("teachers"),
          )}
        </div>
      )}
      {admin && at === "teachers" &&
        (teachers.length ? (
          <div className="storage-grid">
            {teachers.map((t) => folder(t.id, t.name, ofTeacher(t.id).length))}
          </div>
        ) : (
          <p className="empty">{tx("No teachers yet")}</p>
        ))}
      {at && at !== "teachers" && (
        <section className="panel stack">
          {!list.length ? (
            <p className="empty">{tx("This folder is empty")}</p>
          ) : (
            <div className="table-scroll">
              <table className="attempts storage-table">
                <thead>
                  <tr>
                    <th>{tx("Name")}</th>
                    <th>{tx("Type")}</th>
                    <th>{tx("Size")}</th>
                    <th>{tx("Uploaded")}</th>
                    <th>{tx("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((f) => {
                    const k = kindOf(f.mode);
                    const Icon = icons[k];
                    return (
                      <tr key={f.id}>
                        <td dir="auto">
                          <Icon /> {f.title}
                        </td>
                        <td>{tx(k)}</td>
                        <td dir="ltr">{sizeOf(f.size)}</td>
                        <td>{dateOf(f.created)}</td>
                        <td className="row">
                          <a
                            className="button"
                            href={"/api/files/" + f.id}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {tx("Open")} <ArrowUpRight />
                          </a>
                          <button
                            type="button"
                            className="plain danger"
                            disabled={busy}
                            aria-label={tx("Delete") + " · " + f.title}
                            onClick={() => {
                              if (confirm(tx("Delete this file?")))
                                send({ action: "discardFile", id: f.id });
                            }}
                          >
                            <Trash2 />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
