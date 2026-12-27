import { cookies, headers } from "next/headers";
import { identify, load } from "../../lib/server";
export const dynamic = "force-dynamic";
// Where the installed app opens (start_url in the web manifest): the person's
// dashboard when signed in, else the website in their language.
export async function GET() {
  const jar = await cookies();
  let to = "";
  try {
    const me = await identify((await load()).state, false);
    if (me) to = "/lms/" + me.role;
  } catch {}
  if (!to) {
    const chosen = jar.get("ala-lang")?.value || jar.get("ala-site-lang")?.value;
    const ar = chosen ? chosen === "ar" : /^ar\b/i.test((await headers()).get("accept-language") || "");
    to = ar ? "/ar" : "/";
  }
  return new Response(null, { status: 307, headers: { Location: to, "Cache-Control": "private, no-store" } });
}
