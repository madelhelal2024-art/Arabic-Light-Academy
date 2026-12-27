// Search and sharing tags added to every public page after it is drawn:
// the page's own address (canonical), its language versions (hreflang),
// sharing cards, the main picture to load first, picture sizes, and one
// JSON-LD graph describing the academy, the site, this page and its trail.
import sizes from "./imagesizes.json";
import { WHATSAPP } from "./assistant";

import type { Crumb } from "./crumbs";
const FAMILY = "/v18/family.webp";
const FAMILY_SET =
  'srcset="/v18/family-800.webp 800w, /v18/family.webp 1600w" sizes="(max-width: 650px) 92vw, 58vw"';
// The home hero picture spans the whole section on wide screens; smaller ones
// take the plain photo, above or below the words.
const WIDE = "/v18/family-wide.webp";
const WIDE_SET = 'srcset="/v18/family-wide-1500.webp 1500w, /v18/family-wide.webp 2400w" sizes="100vw"';
const NARROW_SET = 'srcset="/v18/family-800.webp 800w, /v18/family.webp 1600w" sizes="100vw"';
const NARROW = "(max-width: 1279px)";
const preloadSet = (set: string) => set && " " + set.replace("srcset=", "imagesrcset=").replace("sizes=", "imagesizes=");
export type SeoInput = {
  origin: string; // https://example.com, no trailing slash
  lang: "en" | "ar";
  // The page's path in each language it exists in, e.g. { en: "/about", ar: "/ar/about" }.
  paths: Partial<Record<"en" | "ar", string>>;
  title: string;
  description: string;
  image?: string; // absolute or site-relative
  type: "website" | "article";
  trail: Crumb[]; // the breadcrumb visitors see (lib/crumbs.ts)
  canonical?: string; // an address set by the editor, which wins
  extra?: object[]; // more schema.org nodes, e.g. a Course
  indexable: boolean;
  // From the website's settings.
  site?: { phone?: string; whatsapp?: string; email?: string; sameAs?: string[]; google?: string; bing?: string; image?: string };
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function siteOrigin(requestUrl: string) {
  const set = (process.env.ACADEMY_SITE_URL || "").trim().replace(/\/+$/, "");
  return /^https?:\/\/[^/]+$/.test(set) ? set : new URL(requestUrl).origin;
}

const abs = (origin: string, u?: string) =>
  !u ? "" : /^https?:\/\//.test(u) ? u : origin + (u.startsWith("/") ? u : "/" + u);

export function seoHead(p: SeoInput, html: string) {
  const self = p.paths[p.lang] || "/";
  const url = p.canonical ? abs(p.origin, p.canonical) : p.origin + self;
  const image = abs(p.origin, p.image) || abs(p.origin, p.site?.image) || p.origin + "/og-default.png";
  const org = p.origin + "/#organization";
  const site = p.origin + "/#website";
  const pageId = url + "#webpage";
  const trail = p.trail;
  // Social profiles: only those the page itself links to.
  const sameAs = [
    ...new Set(
      [...(p.site?.sameAs || []), ...(html.match(/https:\/\/(?:www\.)?(?:facebook|instagram|youtube|tiktok|linkedin|x|twitter)\.com\/[^"'\s<>]+/g) || []).map(
        (u) => u.replace(/&amp;/g, "&"),
      )],
    ),
  ];
  const graph: object[] = [
    {
      "@type": "EducationalOrganization",
      "@id": org,
      name: "Arabic Light Academy",
      alternateName: "أكاديمية نور العربية",
      url: p.origin + "/",
      logo: { "@type": "ImageObject", url: p.origin + "/brand/logo-color.png", width: 812, height: 971 },
      ...(sameAs.length ? { sameAs } : {}),
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: p.site?.phone || "+" + (p.site?.whatsapp || WHATSAPP),
        ...(p.site?.email ? { email: p.site.email } : {}),
        availableLanguage: ["Arabic", "English"],
      },
    },
    {
      "@type": "WebSite",
      "@id": site,
      url: p.origin + "/",
      name: "Arabic Light Academy",
      inLanguage: ["en", "ar"],
      publisher: { "@id": org },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: p.origin + (p.lang === "ar" ? "/ar" : "") + "/library?q={search_term_string}" },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebPage",
      "@id": pageId,
      url,
      name: p.title,
      ...(p.description ? { description: p.description } : {}),
      inLanguage: p.lang,
      isPartOf: { "@id": site },
      about: { "@id": org },
      primaryImageOfPage: { "@type": "ImageObject", url: image },
      ...(trail.length > 1 ? { breadcrumb: { "@id": url + "#breadcrumb" } } : {}),
    },
    ...(trail.length > 1
      ? [
          {
            "@type": "BreadcrumbList",
            "@id": url + "#breadcrumb",
            itemListElement: trail.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.name,
              item: abs(p.origin, c.path),
            })),
          },
        ]
      : []),
    ...faq(html, url, p.lang),
    ...(p.extra || []).map((n) => ({ ...n, mainEntityOfPage: { "@id": pageId } })),
  ];
  const alt = (["en", "ar"] as const).filter((l) => p.paths[l]);
  const tags = [
    '<link rel="canonical" href="' + esc(url) + '">',
    ...(p.indexable && alt.length > 1
      ? [
          ...alt.map((l) => '<link rel="alternate" hreflang="' + l + '" href="' + esc(p.origin + p.paths[l]) + '">'),
          '<link rel="alternate" hreflang="x-default" href="' + esc(p.origin + (p.paths.en || p.paths.ar)) + '">',
        ]
      : []),
    '<meta property="og:url" content="' + esc(url) + '">',
    '<meta property="og:site_name" content="Arabic Light Academy">',
    '<meta property="og:locale" content="' + (p.lang === "ar" ? "ar_EG" : "en_US") + '">',
    ...(alt.length > 1 ? ['<meta property="og:locale:alternate" content="' + (p.lang === "ar" ? "en_US" : "ar_EG") + '">'] : []),
    '<meta property="og:image" content="' + esc(image) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(p.title) + '">',
    ...(p.description ? ['<meta name="twitter:description" content="' + esc(p.description) + '">'] : []),
    '<meta name="twitter:image" content="' + esc(image) + '">',
    '<meta name="theme-color" content="#a65324">',
    // Ownership checks for Google Search Console and Bing Webmaster Tools,
    // set as environment variables (the code from each tool's "HTML tag").
    ...verification(p.site),
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    // With credentials, so a protected preview serves it too.
    '<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials">',
    '<script type="application/ld+json">' +
      JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") +
      "</script>",
  ];
  // The main picture of the page is fetched first.
  const lcp = /<img\b[^>]*\bfetchpriority="high"[^>]*>/.exec(html)?.[0];
  const lcpSrc = lcp && /\bsrc="([^"]+)"/.exec(lcp)?.[1];
  if (lcpSrc === WIDE)
    tags.push(
      '<link rel="preload" as="image" media="' + NARROW + '" href="' + FAMILY + '"' + preloadSet(NARROW_SET) + ' fetchpriority="high">',
      '<link rel="preload" as="image" media="(min-width: 1280px)" href="' + WIDE + '"' + preloadSet(WIDE_SET) + ' fetchpriority="high">',
    );
  else if (lcpSrc)
    tags.push(
      '<link rel="preload" as="image" href="' + lcpSrc + '"' +
        preloadSet(/\bsrcset="[^"]*" sizes="[^"]*"/.exec(lcp!)?.[0] || "") +
        ' fetchpriority="high">',
    );
  return tags.join("");
}

// The design's photos that have a small copy (name-640.webp) offer both. The
// large file kept its name when the photos were replaced (December 2026), so
// its address carries a version: browsers hold pictures for a month.
const PHOTOS = "?v=2";
function photoSet(src: string, w: number, main: boolean) {
  // The sunset strip beside "Are you ready to start?".
  if (/^\/v18\/(6|16|68|80)\.webp$/.test(src)) return ' srcset="' + src + PHOTOS + " " + w + 'w" sizes="25vw"';
  const small = src.replace(".webp", "-640.webp");
  return Object.hasOwn(sizes, small)
    ? ' srcset="' + small + " 640w, " + src + PHOTOS + " " + w + 'w" sizes="(max-width: 650px) 92vw, ' + (main ? "58vw" : "40vw") + '"'
    : "";
}

// Width and height on the site's own pictures, so the page does not jump
// while they load.
export function sizeImages(html: string) {
  // The page's first picture loads at once; the rest wait until they are near.
  const at = html.indexOf("<main");
  let first = !/<img\b[^>]*fetchpriority="high"/.test(html);
  const ready =
    at < 0
      ? html
      : html.slice(0, at) +
        html.slice(at).replace(/<img\b(?![^>]*\b(?:loading|fetchpriority)=)/g, () => {
          if (!first) return '<img loading="lazy"';
          first = false;
          return '<img fetchpriority="high"';
        });
  return ready.replace(/<img\b(?![^>]*\bwidth=)[^>]*>/g, (tag) => {
    const src = /\bsrc="([^"?#]+)/.exec(tag)?.[1];
    const wh = src && (sizes as Record<string, number[]>)[src];
    // Phones take the smaller copy of the large family picture.
    const set = src === FAMILY ? " " + FAMILY_SET : src === WIDE ? " " + WIDE_SET : wh ? photoSet(src!, wh[0], /fetchpriority="high"/.test(tag)) : "";
    const img = wh ? tag.replace(/^<img\b/, '<img width="' + wh[0] + '" height="' + wh[1] + '"' + set) : tag;
    return src === WIDE
      ? '<picture><source media="' + NARROW + '" width="1600" height="900" ' + NARROW_SET + ">" + img + "</picture>"
      : img;
  });
}

// The questions and answers the page shows, as an FAQPage.
function faq(html: string, url: string, lang: string) {
  const plain = (v: string) =>
    v
      .replace(/<[^>]*>/g, " ")
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
  const main = html.slice(Math.max(0, html.indexOf("<main")));
  const items = [...main.matchAll(/<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
    .map((m) => [plain(m[1]), plain(m[2])])
    .filter(([q, a]) => /[?؟]$/.test(q) && a);
  return items.length > 1
    ? [
        {
          "@type": "FAQPage",
          "@id": url + "#faq",
          inLanguage: lang,
          mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        },
      ]
    : [];
}

function verification(site?: SeoInput["site"]) {
  const tag = (name: string, value?: string) =>
    value && /^[\w-]{10,100}$/.test(value.trim())
      ? ['<meta name="' + name + '" content="' + value.trim() + '">']
      : [];
  return [
    ...tag("google-site-verification", site?.google || process.env.GOOGLE_SITE_VERIFICATION),
    ...tag("msvalidate.01", site?.bing || process.env.BING_SITE_VERIFICATION),
  ];
}
