import "./portal.css";
import { headers } from "next/headers";
export const metadata = {
  title: "Arabic Light Academy · Learning portal",
  robots: { index: false, follow: false },
  icons: { icon: "/v18/logo.png" },
};
// Pages render per request, so Next.js can put this request's CSP nonce on
// its scripts (see proxy.ts).
export default async function Layout({ children }: { children: React.ReactNode }) {
  await headers();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
