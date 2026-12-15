import { builtins, render, published, esc } from "../../lib/site";
import { load, identify } from "../../lib/server";
import { type State } from "../../lib/domain";
export const dynamic = "force-dynamic";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ path?: string[] }> },
) {
  let parts = (await params).path || [],
    lang: "en" | "ar" = parts[0] === "ar" ? "ar" : "en";
  if (lang === "ar") parts.shift();
  let slug = parts.join("/") || "home";
  if (slug === "store")
    return Response.redirect(new URL("/bookstore", req.url));
  if (slug === "studio") return Response.redirect(new URL("/lms", req.url));
  let state: State = { version: 0, rows: [], users: [] },
    member = false,
    offline = false;
  try {
    state = (await load()).state;
    member = !!(await identify(state));
  } catch {
    offline = true;
  }
  const ar = lang === "ar",
    base = ar ? "/ar" : "";
  if (slug === "sitemap.xml") {
    const names = new Set([
      ...Object.keys(builtins),
      ...state.rows.filter((r) => r.kind === "publication").map((r) => r.slug!),
    ]);
    const urls = Array.from(names).filter(
      (n) =>
        n !== "layout" &&
        published(state, n)?.sitemap &&
        !published(state, n)?.noindex,
    );
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        urls
          .flatMap((n) =>
            ["", "/ar"].map(
              (lang) =>
                "<url><loc>" +
                esc(
                  new URL(lang + "/" + (n === "home" ? "" : n), req.url).href,
                ) +
                "</loc></url>",
            ),
          )
          .join("") +
        "</urlset>",
      { headers: { "Content-Type": "application/xml" } },
    );
  }
  let page = published(state, slug),
    layout = published(state, "layout")!;
  if (!page || slug === "layout")
    return new Response('<a href="/">Arabic Light Academy · Home</a>', {
      status: 404,
      headers: { "Content-Type": "text/html" },
    });
  let extra = "";
  const versions = page.post
    ? state.rows.filter(
        (r) => r.slug === slug && r.status === "Published" && r.page?.post,
      )
    : [];
  const dates = versions.length
    ? {
        published: versions[versions.length - 1].created,
        updated: versions[0].created,
      }
    : undefined;
  if (slug === "blog") {
    const posts = state.rows.filter(
      (r) => r.kind === "publication" && r.page.post,
    );
    const category = (p: typeof page) =>
      ar ? p?.arCategory || p?.category : p?.category;
    const labels = Array.from(
      new Set(posts.map((x) => category(x.page)).filter(Boolean)),
    );
    if (posts.length)
      extra =
        '<section class="wrap posts"><div class="post-controls"><label>' +
        (ar ? "البحث في المقالات" : "Search articles") +
        '<input type="search" id="post-search"/></label><label>' +
        (ar ? "القسم" : "Category") +
        '<select id="category"><option value="">' +
        (ar ? "كل الأقسام" : "All categories") +
        "</option>" +
        labels.map((c) => "<option>" + esc(c) + "</option>").join("") +
        '</select></label></div><p role="status" id="no-results" hidden>' +
        (ar ? "لا توجد مقالات مطابقة" : "No matching articles") +
        '</p><div class="grid">' +
        posts
          .map(({ page: p, slug: key, created }) => {
            const author = p.byline || "Arabic Light Academy";
            const heading = (ar && p.arTitle) || p.title;
            return (
              '<article class="card blog-card" data-category="' +
              esc(category(p)) +
              '"><a href="' +
              base +
              "/" +
              esc(key) +
              '">' +
              (p.share
                ? '<img alt="" loading="lazy" src="' + esc(p.share) + '"/>'
                : "") +
              "<small>" +
              esc(category(p)) +
              "</small><h2>" +
              esc(heading) +
              "</h2><p>" +
              esc(ar ? p.arDescription : p.description) +
              "</p><small>" +
              esc(author) +
              " · " +
              esc(created.slice(0, 10)) +
              "</small></a></article>"
            );
          })
          .join("") +
        "</div></section>";
  }
  if (slug === "bookstore") {
    const items = state.rows.filter(
      (r) => r.kind === "book" && r.status === "Published",
    );
    extra =
      '<div class="wrap grid">' +
      items
        .map(
          (r) =>
            '<article class="card"><small>' +
            (r.file ? "PDF" : ar ? "تفاعلي" : "Interactive") +
            "</small><h2>" +
            esc(r.title) +
            "</h2><p>" +
            esc(r.body) +
            '</p><a class="btn" href="/login?books=1">' +
            esc(r.amount) +
            " USD · " +
            (ar ? "افتح المكتبة" : "Open library") +
            "</a></article>",
        )
        .join("") +
      (!items.length
        ? "<p>" +
          (ar ? "لا توجد كتب منشورة بعد." : "No published books yet.") +
          "</p>"
        : "") +
      "</div>";
  }
  const notice = offline
    ? '<p class="offline">' +
      (ar
        ? "خدمة البيانات غير متاحة. المعروض هو التصميم الأساسي."
        : "Data service unavailable. Showing the original site.") +
      "</p>"
    : "";
  return new Response(
    render(page, layout, lang, member, false, extra + notice, dates),
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
