import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { record, view, operate, publicRequest } from "../lib/domain.ts";
const users = ["admin", "student", "teacher", "student", "teacher"].map(
  (role, i) => ({
    id: crypto.randomUUID(),
    role,
    name: "Test " + i,
    email: "a" + i + "@example.test",
    enabled: true,
    epoch: 1,
  }),
);
const [admin, student, teacher, outsider, other] = users;
let state = { version: 0, users, rows: [] };
const create = (u, k, params) => {
  operate(state, u, { action: "create", kind: k, ...params });
  return state.rows.find((r) => r.kind === k);
};
const c = create(admin, "course", {
  program: "Arabic Language",
  teacher: teacher.id,
  title: "Test course",
});
create(admin, "enrollment", { student: student.id, course: c.id });
const task = create(teacher, "quiz", {
  course: c.id,
  title: "Test quiz",
  body: "test",
});
test("Scope, learner isolation and withdrawal", () => {
  assert.equal(view(state, outsider).rows.length, 0);
  assert.equal(view(state, other).rows.length, 0);
  assert.throws(() =>
    create(other, "assignment", { course: c.id, title: "A", body: "B" }),
  );
  assert.throws(() =>
    create(outsider, "submission", { ref: task.id, body: "B" }),
  );
  assert.throws(() => create(student, "course", { title: "A" }));
  assert.throws(() =>
    create(teacher, "resource", {
      course: c.id,
      title: "A",
      body: "B",
      url: "javascript:alert(1)",
    }),
  );
  let copy = structuredClone(state);
  operate(copy, admin, {
    action: "status",
    id: copy.rows.find((r) => r.kind === "enrollment").id,
    status: "Withdrawn",
  });
  assert(!view(copy, student).rows.some((r) => r.id === task.id));
});
test("Application rules and payment boundaries", () => {
  const data = structuredClone(state),
    p = {
      kind: "placement",
      name: "Applicant",
      email: "demo@example.test",
      country: "Egypt",
      zone: "Africa/Cairo",
      program: "Islamic Studies",
      period: "Morning",
    };
  publicRequest(data, p);
  assert.throws(() => publicRequest(data, p));
  assert.throws(() =>
    publicRequest(data, { ...p, zone: "invented", email: "z@example.test" }),
  );
  assert.equal(
    view(data, teacher).rows.some((r) => r.kind === "placement"),
    false,
  );
  assert.throws(() =>
    operate(data, student, {
      action: "status",
      id: data.rows[0].id,
      status: "Closed",
    }),
  );
});
test("RLS and PostgreSQL transactional revision with simulated Supabase roles", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema storage;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);",
    );
    for (const file of readdirSync("supabase/migrations").sort())
      await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
    for (const u of users)
      await db.query("insert into auth.users values ($1)", [u.id]);
    await db.exec("set role service_role");
    async function commit() {
      return (
        await db.query("select public.academy_commit($1::jsonb) result", [
          JSON.stringify(state),
        ])
      ).rows[0].result;
    }
    assert.equal(await commit(), true);
    assert.equal(await commit(), false);
    const snap = (await db.query("select public.academy_snapshot() x")).rows[0]
      .x;
    assert.equal(snap.version, 1);
    assert.deepEqual(snap.rows, JSON.parse(JSON.stringify(state.rows)));
    await db.exec("reset role;set role anon");
    await assert.rejects(() =>
      db.query("select * from public.academy_records"),
    );
    await assert.rejects(() => db.query("select public.academy_snapshot()"));
    await db.exec("reset role;set role authenticated");
    for (const [u, count] of [
      [student, 4],
      [teacher, 3],
      [outsider, 0],
      [other, 0],
      [admin, state.rows.length],
    ]) {
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        u.id,
      ]);
      assert.equal(
        (await db.query("select * from public.academy_records")).rows.length,
        count,
        u.role,
      );
      await assert.rejects(() =>
        db.query("delete from public.academy_records"),
      );
      await assert.rejects(() =>
        db.query("select public.academy_commit($1::jsonb)", ["{}"]),
      );
    }
    await db.exec("reset role;set role service_role");
    state.version = 1;
    const quiz = create(teacher, "quiz", {
      title: "Word classes",
      body: "Pick",
      course: c.id,
      questions: [{ prompt: "Noun", options: ["كتاب", "يكتب"], correct: 0 }],
    });
    const grade = create(teacher, "evaluation", {
      course: c.id,
      student: student.id,
      title: "Review",
      score: 81,
    });
    const entry = state.rows.find((r) => r.kind === "enrollment");
    assert(await commit());
    async function readGrades() {
      await db.exec("reset role;set role authenticated");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        teacher.id,
      ]);
      const rows = (
        await db.query(
          "select id from public.academy_records where id in ($1,$2)",
          [grade.id, entry.id],
        )
      ).rows;
      await db.exec("reset role;set role service_role");
      return rows.length;
    }
    assert.equal(await readGrades(), 2);
    await db.exec("reset role;set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      student.id,
    ]);
    const rows = (
      await db.query(
        "select kind,data from public.academy_records where kind in ('quiz','quiz-key')",
      )
    ).rows;
    assert(rows.some((x) => x.data.id === quiz.id));
    assert(
      !JSON.stringify(rows).includes("correct") &&
        !rows.some((x) => x.kind === "quiz-key"),
    );
    await db.exec("reset role;set role service_role");
    state.version = 2;
    operate(state, admin, {
      action: "status",
      id: entry.id,
      status: "Withdrawn",
    });
    assert(await commit());
    assert.equal(await readGrades(), 0);
    state.version = 3;
    state.users[1].enabled = false;
    assert(await commit());
    await db.exec("reset role;set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      student.id,
    ]);
    assert.equal(
      (await db.query("select * from public.academy_records")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});

test("Permission updates restrict existing sessions, including edits and grades", () => {
  const s = structuredClone(state);
  s.users[1].enabled = true;
  const rule = {
    action: "permissions",
    role: "teacher",
    blocked: ["quiz", "grade", "session"],
  };
  assert.throws(() => operate(s, teacher, rule));
  assert.throws(() => operate(s, admin, { ...rule, role: "admin" }));
  assert.throws(() => operate(s, admin, { ...rule, blocked: ["system"] }));
  operate(s, admin, rule);
  assert.throws(() => operate(s, admin, rule));
  for (const item of [
    {
      action: "create",
      kind: "quiz",
      course: c.id,
      title: "Restricted",
      body: "Test",
    },
    { action: "edit", id: task.id, title: "Restricted", body: "Test" },
    { action: "grade", id: "invalid", score: 100 },
    { action: "reschedule", id: "invalid" },
  ])
    assert.throws(
      () => operate(s, teacher, item),
      (e) => e.status === 403,
    );
  assert.deepEqual(
    view(s, teacher).blocked,
    rule.blocked
      .slice()
      .sort(
        (a, b) =>
          ["session", "quiz", "grade"].indexOf(a) -
          ["session", "quiz", "grade"].indexOf(b),
      ),
  );
  assert(!view(s, teacher).rows.some((r) => r.kind === "permissions"));
  operate(s, admin, { ...rule, base: s.rows[0].id, blocked: [] });
  assert.deepEqual(view(s, teacher).blocked, []);
});

test("A conflict on a later week prevents partial scheduling", () => {
  const s = structuredClone(state);
  const input = {
    action: "create",
    kind: "session",
    course: c.id,
    title: "Reading",
    start: "2027-04-01T14:00Z",
    end: "2027-04-01T15:00Z",
  };
  const next = { start: "2027-04-08T14:00Z", end: "2027-04-08T15:00Z" };
  operate(s, admin, { ...input, ...next });
  const before = structuredClone(s);
  assert.throws(
    () => operate(s, teacher, { ...input, repeats: [next] }),
    (e) => e.status === 409,
  );
  assert.deepEqual(s, before);
  assert.throws(
    () => operate(s, teacher, { ...input, repeats: Array(13).fill(next) }),
    (e) => e.status === 400,
  );
});
test("Schedule requests enforce membership, review authority and duration", () => {
  const [admin, student, teacher, outsider] = users.map((x) => ({
    ...x,
    enabled: true,
  }));
  const course = record("course", "Class", "Published", admin.id, {
    teacher: teacher.id,
  });
  const lesson = record("session", "Demo", "Scheduled", teacher.id, {
    teacher: teacher.id,
    course: course.id,
    start: "2098-04-01T10:00:00.000Z",
    end: "2098-04-01T11:00:00.000Z",
  });
  const s = {
    users: users.map((u) => ({ ...u, enabled: true })),
    version: 0,
    rows: [
      course,
      lesson,
      record("enrollment", "Demo", "Active", admin.id, {
        student: student.id,
        course: course.id,
      }),
    ],
  };
  const p = {
    action: "requestTime",
    id: lesson.id,
    start: "2098-04-02T12:00:00Z",
    body: "Review",
  };
  assert.throws(() => operate(s, outsider, p));
  operate(s, student, p);
  assert.throws(() => operate(s, student, p));
  const ticket = s.rows.find((x) => x.kind === "ticket");
  const decision = { action: "reviewTime", id: ticket.id, approve: true };
  assert.throws(() => operate(s, teacher, decision));
  assert.throws(() =>
    operate(s, admin, { action: "status", id: ticket.id, status: "Resolved" }),
  );
  operate(s, admin, decision);
  assert.equal(lesson.end, "2098-04-02T13:00:00.000Z");
  assert.throws(() => operate(s, admin, decision));
  operate(s, teacher, { ...p, start: "2098-04-03T11:00:00Z" });
  operate(s, admin, {
    ...decision,
    approve: false,
    id: s.rows.find((x) => x.kind === "ticket").id,
  });
  assert.equal(lesson.end, "2098-04-02T13:00:00.000Z");
});

test("Learners cannot read hidden units or unopened quizzes, through the view or RLS", async () => {
  const [admin, student, teacher] = users.map((x) => ({ ...x, enabled: true }));
  const course = record("course", "Units", "Published", admin.id, {
    teacher: teacher.id,
  });
  course.unitHidden = [true, false];
  const lesson = (title, unitIndex, status = "Published") =>
    Object.assign(
      record("lesson", title, status, teacher.id, { course: course.id }),
      { unitIndex },
    );
  const hidden = lesson("Hidden unit", 0),
    open = lesson("Open unit", 1),
    draft = lesson("Draft lesson", 1, "Draft");
  const quiz = (title, props) =>
    record("quiz", title, "Published", teacher.id, {
      course: course.id,
      questions: [{ prompt: "Noun", options: ["كتاب", "يكتب"] }],
      ...props,
    });
  const onHidden = quiz("On hidden lesson", { ref: hidden.id }),
    onDraft = quiz("On draft lesson", { ref: draft.id }),
    future = quiz("Opens later", { start: "2098-01-01T09:00:00.000Z" }),
    past = quiz("Already open", { start: "2020-01-01T09:00:00.000Z" }),
    onOpen = quiz("On open lesson", { ref: open.id });
  const s = {
    version: 0,
    users: users.map((u) => ({ ...u, enabled: true })),
    rows: [
      course,
      hidden,
      open,
      draft,
      onHidden,
      onDraft,
      future,
      past,
      onOpen,
      record("enrollment", "Units", "Active", admin.id, {
        student: student.id,
        course: course.id,
      }),
    ],
  };
  const seen = view(s, student).rows,
    ids = new Set(seen.map((r) => r.id));
  for (const r of [hidden, draft, onHidden, onDraft])
    assert(!ids.has(r.id), r.title);
  for (const r of [open, past, onOpen, future]) assert(ids.has(r.id), r.title);
  assert.equal(seen.find((r) => r.id === future.id).questions, undefined);
  assert.equal(seen.find((r) => r.id === past.id).questions.length, 1);
  assert.equal(
    view(s, teacher).rows.find((r) => r.id === future.id).questions.length,
    1,
  );

  const db = new PGlite();
  try {
    await db.exec(
      "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema storage;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);",
    );
    for (const file of readdirSync("supabase/migrations").sort())
      await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
    for (const u of users)
      await db.query("insert into auth.users values ($1)", [u.id]);
    await db.exec("set role service_role");
    assert.equal(
      (
        await db.query("select public.academy_commit($1::jsonb) result", [
          JSON.stringify(s),
        ])
      ).rows[0].result,
      true,
    );
    const read = async (u) => {
      await db.exec("reset role;set role authenticated");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        u.id,
      ]);
      const rows = (
        await db.query(
          "select id::text from public.academy_records where kind in ('lesson','quiz')",
        )
      ).rows.map((r) => r.id);
      await db.exec("reset role");
      return new Set(rows);
    };
    const learner = await read(student);
    for (const r of [hidden, draft, onHidden, onDraft, future])
      assert(!learner.has(r.id), "RLS leaks " + r.title);
    for (const r of [open, past, onOpen])
      assert(learner.has(r.id), "RLS hides " + r.title);
    const staff = await read(teacher);
    for (const r of [hidden, onHidden, onDraft, future, past, onOpen])
      assert(staff.has(r.id), "teacher loses " + r.title);
  } finally {
    await db.close();
  }
});
