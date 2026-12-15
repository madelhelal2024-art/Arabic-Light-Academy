import "./portal.css";
export const metadata = {
  title: "Arabic Light Academy · Learning portal",
  robots: { index: false, follow: false },
  icons: { icon: "/v18/logo.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
