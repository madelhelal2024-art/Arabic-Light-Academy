import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { operate, view } from "../lib/domain.ts";
const db = new PGlite();
try {
  await db.exec(
    "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema storage;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);",
  );
  for (const file of readdirSync("supabase/migrations").sort())
    await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
  const users = ["admin", "teacher", "student"].map((role) => ({
    role,
    id: crypto.randomUUID(),
    email: role + "@academy.test",
    enabled: true,
    epoch: 1,
    name: role,
  }));
  for (const u of users)
    await db.query("insert into auth.users values ($1)", [u.id]);
  await db.query("select public.academy_commit($1::jsonb)", [
    JSON.stringify({ users, version: 0, rows: [] }),
  ]);
  const raw = readFileSync(process.argv[2]);
  const sql = readFileSync("scripts/import-drafts.sql", "utf8").replace(
    "__BASE64_JSON__",
    raw.toString("base64"),
  );
  await db.exec(sql);
  await assert.rejects(() => db.exec(sql));
  const state = (await db.query("select public.academy_snapshot() x")).rows[0]
    .x;
  assert.equal(state.version, 2);
  assert.equal(state.rows.length, JSON.parse(raw).length);
  const [admin, teacher, student] = users;
  for (const user of [teacher, student])
    assert.equal(view(state, user).rows.length, 0);
  for (const c of state.rows.filter((x) => x.kind === "course")) {
    const units = c.units.map((title) => ({ title, lessons: [] }));
    for (const l of state.rows.filter(
      (x) => x.course === c.id && x.kind === "lesson",
    ))
      units[l.unitIndex].lessons.push(l);
    const data = {
      ...c,
      units,
      teacher: teacher.id,
      action: "buildCourse",
      visibleQuizzes: [],
    };
    operate(state, admin, data);
    const quiz = state.rows.find(
      (r) => r.kind === "quiz" && r.course === c.id && !r.needsReview,
    );
    if (quiz) {
      const lesson = units
        .flatMap((u) => u.lessons)
        .find((l) => l.id === quiz.ref);
      assert.ok(lesson);
      operate(state, admin, {
        ...data,
        updated: c.updated,
        status: "Published",
        student: student.id,
        visibleQuizzes: [quiz.id],
        units: units.map((u) => ({
          ...u,
          lessons: u.lessons.map((l) =>
            l !== lesson
              ? l
              : { ...l, status: "Published", mode: "Text", body: quiz.title },
          ),
        })),
      });
      const visible = view(state, student).rows;
      assert.ok(visible.some((r) => r.id === quiz.id));
      assert.ok(
        !visible.some((r) => r.kind === "quiz-key" || r.status === "Draft"),
      );
    }
  }
  console.log(
    "Verified draft isolation, duplicate rollback, builder round trips and quiz visibility",
    state.rows.length,
  );
} finally {
  await db.close();
}
