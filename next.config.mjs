import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// One version for the website's styles and scripts, from their content.
const assets = ["v18/site.css", "website.css", "dark-site.css", "website.js", "assistant.js", "store.js", "web-vitals.js", "v18/motion.js", "effects.js", "gsap/gsap.min.js", "gsap/SplitText.min.js", "install.js", "install.css"];
const version = createHash("sha256");
for (const f of assets) version.update(readFileSync(new URL("./public/" + f, import.meta.url)));
const cached = [
  // Styles and scripts asked for with their version never change.
  ...assets.map((f) => ({
    source: "/" + f,
    has: [{ type: "query", key: "v" }],
    headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
  })),
  // Pictures and fonts keep their names, so they are checked again monthly.
  ...["/v18/:file(.+\\.webp)", "/brand/:file*", "/fonts/:file*", "/board/fonts/:file*"].map((source) => ({
    source,
    headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
  })),
];

// MonsterASP.NET (npm run pack:monsterasp): a self-contained server, with the
// security headers that vercel.json sets on Vercel.
const monster = process.env.MONSTERASP === "1";
if (monster) cached.push(...JSON.parse(readFileSync(new URL("./vercel.json", import.meta.url), "utf8")).headers);

// Addresses of the ASP.NET site this one replaces, whose pages were in Arabic.
const moved = [
  ["/site", "/ar"],
  ["/account/login", "/login"],
  ["/account/register", "/ar/placement"],
  ["/live-sessions", "/ar/book-class"],
  ["/course/:slug*", "/ar/library/courses"],
  ["/page/about", "/ar/about"],
  ["/page/contact", "/ar/contact"],
  ["/page/faq", "/ar/faq"],
  ["/page/pricing", "/ar/pricing"],
  ["/page/privacy", "/ar/privacy"],
  ["/page/terms", "/ar/policies"],
  ["/page/programs", "/ar/programs"],
  ["/page/courses", "/ar/library/courses"],
  ["/page/arabic-language-program", "/ar/arabic"],
  ["/page/islamic-studies-program", "/ar/islamic"],
  ["/page/qur-an-reading-program", "/ar/quran"],
  ["/page/tajweed-program", "/ar/tajweed"],
  ["/page/:slug*", "/ar"],
];

export default {
  ...(monster && {
    output: "standalone",
    redirects: async () => moved.map(([source, destination]) => ({ source, destination, permanent: false })),
    outputFileTracingRoot: import.meta.dirname,
    // Local test data and working files never belong in the package.
    outputFileTracingExcludes: { "/**": ["./.test-*", "./.env*", "./.git/**", "./.claude/**", "./.cursor/**", "./docs/**", "./tests/**", "./archive/**", "./test-results/**", "./supabase/**", "./*.md"] },
  }),
  env: { ASSET_V: version.digest("hex").slice(0, 10) },
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 2 },
  serverExternalPackages: ["@supabase/supabase-js"],
  // Only production may be indexed. Preview and local builds stay hidden.
  async headers() {
    return process.env.VERCEL_ENV === "production"
      ? cached
      : [
          ...cached,
          {
            source: "/(.*)",
            headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
          },
        ];
  },
};
