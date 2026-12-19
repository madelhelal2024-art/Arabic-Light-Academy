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

test("profiles: own details, payout method for teachers, private to the owner", () => {
  const { s, run, admin, main, learner } = world();
  run(main, {
    action: "saveProfile",
    name: "Ustadh Main",
    title: "Arabic teacher",
    summary: "Teaching Arabic for ten years.",
    city: "Cairo",
    method: "InstaPay",
    details: "main@instapay",
  });
  run(learner, {
    action: "saveProfile",
    name: "Learner",
    method: "PayPal",
    details: "x",
  });
  const mine = s.rows.find((r) => r.kind === "profile" && r.ref === main.id);
  assert.equal(mine.method, "InstaPay");
  assert.equal(s.users.find((u) => u.id === main.id).name, "Ustadh Main");
  // Learners keep no payout details.
  const theirs = s.rows.find(
    (r) => r.kind === "profile" && r.ref === learner.id,
  );
  assert.equal(theirs.method, undefined);
  assert.ok(view(s, admin).rows.some((r) => r.id === mine.id));
  assert.ok(!view(s, learner).rows.some((r) => r.id === mine.id));
});

test("recordings: teachers of the course add them after the class; learners see them", () => {
  const { s, run, admin, main, helper, learner, a } = world();
  run(admin, {
    action: "create",
    kind: "enrollment",
    course: a.id,
    student: learner.id,
  });
  const add = (start) =>
    run(admin, {
      action: "create",
      kind: "session",
      course: a.id,
      title: "Class " + start,
      start: new Date(Date.now() + start * 3600000).toISOString(),
      end: new Date(Date.now() + (start + 1) * 3600000).toISOString(),
    });
  add(-2);
  add(24);
  const [later, past] = s.rows
    .filter((r) => r.kind === "session")
    .sort((x, y) => y.start.localeCompare(x.start));
  assert.throws(
    () =>
      run(main, {
        action: "saveRecording",
        id: later.id,
        recording: "https://example.com/v",
      }),
    /after the class/,
  );
  assert.throws(() =>
    run(helper, {
      action: "saveRecording",
      id: past.id,
      recording: "https://example.com/v",
    }),
  );
  run(main, {
    action: "saveRecording",
    id: past.id,
    recording: "https://example.com/v",
  });
  assert.equal(past.recording, "https://example.com/v");
  assert.ok(view(s, learner).rows.some((r) => r.id === past.id && r.recording));
  assert.ok(
    s.rows.some(
      (r) =>
        r.kind === "notice" &&
        r.ref === learner.id &&
        /recording/.test(r.title),
    ),
  );
});

test("live courses: teacher, learners, generated classes and included books", () => {
  const { s, run, admin, main, helper, learner, a } = world();
  const hour = (h) => new Date(Date.now() + h * 3600000).toISOString();
  const slots = [0, 1, 2].map((w) => ({
    start: hour(24 + w * 168),
    end: hour(25 + w * 168),
  }));
  // A book that the course includes, closed to learners until they join.
  run(admin, {
    action: "saveBook",
    title: "Interactive reader",
    url: "https://example.com/reader",
    amount: 20,
    status: "Published",
  });
  const book = s.rows.find((r) => r.kind === "book");
  assert.throws(() =>
    run(main, {
      action: "planLive",
      teacher: main.id,
      title: "x",
      program: "Arabic Language",
      students: [],
      slots,
    }),
  );
  // A new live course with its teacher and one learner.
  run(admin, {
    action: "planLive",
    teacher: helper.id,
    title: "Live Arabic group",
    program: "Arabic Language",
    students: [learner.id],
    slots,
    url: "https://meet.google.com/abc-defg-hij",
    name: "Live class",
    books: [book.id],
  });
  const live = s.rows.find(
    (r) => r.kind === "course" && r.title === "Live Arabic group",
  );
  assert.equal(live.teacher, helper.id);
  const classes = s.rows.filter(
    (r) => r.kind === "session" && r.course === live.id,
  );
  assert.equal(classes.length, 3);
  assert.equal(classes.map((r) => r.title).sort()[0], "Live class 1");
  assert.ok(
    s.rows.some(
      (r) =>
        r.kind === "enrollment" &&
        r.course === live.id &&
        r.student === learner.id,
    ),
  );
  // The learner reads the included book; the same times cannot be taken twice.
  assert.equal(
    view(s, learner).rows.find((r) => r.id === book.id).url,
    "https://example.com/reader",
  );
  assert.throws(
    () =>
      run(admin, {
        action: "planLive",
        course: live.id,
        teacher: helper.id,
        students: [],
        slots,
      }),
    /already/,
  );
  // A recorded course gets live classes: its teacher stays, the class teacher joins the team.
  run(admin, {
    action: "planLive",
    course: a.id,
    teacher: helper.id,
    students: [],
    slots: [{ start: hour(30), end: hour(31) }],
  });
  assert.equal(a.teacher, main.id);
  assert.deepEqual(a.team, [helper.id]);
});

test("live classes: one meeting link for every upcoming class; teachers see how to reach learners", () => {
  const { s, run, admin, main, helper, learner } = world();
  const hour = (h) => new Date(Date.now() + h * 3600000).toISOString();
  run(admin, {
    action: "planLive",
    teacher: helper.id,
    title: "Evening group",
    program: "Arabic Language",
    students: [learner.id],
    slots: [1, 2, 3].map((d) => ({ start: hour(24 * d), end: hour(24 * d + 1) })),
  });
  const c = s.rows.find((r) => r.kind === "course" && r.title === "Evening group");
  const classes = () => s.rows.filter((r) => r.kind === "session" && r.course === c.id);
  // Someone who does not teach the course cannot set its link.
  assert.throws(() => run(main, { action: "meetingLink", course: c.id, url: "https://zoom.us/j/1" }));
  assert.throws(() => run(helper, { action: "meetingLink", course: c.id, url: "javascript:alert(1)" }));
  run(helper, { action: "meetingLink", course: c.id, url: "https://zoom.us/j/123456789" });
  assert.ok(classes().every((x) => x.url === "https://zoom.us/j/123456789"));
  // The learner's phone and time zone reach the teacher, nothing more.
  run(learner, { action: "saveProfile", name: learner.name, phone: "+20 100 000 0000", zone: "Africa/Cairo", city: "Cairo", summary: "Private note" });
  const seen = view(s, helper).rows.find((r) => r.kind === "profile" && r.ref === learner.id);
  assert.equal(seen.phone, "+20 100 000 0000");
  assert.equal(seen.zone, "Africa/Cairo");
  assert.equal(seen.city, undefined);
  assert.equal(seen.summary, undefined);
  // A teacher of another course does not see it.
  assert.ok(!view(s, main).rows.some((r) => r.kind === "profile" && r.ref === learner.id));
});

test("live courses can come with recorded courses: their learners join those too", () => {
  const { s, run, admin, helper, learner, a } = world();
  const hour = (h) => new Date(Date.now() + h * 3600000).toISOString();
  assert.throws(() =>
    run(admin, {
      action: "planLive",
      teacher: helper.id,
      title: "x",
      program: "Arabic Language",
      students: [],
      slots: [{ start: hour(40), end: hour(41) }],
      paired: Array.from({ length: 11 }, () => a.id),
    }),
  );
  run(admin, {
    action: "planLive",
    teacher: helper.id,
    title: "Live with recordings",
    program: "Arabic Language",
    students: [learner.id],
    slots: [{ start: hour(40), end: hour(41) }],
    paired: [a.id],
  });
  const live = s.rows.find((r) => r.kind === "course" && r.title === "Live with recordings");
  assert.deepEqual(live.paired, [a.id]);
  assert.ok(
    s.rows.some(
      (r) => r.kind === "enrollment" && r.course === a.id && r.student === learner.id && r.status === "Active",
    ),
  );
});
