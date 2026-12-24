"use client";
// The visual editor's building parts: a section, rows of one to six columns,
// and elements. Each part draws with the same functions as the website
// (lib/layout.ts), and its look is edited in one panel: background, text,
// spacing, border, corners, shadow, visibility, class and animation.
import { useState, type CSSProperties } from "react";
import { Upload } from "lucide-react";
import { tx } from "./i18n";
import { api } from "./api";
import { elementHtml, lookCss, ANIMATIONS, type ElementKind, type Look, type Node } from "../lib/layout";

type Locale = "ar" | "en";
export const newId = () => "n" + crypto.randomUUID().replace(/-/g, "").slice(0, 12);
export const ROW_TYPES = ["Row1", "Row2", "Row3", "Row4", "Row5", "Row6"];
const EL_TYPE: Record<ElementKind, string> = {
  heading: "Headline",
  subheading: "SubHeadline",
  paragraph: "Paragraph",
  rich: "RichTextEl",
  list: "BulletList",
  button: "ButtonEl",
  image: "ImageEl",
  video: "VideoEl",
  divider: "Divider",
  spacer: "Spacer",
};
export const ELEMENT_TYPES = Object.values(EL_TYPE);
const KIND_OF: Record<string, ElementKind> = Object.fromEntries(Object.entries(EL_TYPE).map(([k, v]) => [v, k as ElementKind]));
export const LAYOUT_TYPES = ["Section", ...ROW_TYPES, "Column", ...ELEMENT_TYPES];

// CSS declarations as a React style object.
export function styleOf(css: string): CSSProperties {
  const out: Record<string, string> = {};
  for (const part of css.split(";")) {
    const i = part.indexOf(":");
    if (i < 1) continue;
    const key = part.slice(0, i).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    out[key] = part.slice(i + 1).trim();
  }
  return out as CSSProperties;
}

// Puck data ↔ a section's tree.
export function nodeToItem(n: Node): any {
  if (n.kind === "section")
    return { type: "Section", props: { id: n.id, span: n.span || "wide", look: n.look || {}, content: (n.children || []).map(nodeToItem) } };
  if (n.kind === "row") {
    const cols = Math.min(6, Math.max(1, n.children?.length || 1));
    return { type: "Row" + cols, props: { id: n.id, look: n.look || {}, count: cols, columns: (n.children || []).map(nodeToItem) } };
  }
  if (n.kind === "col") return { type: "Column", props: { id: n.id, look: n.look || {}, items: (n.children || []).map(nodeToItem) } };
  return { type: EL_TYPE[n.el!], props: { id: n.id, look: n.look || {}, ar: n.ar || "", en: n.en || "", href: n.href || "", src: n.src || "", alt: n.alt || "", level: n.level || 2 } };
}
export function itemToNode(item: any): Node {
  const p = item.props || {};
  const id = typeof p.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(p.id) ? p.id : newId();
  if (item.type === "Section") return { id, kind: "section", span: p.span || "wide", look: p.look || {}, children: (p.content || []).map(itemToNode) };
  if (ROW_TYPES.includes(item.type)) return { id, kind: "row", look: p.look || {}, children: (p.columns || []).map(itemToNode) };
  if (item.type === "Column") return { id, kind: "col", look: p.look || {}, children: (p.items || []).map(itemToNode) };
  const el = KIND_OF[item.type];
  const n: Node = { id, kind: "el", el, look: p.look || {} };
  if (!["divider", "spacer"].includes(el)) {
    n.ar = p.ar || "";
    n.en = p.en || "";
  }
  if (["button", "image"].includes(el) && p.href) n.href = p.href;
  if (["image", "video"].includes(el) && p.src) n.src = p.src;
  if (["image", "video"].includes(el) && p.alt) n.alt = p.alt;
  if (el === "heading") n.level = Number(p.level) || 2;
  return n;
}
const column = () => ({ type: "Column", props: { id: newId(), look: {}, items: [] } });
const row = (n: number) => ({ type: "Row" + n, props: { id: newId(), look: {}, count: n, columns: Array.from({ length: n }, column) } });

// The look panel.
function NumberBox({ label, value, onChange }: { label: string; value?: number[]; onChange: (v: number[]) => void }) {
  const v = value && value.length === 4 ? value : [0, 0, 0, 0];
  const set = (i: number, n: string) => onChange(v.map((x, k) => (k === i ? Math.max(-200, Math.min(400, Number(n) || 0)) : x)));
  return (
    <fieldset className="lk-box">
      <legend>{label}</legend>
      {(["Top", "End", "Bottom", "Start"] as const).map((side, i) => (
        <label key={side} className={"lk-" + side.toLowerCase()}>
          <span>{tx(side)}</span>
          <input type="number" value={v[i]} onChange={(e) => set(i, e.target.value)} />
        </label>
      ))}
    </fieldset>
  );
}
function Colour({ label, value, onChange }: { label: string; value?: string; onChange: (v?: string) => void }) {
  return (
    <label className="lk-colour">
      <span>{label}</span>
      <span>
        <input type="color" value={value && /^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value)} />
        <input dir="ltr" value={value || ""} placeholder="—" onChange={(e) => onChange(e.target.value.trim() || undefined)} />
        {value && (
          <button type="button" onClick={() => onChange(undefined)} aria-label={tx("Remove")}>
            ×
          </button>
        )}
      </span>
    </label>
  );
}
export function LookField({ value, onChange, kind }: { value?: Look; onChange: (v: Look) => void; kind: string }) {
  const z = value || {};
  const put = (patch: Partial<Look>) => {
    const next: any = { ...z, ...patch };
    for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === "" || (Array.isArray(next[k]) && !next[k].length)) delete next[k];
    onChange(next);
  };
  const [tab, setTab] = useState<"styles" | "anim">("styles");
  const hide = z.hide || [];
  const isEl = kind === "el";
  return (
    <div className="lk">
      <div className="lk-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "styles"} className={tab === "styles" ? "on" : ""} onClick={() => setTab("styles")}>
          {tx("Styles")}
        </button>
        <button type="button" role="tab" aria-selected={tab === "anim"} className={tab === "anim" ? "on" : ""} onClick={() => setTab("anim")}>
          {tx("Animations")}
        </button>
      </div>
      {tab === "anim" ? (
        <label className="lk-row">
          <span>{tx("Entrance animation")}</span>
          <select value={z.anim || ""} onChange={(e) => put({ anim: e.target.value || undefined })}>
            <option value="">{tx("None")}</option>
            {ANIMATIONS.map((a) => (
              <option key={a} value={a}>
                {tx({ "fade-up": "Fade up", "fade-in": "Fade in", "zoom-in": "Zoom in", "slide-start": "Slide from the start", "slide-end": "Slide from the end" }[a]!)}
              </option>
            ))}
          </select>
          <small>{tx("Plays as the part comes into view; visitors who prefer less motion do not see it.")}</small>
        </label>
      ) : (
        <>
          <details open>
            <summary>{tx("Background")}</summary>
            <Colour label={tx("Colour")} value={z.bg} onChange={(bg) => put({ bg })} />
            <Colour label={tx("Gradient to")} value={z.grad} onChange={(grad) => put({ grad })} />
            <label className="lk-row">
              <span>{tx("Background picture")}</span>
              <input dir="ltr" placeholder="/api/files/… https://…" value={z.bgImage || ""} onChange={(e) => put({ bgImage: e.target.value.trim() || undefined })} />
            </label>
          </details>
          <details open={isEl}>
            <summary>{tx("Text")}</summary>
            <Colour label={tx("Text colour")} value={z.color} onChange={(color) => put({ color })} />
            <label className="lk-row">
              <span>{tx("Alignment")}</span>
              <select value={z.align || ""} onChange={(e) => put({ align: e.target.value || undefined })}>
                <option value="">{tx("Design default")}</option>
                <option value="start">{tx("Start")}</option>
                <option value="center">{tx("Centre")}</option>
                <option value="end">{tx("End")}</option>
                <option value="justify">{tx("Justified")}</option>
              </select>
            </label>
            <div className="lk-two">
              <label className="lk-row">
                <span>{tx("Size (px)")}</span>
                <input type="number" min={8} max={120} value={z.size ?? ""} onChange={(e) => put({ size: e.target.value ? Number(e.target.value) : undefined })} />
              </label>
              <label className="lk-row">
                <span>{tx("Weight")}</span>
                <select value={z.weight || ""} onChange={(e) => put({ weight: e.target.value || undefined })}>
                  <option value="">—</option>
                  <option value="400">{tx("Normal")}</option>
                  <option value="600">{tx("Semi-bold")}</option>
                  <option value="700">{tx("Bold")}</option>
                  <option value="800">{tx("Extra bold")}</option>
                </select>
              </label>
            </div>
            {isEl && (
              <label className="lk-row">
                <span>{tx("Width (%)")}</span>
                <input type="number" min={5} max={100} value={z.width ?? ""} onChange={(e) => put({ width: e.target.value ? Number(e.target.value) : undefined })} />
              </label>
            )}
          </details>
          <details>
            <summary>{tx("Margin & padding")}</summary>
            <NumberBox label={tx("Margin (px)")} value={z.m} onChange={(m) => put({ m })} />
            <NumberBox label={tx("Padding (px)")} value={z.p} onChange={(p) => put({ p })} />
          </details>
          <details>
            <summary>{tx("Border, corners and shadow")}</summary>
            <div className="lk-two">
              <label className="lk-row">
                <span>{tx("Border style")}</span>
                <select value={z.borderStyle || ""} onChange={(e) => put({ borderStyle: e.target.value || undefined })}>
                  <option value="">{tx("None")}</option>
                  <option value="solid">{tx("Solid")}</option>
                  <option value="dashed">{tx("Dashed")}</option>
                  <option value="dotted">{tx("Dotted")}</option>
                </select>
              </label>
              <label className="lk-row">
                <span>{tx("Border width")}</span>
                <input type="number" min={0} max={20} value={z.borderWidth ?? ""} onChange={(e) => put({ borderWidth: e.target.value ? Number(e.target.value) : undefined })} />
              </label>
            </div>
            <Colour label={tx("Border colour")} value={z.borderColor} onChange={(borderColor) => put({ borderColor })} />
            <div className="lk-two">
              <label className="lk-row">
                <span>{tx("Corner radius")}</span>
                <input type="number" min={0} max={200} value={z.radius ?? ""} onChange={(e) => put({ radius: e.target.value ? Number(e.target.value) : undefined })} />
              </label>
              <label className="lk-row">
                <span>{tx("Shadow")}</span>
                <select value={z.shadow || ""} onChange={(e) => put({ shadow: e.target.value || undefined })}>
                  <option value="">{tx("None")}</option>
                  <option value="soft">{tx("Soft")}</option>
                  <option value="raised">{tx("Raised")}</option>
                </select>
              </label>
            </div>
          </details>
          <details>
            <summary>{tx("Visibility")}</summary>
            <div className="lk-devices">
              {(["desktop", "tablet", "mobile"] as const).map((d) => (
                <label key={d} className={hide.includes(d) ? "" : "on"}>
                  <input type="checkbox" checked={!hide.includes(d)} onChange={(e) => put({ hide: e.target.checked ? hide.filter((x) => x !== d) : [...hide, d] })} />
                  {tx({ desktop: "Computers", tablet: "Tablets", mobile: "Phones" }[d])}
                </label>
              ))}
            </div>
            <label className="lk-row">
              <span>{tx("Custom class")}</span>
              <input dir="ltr" value={z.cls || ""} onChange={(e) => put({ cls: e.target.value || undefined })} />
            </label>
          </details>
        </>
      )}
    </div>
  );
}

function PictureInput({ value, onChange, accept }: { value: string; onChange: (v: string) => void; accept: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="pk-picture">
      {value && accept.startsWith("image") ? <img src={value} alt="" /> : null}
      <input dir="ltr" value={value || ""} placeholder="https://… /api/files/…" onChange={(e) => onChange(e.target.value.trim())} />
      <label className="pk-upload">
        <Upload /> {busy ? tx("Uploading…") : tx("Upload a file")}
        <input
          type="file"
          hidden
          accept={accept}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            setErr("");
            try {
              const form = new FormData();
              form.append("file", f);
              const { fileId } = await api(form);
              onChange("/api/files/" + fileId);
            } catch (x: any) {
              setErr(tx(x.message));
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {err && <small role="alert">{err}</small>}
    </div>
  );
}

// The parts as Puck components, for the language being edited.
export function layoutComponents(lang: Locale, uiAr: boolean) {
  const rtl = lang === "ar";
  const lookField = (kind: string) => ({
    type: "custom",
    label: uiAr ? "الشكل" : "Look",
    render: ({ value, onChange }: any) => <LookField value={value} onChange={onChange} kind={kind} />,
  });
  const name = (ar: string, en: string) => (uiAr ? ar : en);
  const out: Record<string, any> = {
    Section: {
      label: name("قسم", "Section"),
      fields: {
        span: {
          type: "select",
          label: name("العرض", "Width"),
          options: [
            { label: name("كامل العرض", "Full width"), value: "full" },
            { label: name("عريض", "Wide"), value: "wide" },
            { label: name("متوسط", "Medium"), value: "medium" },
            { label: name("صغير", "Small"), value: "small" },
          ],
        },
        content: { type: "slot", allow: ROW_TYPES },
        look: lookField("section"),
      },
      defaultProps: { span: "wide", look: { p: [48, 0, 48, 0] }, content: [] },
      resolveData: (data: any, { trigger }: any) =>
        trigger === "insert" && !data.props.content?.length ? { ...data, props: { ...data.props, content: [row(1)] } } : data,
      render: ({ id, span, look, content: Content }: any) => (
        <section className="lx-sec" data-lx={id} style={styleOf(lookCss(look, rtl))}>
          <div className={"lx-in lx-" + (span || "wide")}>
            <Content minEmptyHeight={70} />
          </div>
        </section>
      ),
    },
    Column: {
      label: name("عمود", "Column"),
      fields: { items: { type: "slot", allow: ELEMENT_TYPES }, look: lookField("col") },
      defaultProps: { look: {}, items: [] },
      render: ({ id, look, items: Items }: any) => <Items className="lx-col" data-lx={id} style={styleOf(lookCss(look, rtl))} minEmptyHeight={60} />,
    },
  };
  for (let n = 1; n <= 6; n++)
    out["Row" + n] = {
      label: n === 1 ? name("صف · عمود واحد", "Row · 1 column") : name("صف · " + n + " أعمدة", "Row · " + n + " columns"),
      fields: { columns: { type: "slot", allow: ["Column"] }, look: lookField("row") },
      defaultProps: { look: {}, count: n, columns: [] },
      resolveData: (data: any, { trigger }: any) => {
        const columns = trigger === "insert" && !data.props.columns?.length ? Array.from({ length: n }, column) : data.props.columns;
        return { ...data, props: { ...data.props, columns, count: Math.min(6, Math.max(1, columns?.length || n)) } };
      },
      render: ({ id, look, count, columns: Columns }: any) => (
        <Columns className={"lx-row lx-c" + (count || n)} data-lx={id} style={styleOf(lookCss(look, rtl))} minEmptyHeight={60} />
      ),
    };
  const textField = (label: string, long = false) => ({ type: long ? "textarea" : "text", label });
  const el = (kind: ElementKind, label: string, fields: Record<string, any>, defaults: Record<string, any>) => {
    out[EL_TYPE[kind]] = {
      label,
      fields: { ...fields, look: lookField("el") },
      defaultProps: { look: {}, ar: "", en: "", href: "", src: "", alt: "", level: 2, ...defaults },
      render: ({ id, puck, ...p }: any) => {
        const node = itemToNode({ type: EL_TYPE[kind], props: { id, ...p } });
        return <div className={"lx-el lx-" + kind} data-lx={id} style={styleOf(lookCss(p.look, rtl))} dangerouslySetInnerHTML={{ __html: elementHtml(node, lang) }} />;
      },
    };
  };
  const words = lang === "ar" ? (uiAr ? "النص (عربي)" : "Text (Arabic)") : uiAr ? "النص (إنجليزي)" : "Text (English)";
  el("heading", name("عنوان", "Headline"), {
    [lang]: textField(words),
    level: { type: "select", label: name("المستوى", "Level"), options: [1, 2, 3].map((v) => ({ label: "H" + v, value: v })) },
  }, { ar: "عنوان جديد", en: "New headline", level: 2 });
  el("subheading", name("عنوان فرعي", "Sub-headline"), { [lang]: textField(words) }, { ar: "عنوان فرعي", en: "Sub-headline" });
  el("paragraph", name("فقرة", "Paragraph"), { [lang]: textField(words, true) }, { ar: "اكتب الفقرة هنا.", en: "Write the paragraph here." });
  el("rich", name("نص منسّق", "Rich text"), { [lang]: textField(name("النص المنسّق (HTML بسيط)", "Rich text (simple HTML)"), true) }, { ar: "<p><strong>نص</strong> منسّق</p>", en: "<p><strong>Rich</strong> text</p>" });
  el("list", name("قائمة نقطية", "Bullet list"), { [lang]: textField(name("عنصر في كل سطر", "One item per line"), true) }, { ar: "النقطة الأولى\nالنقطة الثانية", en: "First point\nSecond point" });
  el("button", name("زر", "Button"), { [lang]: textField(words), href: { type: "text", label: name("الرابط", "Link") } }, { ar: "ابدأ الآن", en: "Get started", href: "/placement" });
  el("image", name("صورة", "Image"), {
    src: { type: "custom", label: name("الصورة", "Picture"), render: ({ value, onChange }: any) => <PictureInput value={value} onChange={onChange} accept="image/jpeg,image/png,image/webp" /> },
    alt: { type: "text", label: name("وصف الصورة", "Picture description") },
    href: { type: "text", label: name("رابط عند الضغط", "Link on click") },
  }, { src: "/v18/1.webp" });
  el("video", name("فيديو", "Video"), {
    src: { type: "text", label: name("رابط يوتيوب أو فيميو أو ملف مرفوع", "YouTube or Vimeo link, or an uploaded file") },
    alt: { type: "text", label: name("عنوان الفيديو", "Video title") },
  }, {});
  el("divider", name("فاصل", "Divider"), {}, {});
  el("spacer", name("مسافة", "Spacer"), {}, { look: { p: [16, 0, 16, 0] } });
  return out;
}
