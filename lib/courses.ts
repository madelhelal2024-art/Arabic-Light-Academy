// The public course catalogue: published courses from the platform, with
// their outline, price and free preview lessons. Lesson content stays inside
// the platform except for lessons marked as a free preview.
import { esc } from "./site";
import { priceOf } from "./store";
import { embedUrl } from "./embed";
import {
  bundleOpen,
  enrolled,
  type Row,
  type State,
  type User,
} from "./domain";

type Lang = "en" | "ar";
const img = (id?: string) => (id ? "/api/files/" + encodeURIComponent(id) : "");
const money = (n: number, currency = "USD") =>
  '<bdi dir="ltr">' + esc(n.toFixed(n % 1 ? 2 : 0) + " " + currency) + "</bdi>";
const types: Record<string, [string, string]> = {
  Video: ["Video", "فيديو"],
  PDF: ["PDF", "ملف PDF"],
  Live: ["Live session", "بث مباشر"],
  Assignment: ["Assignment", "تكليف"],
  Audio: ["Audio", "صوتي"],
  Quiz: ["Quiz", "اختبار"],
  Article: ["Article", "مقال"],
  Text: ["Text", "نص"],
  File: ["Download", "ملف للتحميل"],
  Link: ["Link", "رابط"],
  Interactive: ["Interactive", "محتوى تفاعلي"],
  HTML: ["Interactive", "محتوى تفاعلي"],
  Presentation: ["Slides", "عرض تقديمي"],
};
const levels: Record<string, string> = {
  Beginner: "مبتدئ",
  Intermediate: "متوسط",
  Advanced: "متقدم",
  "All levels": "جميع المستويات",
};
const languages: Record<string, string> = {
  Arabic: "العربية",
  English: "الإنجليزية",
  French: "الفرنسية",
};
const programs: Record<string, string> = {
  "Arabic Language": "اللغة العربية",
  "Islamic Studies": "الدراسات الإسلامية",
  "Qur’anic Arabic": "عربية القرآن",
  "Qur’an & Tajweed": "القرآن والتجويد",
};
const delivery: Record<string, [string, string]> = {
  Live: [
    "Live classes with your teacher, shown in your class schedule",
    "حصص مباشرة مع المعلم تظهر في جدول حصصك",
  ],
  "Self-paced": [
    "Self-paced lessons you study at your own time",
    "دروس تدرسها بنفسك في الوقت الذي يناسبك",
  ],
  Hybrid: [
    "Self-paced lessons plus live classes with your teacher",
    "دروس ذاتية مع حصص مباشرة مع المعلم",
  ],
};
const duration = (m: number, ar: boolean) =>
  !m
    ? ""
    : m < 60
      ? m + (ar ? " دقيقة" : " min")
      : Math.floor(m / 60) +
        ":" +
        String(m % 60).padStart(2, "0") +
        (ar ? " ساعة" : " h");
const pick = (ar: boolean, map: Record<string, string>, v?: string) =>
  v ? (ar ? map[v] || v : v) : "";

export function courseList(s: State) {
  return s.rows
    .filter((r) => r.kind === "course" && r.status === "Published")
    .sort(
      (a, b) =>
        (a.program || "").localeCompare(b.program || "") ||
        a.title.localeCompare(b.title),
    );
}
function lessonsOf(s: State, c: Row) {
  return s.rows
    .filter(
      (r) =>
        r.kind === "lesson" && r.course === c.id && r.status === "Published",
    )
    .sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));
}
function priceTag(c: Row, ar: boolean) {
  const now = priceOf(c);
  if (!now) return ar ? "مجانية" : "Free";
  return now < (c.amount || 0)
    ? money(now, c.currency) + " <s>" + money(c.amount!, c.currency) + "</s>"
    : money(now, c.currency);
}
// What the visitor can do with a course: open it, join it, or buy it.
function action(
  c: Row,
  ar: boolean,
  base: string,
  user?: User,
  joined = false,
) {
  if (joined)
    return (
      '<a class="btn" href="/lms">' +
      (ar ? "افتح الدورة في منصتي" : "Open in my platform") +
      "</a>"
    );
  if (user && user.role !== "student")
    return (
      '<p class="note">' +
      (ar
        ? "التسجيل في الدورات لحسابات الطلاب. أولياء الأمور يطلبون التسجيل لأبنائهم من فريق الأكاديمية."
        : "Course enrolment is for learner accounts. Parents can ask the academy to enrol their children.") +
      "</p>"
    );
  if (!priceOf(c))
    return user
      ? '<button type="button" class="btn" data-join="' +
          esc(c.id) +
          '"' +
          (c.kind === "bundle" ? ' data-kind="bundle"' : "") +
          ">" +
          (ar ? "ابدأ الدورة مجانًا" : "Start the course for free") +
          "</button>"
      : '<a class="btn" href="' +
          base +
          (c.kind === "bundle" ? "/signup" : "/signup?course=" + esc(c.id)) +
          '">' +
          (ar
            ? "أنشئ حسابك وابدأ مجانًا"
            : "Create your account and start free") +
          "</a>";
  return (
    '<button type="button" class="btn" data-add="' +
    esc(c.id) +
    '">' +
    (ar ? "أضف إلى السلة" : "Add to cart") +
    "</button>"
  );
}
function facts(s: State, c: Row, ar: boolean) {
  const lessons = lessonsOf(s, c);
  const minutes = lessons.reduce((n, l) => n + (l.minutes || 0), 0);
  const teacher = s.users.find((u) => u.id === c.teacher)?.name;
  return [
    [
      ar ? "التصنيف" : "Category",
      pick(ar, programs, c.program) +
        (c.subcategory ? " › " + c.subcategory : ""),
    ],
    [ar ? "المستوى" : "Level", pick(ar, levels, c.level)],
    [ar ? "لغة الدورة" : "Course language", pick(ar, languages, c.language)],
    [ar ? "المعلم" : "Teacher", teacher || ""],
    [
      ar ? "طريقة الدراسة" : "How you study",
      c.mode ? (delivery[c.mode] || [c.mode, c.mode])[ar ? 1 : 0] : "",
    ],
    [
      ar ? "المحتوى" : "Content",
      (c.units?.length || 0) +
        (ar ? " وحدات · " : " units · ") +
        lessons.length +
        (ar ? " درسًا" : " lessons") +
        (minutes ? " · " + duration(minutes, ar) : ""),
    ],
    [
      ar ? "الشهادة" : "Certificate",
      c.certificate ? (ar ? "شهادة إتمام" : "Certificate of completion") : "",
    ],
  ].filter(([, v]) => v) as [string, string][];
}

// Published bundles and learning paths on sale now, in their display order.
export function offerList(s: State) {
  return s.rows
    .filter((r) => r.kind === "bundle" && bundleOpen(s, r))
    .sort(
      (a, b) =>
        (a.position ?? 1e9) - (b.position ?? 1e9) ||
        a.title.localeCompare(b.title),
    );
}
function offers(s: State, ar: boolean, base: string, user?: User) {
  const list = offerList(s);
  if (!list.length) return "";
  const courses = courseList(s);
  return (
    '<section class="offers-pub"><h2>' +
    (ar ? "الباقات ومسارات التعلم" : "Bundles and learning paths") +
    '</h2><div class="store-grid course-grid-pub">' +
    list
      .map((b) => {
        const inside = (b.items || [])
          .map((id) => courses.find((c) => c.id === id))
          .filter(Boolean) as Row[];
        const value = inside.reduce((n, c) => n + priceOf(c), 0);
        const now = priceOf(b);
        const joined =
          !!user &&
          inside.length > 0 &&
          inside.every((c) => enrolled(s, c.id, user.id));
        return (
          '<article class="book-card course-pub offer-pub" id="offer-' +
          esc(b.id) +
          '"><div class="book-cover">' +
          (b.cover
            ? '<img loading="lazy" alt="" src="' + img(b.cover) + '"/>'
            : '<span aria-hidden="true">' +
              (b.mode === "Path" ? "🧭" : "🎁") +
              "</span>") +
          '</div><div class="book-body"><small>' +
          (b.mode === "Path"
            ? (ar ? "مسار تعلم" : "Learning path") +
              (b.level ? " · " + pick(ar, levels, b.level) : "")
            : ar
              ? "باقة"
              : "Bundle") +
          " · " +
          inside.length +
          (ar ? " كورسات" : " courses") +
          "</small><h2>" +
          esc(b.title) +
          "</h2>" +
          (b.summary ? '<p class="summary">' + esc(b.summary) + "</p>" : "") +
          '<ol class="offer-list">' +
          inside
            .map(
              (c) =>
                '<li><a href="' +
                base +
                "/courses/" +
                esc(c.id) +
                '">' +
                esc(c.title) +
                "</a></li>",
            )
            .join("") +
          '</ol><p class="price">' +
          priceTag(b, ar) +
          (value > now && now > 0
            ? ' <small class="save">' +
              (ar ? "توفّر " : "You save ") +
              money(value - now, b.currency) +
              "</small>"
            : "") +
          "</p>" +
          action(b, ar, base, user, joined) +
          "</div></article>"
        );
      })
      .join("") +
    "</div></section>"
  );
}
export function courseCatalogue(s: State, lang: Lang, user?: User) {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const list = courseList(s);
  const cats = [...new Set(list.map((c) => c.program).filter(Boolean))];
  const lvls = [...new Set(list.map((c) => c.level).filter(Boolean))];
  const select = (
    id: string,
    label: string,
    all: string,
    items: [string, string][],
  ) =>
    "<label>" +
    label +
    '<select id="' +
    id +
    '"><option value="">' +
    all +
    "</option>" +
    items
      .map(([v, t]) => '<option value="' + esc(v) + '">' + esc(t) + "</option>")
      .join("") +
    "</select></label>";
  return (
    '<section class="wrap store courses" data-store="catalogue">' +
    '<div class="store-bar"><label>' +
    (ar ? "ابحث في الدورات" : "Search courses") +
    '<input type="search" id="store-search"/></label>' +
    select(
      "store-series",
      ar ? "التصنيف" : "Category",
      ar ? "كل التصنيفات" : "All categories",
      cats.map((c) => [c!, pick(ar, programs, c)]),
    ) +
    select(
      "store-level",
      ar ? "المستوى" : "Level",
      ar ? "كل المستويات" : "All levels",
      lvls.map((l) => [l!, pick(ar, levels, l)]),
    ) +
    '<a class="cart-link" href="' +
    base +
    '/library/cart">' +
    (ar ? "السلة" : "Cart") +
    " <b data-cart-count>0</b></a></div>" +
    '<p role="status" id="store-empty" hidden>' +
    (ar ? "لا توجد دورات مطابقة." : "No courses match these filters.") +
    "</p>" +
    offers(s, ar, base, user) +
    '<p role="alert" id="join-error" hidden></p>' +
    '<div class="store-grid course-grid-pub">' +
    list
      .map((c) => {
        const lessons = lessonsOf(s, c);
        const link = base + "/courses/" + esc(c.id);
        return (
          '<article class="book-card course-pub" data-series="' +
          esc(c.program) +
          '" data-level="' +
          esc(c.level) +
          '" data-age="" data-text="' +
          esc(
            (
              c.title +
              " " +
              (c.summary || "") +
              " " +
              (c.subcategory || "")
            ).toLowerCase(),
          ) +
          '">' +
          '<a class="book-cover" href="' +
          link +
          '">' +
          (c.file
            ? '<img loading="lazy" alt="" src="' + img(c.file) + '"/>'
            : '<span aria-hidden="true">🎓</span>') +
          '</a><div class="book-body"><small>' +
          esc(
            [pick(ar, programs, c.program), pick(ar, levels, c.level)]
              .filter(Boolean)
              .join(" · "),
          ) +
          '</small><h2 dir="auto"><a href="' +
          link +
          '">' +
          esc(c.title) +
          "</a></h2>" +
          (c.summary
            ? '<p class="summary" dir="auto">' + esc(c.summary) + "</p>"
            : "") +
          '<p class="meta">' +
          lessons.length +
          (ar ? " درسًا" : " lessons") +
          (c.mode
            ? " · " +
              (delivery[c.mode]
                ? ar
                  ? c.mode === "Live"
                    ? "حصص مباشرة"
                    : c.mode === "Hybrid"
                      ? "مدمجة"
                      : "ذاتية"
                  : c.mode
                : c.mode)
            : "") +
          '</p><p class="price">' +
          priceTag(c, ar) +
          "</p>" +
          '<a class="btn secondary" href="' +
          link +
          '">' +
          (ar ? "تفاصيل الدورة" : "Course details") +
          "</a>" +
          "</div></article>"
        );
      })
      .join("") +
    "</div>" +
    (list.length
      ? ""
      : "<p>" +
        (ar ? "لا توجد دورات منشورة بعد." : "No published courses yet.") +
        "</p>") +
    "</section>"
  );
}

// Approved reviews on a course page: the average, the count and the latest
// ten, each with the instructor's reply when there is one.
function reviewsBlock(s: State, c: Row, ar: boolean) {
  const list = s.rows
    .filter(
      (r) =>
        r.kind === "review" && r.course === c.id && r.status === "Approved",
    )
    .sort((a, b) => b.created.localeCompare(a.created));
  if (!list.length) return "";
  const average = list.reduce((n, r) => n + (r.rating || 0), 0) / list.length;
  const stars = (n: number) =>
    '<span class="stars" aria-label="' +
    n +
    '/5">' +
    "★".repeat(Math.round(n)) +
    "☆".repeat(5 - Math.round(n)) +
    "</span>";
  // Many learners are children: reviews show no names on the public site.
  return (
    '<section class="course-block reviews"><h2>' +
    (ar ? "تقييمات الطلاب" : "Learner reviews") +
    '</h2><p class="rating-summary"><b>' +
    average.toFixed(1) +
    "</b> " +
    stars(average) +
    " <small>(" +
    list.length +
    (ar ? " تقييمًا" : list.length === 1 ? " review" : " reviews") +
    ")</small></p>" +
    list
      .slice(0, 10)
      .map(
        (r) =>
          '<article class="review"><header><b>' +
          (ar ? "طالب" : "Learner") +
          "</b> " +
          stars(r.rating || 0) +
          "</header>" +
          (r.body ? '<p dir="auto">' + esc(r.body) + "</p>" : "") +
          (r.response
            ? '<blockquote dir="auto"><b>' +
              (ar ? "رد المعلم" : "Instructor reply") +
              ":</b> " +
              esc(r.response) +
              "</blockquote>"
            : "") +
          "</article>",
      )
      .join("") +
    "</section>"
  );
}
// The course's published questions and answers.
function faqBlock(s: State, c: Row, ar: boolean) {
  const list = s.rows
    .filter(
      (r) => r.kind === "faq" && r.course === c.id && r.status === "Published",
    )
    .sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));
  if (!list.length) return "";
  return (
    '<section class="course-block faq"><h2>' +
    (ar ? "الأسئلة الشائعة" : "Frequently asked questions") +
    "</h2>" +
    list
      .map(
        (r) =>
          '<details><summary dir="auto">' +
          esc(r.title) +
          '</summary><p dir="auto" class="pre">' +
          esc(r.body) +
          "</p></details>",
      )
      .join("") +
    "</section>"
  );
}
export function coursePage(s: State, lang: Lang, id: string, user?: User) {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const c = courseList(s).find((x) => x.id === id);
  if (!c) return null;
  const joined = !!user && enrolled(s, c.id, user.id);
  const lessons = lessonsOf(s, c);
  const list = (v?: string) =>
    (v || "")
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  const section = (title: string, items: string[]) =>
    items.length
      ? '<section class="course-block"><h2>' +
        title +
        '</h2><ul class="ticks">' +
        items.map((x) => '<li dir="auto">' + esc(x) + "</li>").join("") +
        "</ul></section>"
      : "";
  const units = (
    c.units?.length ? c.units : [ar ? "محتوى الدورة" : "Course content"]
  )
    .map((title, i) => ({
      title,
      hidden: !!c.unitHidden?.[i],
      lessons: lessons.filter(
        (l) => (l.unitIndex ?? 0) === i || (!c.units?.length && i === 0),
      ),
    }))
    .filter((u) => !u.hidden && u.lessons.length);
  const outline = units
    .map(
      (u, i) =>
        '<details class="unit" ' +
        (i === 0 ? "open" : "") +
        '><summary><b dir="auto">' +
        (i + 1) +
        ". " +
        esc(u.title) +
        "</b><small>" +
        u.lessons.length +
        (ar ? " دروس" : " lessons") +
        "</small></summary><ol>" +
        u.lessons
          .map((l) => {
            const kind = (types[l.mode || "Text"] || types.Text)[ar ? 1 : 0];
            const head =
              '<span class="l-title" dir="auto">' +
              esc(l.title) +
              "</span><small>" +
              esc(kind) +
              (l.minutes ? " · " + duration(l.minutes, ar) : "") +
              "</small>";
            if (!l.preview)
              return (
                "<li>" +
                head +
                (joined
                  ? ""
                  : ' <span class="lock" aria-label="' +
                    (ar ? "للمسجّلين" : "Enrolled learners") +
                    '">🔒</span>') +
                "</li>"
              );
            const frame = embedUrl(l.url);
            return (
              '<li class="free"><details><summary>' +
              head +
              ' <span class="free-tag">' +
              (ar ? "معاينة مجانية" : "Free preview") +
              "</span></summary>" +
              (l.summary || "") +
              (frame
                ? '<div class="video-frame"><iframe loading="lazy" title="' +
                  esc(l.title) +
                  '" src="' +
                  esc(frame) +
                  '" allow="fullscreen; encrypted-media" allowfullscreen sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"></iframe></div>'
                : l.mode === "Video" && l.url
                  ? // A video file at an HTTPS address plays in the page.
                    '<div class="video-frame"><video controls preload="metadata" src="' +
                    esc(l.url) +
                    '"></video></div>'
                  : "") +
              (l.rich ||
                (l.body ? '<p class="pre">' + esc(l.body) + "</p>" : "")) +
              "</details></li>"
            );
          })
          .join("") +
        "</ol></details>",
    )
    .join("");
  const video = embedUrl(c.video);
  const html =
    '<section class="wrap store product course-page" data-store="product">' +
    '<p class="crumbs"><a href="' +
    base +
    '/library/courses">' +
    (ar ? "المكتبة · الدورات المسجلة" : "Library · Recorded courses") +
    "</a> · " +
    esc(c.title) +
    ' <a class="cart-link" href="' +
    base +
    '/library/cart">' +
    (ar ? "السلة" : "Cart") +
    " <b data-cart-count>0</b></a></p>" +
    '<div class="product-grid"><div class="gallery">' +
    (video
      ? '<div class="video-frame"><iframe title="' +
        esc(c.title) +
        '" src="' +
        esc(video) +
        '" allow="fullscreen; encrypted-media" allowfullscreen sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"></iframe></div>'
      : c.file
        ? '<img class="main wide" alt="" src="' + img(c.file) + '"/>'
        : "") +
    '</div><div class="details"><h1 dir="auto">' +
    esc(c.title) +
    "</h1>" +
    (c.summary ? '<p class="lead" dir="auto">' + esc(c.summary) + "</p>" : "") +
    '<p class="price">' +
    priceTag(c, ar) +
    "</p>" +
    action(c, ar, base, user, joined) +
    '<p role="alert" id="join-error" hidden></p><dl>' +
    facts(s, c, ar)
      .map(([k, v]) => "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>")
      .join("") +
    "</dl></div></div>" +
    section(ar ? "ما سيتعلمه الطالب" : "What you will learn", list(c.goals)) +
    (c.rich || c.body
      ? '<section class="course-block"><h2>' +
        (ar ? "عن الدورة" : "About the course") +
        "</h2>" +
        '<div dir="auto">' +
        (c.rich || '<p class="pre">' + esc(c.body) + "</p>") +
        "</div></section>"
      : "") +
    (units.length
      ? '<section class="course-block"><h2>' +
        (ar ? "محتوى الدورة" : "Course content") +
        '</h2><div class="outline">' +
        outline +
        "</div></section>"
      : "") +
    section(ar ? "المتطلبات" : "Requirements", list(c.requirements)) +
    section(
      ar ? "لمن هذه الدورة" : "Who this course is for",
      list(c.audience),
    ) +
    reviewsBlock(s, c, ar) +
    faqBlock(s, c, ar) +
    '<section class="course-block how"><h2>' +
    (ar ? "كيف تدرس بعد التسجيل؟" : "How it works after you enrol") +
    "</h2><ol>" +
    (ar
      ? "<li>تجد الدورة في <b>منصتي ← الدورات</b> بدروسها واختباراتها.</li>" +
        (c.mode !== "Self-paced"
          ? "<li>الحصص المباشرة تظهر في <b>جدول الحصص</b> ومعها رابط الدخول.</li>"
          : "") +
        "<li>الواجبات والاختبارات ونتائجك ومتابعة تقدّمك في <b>أدوات الدراسة</b>.</li><li>الكتب التي تشتريها من المتجر تفتح في <b>مكتبتي</b>.</li>"
      : "<li>Find the course in <b>My platform → Courses</b> with its lessons and quizzes.</li>" +
        (c.mode !== "Self-paced"
          ? "<li>Live classes appear in your <b>Class schedule</b> with the join link.</li>"
          : "") +
        "<li>Assignments, quizzes, results and progress are under <b>Study tools</b>.</li><li>Books you buy in the store open in <b>My library</b>.</li>") +
    "</ol></section></section>";
  return {
    title: c.seoTitle || c.title,
    description: (c.seoDescription || c.summary || c.body || "").slice(0, 155),
    share: img(c.file),
    html,
  };
}

// Categories of the published courses, for the website's Categories menu.
export function courseCategories(s: State) {
  return [
    ...new Set(
      courseList(s)
        .map((c) => c.program)
        .filter(Boolean) as string[],
    ),
  ].map((value) => ({
    value,
    en: value,
    ar: pick(true, programs, value),
  }));
}

// The two halves of the website's library, at the top of each.
export function libraryTabs(lang: Lang, current: "books" | "courses") {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const tab = (key: string, href: string, label: string) =>
    '<a href="' +
    base +
    href +
    '"' +
    (key === current ? ' aria-current="page"' : "") +
    ">" +
    label +
    "</a>";
  return (
    '<nav class="wrap library-tabs" aria-label="' +
    (ar ? "أقسام المكتبة" : "Library sections") +
    '">' +
    tab("books", "/library", ar ? "📚 الكتب" : "📚 Books") +
    tab(
      "courses",
      "/library/courses",
      ar ? "🎓 الدورات المسجلة" : "🎓 Recorded courses",
    ) +
    "</nav>"
  );
}
