export default {
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 2 },
  serverExternalPackages: ["@supabase/supabase-js"],
  // Only production may be indexed. Preview and local builds stay hidden.
  async headers() {
    return process.env.VERCEL_ENV === "production"
      ? []
      : [
          {
            source: "/(.*)",
            headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
          },
        ];
  },
};
