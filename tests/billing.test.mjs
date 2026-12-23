// Payments recorded by the administration, their receipts and class hours,
// and coupon limits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { operate, view } from "../lib/domain.ts";
import { quote } from "../lib/store.ts";

function world() {
  const users = ["admin", "student", "parent", "student"].map((role, i) => ({
    id: crypto.randomUUID(),
    role,
    name: "Bill " + i,
    email: "bill" + i + "@academy.test",
    enabled: true,
    epoch: 1,
  }));
  const [admin, learner, parent, other] = users;
  const s = { version: 0, users, rows: [] };
  const run = (u, p) => operate(s, u, p);
  run(admin, { action: "create", kind: "guardian", ref: parent.id, student: learner.id });
  return { s, run, admin, learner, parent, other };
}

test("a confirmed payment gets a receipt number and opens its class hours", () => {
  const { s, run, admin, learner } = world();
  run(admin, {
    action: "recordPayment", student: learner.id, program: "Arabic Language", level: "Level 2",
    plan: "Standard plan", hours: 12, months: 1, amount: 132, currency: "USD", method: "Bank transfer",
    reference: "TX-1", status: "Confirmed",
  });
  const pay = s.rows.find((r) => r.kind === "payment");
  assert.equal(pay.status, "Confirmed");
  assert.match(pay.receipt, /^ALA-\d{4}-00001$/);
  assert.equal(pay.title, "Arabic Language · Level 2 · Standard plan · 12 h");
  const sub = s.rows.find((r) => r.kind === "subscription" && r.id === pay.ref);
  assert.equal(sub.hours, 12);
  assert.equal(sub.mode, "Classes");
  assert.equal(sub.status, "Active");
  // The next receipt follows on.
  run(admin, { action: "recordPayment", student: learner.id, amount: 10, hours: 0, status: "Confirmed" });
  assert.ok(s.rows.some((r) => r.kind === "payment" && r.receipt?.endsWith("-00002")));
  // A refund cancels the hours.
  run(admin, { action: "paymentStatus", id: pay.id, status: "Refunded" });
  assert.equal(sub.status, "Cancelled");
  assert.throws(() => run(admin, { action: "paymentStatus", id: pay.id, status: "Confirmed" }));
});

test("a pending payment has no receipt until confirmed; only admins record them", () => {
  const { s, run, admin, learner } = world();
  assert.throws(() => run(learner, { action: "recordPayment", student: learner.id, amount: 5 }));
  run(admin, { action: "recordPayment", student: learner.id, amount: 50, hours: 4, status: "Pending" });
  const pay = s.rows.find((r) => r.kind === "payment");
  assert.equal(pay.receipt, undefined);
  assert.ok(!s.rows.some((r) => r.kind === "subscription"));
  run(admin, { action: "paymentStatus", id: pay.id, status: "Confirmed" });
  assert.ok(pay.receipt);
  assert.ok(s.rows.some((r) => r.kind === "subscription" && r.ref === pay.id));
});

test("learners and their parents see their own payments, not others'", () => {
  const { s, run, admin, learner, parent, other } = world();
  run(admin, { action: "recordPayment", student: learner.id, amount: 20, status: "Confirmed" });
  run(admin, { action: "recordPayment", student: other.id, amount: 30, status: "Confirmed" });
  const mine = (u) => view(s, u).rows.filter((r) => r.kind === "payment").map((r) => r.amount);
  assert.deepEqual(mine(learner), [20]);
  assert.deepEqual(mine(parent), [20]);
  assert.deepEqual(mine(other), [30]);
});

test("a coupon's maximum discount, minimum purchase and start date apply", () => {
  const { s, run, admin, learner } = world();
  run(admin, { action: "saveCoupon", code: "BIG50", mode: "Percent", amount: 50, cap: 20, min: 60 });
  // Starter plan, 5 hours at 12 = 60: half would be 30, capped at 20.
  assert.equal(quote(s, learner, ["plan-0-5"], "BIG50").discount, 20);
  run(admin, { action: "saveCoupon", code: "LATER", mode: "Percent", amount: 10, start: new Date(Date.now() + 864e5).toISOString() });
  assert.throws(() => quote(s, learner, ["plan-0-5"], "LATER"), /not active yet/);
  run(admin, { action: "saveCoupon", code: "MIN100", mode: "Percent", amount: 10, min: 100 });
  assert.throws(() => quote(s, learner, ["plan-0-5"], "MIN100"), /at least 100/);
});

test("a payment confirmed before receipts existed can be given one, once", () => {
  const { s, run, admin, learner } = world();
  run(admin, { action: "create", kind: "payment", student: learner.id, title: "Old", amount: 40 });
  const old = s.rows.find((r) => r.kind === "payment");
  old.status = "Confirmed";
  run(admin, { action: "paymentStatus", id: old.id, status: "Confirmed" });
  assert.ok(old.receipt);
  const first = old.receipt;
  assert.throws(() => run(admin, { action: "paymentStatus", id: old.id, status: "Confirmed" }));
  assert.equal(old.receipt, first);
});
