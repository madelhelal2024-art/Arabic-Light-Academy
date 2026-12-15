import { redirect } from "next/navigation";
import { load, identify } from "../../../lib/server";
import { view } from "../../../lib/domain";
import Portal from "../../../ui/Portal";
export default async function Dashboard({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { state } = await load(),
    me = await identify(state);
  if (!me) redirect("/login");
  if ((await params).role !== me.role) redirect("/lms/" + me.role);
  return <Portal initial={view(state, me)} />;
}
