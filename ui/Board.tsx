"use client";
import { tx } from "./i18n";
import { useRef, useState } from "react";
import {
  Pencil,
  Highlighter,
  Eraser,
  Undo2,
  Download,
  Trash2,
  Type,
} from "lucide-react";
export default function Board() {
  const ref = useRef<HTMLCanvasElement>(null),
    last = useRef<[number, number] | null>(null),
    history = useRef<ImageData[]>([]);
  const [tool, pick] = useState("Pen"),
    [color, ink] = useState("#1a524e"),
    [size, width] = useState(5),
    [words, write] = useState("بِسْمِ اللَّهِ"),
    [ruled, rule] = useState(true);
  const ctx = () => ref.current!.getContext("2d")!;
  const remember = () => {
    history.current = [
      ...history.current.slice(-9),
      ctx().getImageData(0, 0, 1440, 810),
    ];
  };
  const point = (e: React.PointerEvent): [number, number] => {
    let r = ref.current!.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * 1440) / r.width,
      ((e.clientY - r.top) * 810) / r.height,
    ];
  };
  function draw(e: React.PointerEvent) {
    if (!last.current) return;
    const c = ctx(),
      pos = point(e);
    c.save();
    c.beginPath();
    c.lineCap = "round";
    c.lineWidth =
      tool === "Eraser" ? size * 6 : tool === "Highlighter" ? size * 5 : size;
    c.strokeStyle = color;
    if (tool === "Highlighter") c.globalAlpha = 0.27;
    if (tool === "Eraser") c.globalCompositeOperation = "destination-out";
    c.moveTo(...last.current);
    c.lineTo(...pos);
    c.stroke();
    c.restore();
    last.current = pos;
  }
  function download() {
    const out = document.createElement("canvas");
    out.width = 1440;
    out.height = 810;
    const c = out.getContext("2d")!;
    c.fillStyle = "white";
    c.fillRect(0, 0, 1440, 810);
    if (ruled) {
      c.fillStyle = "#dae3f0";
      for (let y = 89; y < 810; y += 90) c.fillRect(0, y, 1440, 1);
    }
    c.drawImage(ref.current!, 0, 0);
    const a = document.createElement("a");
    a.href = out.toDataURL();
    a.download = "Arabic-lesson.png";
    a.click();
  }
  return (
    <div className="panel stack">
      <div className="row">
        {[Pencil, Highlighter, Eraser, Type].map((Icon, i) => {
          const v = ["Pen", "Highlighter", "Eraser", "Arabic text"][i];
          return (
            <button
              key={v}
              className={tool === v ? "selected" : ""}
              onClick={() => pick(v)}
            >
              <Icon />
              {tx(v)}
            </button>
          );
        })}
        <input
          type="range"
          min={2}
          max={20}
          value={size}
          aria-label={tx("Stroke width")}
          onChange={(e) => width(+e.target.value)}
        />
        <input
          type="color"
          aria-label={tx("Ink")}
          value={color}
          onChange={(e) => ink(e.target.value)}
        />
        <button
          onClick={() => {
            const img = history.current.pop();
            if (img) ctx().putImageData(img, 0, 0);
          }}
        >
          <Undo2 />
          {tx("Undo")}
        </button>
        <button
          onClick={() => {
            remember();
            ctx().clearRect(0, 0, 1440, 810);
          }}
        >
          <Trash2 />
          {tx("Clear")}
        </button>
        <button onClick={download}>
          <Download />
          {tx("PNG")}
        </button>
      </div>
      <div className="row">
        {["#1a524e", "#b52b30", "#2b5fd6", "#169956", "#b56538", "#663bbe"].map(
          (v, i) => (
            <button
              key={v}
              style={{ color: v, borderColor: v }}
              onClick={() => ink(v)}
            >
              {[tx("Default"), "غُنّة", "مدّ", "إدغام", "قلقلة", "إخفاء"][i]}
            </button>
          ),
        )}
        <label>
          <input
            type="checkbox"
            checked={ruled}
            onChange={(e) => rule(e.target.checked)}
          />{" "}
          {tx("Writing lines")}
        </label>
      </div>
      {tool === "Arabic text" && (
        <label>
          {tx("Enter Arabic, then tap the board")}
          <input
            dir="rtl"
            value={words}
            onChange={(e) => write(e.target.value)}
          />
        </label>
      )}
      <canvas
        ref={ref}
        width={1440}
        height={810}
        className={ruled ? "ruled" : ""}
        onPointerDown={(e) => {
          remember();
          e.currentTarget.setPointerCapture(e.pointerId);
          const pos = point(e);
          if (tool === "Arabic text") {
            const c = ctx();
            c.save();
            c.direction = "rtl";
            c.textAlign = "right";
            c.font = size * 5 + 32 + "px Arial";
            c.fillStyle = color;
            c.fillText(words, ...pos);
            c.restore();
          } else {
            last.current = pos;
            draw(e);
          }
        }}
        onPointerMove={draw}
        onLostPointerCapture={() => (last.current = null)}
      />
      <small>
        {tx(
          "Local whiteboard · share your screen during class. Download before leaving.",
        )}
      </small>
    </div>
  );
}
