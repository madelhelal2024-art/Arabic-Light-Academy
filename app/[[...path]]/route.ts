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
  if (slug === "blog")
    extra =
      '<div class="wrap grid">' +
      state.rows
        .filter((r) => r.kind === "publication" && r.page.post)
        .map(
          (r) =>
            '<article class="card"><a href="' +
            base +
            "/" +
            esc(r.slug) +
            '"><h2>' +
            esc(ar ? r.page.arTitle : r.page.title) +
            "</h2><p>" +
            esc(ar ? r.page.arDescription : r.page.description) +
            "</p></a></article>",
        )
        .join("") +
      "</div>";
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
    render(page, layout, lang, member, false, extra + notice),
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
