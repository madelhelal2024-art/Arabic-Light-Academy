// Server-rendered store pages, inside the website's own header and footer.
// The cart lives in the browser; prices are always recomputed on the server.
import { esc } from "./site";
import { priceOf, ageGroups } from "./store";
import type { Row, State } from "./domain";

type Lang = "en" | "ar";
const ageAr: Record<string, string> = {
  "3–5": "٣–٥ سنوات",
  "5–7": "٥–٧ سنوات",
  "7–9": "٧–٩ سنوات",
  "9–12": "٩–١٢ سنة",
  Teens: "اليافعون",
  Adults: "الكبار",
  "All ages": "كل الأعمار",
};
const money = (n: number, currency = "USD") =>
  '<bdi dir="ltr">' + esc(n.toFixed(n % 1 ? 2 : 0) + " " + currency) + "</bdi>";
const img = (id?: string) => (id ? "/api/files/" + encodeURIComponent(id) : "");

export function bookList(s: State) {
  return s.rows.filter((r) => r.kind === "book" && r.status === "Published");
}
function priceTag(b: Row, ar: boolean) {
  if (b.mode === "Included" && !b.amount)
    return ar ? "ضمن اشتراك المكتبة" : "Included with the library plan";
  const now = priceOf(b);
  if (!now) return ar ? "مجاني" : "Free";
  return now < (b.amount || 0)
    ? money(now, b.currency) + " <s>" + money(b.amount!, b.currency) + "</s>"
    : money(now, b.currency);
}
function addButton(b: Row, ar: boolean, owned: boolean) {
  if (owned)
    return (
      '<a class="btn" href="/lms">' +
      (ar ? "افتح في مكتبتي" : "Open in my library") +
      "</a>"
    );
  if (!priceOf(b) && b.mode === "Included")
    return (
      '<a class="btn" href="/lms">' +
      (ar ? "اقرأ في المكتبة" : "Read in the library") +
      "</a>"
    );
  return (
    '<button type="button" class="btn" data-add="' +
    esc(b.id) +
    '">' +
    (ar ? "أضف إلى السلة" : "Add to cart") +
    "</button>"
  );
}

export function catalogue(s: State, lang: Lang, owned: Set<string>) {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const books = bookList(s);
  const levels = [...new Set(books.map((b) => b.level).filter(Boolean))];
  const series = [...new Set(books.map((b) => b.bookSeries).filter(Boolean))];
  const ages = ageGroups.filter((a) => books.some((b) => b.ageGroup === a));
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
    '<section class="wrap store" data-store="catalogue">' +
    '<div class="store-bar"><label>' +
    (ar ? "ابحث في الكتب" : "Search books") +
    '<input type="search" id="store-search"/></label>' +
    select(
      "store-age",
      ar ? "الفئة العمرية" : "Age group",
      ar ? "كل الأعمار" : "All ages",
      ages.map((a) => [a, ar ? ageAr[a] || a : a]),
    ) +
    select(
      "store-level",
      ar ? "المستوى" : "Level",
      ar ? "كل المستويات" : "All levels",
      levels.map((l) => [l!, l!]),
    ) +
    select(
      "store-series",
      ar ? "السلسلة" : "Series",
      ar ? "كل السلاسل" : "All series",
      series.map((x) => [x!, x!]),
    ) +
    '<a class="cart-link" href="' +
    base +
    '/bookstore/cart">' +
    (ar ? "السلة" : "Cart") +
    " <b data-cart-count>0</b></a></div>" +
    '<p role="status" id="store-empty" hidden>' +
    (ar ? "لا توجد كتب مطابقة." : "No books match these filters.") +
    "</p>" +
    '<div class="store-grid">' +
    books
      .map(
        (b) =>
          '<article class="book-card" data-age="' +
          esc(b.ageGroup) +
          '" data-level="' +
          esc(b.level) +
          '" data-series="' +
          esc(b.bookSeries) +
          '" data-text="' +
          esc(
            (
              b.title +
              " " +
              (b.body || "") +
              " " +
              (b.bookSeries || "")
            ).toLowerCase(),
          ) +
          '"><a class="book-cover" href="' +
          base +
          "/bookstore/" +
          esc(b.id) +
          '">' +
          (b.cover
            ? '<img loading="lazy" alt="" src="' + img(b.cover) + '"/>'
            : '<span aria-hidden="true">📖</span>') +
          '</a><div class="book-body"><small>' +
          esc(
            [
              b.bookSeries,
              b.ageGroup ? (ar ? ageAr[b.ageGroup] : b.ageGroup) : "",
              b.level,
            ]
              .filter(Boolean)
              .join(" · "),
          ) +
          '</small><h2><a href="' +
          base +
          "/bookstore/" +
          esc(b.id) +
          '">' +
          esc(b.title) +
          '</a></h2><p class="price">' +
          priceTag(b, ar) +
          "</p>" +
          addButton(b, ar, owned.has(b.id)) +
          "</div></article>",
      )
      .join("") +
    "</div>" +
    (books.length
      ? ""
      : "<p>" +
        (ar ? "لا توجد كتب منشورة بعد." : "No published books yet.") +
        "</p>") +
    "</section>"
  );
}

export function product(s: State, lang: Lang, id: string, owned: Set<string>) {
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  const b = bookList(s).find((x) => x.id === id);
  if (!b) return null;
  const course = b.bundle
    ? s.rows.find(
        (r) =>
          r.kind === "course" && r.id === b.bundle && r.status === "Published",
      )
    : undefined;
  const pages = (b.previews || []).map(img);
  const facts: [string, string][] = (
    [
      [ar ? "السلسلة" : "Series", b.bookSeries || ""],
      [
        ar ? "الفئة العمرية" : "Age group",
        b.ageGroup ? (ar ? ageAr[b.ageGroup] : b.ageGroup) : "",
      ],
      [ar ? "المستوى" : "Level", b.level || ""],
      [
        ar ? "الصيغة" : "Format",
        b.file
          ? ar
            ? "كتاب رقمي يُقرأ داخل المنصة"
            : "Digital book, read inside the platform"
          : ar
            ? "كتاب تفاعلي"
            : "Interactive book",
      ],
    ] as [string, string][]
  ).filter(([, v]) => v);
  return {
    title: b.title,
    description: (b.body || "").slice(0, 155),
    share: img(b.cover),
    html:
      '<section class="wrap store product" data-store="product">' +
      '<p class="crumbs"><a href="' +
      base +
      '/bookstore">' +
      (ar ? "المتجر" : "Store") +
      "</a> · " +
      esc(b.title) +
      ' <a class="cart-link" href="' +
      base +
      '/bookstore/cart">' +
      (ar ? "السلة" : "Cart") +
      " <b data-cart-count>0</b></a></p>" +
      '<div class="product-grid"><div class="gallery">' +
      (b.cover ? '<img class="main" alt="" src="' + img(b.cover) + '"/>' : "") +
      (pages.length
        ? "<h3>" +
          (ar ? "صفحات من الكتاب" : "Pages from the book") +
          '</h3><div class="pages">' +
          pages
            .map(
              (u, i) =>
                '<button type="button" class="page-thumb" data-page="' +
                i +
                '"><img loading="lazy" alt="' +
                (ar ? "صفحة " : "Page ") +
                (i + 1) +
                '" src="' +
                u +
                '"/></button>',
            )
            .join("") +
          "</div>"
        : "") +
      '</div><div class="details"><h1>' +
      esc(b.title) +
      '</h1><p class="price">' +
      priceTag(b, ar) +
      "</p>" +
      addButton(b, ar, owned.has(b.id)) +
      (course
        ? '<p class="bundle">' +
          (ar ? "يشمل التسجيل في دورة: " : "Includes enrolment in: ") +
          "<b>" +
          esc(course.title) +
          "</b></p>"
        : "") +
      '<p class="pre">' +
      esc(b.body) +
      "</p><dl>" +
      facts
        .map(([k, v]) => "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>")
        .join("") +
      '</dl><p class="note">' +
      (ar
        ? "متجر رقمي: الكتاب يظهر في مكتبتك على المنصة بعد الدفع مباشرة، ويُقرأ بحسابك."
        : "Digital store: the book appears in your platform library right after payment and is read with your account.") +
      "</p></div></div>" +
      '<dialog id="page-view"><button type="button" class="close" aria-label="' +
      (ar ? "إغلاق" : "Close") +
      '">×</button><img alt=""/></dialog>' +
      "</section>",
  };
}

export function cartPage(lang: Lang, member: boolean) {
  const ar = lang === "ar";
  return (
    '<section class="wrap store cart" data-store="cart" data-member="' +
    member +
    '">' +
    "<h1>" +
    (ar ? "سلة الكتب" : "Your cart") +
    "</h1>" +
    '<div id="cart-lines" aria-live="polite"></div>' +
    '<form id="checkout" class="checkout" data-own hidden>' +
    "<label>" +
    (ar ? "كود الخصم" : "Discount code") +
    '<span class="row"><input name="code" autocomplete="off"/><button type="button" id="apply-code">' +
    (ar ? "تطبيق" : "Apply") +
    "</button></span></label>" +
    '<div id="totals"></div>' +
    (member
      ? ""
      : "<fieldset><legend>" +
        (ar
          ? "أنشئ حسابك لتصلك الكتب في مكتبتك"
          : "Create your account to receive the books in your library") +
        "</legend><label>" +
        (ar ? "الاسم بالكامل" : "Full name") +
        '<input name="name" required maxlength="90" autocomplete="name"/></label><label>' +
        (ar ? "البريد الإلكتروني" : "Email") +
        '<input name="email" type="email" required autocomplete="email"/></label><small>' +
        (ar
          ? 'يصلك رابط لاختيار كلمة المرور. لديك حساب؟ <a href="/login?next=/bookstore/cart">سجّل الدخول</a>.'
          : 'We email you a link to choose a password. Already have an account? <a href="/login?next=/bookstore/cart">Sign in</a>.') +
        "</small></fieldset>") +
    '<p role="alert" id="checkout-error" hidden></p>' +
    '<button class="btn" id="pay">' +
    (ar ? "إتمام الشراء" : "Checkout") +
    "</button>" +
    "<small>" +
    (ar
      ? "الدفع الآمن عبر XPay. لا نحفظ بيانات البطاقات."
      : "Secure payment by XPay. We never store card details.") +
    "</small>" +
    "</form></section>"
  );
}

export function orderPage(lang: Lang, id: string) {
  const ar = lang === "ar";
  return (
    '<section class="wrap store order" data-store="order" data-order="' +
    esc(id) +
    '">' +
    "<h1>" +
    (ar ? "حالة طلبك" : "Your order") +
    "</h1>" +
    '<p id="order-status" aria-live="polite">' +
    (ar ? "جارٍ التحقق من الدفع…" : "Checking your payment…") +
    "</p>" +
    '<p><a class="btn" href="/lms" id="open-library" hidden>' +
    (ar ? "افتح مكتبتي" : "Open my library") +
    "</a></p>" +
    "</section>"
  );
}
