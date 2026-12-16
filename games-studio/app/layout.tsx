import "./theme.css";
export const metadata = {
  title: "Arabic Light Games Studio",
  description: "Create, practise and host Arabic learning games",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
