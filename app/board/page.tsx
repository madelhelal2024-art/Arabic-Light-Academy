import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { load, identify } from "../../lib/server";
import BoardClient from "./BoardClient";
import "../../board/board.css";

export const metadata: Metadata = {
  title: "السبورة | Board",
  robots: { index: false, follow: false },
};

// The lesson board is for teachers and the academy's administrators.
export default async function BoardPage() {
  const { state } = await load(),
    me = await identify(state, false);
  if (!me) redirect("/login?next=/board");
  if (me.role !== "teacher" && me.role !== "admin") redirect("/lms/" + me.role);
  const lang = (await cookies()).get("ala-lang")?.value === "en" ? "en" : "ar";
  return <BoardClient lang={lang} user={me.id} />;
}
