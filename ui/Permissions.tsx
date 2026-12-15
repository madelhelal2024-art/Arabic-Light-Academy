"use client";
import { controls, type Row } from "../lib/domain";
import { useState } from "react";
import { LockKeyhole, Save } from "lucide-react";
type Props = {
  role: keyof typeof controls;
  rule?: Row;
  send: (data: any) => Promise<void>;
  busy: boolean;
};
export default function Permissions({ role, rule, send, busy }: Props) {
  const [blocked, set] = useState<string[]>(rule?.blocked || []);
  const dirty = Object.keys(controls[role]).some(
    (k) => blocked.includes(k) !== !!rule?.blocked?.includes(k),
  );
  return (
    <section className="panel stack">
      <div className="row between">
        <h2>{role === "teacher" ? "Instructor" : "Student"} permissions</h2>
        <small>
          {Object.keys(controls[role]).length - blocked.length} enabled
        </small>
      </div>
      {Object.entries(controls[role]).map(([k, label]) => (
        <label className="rule" key={k}>
          <input
            type="checkbox"
            checked={!blocked.includes(k)}
            disabled={busy}
            onChange={(e) =>
              set(
                e.target.checked
                  ? blocked.filter((x) => x !== k)
                  : [...blocked, k],
              )
            }
          />
          {label}
        </label>
      ))}
      <small>
        <LockKeyhole /> Changes apply to all {role} accounts on the next
        request. Existing reading permissions stay in place.
      </small>
      <div className="row">
        <button
          className="primary"
          disabled={busy || !dirty}
          onClick={() =>
            send({ action: "permissions", role, blocked, base: rule?.id || "" })
          }
        >
          <Save />
          Save {role} permissions
        </button>
        {dirty ? (
          <button disabled={busy} onClick={() => set(rule?.blocked || [])}>
            Discard
          </button>
        ) : (
          rule && <small role="status">Saved</small>
        )}
      </div>
    </section>
  );
}
