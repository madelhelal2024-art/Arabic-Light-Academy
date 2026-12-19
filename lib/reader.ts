// Series volumes in the website library: the books inside a volume, each
// book's lessons, and the reader that opens one lesson at a time. A free
// lesson opens for every visitor; the others for the volume's owners.
import { esc } from "./site";
import { canRead, type Row, type State, type User } from "./domain";

type Lang = "en" | "ar";
const img = (id?: string) => (id ? "/api/files/" + encodeURIComponent(id) : "");
const icons = ["◫", "✎", "≡", "⌘", "◇", "✧", "◈", "▤"];

export function volumeOf(s: State, id: string) {
  return s.rows.find(
    (r) =>
      r.kind === "book" &&
      r.id === id &&
      r.format === "series" &&
      r.status === "Published",
  );
}
// A book's lessons in reading order: drafts stay out of the website.
export function lessonsOf(s: State, volume: string, shelf: number) {
  return s.rows
    .filter(
      (r) =>
        r.kind === "readlesson" &&
        r.ref === volume &&
        (r.unitIndex ?? 0) === shelf &&
        r.status !== "Draft",
    )
    .sort(
      (a, b) =>
        (a.position ?? 999) - (b.position ?? 999) ||
        a.created.localeCompare(b.created),
    );
}
const title = (l: Row, ar: boolean) => (ar && l.titleAr) || l.title;
const shelfName = (v: Row, n: number, ar: boolean) => {
  const x = (v.shelves || [])[n];
  return x ? (ar ? x.ar : x.en) : "";
};
const done = (s: State, user: User | null, lesson: string) =>
  !!user &&
  s.rows.some(
    (r) => r.kind === "readmark" && r.ref === lesson && r.student === user.id,
  );
const crumbs = (ar: boolean, base: string, items: [string, string][]) =>
  '<p class="crumbs reader-crumbs"><a href="' +
  base +
  '/library">' +
  (ar ? "المكتبة" : "Library") +
  "</a>" +
  items
    .map(([label, href]) =>
      " › " +
      (href ? '<a href="' + esc(href) + '">' + esc(label) + "</a>" : esc(label)),
    )
    .join("") +
  "</p>";
// The state of a lesson for this reader: open, free preview, locked or
// coming soon.
function badge(s: State, l: Row, user: User | null, ar: boolean) {
  if (l.status === "Coming soon")
    return '<span class="tag soon">' + (ar ? "قريبًا" : "Coming soon") + "</span>";
  if (done(s, user, l.id))
    return '<span class="tag done">✓ ' + (ar ? "مكتمل" : "Completed") + "</span>";
  if (canRead(s, user || undefined, l))
    return l.preview
      ? '<span class="tag free">' + (ar ? "معاينة مجانية" : "Free preview") + "</span>"
      : '<span class="tag open">' + (ar ? "متاح" : "Open") + "</span>";
  return '<span class="tag locked">🔒 ' + (ar ? "للمشتركين" : "Locked") + "</span>";
}

// On a volume's page: the books it holds.
export function volumeBooks(s: State, lang: Lang, v: Row) {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const shelves = v.shelves || [];
  return (
    '<section class="volume-books"><h2>' +
    (ar ? "اختر كتابك" : "Choose your book") +
    "</h2><p>" +
    (ar
      ? shelves.length + " كتب متكاملة في هذا الجزء."
      : shelves.length + " complementary books in this volume.") +
    '</p><div class="volume-grid">' +
    shelves
      .map((x, n) => {
        const list = lessonsOf(s, v.id, n);
        const open = list.filter((l) => l.status === "Published").length;
        const free = list.some((l) => l.preview && l.status === "Published");
        return (
          '<a class="volume-book" href="' +
          base +
          "/library/" +
          esc(v.id) +
          "/book/" +
          n +
          '"><span class="icon">' +
          icons[n % icons.length] +
          "</span><h3>" +
          esc(ar ? x.ar : x.en) +
          "</h3><p>" +
          esc((ar ? x.aboutAr : x.about) || "") +
          "</p><small>" +
          (open
            ? open + (ar ? " درس متاح" : open === 1 ? " lesson" : " lessons")
            : ar
              ? "قريبًا"
              : "Coming soon") +
          (free ? (ar ? " · معاينة مجانية" : " · Free preview") : "") +
          "</small><b>" +
          (ar ? "افتح الكتاب ←" : "Open book →") +
          "</b></a>"
        );
      })
      .join("") +
    "</div></section>"
  );
}

// One book of a volume: its lessons.
export function shelfPage(
  s: State,
  lang: Lang,
  id: string,
  n: number,
  user: User | null,
) {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const v = volumeOf(s, id);
  const shelf = v && (v.shelves || [])[n];
  if (!v || !shelf) return null;
  const list = lessonsOf(s, v.id, n);
  const name = ar ? shelf.ar : shelf.en;
  return {
    title: name + " · " + v.title,
    description: ((ar ? shelf.aboutAr : shelf.about) || v.body || "").slice(0, 155),
    share: img(v.cover),
    html:
      '<section class="wrap store shelf-page">' +
      crumbs(ar, base, [
        [v.title, base + "/library/" + v.id],
        [name, ""],
      ]) +
      '<header class="shelf-head"><span class="icon">' +
      icons[n % icons.length] +
      "</span><div><small>" +
      esc([v.bookSeries, v.part].filter(Boolean).join(" · ")) +
      "</small><h1>" +
      esc(name) +
      "</h1><p>" +
      esc((ar ? shelf.aboutAr : shelf.about) || "") +
      "</p></div></header>" +
      (list.length
        ? '<ol class="lesson-list">' +
          list
            .map((l, i) => {
              const open =
                l.status === "Published" && canRead(s, user || undefined, l);
              return (
                '<li class="' +
                (l.status === "Coming soon" ? "soon" : open ? "open" : "locked") +
                '"><span class="num">' +
                String(i + 1).padStart(2, "0") +
                '</span><div><h3>' +
                esc(title(l, ar)) +
                "</h3>" +
                (l.body ? "<p>" + esc(l.body) + "</p>" : "") +
                "</div>" +
                badge(s, l, user, ar) +
                (l.status === "Coming soon"
                  ? ""
                  : '<a class="btn' +
                    (open ? "" : " secondary") +
                    '" href="' +
                    base +
                    "/library/read/" +
                    esc(l.id) +
                    '">' +
                    (open ? (ar ? "ابدأ ←" : "Start →") : ar ? "تفاصيل" : "Details") +
                    "</a>") +
                "</li>"
              );
            })
            .join("") +
          "</ol>"
        : '<p class="empty">' +
          (ar ? "الدروس قيد الإعداد." : "Lessons are being prepared.") +
          "</p>") +
      "</section>",
  };
}

// The reader: the lesson in a protected frame, the book's lessons beside
// it, progress and completion.
export function readerPage(
  s: State,
  lang: Lang,
  lessonId: string,
  user: User | null,
) {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const l = s.rows.find(
    (r) => r.kind === "readlesson" && r.id === lessonId && r.status !== "Draft",
  );
  const v = l && volumeOf(s, l.ref!);
  if (!l || !v) return null;
  const n = l.unitIndex ?? 0;
  const list = lessonsOf(s, v.id, n);
  const name = shelfName(v, n, ar);
  const open = l.status === "Published" && canRead(s, user || undefined, l);
  const readable = list.filter((x) => x.status === "Published");
  const finished = readable.filter((x) => done(s, user, x.id)).length;
  const at = readable.findIndex((x) => x.id === l.id);
  const prev = at > 0 ? readable[at - 1] : undefined;
  const next = at >= 0 && at < readable.length - 1 ? readable[at + 1] : undefined;
  const pct = readable.length ? Math.round((finished * 100) / readable.length) : 0;
  const isDone = done(s, user, l.id);
  const side =
    '<aside class="reader-side"><b>' +
    esc(name) +
    "</b><small>" +
    esc(v.title) +
    '</small><div class="reader-progress" role="progressbar" aria-valuenow="' +
    pct +
    '" aria-valuemin="0" aria-valuemax="100"><span style="width:' +
    pct +
    '%"></span></div><small>' +
    (ar
      ? "أنهيت " + finished + " من " + readable.length
      : finished + " of " + readable.length + " completed") +
    "</small><ol>" +
    list
      .map(
        (x, i) =>
          "<li" +
          (x.id === l.id ? ' class="here" aria-current="page"' : "") +
          ">" +
          (x.status === "Coming soon"
            ? "<span>" +
              String(i + 1).padStart(2, "0") +
              " · " +
              esc(title(x, ar)) +
              " <em>" +
              (ar ? "قريبًا" : "Soon") +
              "</em></span>"
            : '<a href="' +
              base +
              "/library/read/" +
              esc(x.id) +
              '">' +
              (done(s, user, x.id) ? "✓ " : "") +
              String(i + 1).padStart(2, "0") +
              " · " +
              esc(title(x, ar)) +
              (canRead(s, user || undefined, x) ? "" : " 🔒") +
              "</a>") +
          "</li>",
      )
      .join("") +
    '</ol><a class="back" href="' +
    base +
    "/library/" +
    esc(v.id) +
    '">' +
    (ar ? "← كل كتب الجزء" : "← All books in this volume") +
    "</a></aside>";
  const tools =
    '<div class="reader-bar"><div><small>' +
    esc(name) +
    "</small><h1>" +
    esc(title(l, ar)) +
    '</h1></div><div class="row">' +
    (prev
      ? '<a class="btn secondary" href="' +
        base +
        "/library/read/" +
        esc(prev.id) +
        '">' +
        (ar ? "→ السابق" : "← Previous") +
        "</a>"
      : "") +
    (open && user
      ? '<button type="button" class="btn' +
        (isDone ? " secondary" : "") +
        '" data-read-done="' +
        esc(l.id) +
        '" data-done="' +
        (isDone ? "1" : "") +
        '">' +
        (isDone
          ? ar
            ? "✓ مكتمل"
            : "✓ Completed"
          : ar
            ? "تحديد كمكتمل"
            : "Mark complete") +
        "</button>"
      : "") +
    (open
      ? '<button type="button" class="btn secondary" data-full>' +
        (ar ? "ملء الشاشة" : "Full screen") +
        "</button>"
      : "") +
    (next
      ? '<a class="btn secondary" href="' +
        base +
        "/library/read/" +
        esc(next.id) +
        '">' +
        (ar ? "التالي ←" : "Next →") +
        "</a>"
      : "") +
    "</div></div>";
  const body = open
    ? '<div class="reader-frame"><iframe title="' +
      esc(title(l, ar)) +
      '" src="' +
      img(l.file) +
      '" sandbox="allow-scripts allow-forms allow-popups allow-modals" allow="fullscreen; autoplay" allowfullscreen></iframe></div>' +
      (user
        ? ""
        : '<p class="note">' +
          (ar
            ? "هذا درس مجاني للمعاينة. سجّل الدخول ليُحفظ تقدّمك، واشترِ الجزء لتفتح بقية الدروس."
            : "This is a free preview lesson. Sign in to save your progress, and buy the volume to open the other lessons.") +
          "</p>")
    : '<div class="reader-locked"><h2>' +
      (l.status === "Coming soon"
        ? ar
          ? "هذا الدرس قيد الإعداد"
          : "This lesson is being prepared"
        : ar
          ? "هذا الدرس للمشتركين"
          : "This lesson is for owners of the volume") +
      "</h2><p>" +
      (l.status === "Coming soon"
        ? ar
          ? "سيظهر هنا عند نشره."
          : "It will appear here when it is published."
        : ar
          ? "اشترِ الجزء لتفتح كل دروس كتبه، ومنها الدروس التي تُضاف لاحقًا."
          : "Buy the volume to open every lesson in its books, including lessons added later.") +
      "</p>" +
      (l.status === "Coming soon"
        ? ""
        : '<a class="btn" href="' +
          base +
          "/library/" +
          esc(v.id) +
          '">' +
          (ar ? "اشترِ الجزء" : "Buy the volume") +
          "</a>" +
          (user
            ? ""
            : ' <a class="btn secondary" href="/login?next=' +
              encodeURIComponent(base + "/library/read/" + l.id) +
              '">' +
              (ar ? "تسجيل الدخول" : "Sign in") +
              "</a>")) +
      "</div>";
  return {
    title: title(l, ar) + " · " + name,
    description: (l.body || v.body || "").slice(0, 155),
    share: img(v.cover),
    html:
      '<section class="wrap reader">' +
      crumbs(ar, base, [
        [v.title, base + "/library/" + v.id],
        [name, base + "/library/" + v.id + "/book/" + n],
        [title(l, ar), ""],
      ]) +
      '<div class="reader-grid">' +
      side +
      "<main>" +
      tools +
      body +
      "</main></div></section>",
  };
}
