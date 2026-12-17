import { test } from "node:test";
import assert from "node:assert/strict";
import { view, operate, record } from "../lib/domain.ts";
import { normalize } from "../lib/assessment.ts";

function world() {
  const users = [
    "admin",
    "teacher",
    "teacher",
    "student",
    "student",
    "student",
  ].map((role, i) => ({
    id: crypto.randomUUID(),
    role,
    name: "Test " + i,
    email: "t" + i + "@academy.test",
    enabled: true,
    epoch: 1,
  }));
  const [admin, teacher, other, student, second, outsider] = users;
  const s = { version: 0, users, rows: [] };
  const run = (u, p) => operate(s, u, p);
  const create = (u, kind, p) => {
    run(u, { action: "create", kind, ...p });
    return s.rows.find((r) => r.kind === kind);
  };
  const course = create(admin, "course", {
    program: "Arabic Language",
    teacher: teacher.id,
    title: "Assessment course",
  });
  create(admin, "enrollment", { course: course.id, student: student.id });
  return {
    s,
    run,
    create,
    course,
    admin,
    teacher,
    other,
    student,
    second,
    outsider,
  };
}

const mixed = [
  { type: "single", prompt: "Noun", options: ["كتاب", "يكتب"], correct: 0 },
  {
    type: "multiple",
    prompt: "Verbs",
    options: ["ذهب", "قلم", "كتب"],
    correct: [0, 2],
    points: 2,
  },
  { type: "truefalse", prompt: "الشمس كوكب", correct: 1 },
  { type: "short", prompt: "Plural of كتاب", accepted: ["كُتُب"] },
  {
    type: "fill",
    prompt: "ذهب ___ إلى ___",
    accepted: [["الولد"], ["المدرسة", "مدرسة"]],
  },
  {
    type: "matching",
    prompt: "Match",
    pairs: [
      { left: "باب", right: "door" },
      { left: "قلم", right: "pen" },
    ],
  },
  { type: "ordering", prompt: "Order", items: ["أنا", "أحب", "العربية"] },
];

test("Teachers author every question type and learners never receive the key", () => {
  const w = world();
  const quiz = w.create(w.teacher, "quiz", {
    course: w.course.id,
    title: "Unit test",
    body: "Answer all",
    questions: mixed,
    mode: "Unit test",
    pass: 70,
    reveal: true,
  });
  assert.equal(quiz.questions.length, 7);
  assert.equal(quiz.mode, "Unit test");
  assert.equal(quiz.pass, 70);
  for (const q of quiz.questions)
    assert(!("correct" in q) && !("accepted" in q) && !("pairs" in q));
  const learner = view(w.s, w.student).rows;
  assert(learner.some((r) => r.id === quiz.id));
  assert(!learner.some((r) => r.kind === "quiz-key"));
  assert(view(w.s, w.teacher).rows.some((r) => r.kind === "quiz-key"));
  assert.throws(() =>
    w.create(w.other, "quiz", {
      course: w.course.id,
      title: "X",
      body: "Y",
      questions: mixed,
    }),
  );
  assert.throws(() =>
    w.create(w.student, "quiz", {
      course: w.course.id,
      title: "X",
      body: "Y",
      questions: mixed,
    }),
  );
  assert.throws(() =>
    w.create(w.teacher, "quiz", {
      course: w.course.id,
      title: "Bad",
      body: "Y",
      questions: [{ type: "fill", prompt: "no blank", accepted: [["a"]] }],
    }),
  );
});

test("The server grades each type, gives partial credit and ignores Arabic marks", () => {
  const w = world();
  const quiz = w.create(w.teacher, "quiz", {
    course: w.course.id,
    title: "Graded",
    body: "Answer all",
    questions: mixed,
    pass: 60,
    reveal: true,
  });
  const key = w.s.rows.find(
    (r) => r.kind === "quiz-key" && r.ref === quiz.id,
  ).key;
  const matching = key[5];
  const ordering = key[6];
  w.create(w.student, "submission", {
    ref: quiz.id,
    answers: [
      0,
      [2, 0],
      1,
      "كتب",
      ["الولد", "البيت"],
      matching,
      [ordering[1], ordering[0], ordering[2]],
    ],
  });
  const sub = w.s.rows.find((r) => r.kind === "submission");
  // points: 1+2+1+1+0.5+1+(1/3) = 6.83 of 8
  assert.equal(sub.status, "Graded");
  assert.equal(sub.score, 85);
  assert.match(sub.level, /Passed/);
  assert.match(sub.body, /المدرسة/);
  assert.throws(
    () =>
      w.create(w.student, "submission", {
        ref: quiz.id,
        answers: [0, [0], 0, "x", ["a", "b"], matching, ordering],
      }),
    /Already submitted/,
  );
  assert.equal(normalize("الْكِتَابُ"), "الكتاب");
});

test("Written answers wait for the teacher, and legacy keys still grade", () => {
  const w = world();
  const quiz = w.create(w.teacher, "quiz", {
    course: w.course.id,
    title: "Essay",
    body: "Write",
    questions: [
      { prompt: "Pick", options: ["أ", "ب"], correct: 1 },
      { type: "essay", prompt: "Describe your day", points: 4 },
    ],
  });
  w.create(w.student, "submission", {
    ref: quiz.id,
    answers: [1, "ذهبت إلى المدرسة"],
  });
  const sub = w.s.rows.find((r) => r.kind === "submission");
  assert.equal(sub.status, "Submitted");
  assert.equal(sub.score, undefined);
  w.run(w.teacher, { action: "grade", id: sub.id, score: 90, level: "Good" });
  assert.equal(w.s.rows.find((r) => r.id === sub.id).status, "Graded");

  const legacy = w.create(w.teacher, "quiz", {
    course: w.course.id,
    title: "Imported",
    body: "Pick",
    questions: [{ prompt: "Noun", options: ["كتاب", "يكتب"], correct: 0 }],
  });
  const keyRow = w.s.rows.find(
    (r) => r.kind === "quiz-key" && r.ref === legacy.id,
  );
  assert.deepEqual(keyRow.correct, [0]);
  delete keyRow.key; // imported drafts only carry `correct`
  w.create(w.student, "submission", { ref: legacy.id, answers: [0] });
  assert.equal(
    w.s.rows.find((r) => r.kind === "submission" && r.ref === legacy.id).score,
    100,
  );
});

test("Time limits, opening dates and quiz edits are enforced on the server", () => {
  const w = world();
  const quiz = w.create(w.teacher, "quiz", {
    course: w.course.id,
    title: "Timed",
    body: "Ten minutes",
    minutes: 10,
    questions: [{ prompt: "Pick", options: ["أ", "ب"], correct: 0 }],
  });
  assert.throws(
    () => w.create(w.student, "submission", { ref: quiz.id, answers: [0] }),
    /Start the quiz/,
  );
  assert.throws(() => w.run(w.outsider, { action: "startQuiz", id: quiz.id }));
  w.run(w.student, { action: "startQuiz", id: quiz.id });
  const attempt = w.s.rows.find((r) => r.kind === "attempt");
  assert(view(w.s, w.student).rows.some((r) => r.id === attempt.id));
  attempt.start = new Date(Date.now() - 13 * 60000).toISOString();
  assert.throws(
    () => w.create(w.student, "submission", { ref: quiz.id, answers: [0] }),
    /Time limit/,
  );

  const later = w.create(w.teacher, "quiz", {
    course: w.course.id,
    title: "Later",
    body: "Opens tomorrow",
    start: new Date(Date.now() + 86400000).toISOString(),
    questions: [{ prompt: "Pick", options: ["أ", "ب"], correct: 0 }],
  });
  assert.throws(
    () => w.create(w.student, "submission", { ref: later.id, answers: [0] }),
    /Not open yet/,
  );

  w.run(w.teacher, {
    action: "editQuiz",
    id: later.id,
    title: "Later",
    body: "Edited",
    questions: [{ type: "truefalse", prompt: "صح؟", correct: 0 }],
  });
  assert.equal(
    w.s.rows.find((r) => r.id === later.id).questions[0].type,
    "truefalse",
  );
  assert.throws(() =>
    w.run(w.other, {
      action: "editQuiz",
      id: later.id,
      title: "X",
      body: "Y",
      questions: mixed,
    }),
  );
  const open = w.create(w.teacher, "quiz", {
    course: w.course.id,
    title: "Answered",
    body: "B",
    questions: [{ prompt: "Pick", options: ["أ", "ب"], correct: 0 }],
  });
  w.create(w.student, "submission", { ref: open.id, answers: [0] });
  assert.throws(
    () =>
      w.run(w.teacher, {
        action: "editQuiz",
        id: open.id,
        title: "X",
        body: "Y",
        questions: mixed,
      }),
    /Responses exist/,
  );
});

test("Admins enroll many students and reassign teachers with their future sessions", () => {
  const w = world();
  assert.throws(() =>
    w.run(w.teacher, {
      action: "enrollMany",
      course: w.course.id,
      students: [w.second.id],
    }),
  );
  w.run(w.admin, {
    action: "enrollMany",
    course: w.course.id,
    students: [w.student.id, w.second.id, w.outsider.id],
  });
  const active = w.s.rows.filter(
    (r) =>
      r.kind === "enrollment" &&
      r.course === w.course.id &&
      r.status === "Active",
  );
  assert.equal(active.length, 3);
  assert.throws(() =>
    w.run(w.admin, {
      action: "enrollMany",
      course: w.course.id,
      students: [w.teacher.id],
    }),
  );
  const start = new Date(Date.now() + 2 * 86400000);
  const session = w.create(w.teacher, "session", {
    course: w.course.id,
    title: "Live",
    start: start.toISOString(),
    end: new Date(start.getTime() + 3600000).toISOString(),
  });
  assert.throws(() =>
    w.run(w.teacher, {
      action: "assignTeacher",
      course: w.course.id,
      teacher: w.other.id,
    }),
  );
  w.run(w.admin, {
    action: "assignTeacher",
    course: w.course.id,
    teacher: w.other.id,
  });
  assert.equal(w.s.rows.find((r) => r.id === w.course.id).teacher, w.other.id);
  assert.equal(w.s.rows.find((r) => r.id === session.id).teacher, w.other.id);
  assert(view(w.s, w.other).rows.some((r) => r.id === session.id));
  assert(!view(w.s, w.teacher).rows.some((r) => r.id === session.id));

  // A clash in the new teacher's calendar stops the whole change.
  const c2 = record("course", "Other", "Published", w.admin.id, {
    program: "Islamic Studies",
    teacher: w.teacher.id,
  });
  w.s.rows.unshift(c2);
  w.s.rows.unshift(
    record("session", "Clash", "Scheduled", w.admin.id, {
      course: c2.id,
      teacher: w.teacher.id,
      start: session.start,
      end: session.end,
    }),
  );
  assert.throws(
    () =>
      w.run(w.admin, {
        action: "assignTeacher",
        course: w.course.id,
        teacher: w.teacher.id,
      }),
    /Teacher already has a session/,
  );
});

test("Course builder keeps lesson types, live times and hidden units", () => {
  const w = world();
  const build = (units, extra = {}) =>
    w.run(w.admin, {
      action: "buildCourse",
      title: "Built",
      teacher: w.teacher.id,
      program: "Qur’an & Tajweed",
      mode: "Hybrid",
      status: "Published",
      units,
      ...extra,
    });
  assert.throws(
    () =>
      build([
        {
          title: "U1",
          lessons: [
            {
              title: "Live",
              mode: "Live",
              status: "Published",
              url: "https://meet.example.test/x",
            },
          ],
        },
      ]),
    /meeting link and start time/,
  );
  build([
    {
      title: "U1",
      body: "Introduction",
      lessons: [
        {
          title: "Slides",
          mode: "Presentation",
          status: "Published",
          url: "https://example.test/deck",
        },
        {
          title: "Live",
          mode: "Live",
          status: "Published",
          url: "https://meet.example.test/x",
          start: "2027-01-10T10:00:00Z",
        },
      ],
    },
    {
      title: "U2",
      hidden: true,
      lessons: [
        { title: "Later", mode: "Article", status: "Published", body: "نص" },
      ],
    },
  ]);
  const built = w.s.rows.find(
    (r) => r.kind === "course" && r.title === "Built",
  );
  assert.deepEqual(built.unitHidden, [false, true]);
  assert.deepEqual(built.unitNotes, ["Introduction", ""]);
  w.run(w.admin, {
    action: "enrollMany",
    course: built.id,
    students: [w.student.id],
  });
  const seen = view(w.s, w.student).rows.filter(
    (r) => r.kind === "lesson" && r.course === built.id,
  );
  assert.deepEqual(seen.map((r) => r.title).sort(), ["Live", "Slides"]);
  assert.equal(
    seen.find((r) => r.title === "Live").start,
    "2027-01-10T10:00:00.000Z",
  );
  assert.equal(
    view(w.s, w.teacher).rows.filter(
      (r) => r.kind === "lesson" && r.course === built.id,
    ).length,
    3,
  );
});

test("Only administrators build courses; prices and sales are checked", () => {
  const w = world();
  const lesson = (t) => ({
    title: t,
    mode: "Text",
    status: "Published",
    body: "Notes " + t,
  });
  const base = {
    action: "buildCourse",
    title: "Wizard course",
    program: "Arabic Language",
    mode: "Self-paced",
    teacher: w.teacher.id,
    summary: "A first course in everyday Arabic.",
    audience: "Adult beginners",
    units: [{ title: "U1", lessons: [lesson("A"), lesson("B"), lesson("C")] }],
  };
  // Teachers and students cannot build or publish courses.
  assert.throws(() => w.run(w.teacher, { ...base, status: "Draft" }));
  assert.throws(() => w.run(w.student, { ...base, status: "Draft" }));
  // The sale price must be lower than the price.
  assert.throws(
    () =>
      w.run(w.admin, {
        ...base,
        status: "Published",
        amount: "50",
        salePrice: "60",
      }),
    /lower/,
  );
  assert.throws(
    () => w.run(w.admin, { ...base, status: "Review" }),
    /valid option/,
  );
  w.run(w.admin, {
    ...base,
    status: "Published",
    amount: "120",
    currency: "USD",
    salePrice: "90",
    certificate: true,
  });
  const c = w.s.rows.find(
    (r) => r.kind === "course" && r.title === "Wizard course",
  );
  assert.equal(c.status, "Published");
  assert.equal(c.amount, 120);
  assert.equal(c.salePrice, 90);
  assert.equal(c.summary, "A first course in everyday Arabic.");
  assert.equal(c.certificate, true);
  // The assigned teacher sees the published course; a free course stores no price.
  assert.ok(view(w.s, w.teacher).rows.some((r) => r.id === c.id));
  w.run(w.admin, { ...base, title: "Free course", status: "Draft" });
  assert.equal(w.s.rows.find((r) => r.title === "Free course").amount, 0);
  assert.ok(!view(w.s, w.teacher).rows.some((r) => r.title === "Free course"));
});

test("Article text is escaped, links stay inside the academy, and one language fills both", async () => {
  const { formatArticle } = await import("../lib/rich.ts");
  const { tidyArticle, keepLinks } = await import("../lib/article.ts");
  const esc = (v) =>
    String(v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  const html = formatArticle(
    'Intro <script>alert(1)</script> **bold**\n\n- one\n- two\n\n1. first\n\n### Sub\nSee [programs](/programs) and [x](javascript:alert(1)) [y](/p" onmouseover="z)',
    (p) => "/ar" + p,
    esc,
  );
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("<strong>bold</strong>"));
  assert.ok(html.includes("<ul><li>one</li><li>two</li></ul>"));
  assert.ok(html.includes("<ol><li>first</li></ol>"));
  assert.ok(html.includes("<h3>Sub</h3>"));
  assert.ok(html.includes('<a href="/ar/programs">programs</a>'));
  assert.ok(!html.includes('javascript:alert(1)"'));
  assert.ok(!html.includes('href="/ar/p"'));
  assert.equal(
    keepLinks("[a](/pricing) [b](https://evil.test) [c](/unknown)"),
    "[a](/pricing) b c",
  );
  const a = tidyArticle(
    {
      slug: "Letters At Home!",
      title_ar: "الحروف في البيت",
      sections: [
        {
          heading_ar: "مقدمة",
          body_ar: "نص [برامجنا](/programs)",
          heading_en: "",
          body_en: "",
        },
      ],
      faq: [{ q_ar: "سؤال؟", a_ar: "جواب.", q_en: "", a_en: "" }],
    },
    "ar",
  );
  assert.equal(a.slug, "letters-at-home");
  assert.deepEqual(a.sections[0].en, a.sections[0].ar);
  assert.equal(a.title, "الحروف في البيت");
  assert.equal(a.faq.length, 1);
});
