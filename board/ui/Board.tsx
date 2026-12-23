"use client";
// The lesson board: a teacher opens it in a class and shares the screen.
// Three surfaces share one set of tools: a mushaf page, a letter card and
// blank pages. Each surface keeps its own drawing, marks and history.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import type { InkTool, Stroke } from "./Ink";
import { LETTERS, forms, madd, tanween, vowels, type Cell } from "../letters";
import "../board.css";

const Ink = dynamic(() => import("./Ink"), { ssr: false });

type Lang = "ar" | "en";
type Mode = "quran" | "letters" | "blank";
type Tool = "point" | "highlight" | "hide" | "pen" | "marker" | "text" | "eraser";
type Background = "plain" | "lines" | "grid";
// Typed text is HTML over the page (not drawn on the canvas), so Arabic
// letters join and their vowel marks stay in place at every zoom.
type Note = { id: string; x: number; y: number; text: string; color: string; size: number };
type Surface = {
  strokes: Stroke[];
  marks: Record<string, "hl" | "hide">;
  notes?: Note[];
  bg?: Background;
};
const TEXT_SIZES: Record<number, number> = { 3: 24, 5: 34, 9: 50 };
type Verse = { s: number; a: number; t: string };
type Sura = { n: number; ayas: number; name: string; tname: string; page: number };

const WIDTH = 820;
const COLORS = ["#1f2937", "#c0392b", "#1d6fd1", "#15803d", "#b45309"];
const SIZES = [3, 5, 9];
const STORE = "ala-board-v1";

const words: Record<string, [string, string]> = {
  quran: ["المصحف", "Mushaf"],
  letters: ["الحروف", "Letters"],
  blank: ["سبورة", "Board"],
  point: ["تحديد", "Select"],
  highlight: ["تمييز كلمة", "Highlight word"],
  hide: ["إخفاء للتسميع", "Hide to recite"],
  pen: ["قلم", "Pen"],
  marker: ["قلم تحديد", "Highlighter"],
  text: ["كتابة", "Text"],
  textHint: ["اكتب هنا…", "Type here…"],
  download: ["تحميل كصورة", "Download as image"],
  downloading: ["جارٍ التحميل…", "Preparing…"],
  downloadFailed: ["تعذّر تجهيز الصورة. أعد المحاولة.", "The image could not be made. Try again."],
  eraser: ["ممحاة", "Eraser"],
  undo: ["تراجع", "Undo"],
  redo: ["إعادة", "Redo"],
  clear: ["مسح الرسم", "Clear drawing"],
  zoomIn: ["تكبير", "Zoom in"],
  zoomOut: ["تصغير", "Zoom out"],
  present: ["وضع العرض", "Present"],
  leave: ["إنهاء العرض", "Exit presenting"],
  surah: ["السورة", "Surah"],
  ayah: ["الآية", "Ayah"],
  go: ["اذهب", "Go"],
  page: ["صفحة", "Page"],
  prev: ["الصفحة السابقة", "Previous page"],
  next: ["الصفحة التالية", "Next page"],
  hidePage: ["إخفاء الصفحة", "Hide page"],
  showAll: ["إظهار الكل", "Show all"],
  clearMarks: ["إزالة التمييز", "Clear highlights"],
  forms: ["أشكال الحرف", "Letter forms"],
  vowels: ["الحركات", "Short vowels"],
  tanween: ["التنوين", "Tanween"],
  madd: ["المدود", "Long vowels"],
  plain: ["بيضاء", "Plain"],
  lines: ["أسطر", "Lines"],
  grid: ["شبكة", "Grid"],
  addPage: ["صفحة جديدة", "New page"],
  back: ["لوحة التحكم", "Dashboard"],
  source: ["نص القرآن من مشروع تنزيل، دون تعديل", "Quran text from the Tanzil Project, unmodified"],
  loading: ["جارٍ تحميل الصفحة…", "Loading the page…"],
  failed: ["تعذّر تحميل الصفحة. تحقق من الاتصال ثم أعد المحاولة.", "The page could not load. Check the connection and try again."],
  retry: ["إعادة المحاولة", "Try again"],
  saved: ["محفوظ على هذا الجهاز", "Saved on this device"],
  noVowel: ["الألف لا تحمل حركة؛ هي حرف مد.", "Alif carries no vowel: it is a long-vowel letter."],
  color: ["اللون", "Colour"],
  panel: ["السور والصفحات", "Surahs and pages"],
  size: ["السُّمك", "Thickness"],
};

// Arabic-Indic digits for verse markers and page numbers.
const digits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
// Tokens that are only marks (pause marks, rub el hizb, sajdah) are not words.
const isWord = (t: string) => /[\u0621-\u064A\u0671-\u06D3]/.test(t);

export default function Board({
  lang: startLang,
  user,
  embedded = false,
}: {
  lang: Lang;
  user: string;
  // Inside the dashboard: it fills the page area and follows the
  // dashboard's language; present mode still takes the whole screen.
  embedded?: boolean;
}) {
  const [lang, setLang] = useState<Lang>(startLang);
  useEffect(() => {
    if (embedded) setLang(startLang);
  }, [embedded, startLang]);
  const t = (k: keyof typeof words) => words[k][lang === "ar" ? 0 : 1];
  const [mode, setMode] = useState<Mode>("quran");
  const [tool, setTool] = useState<Tool>("point");
  const [color, setColor] = useState(COLORS[1]);
  const [size, setSize] = useState(SIZES[1]);
  const [zoom, setZoom] = useState(1);
  const [presenting, setPresenting] = useState(false);
  // Where each surface is.
  const [page, setPage] = useState(1);
  const [letter, setLetter] = useState(1);
  const [blank, setBlank] = useState(1);
  const [blankCount, setBlankCount] = useState(1);
  // Mushaf data.
  const [suras, setSuras] = useState<Sura[]>([]);
  const [starts, setStarts] = useState<[number, number][]>([]);
  const [verses, setVerses] = useState<Verse[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [ayah, setAyah] = useState("");
  const [height, setHeight] = useState(1100);
  const [editing, setEditing] = useState<Note | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const sheetBox = useRef<HTMLDivElement>(null);
  // Drawings and marks of every surface, with their undo history.
  const [surfaces, setSurfaces] = useState<Record<string, Surface>>({});
  const history = useRef<Record<string, { past: Surface[]; future: Surface[] }>>({});
  const [, tick] = useState(0);
  const sheet = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const key = mode === "quran" ? "q" + page : mode === "letters" ? "l" + letter : "b" + blank;
  const current: Surface = surfaces[key] || { strokes: [], marks: {} };
  const storeKey = STORE + ":" + user;
  // Start the font and the surah list early (deduplicated by React).
  preload("/board/fonts/amiri-quran.woff2", { as: "font", type: "font/woff2", crossOrigin: "" });
  preload("/board/quran/index.json", { as: "fetch", crossOrigin: "" });

  // Restore the last lesson from this device.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storeKey) || "null");
      if (saved) {
        setSurfaces(saved.surfaces || {});
        if (saved.mode) setMode(saved.mode);
        if (saved.page) setPage(saved.page);
        if (saved.letter) setLetter(saved.letter);
        if (saved.blankCount) setBlankCount(saved.blankCount);
      }
    } catch {}
  }, [storeKey]);
  // Save as the teacher works (a dropped connection loses nothing here).
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(
          storeKey,
          JSON.stringify({ surfaces, mode, page, letter, blankCount }),
        );
      } catch {}
    }, 500);
    return () => clearTimeout(id);
  }, [surfaces, mode, page, letter, blankCount, storeKey]);

  useEffect(() => {
    fetch("/board/quran/index.json")
      .then((r) => r.json())
      .then((d) => {
        setSuras(d.suras);
        setStarts(d.pages);
      })
      .catch(() => setFailed(true));
  }, []);
  const loadPage = useCallback((n: number) => {
    setVerses(null);
    setFailed(false);
    // The page is drawn once its text and the mushaf font are both here, so
    // the words never reflow from a fallback font (no layout shift).
    Promise.all([
      fetch("/board/quran/" + String(n).padStart(3, "0") + ".json").then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      }),
      document.fonts?.load('36px "Board Quran"').catch(() => null),
    ])
      .then(([d]) => setVerses(d.verses))
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    if (mode === "quran") loadPage(page);
  }, [mode, page, loadPage]);

  // Fit the page to the screen width; the teacher can zoom from there.
  const fit = useCallback(() => {
    const w = stage.current?.clientWidth || WIDTH;
    setZoom(Math.min(1.25, Math.max(0.4, (w - 24) / WIDTH)));
  }, []);
  // The board's own width (inside the dashboard it is not the screen's):
  // below 1000px the side panel becomes a drawer, below 700px the tools
  // sit in one scrolling row.
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);
  const narrow = width < 1000,
    compact = width < 700;
  const [side, setSide] = useState(true);
  // Measured before the first paint, so the layout does not jump.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => setSide(!narrow), [narrow]);
  // Fit the page whenever the space for it changes (first fit before paint).
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, presenting]);
  const closeOnNarrow = () => narrow && setSide(false);
  // The drawing layer covers the whole page, however long it is.
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(Math.max(1100, el.scrollHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  const change = (next: (s: Surface) => Surface) => {
    setSurfaces((all) => {
      const before = all[key] || { strokes: [], marks: {} };
      const h = (history.current[key] ||= { past: [], future: [] });
      h.past.push(before);
      if (h.past.length > 100) h.past.shift();
      h.future = [];
      return { ...all, [key]: next(before) };
    });
    tick((n) => n + 1);
  };
  const step = (dir: "undo" | "redo") => {
    const h = history.current[key];
    if (!h) return;
    const from = dir === "undo" ? h.past : h.future;
    const to = dir === "undo" ? h.future : h.past;
    const target = from.pop();
    if (!target) return;
    setSurfaces((all) => {
      to.push(all[key] || { strokes: [], marks: {} });
      return { ...all, [key]: target };
    });
    tick((n) => n + 1);
  };
  const h = history.current[key];

  // Keyboard: Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z, arrows for mushaf pages.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,select,textarea")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        step(e.shiftKey ? "redo" : "undo");
      } else if (mode === "quran" && e.key === "ArrowLeft") setPage((p) => Math.min(604, p + 1));
      else if (mode === "quran" && e.key === "ArrowRight") setPage((p) => Math.max(1, p - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Download the page as a picture: the browser draws the same page that is
  // on screen (text, marks, writing and drawing), at twice its size.
  const download = async () => {
    const el = sheetBox.current;
    if (!el || saving) return;
    setSaving(true);
    setNotice("");
    try {
      const { toBlob } = await import("html-to-image");
      const opts = {
        width: WIDTH,
        height,
        pixelRatio: 2,
        cacheBust: false,
        style: { transform: "none", boxShadow: "none", borderRadius: "0" },
        filter: (n: HTMLElement) => !n.classList?.contains("bd-catch"),
      };
      // Safari can miss fonts on the first pass; the second is complete.
      await toBlob(el, opts);
      const blob = await toBlob(el, opts);
      if (!blob) throw new Error("empty");
      const url = URL.createObjectURL(blob);
      // Latin file names: some browsers drop names in Arabic letters.
      const name =
        mode === "quran"
          ? "mushaf-page-" + String(page).padStart(3, "0")
          : mode === "letters"
            ? "letter-" + LETTERS[letter - 1].en.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "")
            : "board-" + blank;
      const a = document.createElement("a");
      a.href = url;
      a.download = name + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      setNotice(t("downloadFailed"));
    } finally {
      setSaving(false);
    }
  };
  const pageOf = (s: number, a: number) => {
    let p = 1;
    starts.forEach(([ss, aa], i) => {
      if (ss < s || (ss === s && aa <= a)) p = i + 1;
    });
    return p;
  };
  const goTo = (s: number, a: number) => {
    setMode("quran");
    setPage(pageOf(s, a));
    setFlash(s + ":" + a);
    setTimeout(() => setFlash(null), 2600);
  };
  const sura = suras.find((x) => x.n === (verses?.[0]?.s || 1));
  const [pickSura, setPickSura] = useState(1);

  const markWord = (k: string) => {
    if (tool !== "highlight" && tool !== "hide") return;
    const kind = tool === "highlight" ? "hl" : "hide";
    change((s) => {
      const marks = { ...s.marks };
      if (marks[k] === kind) delete marks[k];
      else marks[k] = kind;
      return { ...s, marks };
    });
  };
  const markVerse = (v: Verse, keys: string[]) => {
    if (tool !== "highlight" && tool !== "hide") return;
    const kind = tool === "highlight" ? "hl" : "hide";
    const all = keys.every((k) => current.marks[k] === kind);
    change((s) => {
      const marks = { ...s.marks };
      for (const k of keys) {
        if (all) delete marks[k];
        else marks[k] = kind;
      }
      return { ...s, marks };
    });
  };

  // One verse as tappable words. The basmala at the head of a surah's first
  // verse is drawn on its own line, as in the printed mushaf.
  const pageWords = useMemo(() => {
    if (!verses) return [];
    return verses.map((v) => {
      const tokens = v.t.split(" ");
      const head = v.a === 1 && v.s !== 1 && v.s !== 9 ? tokens.slice(0, 4) : [];
      const body = tokens.slice(head.length);
      let w = 0;
      const items: { tok: string; k: string }[] = [];
      for (const tok of body) {
        // A pause mark is a combining mark set after a space: it stays in the
        // same run of text as its word (word, space, mark, as in the source)
        // so the font can raise it over the word's end.
        if (/^\p{M}/u.test(tok) && items.length) items[items.length - 1].tok += " " + tok;
        else items.push(isWord(tok) ? { tok, k: v.s + ":" + v.a + ":" + ++w } : { tok, k: "" });
      }
      return { v, head, items };
    });
  }, [verses]);

  // With the highlight or hide tool, words and verse numbers are buttons:
  // reachable with Tab, pressed with Enter or Space.
  const marking = tool === "highlight" || tool === "hide";
  const pressable = (run: () => void, pressed?: boolean) =>
    marking
      ? {
          role: "button",
          tabIndex: 0,
          "aria-pressed": pressed,
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              run();
            }
          },
        }
      : {};
  const Area = embedded ? "section" : "main";
  // Typing on the page: a new note where the teacher taps, or an existing one.
  const commitNote = (value: string) => {
    const note = editing;
    setEditing(null);
    if (!note) return;
    const text = value.replace(/\s+$/, "");
    const exists = (current.notes || []).some((x) => x.id === note.id);
    if (!exists && !text) return;
    if (exists && text === note.text) return;
    change((s) => {
      const notes = (s.notes || []).filter((x) => x.id !== note.id);
      return { ...s, notes: text ? [...notes, { ...note, text }] : notes };
    });
  };
  const ink: InkTool = tool === "pen" || tool === "marker" || tool === "eraser" ? tool : null;
  const cell = (c: Cell, big = false) => (
    <div className={"bd-cell" + (big ? " big" : "")} key={c.text}>
      <span className="bd-glyph">{c.text}</span>
      <small>{lang === "ar" ? c.label : c.en}</small>
    </div>
  );
  const L = LETTERS[letter - 1];
  const bg = current.bg || "plain";

  const present = async () => {
    const on = !presenting;
    setPresenting(on);
    try {
      if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      if (!on && document.fullscreenElement) await document.exitFullscreen?.();
    } catch {}
  };

  const toolButton = (k: Tool, icon: string, show = true) =>
    show && (
      <button
        key={k}
        type="button"
        className={"bd-tool" + (tool === k ? " on" : "")}
        aria-pressed={tool === k}
        title={t(k)}
        aria-label={t(k)}
        onClick={() => setTool(k)}
      >
        <span aria-hidden="true">{icon}</span>
        <em>{t(k)}</em>
      </button>
    );

  return (
    <div
      ref={root}
      className={
        "bd" +
        (embedded ? " embedded" : "") +
        (presenting ? " presenting" : "") +
        (narrow ? " narrow" : "") +
        (compact ? " compact" : "")
      }
      dir={lang === "ar" ? "rtl" : "ltr"}
      lang={lang}
    >
      <header className="bd-bar">
        {!presenting && narrow && (
          <button
            type="button"
            className={"bd-tool bd-panel" + (side ? " on" : "")}
            aria-expanded={side}
            aria-controls="bd-side"
            aria-label={t("panel")}
            title={t("panel")}
            onClick={() => setSide(!side)}
          >
            <span aria-hidden="true">☰</span>
          </button>
        )}
        {!presenting && !embedded && (
          <a className="bd-back" href="/lms" title={t("back")}>
            ‹ {t("back")}
          </a>
        )}
        <nav className="bd-modes" aria-label={t("blank")}>
          {(["quran", "letters", "blank"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={mode === m ? "on" : ""}
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                if (m !== "quran" && (tool === "highlight" || tool === "hide")) setTool("point");
              }}
            >
              {t(m)}
            </button>
          ))}
        </nav>
        <div className="bd-tools" role="toolbar">
          {toolButton("point", "☝")}
          {toolButton("highlight", "▮", mode === "quran")}
          {toolButton("hide", "▭", mode === "quran")}
          {toolButton("pen", "✎")}
          {toolButton("marker", "▬")}
          {toolButton("text", "T")}
          {toolButton("eraser", "⌫")}
          <span className="bd-sep" />
          {(tool === "pen" || tool === "marker" || tool === "text") && (
            <>
              <span className="bd-swatches" role="radiogroup" aria-label={t("color")}>
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={color === c}
                    aria-label={c}
                    className={"bd-swatch" + (color === c ? " on" : "")}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                  />
                ))}
              </span>
              <span className="bd-sizes" role="radiogroup" aria-label={t("size")}>
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={size === s}
                    aria-label={t("size") + " " + s}
                    className={"bd-size" + (size === s ? " on" : "")}
                    onClick={() => setSize(s)}
                  >
                    <i style={{ width: s + 4, height: s + 4 }} />
                  </button>
                ))}
              </span>
            </>
          )}
          <button type="button" className="bd-tool" disabled={!h?.past.length} onClick={() => step("undo")} title={t("undo")} aria-label={t("undo")}>
            <span aria-hidden="true">↶</span>
          </button>
          <button type="button" className="bd-tool" disabled={!h?.future.length} onClick={() => step("redo")} title={t("redo")} aria-label={t("redo")}>
            <span aria-hidden="true">↷</span>
          </button>
          <button
            type="button"
            className="bd-tool"
            disabled={!current.strokes.length && !current.notes?.length}
            onClick={() => change((s) => ({ ...s, strokes: [], notes: [] }))}
            title={t("clear")}
            aria-label={t("clear")}
          >
            <span aria-hidden="true">🗑</span>
          </button>
          <span className="bd-sep" />
          <button type="button" className="bd-tool" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))} title={t("zoomOut")} aria-label={t("zoomOut")}>
            <span aria-hidden="true">−</span>
          </button>
          <output className="bd-zoom" onClick={fit}>{Math.round(zoom * 100)}%</output>
          <button type="button" className="bd-tool" onClick={() => setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)))} title={t("zoomIn")} aria-label={t("zoomIn")}>
            <span aria-hidden="true">+</span>
          </button>
          <span className="bd-sep" />
          <button
            type="button"
            className="bd-tool"
            onClick={download}
            disabled={saving || (mode === "quran" && !verses)}
            title={saving ? t("downloading") : t("download")}
            aria-label={saving ? t("downloading") : t("download")}
            aria-busy={saving}
          >
            <span aria-hidden="true">⤓</span>
          </button>
        </div>
        <div className="bd-end">
          {!presenting && !embedded && (
            <button type="button" className="bd-lang" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
              {lang === "ar" ? "EN" : "ع"}
            </button>
          )}
          <button
            type="button"
            className="bd-present"
            onClick={present}
            aria-label={presenting ? t("leave") : t("present")}
            title={presenting ? t("leave") : t("present")}
          >
            {compact ? <span aria-hidden="true">{presenting ? "✕" : "⛶"}</span> : presenting ? t("leave") : t("present")}
          </button>
        </div>
      </header>

      <div className="bd-body">
        {!presenting && side && narrow && (
          <div className="bd-scrim" onClick={() => setSide(false)} aria-hidden="true" />
        )}
        {!presenting && side && (
          <aside className="bd-side" id="bd-side">
            {mode === "quran" && (
              <>
                <label>
                  {t("surah")}
                  <select
                    value={pickSura}
                    onChange={(e) => {
                      const n = +e.target.value;
                      setPickSura(n);
                      setAyah("");
                      goTo(n, 1);
                      closeOnNarrow();
                    }}
                  >
                    {suras.map((s) => (
                      <option key={s.n} value={s.n}>
                        {s.n}. {lang === "ar" ? s.name : s.tname}
                      </option>
                    ))}
                  </select>
                </label>
                <form
                  className="bd-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const s = suras.find((x) => x.n === pickSura);
                    const a = Math.min(Math.max(1, +ayah || 1), s?.ayas || 1);
                    goTo(pickSura, a);
                    closeOnNarrow();
                  }}
                >
                  <label>
                    {t("ayah")}
                    <input inputMode="numeric" value={ayah} onChange={(e) => setAyah(e.target.value.replace(/\D/g, ""))} placeholder="1" />
                  </label>
                  <button type="submit">{t("go")}</button>
                </form>
                <label>
                  {t("page")}
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={page}
                    onChange={(e) => setPage(Math.min(604, Math.max(1, +e.target.value || 1)))}
                  />
                </label>
                <div className="bd-row">
                  <button type="button" onClick={() => change((s) => {
                    const marks = { ...s.marks };
                    for (const p of pageWords) for (const i of p.items) if (i.k) marks[i.k] = "hide";
                    return { ...s, marks };
                  })}>
                    {t("hidePage")}
                  </button>
                  <button type="button" disabled={!Object.keys(current.marks).length} onClick={() => change((s) => ({ ...s, marks: {} }))}>
                    {t("showAll")}
                  </button>
                </div>
              </>
            )}
            {mode === "letters" && (
              <div className="bd-letters" role="listbox" aria-label={t("letters")}>
                {LETTERS.map((l, i) => (
                  <button
                    key={l.ch}
                    type="button"
                    role="option"
                    aria-selected={letter === i + 1}
                    className={letter === i + 1 ? "on" : ""}
                    onClick={() => {
                      setLetter(i + 1);
                      closeOnNarrow();
                    }}
                    title={lang === "ar" ? l.name : l.en}
                  >
                    {l.ch}
                  </button>
                ))}
              </div>
            )}
            {mode === "blank" && (
              <>
                <div className="bd-row" role="radiogroup">
                  {(["plain", "lines", "grid"] as Background[]).map((b) => (
                    <button key={b} type="button" role="radio" aria-checked={bg === b} className={bg === b ? "on" : ""}
                      onClick={() => setSurfaces((all) => ({ ...all, [key]: { ...current, bg: b } }))}>
                      {t(b)}
                    </button>
                  ))}
                </div>
                <div className="bd-pages">
                  {Array.from({ length: blankCount }, (_, i) => (
                    <button key={i} type="button" className={blank === i + 1 ? "on" : ""} onClick={() => setBlank(i + 1)}>
                      {lang === "ar" ? digits(i + 1) : i + 1}
                    </button>
                  ))}
                  <button type="button" onClick={() => { setBlankCount((n) => n + 1); setBlank(blankCount + 1); }}>
                    + {t("addPage")}
                  </button>
                </div>
              </>
            )}
            <p className="bd-note">✓ {t("saved")}</p>
          </aside>
        )}

        {/* Its own page's main area; inside the dashboard, a region of it.
            Focusable so the keyboard can scroll it. */}
        <Area
          className="bd-stage"
          ref={stage}
          tabIndex={0}
          aria-label={t(mode)}
          role={embedded ? "region" : undefined}
        >
          {mode === "quran" && (
            <div className="bd-pager" dir="rtl">
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} aria-label={t("prev")}>
                ›
              </button>
              <span>
                {sura ? (lang === "ar" ? "سورة " + sura.name : sura.tname) + " · " : ""}
                {t("page")} {lang === "ar" ? digits(page) : page}
              </span>
              <button type="button" onClick={() => setPage((p) => Math.min(604, p + 1))} disabled={page >= 604} aria-label={t("next")}>
                ‹
              </button>
            </div>
          )}
          {notice && (
            <p className="bd-alert" role="alert">
              {notice}
            </p>
          )}
          <div className="bd-frame" style={{ width: WIDTH * zoom, height: height * zoom }}>
            <div
              ref={sheetBox}
              className={"bd-sheet bg-" + (mode === "blank" ? bg : "plain") + " tool-" + tool}
              style={{ width: WIDTH, height, transform: `scale(${zoom})` }}
            >
              <div ref={sheet} className="bd-content">
                {mode === "quran" &&
                  (failed ? (
                    <div className="bd-empty" role="alert">
                      {t("failed")} <button type="button" onClick={() => loadPage(page)}>{t("retry")}</button>
                    </div>
                  ) : !verses ? (
                    <div className="bd-empty" role="status">{t("loading")}</div>
                  ) : (
                    <div className="bd-mushaf" lang="ar" dir="rtl">
                      {pageWords.map(({ v, head, items }) => {
                        const s = suras.find((x) => x.n === v.s);
                        const keys = items.filter((i) => i.k).map((i) => i.k);
                        return (
                          <span key={v.s + ":" + v.a} className={"bd-verse" + (flash === v.s + ":" + v.a ? " flash" : "")} data-verse={v.s + ":" + v.a}>
                            {v.a === 1 && (
                              <span className="bd-surah">
                                <span>سورة {s?.name}</span>
                              </span>
                            )}
                            {head.length > 0 && <span className="bd-basmala">{head.join(" ")}</span>}
                            {items.map((i, n) =>
                              i.k ? (
                                <span
                                  key={n}
                                  className={"bd-word" + (current.marks[i.k] ? " " + current.marks[i.k] : "")}
                                  data-word={i.k}
                                  onClick={() => markWord(i.k)}
                                  {...pressable(() => markWord(i.k), !!current.marks[i.k])}
                                >
                                  {i.tok}
                                </span>
                              ) : (
                                <span key={n} className="bd-mark">{i.tok}</span>
                              ),
                            ).flatMap((el, n) => (n ? [" ", el] : [el]))}{" "}
                            <span
                              className="bd-end-mark"
                              onClick={() => markVerse(v, keys)}
                              title={t("ayah") + " " + v.a}
                              aria-label={marking ? t("ayah") + " " + v.a : undefined}
                              {...pressable(() => markVerse(v, keys))}
                            >
                              {"\u06DD" + digits(v.a)}
                            </span>{" "}
                          </span>
                        );
                      })}
                    </div>
                  ))}
                {mode === "letters" && L && (
                  <div className="bd-card" lang="ar" dir="rtl">
                    <div className="bd-hero">
                      <span className="bd-glyph">{L.ch}</span>
                      <b>{lang === "ar" ? L.name : L.en + " · " + L.name}</b>
                    </div>
                    <h2>{t("forms")}</h2>
                    <div className="bd-cells">{forms(L).map((c) => cell(c, true))}</div>
                    {vowels(L).length ? (
                      <>
                        <h2>{t("vowels")}</h2>
                        <div className="bd-cells">{vowels(L).map((c) => cell(c))}</div>
                        <h2>{t("tanween")}</h2>
                        <div className="bd-cells">{tanween(L).map((c) => cell(c))}</div>
                      </>
                    ) : (
                      <p className="bd-hint">{t("noVowel")}</p>
                    )}
                    {madd(L).length > 0 && (
                      <>
                        <h2>{t("madd")}</h2>
                        <div className="bd-cells">{madd(L).map((c) => cell(c))}</div>
                      </>
                    )}
                  </div>
                )}
              </div>
              <Ink
                key={key}
                width={WIDTH}
                height={height}
                zoom={zoom}
                tool={ink}
                color={tool === "marker" ? (color === COLORS[0] ? "#facc15" : color) : color}
                size={size}
                strokes={current.strokes}
                onAdd={(st) => change((s) => ({ ...s, strokes: [...s.strokes, st] }))}
                onErase={(ids) => change((s) => ({ ...s, strokes: s.strokes.filter((x) => !ids.includes(x.id)) }))}
              />
              {/* Tanzil's terms: the source is named on the page, and so in
                  every picture made from it. */}
              {mode === "quran" && verses && (
                <p className="bd-credit">
                  {t("source")} · <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer">tanzil.net</a>
                </p>
              )}
              <div className={"bd-notes" + (tool === "text" || tool === "eraser" ? " live" : "")}>
                {tool === "text" && (
                  <div
                    className="bd-catch"
                    onPointerDown={(e) => {
                      if (editing) return;
                      const r = e.currentTarget.getBoundingClientRect();
                      const k = r.width / WIDTH;
                      const note: Note = {
                        id: Math.random().toString(36).slice(2, 10),
                        x: Math.round((e.clientX - r.left) / k),
                        y: Math.round((e.clientY - r.top) / k),
                        text: "",
                        color,
                        size: TEXT_SIZES[size] || 34,
                      };
                      e.preventDefault();
                      setEditing(note);
                    }}
                  />
                )}
                {(current.notes || []).map((n) =>
                  editing?.id === n.id ? null : (
                    <div
                      key={n.id}
                      className="bd-note-text"
                      dir="auto"
                      style={{ left: n.x, top: n.y, color: n.color, fontSize: n.size }}
                      onPointerDown={(e) => {
                        if (tool === "eraser") {
                          e.preventDefault();
                          change((s) => ({ ...s, notes: (s.notes || []).filter((x) => x.id !== n.id) }));
                        } else if (tool === "text") {
                          e.preventDefault();
                          e.stopPropagation();
                          setEditing(n);
                        }
                      }}
                    >
                      {n.text}
                    </div>
                  ),
                )}
                {editing && (
                  <textarea
                    key={editing.id}
                    className="bd-note-edit"
                    dir="auto"
                    lang="ar"
                    autoFocus
                    aria-label={t("text")}
                    placeholder={t("textHint")}
                    defaultValue={editing.text}
                    rows={Math.max(1, editing.text.split("\n").length)}
                    style={{ left: editing.x, top: editing.y, color: editing.color, fontSize: editing.size }}
                    onInput={(e) => {
                      const el = e.currentTarget;
                      el.rows = Math.max(1, el.value.split("\n").length);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setEditing(null);
                      }
                    }}
                    onBlur={(e) => commitNote(e.currentTarget.value)}
                  />
                )}
              </div>
            </div>
          </div>

        </Area>
      </div>
    </div>
  );
}
