"use client";
// The dashboards in motion: counting figures, filling progress bars,
// the filter's sliding light, opening units and a short celebration. Modelled
// on Animate UI (Counting Number, Progress, Highlight, Particles, Auto Height),
// built here on Motion. People who ask their device for less motion get the
// end state at once.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation } from "motion/react";
import * as m from "motion/react-m";
import { CheckCircle2, Trophy } from "lucide-react";
import { tx } from "./i18n";

export { AnimatePresence, m };

export const Motion = ({ children }: { children: ReactNode }) => (
  <LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion="user">{children}</MotionConfig>
  </LazyMotion>
);

const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// The inside of a .bar: fills when it comes into view, then moves on from
// where it was.
export const Fill = ({ pct }: { pct: number }) => (
  <m.span
    initial={{ width: calm() ? pct + "%" : "0%" }}
    whileInView={{ width: pct + "%" }}
    viewport={{ once: true }}
    transition={calm() ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 24, delay: 0.15 }}
  />
);

// A card that rises into place, a little after the one before it.
export const Rise = ({ at, children }: { at: number; children: ReactNode }) => (
  <m.div
    className="rise"
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ type: "spring", stiffness: 220, damping: 26, delay: Math.min(at, 8) * 0.05 }}
  >
    {children}
  </m.div>
);

// A row of filters: the light slides from the last choice to the new one,
// which then keeps its own background. It stays inside the row, so a screen
// that is turned or resized meanwhile gets no sideways scroll.
export function Filters({ on, className = "learn-filters", children }: { on: string; className?: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const [move, setMove] = useState<any>(null);
  useEffect(() => {
    const b = row.current?.querySelector<HTMLElement>("[aria-selected=true]");
    const to = b ? { x: b.offsetLeft, y: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight } : null;
    if (last.current && to && !calm()) setMove({ from: last.current, to, key: on });
    last.current = to;
  }, [on]);
  return (
    <div className={className + (move ? " moving" : "")} role="tablist" ref={row}>
      {move && (
        <span className="filter-lights" aria-hidden>
          <m.span
            key={move.key}
            className="filter-light"
            initial={move.from}
            animate={move.to}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            onAnimationComplete={() => setMove(null)}
          />
        </span>
      )}
      {children}
    </div>
  );
}

// A part that opens and closes to its own height.
export const Fold = ({ open, children }: { open: boolean; children: ReactNode }) => (
  <AnimatePresence initial={false}>
    {open && (
      <m.div
        className="fold"
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: "auto", opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
      >
        {children}
      </m.div>
    )}
  </AnimatePresence>
);

const COLOURS = ["#e08a43", "#1f7a3d", "#f2c14e", "#157a78", "#9d4017"];

// "Well done" over the lesson, with a burst of dots; a finished course gets
// the trophy and a wider burst. It never catches a click and leaves by itself.
export function Celebrate({ of, done }: { of: "lesson" | "course" | null; done: () => void }) {
  const end = useRef(done);
  end.current = done;
  useEffect(() => {
    if (!of) return;
    const t = setTimeout(() => end.current(), of === "course" ? 3600 : 1900);
    return () => clearTimeout(t);
  }, [of]);
  const dots = of === "course" ? 26 : 12;
  return (
    <div className="celebrate" role="status">
      <AnimatePresence>
        {of && (
          <m.div
            key={of}
            className={"celebrate-card " + of}
            initial={{ opacity: 0, y: 24, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
          >
            {!calm() &&
              Array.from({ length: dots }, (_, i) => {
                const a = (i / dots) * Math.PI * 2,
                  far = (of === "course" ? 90 : 52) * (i % 2 ? 1 : 0.6),
                  // From the card's edge outwards, so the words stay clear.
                  left = 50 + Math.cos(a) * 50 + "%",
                  top = 50 + Math.sin(a) * 50 + "%";
                return (
                  <m.i
                    key={i}
                    aria-hidden
                    style={{ background: COLOURS[i % COLOURS.length], left, top }}
                    initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                    animate={{ x: Math.cos(a) * far, y: Math.sin(a) * far, scale: [0, 1, 0], opacity: [0, 1, 0] }}
                    transition={{ duration: of === "course" ? 1.5 : 1, delay: 0.08 + (i % 3) * 0.05, ease: "easeOut" }}
                  />
                );
              })}
            {of === "course" ? <Trophy /> : <CheckCircle2 />}
            <b>{tx(of === "course" ? "Well done! You finished the course" : "Well done! Lesson completed")}</b>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
