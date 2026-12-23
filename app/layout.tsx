import "./portal.css";
import "./dark.css";
import { THEME_BOOT } from "../lib/theme";
import { headers } from "next/headers";
export const metadata = {
  title: "Arabic Light Academy · Learning portal",
  robots: { index: false, follow: false },
  icons: { icon: "/v18/logo.png" },
};
// Pages render per request, so Next.js can put this request's CSP nonce on
// its scripts (see proxy.ts).
export default async function Layout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") || undefined;
  return (
    // The theme script sets data-theme before React loads, hence the warning off.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
