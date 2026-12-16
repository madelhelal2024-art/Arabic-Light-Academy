export type Role = "admin" | "teacher" | "student";
export type User = {
  id: string;
  role: Role;
  name: string;
  email: string;
  enabled: boolean;
  hash?: string;
  epoch: number;
};
export type Question = { prompt: string; options: string[] };
export type Row = {
  id: string;
  kind: string;
  title: string;
  status: string;
  created: string;
  updated: string;
  author: string;
  student?: string;
  teacher?: string;
  course?: string;
  ref?: string;
  body?: string;
  url?: string;
  start?: string;
  end?: string;
  amount?: number;
  hours?: number;
  score?: number;
  file?: string;
  mode?: string;
  level?: string;
  email?: string;
  country?: string;
  zone?: string;
  period?: string;
  program?: string;
  page?: any;
  slug?: string;
  blocked?: string[];
  questions?: Question[];
  correct?: number[];
  series?: string;
  units?: string[];
  unitIndex?: number;
  position?: number;
  minutes?: number;
  titleAr?: string;
  goals?: string;
  language?: string;
  requirements?: string;
  sourceId?: number;
  required?: boolean;
  needsReview?: boolean;
};
export type State = { version: number; users: User[]; rows: Row[] };
export const programs = [
  "Arabic Language",
  "Islamic Studies",
  "Qur’anic Arabic",
  "Qur’an & Tajweed",
];
export class Failure extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
export function check(
  ok: unknown,
  message = "Access denied",
  status = 403,
): asserts ok {
  if (!ok) throw new Failure(message, status);
}
export function str(v: unknown, max = 140, required = false) {
  check(typeof v === "string" || v == null, "Invalid text", 400);
  let t = (v || "").trim();
  check(
    t.length <= max && (!required || t),
    "Check required fields and length",
    400,
  );
  return t;
}
export function choice(v: unknown, items: string[]) {
  check(
    typeof v === "string" && items.includes(v),
    "Select a valid option",
    400,
  );
  return v;
}
export function mail(v: unknown) {
  let t = str(v, 160, true).toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t), "Invalid email", 400);
  return t;
}
export function safeUrl(v: unknown, internal = true) {
  let u = str(v, 1200);
  if (!u) return "";
  check(!/[\s\\\u0000-\u001f]/.test(u), "Invalid URL", 400);
  if (internal && (/^\/(?!\/)/.test(u) || /^mailto:[\w.+-]+@[\w.-]+$/.test(u)))
    return u;
  let parsed: URL;
  try {
    parsed = new URL(u);
  } catch {
    throw new Failure("Use an HTTPS URL");
  }
  check(
    parsed.protocol === "https:" && !parsed.username && !parsed.password,
    "Use HTTPS without credentials",
    400,
  );
  return parsed.href;
}
function num(v: unknown, max: number, min = 0) {
  let n = Number(v);
  check(
    v != null && v !== "" && Number.isFinite(n) && n >= min && n <= max,
    "Check the numeric value",
    400,
  );
  return n;
}
function date(v: unknown) {
  let dt = new Date(str(v, 50, true));
  check(Number.isFinite(dt.valueOf()), "Invalid date", 400);
  return dt.toISOString();
}
function active(s: State, u: User, c?: string) {
  const course = s.rows.find(
    (r) => r.kind === "course" && r.id === c && r.status === "Published",
  );
  return (
    !!course &&
    (u.role === "teacher"
      ? course.teacher === u.id
      : s.rows.some(
          (r) =>
            r.kind === "enrollment" &&
            r.course === c &&
            r.student === u.id &&
            r.status === "Active",
        ))
  );
}
export function enrolled(s: State, c?: string, id?: string) {
  return s.rows.some(
    (r) =>
      r.kind === "enrollment" &&
      r.course === c &&
      r.student === id &&
      r.status === "Active",
  );
}
export function entitled(s: State, id: string, b: Row) {
  return (
    b.kind === "book" &&
    b.status === "Published" &&
    (!b.amount ||
      s.rows.some(
        (r) =>
          r.student === id &&
          ((r.kind === "order" && r.ref === b.id && r.status === "Approved") ||
            (r.kind === "subscription" &&
              r.status === "Active" &&
              r.mode === "Library" &&
              Date.parse(r.end!) > Date.now() &&
              b.mode === "Included")),
      ))
  );
}
export const controls = {
  teacher: {
    session: "Schedule and reschedule lessons",
    attendance: "Record attendance and lesson notes",
    lesson: "Write curriculum lessons",
    resource: "Share learning resources and upload files",
    assignment: "Set assignments",
    quiz: "Create quizzes",
    grade: "Grade responses",
    evaluation: "Record academic evaluations",
    announcement: "Send course announcements",
    message: "Send direct messages",
  },
  student: {
    submission: "Submit assignments and quizzes",
    order: "Request book purchases",
    message: "Send direct messages",
    goal: "Add study goals",
    note: "Write study notes",
    ticket: "Open support requests",
  },
};
function restrictions(s: State, role: Role): string[] {
  return role === "admin"
    ? []
    : s.rows.find((r) => r.kind === "permissions" && r.ref === role)?.blocked ||
        [];
}
export function ensureAllowed(s: State, u: User, action: string) {
  check(
    !restrictions(s, u.role).includes(action),
    "This action has been disabled by the academy.",
    403,
  );
}
export const noSecrets = ({ hash: _hash, epoch: _epoch, ...u }: User) => u;
export function view(s: State, u: User) {
  check(u?.enabled);
  let admin = u.role === "admin",
    teacher = u.role === "teacher";
  const courses = s.rows
    .filter((r) => r.kind === "course" && active(s, u, r.id))
    .map((r) => r.id);
  const peers = new Set([
    u.id,
    ...s.users.filter((x) => x.role === "admin" && x.enabled).map((x) => x.id),
  ]);
  for (let r of s.rows) {
    if (
      teacher &&
      r.kind === "enrollment" &&
      r.status === "Active" &&
      courses.includes(r.course!)
    )
      peers.add(r.student!);
    if (!teacher && r.kind === "course" && courses.includes(r.id))
      peers.add(r.teacher!);
  }
  const rows = s.rows
    .filter((r) => {
      if (admin) return true;
      if (r.kind === "book") return r.status === "Published";
      if (r.kind === "course") return courses.includes(r.id);
      if (["message", "notice"].includes(r.kind))
        return r.ref === u.id || r.author === u.id;
      if (
        [
          "payment",
          "subscription",
          "certificate",
          "order",
          "note",
          "goal",
          "ticket",
        ].includes(r.kind)
      )
        return r.student === u.id || r.author === u.id;
      if (!courses.includes(r.course!)) return false;
      if (r.kind === "quiz-key") return teacher;
      if (r.kind === "enrollment")
        return r.status === "Active" && (teacher || r.student === u.id);
      if (["submission", "attendance", "evaluation"].includes(r.kind))
        return teacher
          ? peers.has(r.student!) && enrolled(s, r.course, r.student)
          : r.student === u.id;
      return (
        [
          "lesson",
          "resource",
          "assignment",
          "quiz",
          "session",
          "announcement",
        ].includes(r.kind) &&
        (teacher || r.status !== "Draft")
      );
    })
    .map((r) =>
      r.kind === "book" && !admin && !entitled(s, u.id, r)
        ? { ...r, url: "", file: "" }
        : r,
    );
  return {
    users: s.users
      .filter((x) => admin || (peers.has(x.id) && x.enabled))
      .map((x) => ({
        ...noSecrets(x),
        email: admin || x.id === u.id ? x.email : "",
      })),
    rows,
    me: noSecrets(u),
    blocked: restrictions(s, u.role),
    version: s.version,
  };
}
export function record(
  kind: string,
  title: string,
  status: string,
  author: string,
  props: Partial<Row> = {},
): Row {
  const now = new Date().toISOString();
  return {
    kind,
    title,
    status,
    author,
    created: now,
    updated: now,
    id: crypto.randomUUID(),
    ...props,
  };
}
export function publicRequest(s: State, p: any) {
  choice(p.kind, ["contact", "placement"]);
  const email = mail(p.email),
    title = str(p.name, 100, true),
    program = choice(p.program, programs);
  check(!p.website, "Invalid field", 400);
  check(
    !s.rows.some(
      (r) =>
        r.kind === p.kind &&
        r.email === email &&
        Date.now() - Date.parse(r.created) < 60000,
    ),
    "Please wait a minute before sending another request.",
    429,
  );
  if (p.kind === "contact")
    s.rows.unshift(
      record("contact", title, "New", "visitor", {
        email,
        program,
        body: str(p.body, 3000, true),
      }),
    );
  else {
    const zone = str(p.zone, 80, true);
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
    } catch {
      throw new Failure("Invalid time zone");
    }
    s.rows.unshift(
      record("placement", title, "New", "visitor", {
        email,
        program,
        zone,
        country: str(p.country, 80, true),
        period: choice(p.period, ["Morning", "Evening"]),
      }),
    );
  }
}
export function operate(s: State, u: User, p: any) {
  check(u?.enabled);
  let admin = u.role === "admin",
    teacher = u.role === "teacher",
    student = u.role === "student";
  const find = (id: string, kind?: string) => {
    let r = s.rows.find((x) => x.id === id && (!kind || x.kind === kind));
    check(r, "Record not found", 404);
    return r;
  };
  const account = (id: string, role?: Role) => {
    const x = s.users.find(
      (x) => x.id === id && x.enabled && (!role || x.role === role),
    );
    check(x, "Account unavailable", 400);
    return x;
  };
  const add = (
    kind: string,
    title: string,
    status: string,
    props: Partial<Row>,
  ) => {
    const r = record(kind, title, status, u.id, props);
    s.rows.unshift(r);
    return r;
  };
  const patch = (r: Row, changes: Partial<Row>) =>
    Object.assign(r, changes, { updated: new Date().toISOString() });
  const notify = (id: string, title: string, body = "") =>
    add("notice", title, "Unread", { ref: id, body });
  const body = () => str(p.body, 8000),
    title = () => str(p.title, 160, true),
    url = () => safeUrl(p.url, false);
  const media = () => {
    if (!p.file) return "";
    ensureAllowed(s, u, "resource");
    let item = find(p.file, "file");
    check(item.author === u.id || admin);
    return item.id;
  };
  if (p.action === "buildCourse") {
    check(admin);
    const old = p.id ? find(p.id, "course") : undefined;
    check(
      !old || p.updated === old.updated,
      "Course changed. Refresh before editing.",
      409,
    );
    const status = choice(p.status, ["Draft", "Published"]);
    const fields = {
      title: title(),
      body: body(),
      titleAr: str(p.titleAr, 160),
      goals: str(p.goals, 1500),
      language: str(p.language, 80),
      requirements: str(p.requirements, 2000),
      teacher: account(p.teacher, "teacher").id,
      program: choice(p.program, programs),
      level: str(p.level, 90),
      mode: choice(p.mode, ["Live", "Self-paced", "Hybrid"]),
      status,
    };
    check(Array.isArray(p.units), "Invalid units", 400);
    const previous = s.rows.filter(
      (r) => old && r.kind === "lesson" && r.course === old.id,
    );
    const pending = new Set(previous.map((r) => r.id));
    const units: string[] = [];
    const lessons: {
      existing?: Row;
      props: Partial<Row> & { title: string; status: string };
    }[] = [];
    for (const unit of p.units) {
      const unitIndex = units.length;
      units.push(str(unit.title, 160, true));
      check(Array.isArray(unit.lessons), "Invalid lessons", 400);
      for (const l of unit.lessons) {
        const existing = previous.find((x) => x.id === l.id);
        check(
          !l.id ||
            (existing &&
              pending.delete(l.id) &&
              l.updated === existing.updated),
          "Lesson changed. Refresh before editing.",
          409,
        );
        const mode = choice(l.mode, ["Text", "Video", "Audio", "PDF", "Link"]);
        const url = safeUrl(l.url, false);
        const body = str(l.body, 8000);
        const visibility = choice(l.status, ["Published", "Draft"]);
        check(
          status === "Draft" ||
            visibility === "Draft" ||
            !!existing?.file ||
            (mode === "Text" ? !!body : !!url),
          "Add lesson text or a media link before publishing.",
          400,
        );
        lessons.push({
          existing,
          props: {
            title: str(l.title, 160, true),
            body,
            url,
            unitIndex,
            position: lessons.length,
            status: visibility,
            mode,
            minutes: num(l.minutes ?? 0, 1440),
            required: l.required === true,
          },
        });
      }
    }
    check(
      !pending.size,
      "Existing lessons must be retained. Hide them instead.",
      409,
    );
    const c = old
      ? patch(old, { ...fields, units })
      : add("course", fields.title, status, { ...fields, units });
    for (const { existing, props } of lessons) {
      if (existing) patch(existing, props);
      else add("lesson", props.title, props.status, { ...props, course: c.id });
    }
    if (Array.isArray(p.visibleQuizzes)) {
      const links = new Map(previous.map((l) => [l.id, l]));
      for (const quiz of s.rows) {
        if (
          quiz.kind !== "quiz" ||
          quiz.course !== c.id ||
          !quiz.ref ||
          !links.has(quiz.ref)
        )
          continue;
        const enabled = p.visibleQuizzes.includes(quiz.id);
        check(
          !enabled ||
            (!quiz.needsReview &&
              quiz.questions?.length &&
              links.get(quiz.ref)?.status === "Published"),
          "Review the quiz and make its lesson visible before enabling it.",
          400,
        );
        patch(quiz, { status: enabled ? "Published" : "Draft" });
      }
    }
    if (p.student) {
      check(status === "Published", "Publish before enrollment.", 400);
      operate(s, u, {
        action: "create",
        kind: "enrollment",
        course: c.id,
        student: p.student,
      });
    }
    return;
  }
  if (p.action === "rename") {
    check(admin);
    const target = s.users.find((x) => x.id === p.id);
    check(target, "Profile not found", 404);
    target.name = str(p.name, 90, true);
    return;
  }
  if (p.action === "permissions") {
    check(admin);
    const role = choice(p.role, [
      "teacher",
      "student",
    ]) as keyof typeof controls;
    const old = s.rows.find((r) => r.kind === "permissions" && r.ref === role);
    check(
      (old?.id || "") === (p.base || ""),
      "Permissions changed. Refresh to review them.",
      409,
    );
    const keys = Object.keys(controls[role]);
    check(
      Array.isArray(p.blocked) && p.blocked.length <= keys.length,
      "Invalid permissions",
      400,
    );
    const blocked = keys.filter((key) => p.blocked.includes(key));
    check(blocked.length === p.blocked.length, "Check permissions", 400);
    if (old) patch(old, { kind: "prior-permissions", status: "Previous" });
    add("permissions", role + " permissions", "Current", {
      ref: role,
      blocked,
    });
    return;
  }
  if (p.action === "create") ensureAllowed(s, u, p.kind);
  if (p.action === "reschedule") ensureAllowed(s, u, "session");
  if (p.action === "grade") ensureAllowed(s, u, "grade");
  if (p.action === "edit") {
    const r = find(p.id);
    ensureAllowed(s, u, r.kind);
    const learning = [
      "lesson",
      "assignment",
      "quiz",
      "resource",
      "announcement",
    ];
    check(
      (admin && ["course", "book"].includes(r.kind)) ||
        ((learning.includes(r.kind) || r.kind === "session") &&
          (admin || (teacher && active(s, u, r.course)))),
    );
    patch(r, {
      title: title(),
      body: str(p.body, 8000, learning.includes(r.kind)),
    });
    return;
  }
  if (p.action === "toggle") {
    check(admin && p.id !== u.id);
    let x = s.users.find((x) => x.id === p.id);
    check(x);
    x.enabled = !x.enabled;
    x.epoch++;
    return;
  }
  if (p.action === "read") {
    let r = find(p.id);
    check(["notice", "message"].includes(r.kind) && r.ref === u.id);
    patch(r, { status: "Read" });
    return;
  }
  if (p.action === "grade") {
    let r = find(p.id, "submission");
    check(
      admin ||
        (teacher && active(s, u, r.course) && enrolled(s, r.course, r.student)),
    );
    patch(r, {
      status: "Graded",
      score: num(p.score, 100),
      level: str(p.level, 2000),
    });
    notify(r.student!, "Feedback · " + r.title, r.score + "/100");
    return;
  }
  if (p.action === "status") {
    check(admin);
    let r = find(p.id);
    const choices: Record<string, string[]> = {
      placement: ["New", "Contacted", "Assessed", "Closed"],
      contact: ["New", "Replied", "Closed"],
      course: ["Published", "Draft", "Archived"],
      book: ["Published", "Draft", "Archived"],
      enrollment: ["Active", "Withdrawn"],
      session: ["Scheduled", "Completed", "Cancelled"],
      subscription: ["Active", "Cancelled"],
      ticket: ["New", "In progress", "Resolved"],
      order: ["Approved", "Rejected", "Revoked"],
      payment: ["Pending", "Confirmed", "Refunded"],
    };
    check(r.mode !== "Schedule request");
    const status = choice(p.status, choices[r.kind] || []);
    if (r.kind === "course" && status === "Published" && r.sourceId)
      check(r.teacher, "Select an instructor in Build first.", 400);
    if (r.kind === "placement" || r.kind === "ticket")
      r.level = str(p.level, 1200);
    if (r.kind === "session" && status !== "Cancelled") conflicts(s, r, r.id);
    if (r.kind === "enrollment" && status === "Active") {
      check(
        !s.rows.some(
          (x) =>
            x.id !== r.id &&
            x.kind === "enrollment" &&
            x.course === r.course &&
            x.student === r.student &&
            x.status === "Active",
        ),
        "Already enrolled",
        409,
      );
      for (let event of s.rows.filter(
        (x) =>
          x.kind === "session" &&
          x.course === r.course &&
          x.status === "Scheduled",
      ))
        studentConflict(s, event, r.student!);
    }
    if (r.student && status !== r.status)
      notify(
        r.student,
        r.title + " · " + status,
        r.kind === "ticket" ? r.level : "",
      );
    patch(r, { status });
    return;
  }
  if (p.action === "requestTime") {
    ensureAllowed(s, u, student ? "ticket" : "session");
    const r = find(p.id, "session"),
      start = date(p.start);
    check(
      !admin &&
        active(s, u, r.course) &&
        r.status === "Scheduled" &&
        Date.parse(r.start!) > Date.now(),
    );
    check(
      Date.parse(start) > Date.now() && start !== r.start,
      "Choose a different future start",
      400,
    );
    check(
      !s.rows.some(
        (x) =>
          x.kind === "ticket" &&
          x.ref === r.id &&
          x.author === u.id &&
          x.status === "New",
      ),
      "Already requested",
      409,
    );
    const end = new Date(
      Date.parse(start) + Date.parse(r.end!) - Date.parse(r.start!),
    ).toISOString();
    conflicts(s, { ...r, start, end }, r.id);
    add("ticket", "Move · " + r.title, "New", {
      mode: "Schedule request",
      ref: r.id,
      student: student ? u.id : undefined,
      teacher: teacher ? u.id : undefined,
      start,
      end,
      period: r.start,
      body: str(p.body, 500, true),
    });
    return;
  }
  if (p.action === "reviewTime") {
    check(admin);
    const x = find(p.id, "ticket");
    check(x.mode === "Schedule request" && x.status === "New");
    const approved = p.approve === true;
    if (approved) {
      const r = find(x.ref!, "session");
      check(
        r.status === "Scheduled" &&
          r.start === x.period &&
          Date.parse(x.start!) > Date.now() &&
          Date.parse(r.start!) > Date.now() &&
          active(s, account(x.author), r.course) &&
          Date.parse(r.end!) - Date.parse(r.start!) ===
            Date.parse(x.end!) - Date.parse(x.start!),
        "Schedule changed. Decline and request again.",
        409,
      );
      operate(s, u, {
        action: "reschedule",
        id: r.id,
        start: x.start,
        end: x.end,
      });
      notify(r.teacher!, "New time · " + r.title, x.start!);
    }
    patch(x, { status: approved ? "Approved" : "Declined" });
    notify(x.author, x.status + " · " + x.title, x.start!);
    return;
  }
  if (p.action === "reschedule") {
    let r = find(p.id, "session");
    check(admin || (teacher && active(s, u, r.course)));
    let next = {
      ...r,
      status: "Scheduled",
      start: date(p.start),
      end: date(p.end),
    };
    conflicts(s, next, r.id);
    patch(r, next);
    for (const e of s.rows.filter(
      (x) =>
        x.kind === "enrollment" &&
        x.status === "Active" &&
        x.course === r.course,
    ))
      notify(e.student!, "Rescheduled · " + r.title, next.start!);
    return;
  }
  check(p.action === "create", "Unknown action", 400);
  const k = str(p.kind, 35, true);
  if (k === "message") {
    let recipient = account(p.ref);
    check(
      view(s, u).users.some((a) => a.id === recipient.id) &&
        recipient.id !== u.id,
    );
    add(k, title(), "Unread", {
      body: str(p.body, 5000, true),
      ref: recipient.id,
    });
    return;
  }
  if (["ticket", "note", "goal"].includes(k)) {
    check(student);
    add(k, title(), "New", { student: u.id, body: body() });
    return;
  }
  if (k === "order") {
    check(student);
    let b = find(p.ref, "book");
    check(
      b.status === "Published" &&
        !entitled(s, u.id, b) &&
        !s.rows.some(
          (x) =>
            x.kind === "order" &&
            x.student === u.id &&
            x.ref === b.id &&
            x.status === "Pending",
        ),
      "Order already exists or unavailable",
      409,
    );
    add(k, b.title, "Pending", { student: u.id, ref: b.id, amount: b.amount });
    return;
  }
  if (k === "submission") {
    check(student);
    let a = find(p.ref);
    check(
      ["assignment", "quiz"].includes(a.kind) &&
        a.status === "Published" &&
        active(s, u, a.course),
    );
    check(!a.end || Date.parse(a.end) > Date.now(), "Due date passed", 409);
    check(
      !s.rows.some((x) => x.kind === k && x.ref === a.id && x.student === u.id),
      "Already submitted",
      409,
    );
    if (a.kind === "quiz" && a.questions?.length) {
      const key = s.rows.find(
        (r) => r.kind === "quiz-key" && r.ref === a.id,
      )?.correct;
      check(key?.length === a.questions.length, "Quiz key unavailable", 409);
      check(
        Array.isArray(p.answers) && p.answers.length === a.questions.length,
        "Complete every question",
        400,
      );
      let count = 0;
      const response = a.questions
        .map((q, i) => {
          const n = p.answers[i];
          check(
            Number.isInteger(n) && n >= 0 && n < q.options.length,
            "Invalid answer",
            400,
          );
          if (n === key[i]) count++;
          return i + 1 + ". " + q.prompt + "\n" + q.options[n];
        })
        .join("\n\n");
      const score = Math.round((count * 100) / a.questions.length);
      add(k, a.title, "Graded", {
        ref: a.id,
        course: a.course,
        body: response,
        student: u.id,
        score,
        level: count + " of " + a.questions.length + " correct",
      });
      notify(u.id, "Quiz result · " + a.title, score + "/100");
      notify(find(a.course!, "course").teacher!, "Quiz completed · " + a.title);
      return;
    }
    add(k, a.title, "Submitted", {
      ref: a.id,
      course: a.course,
      body: str(p.body, 8000, true),
      student: u.id,
    });
    notify(find(a.course!, "course").teacher!, "Submission · " + a.title);
    return;
  }
  if (k === "course") {
    check(admin);
    add(k, title(), "Published", {
      body: body(),
      program: choice(p.program, programs),
      teacher: account(p.teacher, "teacher").id,
    });
    return;
  }
  if (k === "book") {
    check(admin);
    let file = media(),
      link = url();
    check(!!file || !!link, "Upload a PDF or provide an interactive link", 400);
    if (file) check(find(file).mode === "application/pdf", "Upload a PDF", 400);
    add(k, title(), "Published", {
      body: body(),
      file,
      url: link,
      amount: num(p.amount, 99999),
      mode: choice(p.mode, ["Purchase", "Included"]),
    });
    return;
  }
  if (["payment", "subscription", "certificate"].includes(k)) {
    check(admin);
    let student = account(p.student, "student").id;
    let extra =
      k === "subscription"
        ? {
            end: date(p.end),
            hours: num(p.hours, 10000),
            mode: choice(p.mode, ["Classes", "Library"]),
          }
        : k === "payment"
          ? { amount: num(p.amount, 999999, 0.01) }
          : {};
    add(
      k,
      title(),
      k === "payment" ? "Pending" : k === "subscription" ? "Active" : "Issued",
      { student, body: body(), ...extra },
    );
    notify(student, title());
    return;
  }
  const c = find(p.course, "course"),
    course = c.id;
  check(admin || (teacher && active(s, u, course)));
  check(c.status === "Published", "Course unavailable", 409);
  if (k === "enrollment") {
    check(admin);
    let id = account(p.student, "student").id;
    check(!enrolled(s, course, id), "Already enrolled", 409);
    for (let r of s.rows.filter(
      (x) =>
        x.kind === "session" && x.course === course && x.status === "Scheduled",
    ))
      studentConflict(s, r, id);
    add(k, c.title, "Active", { student: id, course });
    notify(id, "Enrolled · " + c.title);
    return;
  }
  if (k === "session") {
    const repeats = p.repeats ?? [];
    check(
      Array.isArray(repeats) && repeats.length <= 11,
      "Choose up to twelve weeks",
      400,
    );
    const slots = [{ start: p.start, end: p.end }, ...repeats],
      series = slots.length > 1 ? crypto.randomUUID() : undefined;
    const plan: Row[] = [];
    for (const slot of slots) {
      const start = date(slot?.start),
        end = date(slot?.end);
      const last = plan.at(-1);
      if (last) {
        const hours = (Date.parse(start) - Date.parse(last.start!)) / 3600000;
        check(hours >= 166 && hours <= 170, "Use weekly intervals", 400);
      }
      const r = record(k, title(), "Scheduled", u.id, {
        course,
        teacher: c.teacher,
        start,
        end,
        url: url(),
        body: body(),
        mode: p.mode
          ? choice(p.mode, ["Group", "Individual", "Trial"])
          : undefined,
        series,
      });
      conflicts(s, r);
      check(!plan.some((x) => overlap(x, r)), "The new sessions overlap", 409);
      plan.push(r);
    }
    s.rows.unshift(...plan);
    for (const e of s.rows.filter(
      (r) =>
        r.kind === "enrollment" && r.course === course && r.status === "Active",
    )) {
      notify(
        e.student!,
        "New class · " + title(),
        slots.length +
          " session" +
          (slots.length === 1 ? "" : "s") +
          " · " +
          c.title,
      );
    }
    return;
  }
  if (k === "attendance" || k === "evaluation") {
    let id = account(p.student, "student").id;
    check(enrolled(s, course, id));
    if (k === "evaluation") {
      add(k, title(), "Reviewed", {
        course,
        student: id,
        score: num(p.score, 100),
        body: body(),
      });
      notify(id, "Evaluation · " + title());
      return;
    }
    let a = find(p.ref, "session");
    check(a.course === course && a.status !== "Cancelled");
    let props = {
      student: id,
      course,
      ref: a.id,
      body: body(),
      status: choice(p.status, ["Present", "Absent", "Excused"]),
    };
    let old = s.rows.find(
      (x) => x.kind === k && x.student === id && x.ref === a.id,
    );
    if (old) patch(old, props);
    else add(k, a.title, props.status, props);
    return;
  }
  if (k === "quiz" && p.questions !== undefined) {
    check(
      Array.isArray(p.questions) &&
        p.questions.length >= 1 &&
        p.questions.length <= 20,
      "Use 1 to 20 questions",
      400,
    );
    const correct: number[] = [];
    const questions: Question[] = p.questions.map((q: any) => {
      check(
        q &&
          Array.isArray(q.options) &&
          q.options.length >= 2 &&
          q.options.length <= 5,
        "Use 2 to 5 answers",
        400,
      );
      const options = q.options.map((v: unknown) => str(v, 240, true));
      check(
        new Set(options).size === options.length,
        "Options must be unique",
        400,
      );
      check(
        Number.isInteger(q.correct) &&
          q.correct >= 0 &&
          q.correct < options.length,
        "Choose the correct answer",
        400,
      );
      correct.push(q.correct);
      return { prompt: str(q.prompt, 500, true), options };
    });
    const quiz = add("quiz", title(), "Published", {
      course,
      body: str(p.body, 8000, true),
      questions,
      end: p.end ? date(p.end) : undefined,
    });
    // Keep keys in an independent record outside student RLS and API views.
    add("quiz-key", quiz.title, "Private", { ref: quiz.id, course, correct });
    return;
  }
  if (
    ["lesson", "assignment", "quiz", "resource", "announcement"].includes(k)
  ) {
    add(k, title(), "Published", {
      course,
      body: str(p.body, 8000, true),
      url: url(),
      file: media(),
      end: p.end ? date(p.end) : undefined,
    });
    return;
  }
  throw new Failure("Unsupported operation");
}
function overlap(a: Row, b: Row) {
  return a.start! < b.end! && a.end! > b.start!;
}
function studentConflict(s: State, event: Row, id: string) {
  check(
    !s.rows.some(
      (x) =>
        x.id !== event.id &&
        x.kind === "session" &&
        x.status !== "Cancelled" &&
        overlap(event, x) &&
        enrolled(s, x.course, id),
    ),
    "Student already has a session at this time",
    409,
  );
}
function conflicts(s: State, event: Row, except?: string) {
  check(event.end! > event.start!, "End must follow start", 400);
  check(
    !s.rows.some(
      (x) =>
        x.id !== except &&
        x.kind === "session" &&
        x.status !== "Cancelled" &&
        x.teacher === event.teacher &&
        overlap(event, x),
    ),
    "Teacher already has a session at this time",
    409,
  );
  for (let r of s.rows.filter(
    (x) =>
      x.kind === "enrollment" &&
      x.status === "Active" &&
      x.course === event.course,
  ))
    studentConflict(s, event, r.student!);
}
