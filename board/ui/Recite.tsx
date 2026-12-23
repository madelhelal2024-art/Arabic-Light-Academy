"use client";
// Verse recitation for the lesson board (PRD Q5): a range of verses of one
// surah, each verse repeated, the whole range repeated, at a chosen speed.
// Sheikh Muhammad Siddiq al-Minshawi (Murattal), verse by verse, streamed
// from Quran Foundation's audio host; nothing is stored or re-hosted here.
import { useEffect, useRef, useState, type ReactNode } from "react";

type Sura = { n: number; ayas: number; name: string; tname: string };
type Verse = { s: number; a: number };
const pad = (n: number) => String(n).padStart(3, "0");
export const recitationUrl = (s: number, a: number) =>
  "https://verses.quran.com/Minshawi/Murattal/mp3/" + pad(s) + pad(a) + ".mp3";

const words: Record<string, [string, string]> = {
  title: ["التلاوة", "Recitation"],
  from: ["من آية", "From verse"],
  to: ["إلى آية", "To verse"],
  each: ["تكرار كل آية", "Repeat each verse"],
  rounds: ["تكرار المقطع", "Repeat the range"],
  speed: ["السرعة", "Speed"],
  play: ["تشغيل", "Play"],
  pause: ["إيقاف مؤقت", "Pause"],
  resume: ["متابعة", "Resume"],
  stop: ["إيقاف", "Stop"],
  reciter: ["الشيخ محمد صديق المنشاوي (مرتل)", "Sheikh Muhammad Siddiq al-Minshawi (Murattal)"],
  source: ["الصوت من Quran Foundation", "Audio from Quran Foundation"],
  failed: ["تعذّر تشغيل التلاوة. تحقق من الاتصال.", "The recitation could not play. Check the connection."],
  of: ["من", "of"],
};

export function useRecite({
  lang,
  suras,
  surah,
  pageVerses,
  onVerse,
}: {
  lang: "ar" | "en";
  suras: Sura[];
  surah: number;
  pageVerses: Verse[] | null;
  // Called with "s:a" for the verse playing, or null when it stops.
  onVerse: (ref: string | null, s?: number, a?: number) => void;
}): { panel: ReactNode; bar: ReactNode; playing: string | null } {
  const t = (k: keyof typeof words) => words[k][lang === "ar" ? 0 : 1];
  const sura = suras.find((x) => x.n === surah);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(1);
  const [each, setEach] = useState(1);
  const [rounds, setRounds] = useState(1);
  const [rate, setRate] = useState(1);
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const [at, setAt] = useState<{ a: number; i: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);
  const next = useRef<HTMLAudioElement | null>(null);
  const list = useRef<number[]>([]);
  const index = useRef(0);
  const playingSurah = useRef(surah);

  // While stopped, the range follows the page: its verses of this surah.
  useEffect(() => {
    if (status !== "idle" || !sura) return;
    const here = (pageVerses || []).filter((v) => v.s === surah).map((v) => v.a);
    setFrom(here.length ? Math.min(...here) : 1);
    setTo(here.length ? Math.max(...here) : Math.min(sura.ayas, 7));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surah, pageVerses, sura?.ayas]);

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate]);
  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );

  const playIndex = (i: number) => {
    const s = playingSurah.current;
    const a = list.current[i];
    if (a === undefined) return stop();
    index.current = i;
    const el = (audio.current ||= new Audio());
    el.onended = () => playIndex(index.current + 1);
    el.onerror = () => {
      setError(t("failed"));
      stop();
    };
    el.src = recitationUrl(s, a);
    el.playbackRate = rate;
    el.play().catch(() => {
      setError(t("failed"));
      stop();
    });
    // Fetch the next verse ahead, so the next one starts without a gap.
    const after = list.current[i + 1];
    if (after !== undefined && after !== a) {
      next.current = new Audio(recitationUrl(s, after));
      next.current.preload = "auto";
    }
    setAt({ a, i: i + 1, total: list.current.length });
    onVerse(s + ":" + a, s, a);
  };
  const start = () => {
    if (!sura) return;
    const lo = Math.max(1, Math.min(from, sura.ayas)),
      hi = Math.max(lo, Math.min(to, sura.ayas));
    const seq: number[] = [];
    for (let r = 0; r < rounds; r++)
      for (let a = lo; a <= hi; a++) for (let e = 0; e < each; e++) seq.push(a);
    list.current = seq;
    playingSurah.current = surah;
    setError("");
    setStatus("playing");
    playIndex(0);
  };
  const pause = () => {
    audio.current?.pause();
    setStatus("paused");
  };
  const resume = () => {
    audio.current?.play().catch(() => setError(t("failed")));
    setStatus("playing");
  };
  function stop() {
    audio.current?.pause();
    setStatus("idle");
    setAt(null);
    onVerse(null);
  }

  const num = (v: number, set: (n: number) => void, min: number, max: number, label: string) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={v}
        disabled={status !== "idle"}
        onChange={(e) => set(Math.min(max, Math.max(min, Math.trunc(+e.target.value) || min)))}
      />
    </label>
  );
  const controls =
    status === "idle" ? (
      <button type="button" className="bd-play" onClick={start} disabled={!sura}>
        ▶ {t("play")}
      </button>
    ) : (
      <>
        {status === "playing" ? (
          <button type="button" onClick={pause} aria-label={t("pause")} title={t("pause")}>
            ⏸
          </button>
        ) : (
          <button type="button" onClick={resume} aria-label={t("resume")} title={t("resume")}>
            ▶
          </button>
        )}
        <button type="button" onClick={stop} aria-label={t("stop")} title={t("stop")}>
          ⏹
        </button>
      </>
    );

  const panel = (
    <section className="bd-recite" aria-label={t("title")}>
      <h2>{t("title")}</h2>
      <div className="bd-grid2">
        {num(from, setFrom, 1, sura?.ayas || 1, t("from"))}
        {num(to, setTo, 1, sura?.ayas || 1, t("to"))}
        {num(each, setEach, 1, 20, t("each"))}
        {num(rounds, setRounds, 1, 10, t("rounds"))}
      </div>
      <div className="bd-row">
        <label>
          {t("speed")}
          <select value={rate} onChange={(e) => setRate(+e.target.value)}>
            {[0.6, 0.75, 0.9, 1, 1.25, 1.5].map((r) => (
              <option key={r} value={r}>
                ×{r}
              </option>
            ))}
          </select>
        </label>
        {controls}
      </div>
      {error && (
        <p className="bd-alert" role="alert">
          {error}
        </p>
      )}
      <p className="bd-small">
        {t("reciter")} · {t("source")}
      </p>
    </section>
  );
  // A small player over the page while reciting, also when presenting.
  const bar =
    status === "idle" || !at ? null : (
      <div className="bd-player" role="status" aria-live="polite">
        <span>
          {(lang === "ar" ? "سورة " + (suras.find((x) => x.n === playingSurah.current)?.name || "") : suras.find((x) => x.n === playingSurah.current)?.tname) +
            " · " +
            at.a}
          <small>
            {" "}
            ({at.i} {t("of")} {at.total})
          </small>
        </span>
        {controls}
      </div>
    );
  return { panel, bar, playing: at && status !== "idle" ? playingSurah.current + ":" + at.a : null };
}
