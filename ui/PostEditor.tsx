"use client";
// The blog article editor: one place for each language (title, summary,
// category, picture, the article itself and its questions), written with the
// rich text editor. The article text is kept as one "rich" block per post;
// older posts made of sections are turned into it the first time their text
// is edited.
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Eye,
  ExternalLink,
  ImagePlus,
  LayoutTemplate,
  Plus,
  Save,
  Send,
  Trash2,
  CircleCheck,
  CircleX,
} from "lucide-react";
import RichText, { textOf, words } from "./RichText";
import { Modal } from "./LessonStudio";
import { tx } from "./i18n";
import { api } from "./api";
import { formatArticle } from "../lib/rich";
import { esc, render, type Block, type Locale, type Page } from "../lib/site";

const bodyTypes = ["article", "text", "rich"];
const names: Record<Locale, string> = { ar: "العربية", en: "English" };

// One section's HTML in a language.
function sectionHtml(b: Block, l: Locale) {
  const head = String(b[l]?.[0] ?? "").trim();
  const body = String(b[l]?.[1] ?? "");
  return (
    (head ? "<h2>" + esc(head) + "</h2>" : "") +
    (b.type === "rich" ? body : formatArticle(body, (p) => p, esc))
  );
}
export function postBody(p: Page, l: Locale) {
  return p.blocks
    .filter((b) => bodyTypes.includes(b.type))
    .map((b) => sectionHtml(b, l))
    .join("");
}
// The page with its article text replaced by one block holding both languages.
export function withBody(p: Page, body: Record<Locale, string>): Page {
  const first = p.blocks.findIndex((b) => bodyTypes.includes(b.type));
  const rich: Block = {
    key: "body",
    type: "rich",
    en: ["", body.en],
    ar: ["", body.ar],
    images: [],
    alts: [],
    links: [],
    style: {},
  };
  const rest = p.blocks.filter((b) => !bodyTypes.includes(b.type));
  const at =
    first < 0
      ? 0
      : p.blocks.slice(0, first).filter((b) => !bodyTypes.includes(b.type))
          .length;
  return { ...p, blocks: [...rest.slice(0, at), rich, ...rest.slice(at)] };
}

type Props = {
  page: Page;
  layout: Page;
  busy: boolean;
  message: string;
  published: boolean;
  edit: (p: Page) => void;
  save: (action: "draft" | "publication") => void;
  back: () => void;
  classic: () => void;
};

export default function PostEditor({
  page: p,
  layout,
  busy,
  message,
  published,
  edit,
  save,
  back,
  classic,
}: Props) {
  const [lang, setLang] = useState<Locale>("ar");
  const [preview, show] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState("");
  const ar = lang === "ar";
  const body = useMemo(
    () => ({ en: postBody(p, "en"), ar: postBody(p, "ar") }),
    [p],
  );
  const faq = p.blocks.filter((b) => b.type === "faq");
  const put = (patch: Partial<Page>) => edit({ ...p, ...patch });
  const setFaq = (list: Block[]) =>
    edit({
      ...p,
      blocks: [...p.blocks.filter((b) => b.type !== "faq"), ...list],
    });
  const title = ar ? p.arTitle : p.title;
  const description = ar ? p.arDescription : p.description;
  const category = (ar ? p.arCategory : p.category) || "";
  const picture = ar ? p.arShare || "" : p.share;

  // Checks that make an article ready for readers and search (per language).
  const check = (l: Locale) => {
    const html = body[l];
    const text = textOf(html);
    const t = l === "ar" ? p.arTitle : p.title;
    const d = l === "ar" ? p.arDescription : p.description;
    return [
      ["A title", !!t.trim(), ""],
      [
        "Title under 60 characters",
        t.length > 0 && t.length <= 60,
        String(t.length),
      ],
      [
        "Summary of 70 to 155 characters",
        d.length >= 70 && d.length <= 155,
        String(d.length),
      ],
      ["A picture", !!(l === "ar" ? p.arShare || p.share : p.share), ""],
      ["At least 600 words", words(text) >= 600, String(words(text))],
      [
        "At least two headings",
        (html.match(/<h[23][\s>]/gi) || []).length >= 2,
        String((html.match(/<h[23][\s>]/gi) || []).length),
      ],
      ["A link to an academy page", /href="\/(?!\/)/.test(html), ""],
    ] as [string, boolean, string][];
  };
  const checks = check(lang);
  const ready = (l: Locale) => check(l).every(([, ok]) => ok);
  const written = (l: Locale) => words(textOf(body[l])) > 0;

  async function upload(file: File) {
    setUploading(true);
    setProblem("");
    try {
      const form = new FormData();
      form.append("file", file);
      const { fileId } = await api(form);
      put(
        ar
          ? { arShare: "/api/files/" + fileId }
          : { share: "/api/files/" + fileId },
      );
    } catch (e: any) {
      setProblem(tx(e.message));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="post-editor stack">
      <div className="post-top row between">
        <div className="row">
          <button type="button" onClick={back}>
            <ArrowLeft /> {tx("Articles")}
          </button>
          <span className={"tag " + (published ? "Published" : "Draft")}>
            {tx(published ? "Published" : "Draft")}
          </span>
        </div>
        <div className="row">
          <button type="button" onClick={() => show(true)}>
            <Eye /> {tx("Preview")}
          </button>
          {published && (
            <a
              className="button"
              href={(ar ? "/ar/" : "/") + p.slug}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink /> {tx("View on the site")}
            </a>
          )}
          <button type="button" disabled={busy} onClick={() => save("draft")}>
            <Save /> {tx("Save draft")}
          </button>
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => save("publication")}
          >
            <Send /> {tx("Publish")}
          </button>
        </div>
      </div>
      {message && <p role="status">{message}</p>}

      <div className="row lang-tabs" role="tablist" aria-label={tx("Language")}>
        {(["ar", "en"] as Locale[]).map((l) => (
          <button
            key={l}
            type="button"
            role="tab"
            aria-selected={lang === l}
            className={"chip" + (lang === l ? " on" : "")}
            onClick={() => setLang(l)}
          >
            {names[l]}{" "}
            <small
              className={
                "tag " + (ready(l) ? "Published" : written(l) ? "Draft" : "")
              }
            >
              {tx(
                ready(l) ? "Ready" : written(l) ? "In progress" : "Not written",
              )}
            </small>
          </button>
        ))}
      </div>

      <div className="post-grid" dir={ar ? "rtl" : "ltr"}>
        <section className="panel stack post-main" key={lang}>
          <label>
            {tx("Article title")} ({names[lang]})
            <input
              className="post-title"
              dir={ar ? "rtl" : "ltr"}
              maxLength={120}
              value={title}
              onChange={(e) =>
                put(
                  ar ? { arTitle: e.target.value } : { title: e.target.value },
                )
              }
            />
          </label>
          <label>
            {tx("Summary for search results and the blog list")}
            <textarea
              dir={ar ? "rtl" : "ltr"}
              rows={2}
              maxLength={400}
              value={description}
              onChange={(e) =>
                put(
                  ar
                    ? { arDescription: e.target.value }
                    : { description: e.target.value },
                )
              }
            />
            <small>{description.length} / 155</small>
          </label>
          <div
            className={"post-body " + (ar ? "rtl" : "ltr")}
            dir={ar ? "rtl" : "ltr"}
          >
            <RichText
              label={tx("The article") + " (" + names[lang] + ")"}
              rows={22}
              value={body[lang]}
              onChange={(html) => edit(withBody(p, { ...body, [lang]: html }))}
            />
          </div>
          <div className="stack">
            <h3>
              {tx("Frequently asked questions")} ({names[lang]})
            </h3>
            {faq.map((q, i) => (
              <div className="box stack" key={q.key}>
                <div className="row">
                  <input
                    dir={ar ? "rtl" : "ltr"}
                    aria-label={tx("Question")}
                    placeholder={tx("Question")}
                    value={q[lang][0] || ""}
                    onChange={(e) =>
                      setFaq(
                        faq.map((x, k) =>
                          k === i
                            ? {
                                ...x,
                                [lang]: [e.target.value, x[lang][1] || ""],
                              }
                            : x,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="icon"
                    title={tx("Remove")}
                    onClick={() => setFaq(faq.filter((_, k) => k !== i))}
                  >
                    <Trash2 />
                  </button>
                </div>
                <textarea
                  dir={ar ? "rtl" : "ltr"}
                  rows={2}
                  aria-label={tx("Answer")}
                  placeholder={tx("Answer")}
                  value={q[lang][1] || ""}
                  onChange={(e) =>
                    setFaq(
                      faq.map((x, k) =>
                        k === i
                          ? { ...x, [lang]: [x[lang][0] || "", e.target.value] }
                          : x,
                      ),
                    )
                  }
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setFaq([
                  ...faq,
                  {
                    key: "q" + Date.now().toString(36),
                    type: "faq",
                    en: ["", ""],
                    ar: ["", ""],
                    images: [],
                    alts: [],
                    links: [],
                    style: {},
                  },
                ])
              }
            >
              <Plus /> {tx("Add a question")}
            </button>
          </div>
        </section>

        <aside className="stack post-side">
          <section className="panel stack">
            <h3>
              {tx("Picture")} ({names[lang]})
            </h3>
            {picture ? (
              <img className="post-picture" src={picture} alt="" />
            ) : (
              <p className="empty">
                {ar && p.share
                  ? tx("Uses the English picture until you add one.")
                  : tx("No picture yet")}
              </p>
            )}
            <label className="button">
              <ImagePlus />{" "}
              {uploading ? tx("Uploading…") : tx("Choose a picture")}
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={tx("Choose a picture")}
                onChange={(e) =>
                  e.target.files?.[0] && upload(e.target.files[0])
                }
              />
            </label>
            {picture && (
              <button
                type="button"
                onClick={() => put(ar ? { arShare: "" } : { share: "" })}
              >
                <Trash2 /> {tx("Remove the picture")}
              </button>
            )}
            {problem && <small role="alert">{problem}</small>}
          </section>
          <section className="panel stack">
            <label>
              {tx("Category")} ({names[lang]})
              <input
                dir={ar ? "rtl" : "ltr"}
                maxLength={60}
                value={category}
                onChange={(e) =>
                  put(
                    ar
                      ? { arCategory: e.target.value }
                      : { category: e.target.value },
                  )
                }
              />
            </label>
            <label>
              {tx("Author")}
              <input
                maxLength={90}
                value={p.byline || ""}
                onChange={(e) => put({ byline: e.target.value })}
              />
            </label>
            <small dir="ltr">
              {tx("Address")}: /{p.slug} · /ar/{p.slug}
            </small>
          </section>
          <section className="panel stack readiness">
            <h3>
              {tx("Article checks")} ({names[lang]})
            </h3>
            <ul>
              {checks.map(([label, ok, note]) => (
                <li key={label} className={ok ? "ok" : ""}>
                  {ok ? <CircleCheck /> : <CircleX />} <span>{tx(label)}</span>{" "}
                  {note && <small>{note}</small>}
                </li>
              ))}
            </ul>
            <small>
              {tx(
                "A language left empty is not shown: readers of that language are sent to the other one.",
              )}
            </small>
          </section>
          <button type="button" className="plain" onClick={classic}>
            <LayoutTemplate /> {tx("Open in the page designer")}
          </button>
        </aside>
      </div>

      {preview && (
        <Modal
          title={tx("Preview") + " · " + names[lang]}
          onClose={() => show(false)}
        >
          <iframe
            className="post-preview"
            title={tx("Preview")}
            sandbox=""
            srcDoc={render(p, layout, lang, false, false)}
          />
        </Modal>
      )}
    </div>
  );
}
