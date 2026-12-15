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
