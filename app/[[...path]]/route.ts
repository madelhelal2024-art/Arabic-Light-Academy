import { builtins, render, published, esc } from "../../lib/site";
import { load, identify } from "../../lib/server";
import { type State, type User, entitled } from "../../lib/domain";
import {
  catalogue,
  product,
  cartPage,
  orderPage,
  bookList,
} from "../../lib/storefront";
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
    user: User | undefined,
    offline = false;
  try {
    state = (await load()).state;
    user = await identify(state);
    member = !!user;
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
  // Store pages under /bookstore/…: product, cart and order status.
  let store = "";
  let storePage: { title: string; description: string; share: string } | null =
    null;
  if (slug.startsWith("bookstore/")) {
    const rest = slug.slice("bookstore/".length);
    if (rest === "cart") {
      store = cartPage(lang, member);
      storePage = {
        title: ar ? "سلة الكتب" : "Cart",
        description: "",
        share: "",
      };
    } else if (/^order\/[0-9a-f-]{36}$/i.test(rest)) {
      store = orderPage(lang, rest.slice(6));
      storePage = {
        title: ar ? "حالة الطلب" : "Order",
        description: "",
        share: "",
      };
    } else {
      const owned = new Set(
        user
          ? bookList(state)
              .filter((b) => entitled(state, user!.id, b))
              .map((b) => b.id)
          : [],
      );
      const found = /^[0-9a-f-]{36}$/i.test(rest)
        ? product(state, lang, rest, owned)
        : null;
      if (found) {
        store = found.html;
        storePage = found;
      }
    }
    if (storePage) slug = "bookstore";
  }
  let page = published(state, slug),
    layout = published(state, "layout")!;
  if (page && storePage)
    page = {
      ...page,
      blocks: [],
      title: storePage.title,
      arTitle: storePage.title,
      description: storePage.description,
      arDescription: storePage.description,
      share: storePage.share || page.share,
      canonical: "",
    };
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
  if (slug === "bookstore")
    extra = storePage
      ? store
      : catalogue(
          state,
          lang,
          new Set(
            user
              ? bookList(state)
                  .filter((b) => entitled(state, user!.id, b))
                  .map((b) => b.id)
              : [],
          ),
        );
  const notice = offline
    ? '<p class="offline">' +
      (ar
        ? "خدمة البيانات غير متاحة. المعروض هو التصميم الأساسي."
        : "Data service unavailable. Showing the original site.") +
      "</p>"
    : "";
  return new Response(
    render(page, layout, lang, member, false, extra + notice, dates).replace(
      "</body>",
      slug === "bookstore"
        ? '<script src="/store.js"></script></body>'
        : "</body>",
    ),
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    },
  );
}
