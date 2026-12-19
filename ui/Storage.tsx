"use client";
// File storage: everything uploaded to the academy, in folders by who
// uploaded it, and inside each person's folder by level. The administration
// has two menu entries, its own files and the teachers' files (one folder
// per teacher); a teacher has their own files only.
import { useRef, useState } from "react";
import {
  Folder,
  FolderOpen,
  FileText,
  Image as ImageIcon,
  Music,
  Film,
  FileSpreadsheet,
  Presentation,
  Code2,
  Upload,
  Trash2,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FolderInput,
} from "lucide-react";
import { tx, activeLocale } from "./i18n";
import { api } from "./api";
import type { Row } from "../lib/domain";

type Person = { id: string; name: string; role: string };
// Uploads that pass through the website are limited by the hosting; the
// administration's larger files go straight to storage.
const SMALL = 4000000;
const BIG = 50000000;

const kindOf = (mode = "") =>
  mode.startsWith("image/")
    ? "Image"
    : mode.startsWith("audio/")
      ? "Audio"
      : mode.startsWith("video/")
        ? "Video"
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
  Video: Film,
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
const byName = (a: string, b: string) =>
  a.localeCompare(b, activeLocale(), { numeric: true });

export function FileStorage({
  root,
  rows,
  users,
  me,
  busy,
  send,
}: {
  // "admin": the administration's files; "teachers": a folder per teacher;
  // "mine": a teacher's own files.
  root: "admin" | "teachers" | "mine";
  rows: Row[];
  users: Person[];
  me: Person;
  busy: boolean;
  send: (p?: any) => Promise<boolean>;
}) {
  const admin = me.role === "admin";
  const Sep = activeLocale().startsWith("ar") ? ChevronLeft : ChevronRight;
  const files = rows
    .filter((r) => r.kind === "file")
    .sort((a, b) => b.created.localeCompare(a.created));
  const roleOf = (id: string) => users.find((u) => u.id === id)?.role;
  const nameOf = (id: string) => users.find((u) => u.id === id)?.name || "—";
  // Inside the root: a teacher (teachers' files only), then a level.
  const [teacher, openTeacher] = useState("");
  const [level, openLevel] = useState("");
  const [folderName, setFolderName] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const teachers = users
    .filter((u) => u.role === "teacher")
    .sort((a, b) => byName(a.name, b.name));
  // The files of the person whose folder is open.
  const owned =
    root === "admin"
      ? files.filter((f) => roleOf(f.author) === "admin")
      : root === "mine"
        ? files.filter((f) => f.author === me.id)
        : teacher
          ? files.filter((f) => f.author === teacher)
          : [];
  const levels = [
    ...new Set(owned.map((f) => f.level).filter(Boolean) as string[]),
  ].sort(byName);
  // Level names already used anywhere, offered when uploading.
  const known = [
    ...new Set(files.map((f) => f.level).filter(Boolean) as string[]),
  ].sort(byName);
  const here = owned.filter((f) => (f.level || "") === level);
  const canUpload = root === "admin" || root === "mine";
  const inFolder = root !== "teachers" || !!teacher;

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    const target = (folderName || level).trim();
    setError("");
    try {
      for (const [i, f] of Array.from(list).entries()) {
        setProgress(
          tx("Uploading…") + (list.length > 1 ? ` ${i + 1}/${list.length}` : ""),
        );
        if (f.size > (admin ? BIG : SMALL))
          throw new Error(
            admin ? "Files must be under 50 MB" : "Files must be under 4 MB",
          );
        if (admin && f.size > SMALL) {
          // Straight to storage; the record is removed if the upload fails.
          const d = await api({
            action: "bigUpload",
            name: f.name,
            size: f.size,
            level: target,
          });
          const put = await fetch(d.uploadUrl, {
            method: "PUT",
            headers: {
              "content-type": f.type || "application/octet-stream",
              "x-upsert": "false",
            },
            body: f,
          }).catch(() => null);
          if (!put?.ok) {
            await api({ action: "discardFile", id: d.fileId }).catch(() => {});
            throw new Error("The upload did not finish. Please try again.");
          }
        } else {
          const form = new FormData();
          form.append("file", f);
          if (target) form.append("level", target);
          await api(form);
        }
      }
      if (target) openLevel(target);
      setFolderName("");
    } catch (e: any) {
      setError(tx(e.message));
    } finally {
      setProgress("");
      if (input.current) input.current.value = "";
      await send();
    }
  }
  const folderCard = (
    key: string,
    label: string,
    count: number,
    open: () => void,
  ) => (
    <button type="button" className="storage-folder" key={key} onClick={open}>
      <Folder />
      <b dir="auto">{label}</b>
      <small>
        {count} {tx("files")}
      </small>
    </button>
  );
  // The path at the top: root › teacher › level.
  const crumbs: [string, () => void][] = [
    [
      tx(
        root === "admin"
          ? "Administration files"
          : root === "teachers"
            ? "Teachers' files"
            : "My files",
      ),
      () => {
        openTeacher("");
        openLevel("");
      },
    ],
  ];
  if (teacher) crumbs.push([nameOf(teacher), () => openLevel("")]);
  if (level) crumbs.push([level, () => {}]);
  return (
    <div className="stack storage">
      <section className="panel stack storage-bar">
        <div
          className="row storage-crumbs"
          role="group"
          aria-label={tx("Folders")}
        >
          {crumbs.map(([label, go], i) => (
            <span key={i} className="row">
              {i > 0 && <Sep className="crumb-sep" />}
              <button
                type="button"
                className="plain"
                disabled={i === crumbs.length - 1}
                onClick={go}
              >
                {i === crumbs.length - 1 ? <FolderOpen /> : null}{" "}
                <span dir="auto">{label}</span>
              </button>
            </span>
          ))}
        </div>
        {canUpload && (
          <div className="row storage-upload">
            <label className="stack">
              <small>{tx("Level folder")}</small>
              <input
                list="storage-levels"
                value={folderName}
                placeholder={level || tx("e.g. Level One")}
                onChange={(e) => setFolderName(e.target.value)}
              />
              <datalist id="storage-levels">
                {known.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
            </label>
            <input
              ref={input}
              type="file"
              multiple
              hidden
              aria-label={tx("Upload files")}
              accept=".pdf,.png,.jpg,.jpeg,.webp,.html,.htm,.mp3,.wav,.m4a,.mp4,.docx,.xlsx,.pptx"
              onChange={(e) => upload(e.target.files)}
            />
            <button
              type="button"
              className="primary"
              disabled={busy || !!progress}
              onClick={() => input.current?.click()}
            >
              <Upload /> {progress || tx("Upload files")}
            </button>
          </div>
        )}
      </section>
      {canUpload && (
        <small className="muted-note">
          {admin
            ? tx(
                "PDF, pictures, audio, MP4 video, HTML, Word, Excel and PowerPoint, up to 50 MB each.",
              )
            : tx(
                "PDF, pictures, audio, HTML, Word, Excel and PowerPoint, up to 4 MB each.",
              )}{" "}
          {tx(
            "Write a level name to put the files in its folder; leave it empty for the top of the folder.",
          )}
        </small>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {root === "teachers" &&
        !teacher &&
        (teachers.length ? (
          <div className="storage-grid">
            {teachers.map((t) =>
              folderCard(
                t.id,
                t.name,
                files.filter((f) => f.author === t.id).length,
                () => {
                  openTeacher(t.id);
                  openLevel("");
                },
              ),
            )}
          </div>
        ) : (
          <p className="empty">{tx("No teachers yet")}</p>
        ))}
      {inFolder && !level && !!levels.length && (
        <div className="storage-grid">
          {levels.map((l) =>
            folderCard(
              "level:" + l,
              l,
              owned.filter((f) => f.level === l).length,
              () => openLevel(l),
            ),
          )}
        </div>
      )}
      {inFolder && (
        <section className="panel stack">
          {!here.length ? (
            <p className="empty">
              {level || !levels.length
                ? tx("This folder is empty")
                : tx("No files outside the level folders")}
            </p>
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
                  {here.map((f) => {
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
                            className="plain"
                            disabled={busy}
                            aria-label={
                              tx("Move to a level folder") + " · " + f.title
                            }
                            title={tx("Move to a level folder")}
                            onClick={() => {
                              const to = prompt(
                                tx(
                                  "Level folder (leave empty for the top of the folder)",
                                ),
                                f.level || "",
                              );
                              if (to !== null)
                                send({
                                  action: "fileFolder",
                                  id: f.id,
                                  level: to.trim(),
                                });
                            }}
                          >
                            <FolderInput />
                          </button>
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
