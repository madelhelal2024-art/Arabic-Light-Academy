import { test } from "node:test";
import assert from "node:assert/strict";
import { operate, view, available } from "../lib/domain.ts";
import { quote, placeOrder, fulfil } from "../lib/store.ts";

function world() {
  const users = ["admin", "teacher", "teacher", "student"].map((role, i) => ({
    id: crypto.randomUUID(),
    role,
    name: "Finance " + i,
    email: "f" + i + "@academy.test",
    enabled: true,
    epoch: 1,
  }));
  const [admin, main, helper, learner] = users;
  const s = { version: 0, users, rows: [] };
  const run = (u, p) => operate(s, u, p);
  for (const [title, amount] of [
    ["Level A", 100],
    ["Level B", 300],
  ]) {
    run(admin, {
      action: "create",
      kind: "course",
      program: "Arabic Language",
      teacher: main.id,
      title,
    });
    const c = s.rows.find((r) => r.kind === "course" && r.title === title);
    c.status = "Published";
    c.amount = amount;
  }
  const [a, b] = ["Level A", "Level B"].map((t) =>
    s.rows.find((r) => r.kind === "course" && r.title === t),
  );
  return { s, run, admin, main, helper, learner, a, b };
}

test("co-instructors teach the course; only admins set the team", () => {
  const { s, run, admin, main, helper, a } = world();
  assert.throws(() =>
    run(main, { action: "saveTeam", course: a.id, team: [helper.id] }),
  );
  assert.throws(
    () => run(admin, { action: "saveTeam", course: a.id, team: [main.id] }),
    /already on the team/,
  );
  run(admin, {
    action: "saveTeam",
    course: a.id,
    team: [helper.id],
    share: 40,
  });
  assert.deepEqual(a.team, [helper.id]);
  assert.ok(view(s, helper).rows.some((r) => r.id === a.id));
  run(helper, {
    action: "create",
    kind: "announcement",
    course: a.id,
    title: "Hello",
    body: "Class",
  });
});

test("sales: the teacher's share after discounts, bundles split by price", () => {
  const { s, run, admin, main, learner, a, b } = world();
  run(admin, { action: "saveTeam", course: a.id, team: [], share: 50 });
  run(admin, { action: "saveTeam", course: b.id, team: [], share: 50 });
  run(admin, {
    action: "saveBundle",
    title: "A and B",
    summary: "Both",
    items: [a.id, b.id],
    amount: 200,
    status: "Published",
  });
  const bundle = s.rows.find((r) => r.kind === "bundle");
  const order = placeOrder(s, learner, quote(s, learner, [bundle.id]));
  fulfil(s, order, "test");
  const earned = s.rows.filter((r) => r.kind === "earning");
  // 200 split 1:3 by course price, then 50% each: 25 and 75.
  assert.deepEqual(
    earned.map((r) => r.amount).sort((x, y) => x - y),
    [25, 75],
  );
  assert.equal(available(s, main.id, "USD"), 100);
  // The teacher sees their own earnings; the learner does not.
  assert.equal(
    view(s, main).rows.filter((r) => r.kind === "earning").length,
    2,
  );
  assert.equal(
    view(s, learner).rows.filter((r) => r.kind === "earning").length,
    0,
  );
});

test("payouts: minimum, balance, cancel and admin decisions", () => {
  const { s, run, admin, main, learner, a } = world();
  run(admin, { action: "saveTeam", course: a.id, team: [], share: 80 });
  fulfil(s, placeOrder(s, learner, quote(s, learner, [a.id])), "test");
  assert.equal(available(s, main.id, "USD"), 80);
  assert.throws(
    () => run(main, { action: "requestPayout", amount: 20 }),
    /minimum/,
  );
  assert.throws(
    () => run(main, { action: "requestPayout", amount: 90 }),
    /available/,
  );
  run(main, { action: "requestPayout", amount: 60 });
  const req = s.rows.find((r) => r.kind === "payout");
  assert.equal(available(s, main.id, "USD"), 20);
  assert.throws(() =>
    run(main, { action: "payoutStatus", id: req.id, status: "Completed" }),
  );
  run(main, { action: "payoutStatus", id: req.id, status: "Cancelled" });
  assert.equal(available(s, main.id, "USD"), 80);
  assert.throws(
    () =>
      run(admin, { action: "payoutStatus", id: req.id, status: "Completed" }),
    /closed/,
  );
});

test("affiliate links: commission on paid orders for the linked course only", () => {
  const { s, run, admin, learner, a, b } = world();
  run(admin, {
    action: "saveAffiliate",
    title: "Partner",
    code: "partner-1",
    rate: 10,
    course: a.id,
  });
  const link = s.rows.find((r) => r.kind === "affiliate");
  assert.equal(link.code, "PARTNER-1");
  assert.throws(
    () =>
      run(admin, { action: "saveAffiliate", title: "Copy", code: "PARTNER-1" }),
    /already/,
  );
  // Another course in the cart: no credit.
  const other = placeOrder(s, learner, quote(s, learner, [b.id]), "partner-1");
  assert.equal(other.affiliate, undefined);
  const order = placeOrder(s, learner, quote(s, learner, [a.id]), "partner-1");
  fulfil(s, order, "test");
  const c = s.rows.find((r) => r.kind === "commission");
  assert.equal(c.amount, 10);
  assert.equal(link.conversions, 1);
  assert.ok(
    !view(s, learner).rows.some(
      (r) => r.kind === "affiliate" || r.kind === "commission",
    ),
  );
});
