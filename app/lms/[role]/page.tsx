import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { load, identify, personal } from "../../../lib/server";
import { compactView } from "../../../lib/domain";
import Portal from "../../../ui/Portal";
export default async function Dashboard({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const snapshot = await load(),
    { state } = snapshot,
    me = await identify(state, false);
  if (!me) redirect("/login");
  await personal(snapshot, me);
  if ((await params).role !== me.role) redirect("/lms/" + me.role);
  // The dashboard's language is known before it is drawn, so it never opens
  // in English and flips to Arabic (a layout shift): the language chosen in
  // the dashboard, else the website's, else the browser's, Arabic for staff.
  const jar = await cookies();
  const pick = (v?: string) => (v === "ar" || v === "en" ? v : undefined);
  const lang =
    pick(jar.get("ala-lang")?.value) ||
    pick(jar.get("ala-site-lang")?.value) ||
    (/^ar\b/i.test((await headers()).get("accept-language") || "") ||
    ["admin", "teacher"].includes(me.role)
      ? "ar"
      : "en");
  return (
    <Portal
      lang={lang}
      initial={compactView(state, me)}
      preview={process.env.VERCEL_ENV !== "production"}
    />
  );
}
