import { redirect } from "next/navigation";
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
  return (
    <Portal
      initial={compactView(state, me)}
      preview={process.env.VERCEL_ENV !== "production"}
    />
  );
}
