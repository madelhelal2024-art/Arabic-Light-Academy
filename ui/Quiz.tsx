"use client";
import { Plus, Trash2 } from "lucide-react";
import type { Question } from "../lib/domain";
export type EditableQuestion = Question & { correct: number };
export function QuizAuthor({
  items,
  onChange,
}: {
  items: EditableQuestion[];
  onChange: (next: EditableQuestion[]) => void;
}) {
  function update(index: number, patch: Partial<EditableQuestion>) {
    onChange(items.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }
  return (
    <div className="stack">
      <small>
        {items.length
          ? "The server grades one answer per question."
          : "Leave this as a written response for manual grading, or add multiple-choice questions."}
      </small>
      {items.map((q, i) => (
        <fieldset className="question" key={i}>
          <legend>Question {i + 1}</legend>
          <label>
            Prompt{" "}
            <textarea
              dir="auto"
              required
              maxLength={500}
              rows={2}
              value={q.prompt}
              onChange={(e) => update(i, { prompt: e.target.value })}
            />
          </label>
          {q.options.map((v, j) => (
            <label key={j}>
              Option {j + 1}
              <input
                dir="auto"
                required
                maxLength={240}
                value={v}
                onChange={(e) =>
                  update(i, {
                    options: q.options.map((x, n) =>
                      n === j ? e.target.value : x,
                    ),
                  })
                }
              />
            </label>
          ))}
          <div className="row">
            {q.options.length < 5 && (
              <button
                type="button"
                onClick={() => update(i, { options: [...q.options, ""] })}
              >
                Add option
              </button>
            )}
            {q.options.length > 2 && (
              <button
                type="button"
                onClick={() =>
                  update(i, {
                    options: q.options.slice(0, -1),
                    correct:
                      q.correct === q.options.length - 1 ? -1 : q.correct,
                  })
                }
              >
                Remove last option
              </button>
            )}
          </div>
          <label>
            Correct answer
            <select
              required
              value={q.correct < 0 ? "" : q.correct}
              onChange={(e) =>
                update(i, {
                  correct: e.target.value === "" ? -1 : Number(e.target.value),
                })
              }
            >
              <option value="">Choose…</option>
              {q.options.map((_, j) => (
                <option key={j} value={j}>
                  Option {j + 1}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, j) => i !== j))}
          >
            <Trash2 />
            Remove question
          </button>
        </fieldset>
      ))}
      {items.length < 20 && (
        <button
          type="button"
          onClick={() =>
            onChange([...items, { prompt: "", options: ["", ""], correct: -1 }])
          }
        >
          <Plus />
          Add multiple-choice question
        </button>
      )}
    </div>
  );
}
export function QuizResponse({ questions }: { questions: Question[] }) {
  return (
    <div className="stack">
      {questions.map((q, i) => (
        <fieldset key={i} className="question">
          <legend dir="auto">
            {i + 1}. {q.prompt}
          </legend>
          {q.options.map((opt, n) => (
            <label key={n} className="option">
              <input type="radio" required name={"answer" + i} value={n} />
              <span dir="auto">{opt}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}
