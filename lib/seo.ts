// Search and sharing tags added to every public page after it is drawn:
// the page's own address (canonical), its language versions (hreflang),
// sharing cards, the main picture to load first, picture sizes, and one
// JSON-LD graph describing the academy, the site, this page and its trail.
import sizes from "./imagesizes.json";
import { WHATSAPP } from "./assistant";

export type Crumb = { name: string; path: string };
export type SeoInput = {
  origin: string; // https://example.com, no trailing slash
  lang: "en" | "ar";
  // The page's path in each language it exists in, e.g. { en: "/about", ar: "/ar/about" }.
  paths: Partial<Record<"en" | "ar", string>>;
  title: string;
  // The page's short name, for the breadcrumb trail.
  name?: string;
  description: string;
  image?: string; // absolute or site-relative
  type: "website" | "article";
  crumbs: Crumb[]; // without Home; Home is added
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
  const home = { name: p.lang === "ar" ? "الرئيسية" : "Home", path: p.lang === "ar" ? "/ar/" : "/" };
  const trail = [home, ...p.crumbs.filter((c) => c.path !== self)];
  if (self !== home.path) trail.push({ name: p.name || p.title, path: self });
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
              item: p.origin + c.path,
            })),
          },
        ]
      : []),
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
  if (lcpSrc) tags.push('<link rel="preload" as="image" href="' + lcpSrc + '" fetchpriority="high">');
  return tags.join("");
}

// Width and height on the site's own pictures, so the page does not jump
// while they load.
export function sizeImages(html: string) {
  return html.replace(/<img\b(?![^>]*\bwidth=)[^>]*>/g, (tag) => {
    const src = /\bsrc="([^"?#]+)/.exec(tag)?.[1];
    const wh = src && (sizes as Record<string, number[]>)[src];
    return wh ? tag.replace(/^<img\b/, '<img width="' + wh[0] + '" height="' + wh[1] + '"') : tag;
  });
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
