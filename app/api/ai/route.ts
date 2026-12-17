import { NextRequest } from "next/server";
import { load, identify, limit, errorResponse } from "../../../lib/server";
import { check } from "../../../lib/domain";
import { courseAI } from "../../../lib/ai";
export const dynamic = "force-dynamic";
// A full course outline can take a minute or more.
export const maxDuration = 180;
export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get("origin");
    check(
      origin &&
        new URL(origin).host === req.headers.get("host") &&
        req.headers.get("x-academy") === "1",
      "Origin denied",
    );
    check(
      (req.headers.get("content-type") || "").startsWith("application/json"),
      "JSON required",
      415,
    );
    check(
      Number(req.headers.get("content-length")) < 20000,
      "Request too large",
      413,
    );
    const p = await req.json();
    const { state } = await load(),
      u = await identify(state);
    check(u, "Sign in again", 401);
    check(u.role === "admin");
    // Per person: 6 a minute and 40 an hour.
    limit("ai:" + u.id, 6);
    limit("ai-hour:" + u.id, 40, 3600000);
    return Response.json(await courseAI(u, p), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
