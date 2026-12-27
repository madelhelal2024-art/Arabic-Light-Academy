"use client";
// A figure that counts up to its value when it appears (after Animate UI's
// Counting Number). It keeps its place while the library loads, and shows the
// value as it is if that takes long, if it is not one plain number ("3 / 5",
// "—") or if the device asks for less motion.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

const useBefore = typeof window === "undefined" ? useEffect : useLayoutEffect;
// "12", "1,250.50", "$40.00", "62%", "300 EGP"
const ONE = /^([$€£]?)(\d[\d,]*(?:\.\d+)?)(%| ?[A-Z]{3})?$/;

// Staff, who open the page many times a day, get a quicker count.
export function CountUp({ value, quick }: { value: string | number; quick?: boolean }) {
  const at = useRef<HTMLDataElement>(null);
  const shown = useRef(0);
  const text = String(value);
  useBefore(() => {
    const el = at.current;
    if (!el) return;
    const [, before = "", digits = "", after = ""] = text.match(ONE) || [];
    const to = digits ? Number(digits.replace(/,/g, "")) : NaN;
    if (!digits || to === shown.current || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = text;
      shown.current = to || 0;
      return;
    }
    const decimals = (digits.split(".")[1] || "").length;
    const format = (n: number) =>
      before + n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: digits.includes(",") }) + after;
    let stop = () => {},
      over = false;
    const settle = () => {
      if (over) return;
      over = true;
      el.style.opacity = "";
      el.textContent = text;
      shown.current = to;
    };
    el.style.opacity = "0";
    const late = setTimeout(settle, 500);
    import("./count").then(({ animate }) => {
      if (over) return;
      clearTimeout(late);
      el.style.opacity = "";
      const run = animate(shown.current, to, {
        duration: quick ? 0.45 : 0.9,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (n) => {
          shown.current = n;
          el.textContent = format(n);
        },
        onComplete: settle,
      });
      stop = () => run.stop();
    }, settle);
    return () => {
      // A new value goes on from where this one got to.
      over = true;
      clearTimeout(late);
      stop();
      el.style.opacity = "";
    };
  }, [text, quick]);
  // Not a <span>: the cards style theirs, and the figure keeps its own look.
  return (
    <data ref={at} value={text}>
      {text}
    </data>
  );
}

// A staff figure of any kind: numbers count, anything else shows as it is.
export const Figure = ({ children }: { children: ReactNode }) =>
  typeof children === "number" || typeof children === "string" ? <CountUp value={children} quick /> : <>{children}</>;
