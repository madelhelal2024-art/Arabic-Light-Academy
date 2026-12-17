import { NextRequest } from "next/server";
import { load, identify, limit, errorResponse } from "../../../lib/server";
import { check } from "../../../lib/domain";
import { courseAI } from "../../../lib/ai";
import { writeArticle } from "../../../lib/article";
import { generateQuestions } from "../../../lib/questionsAI";
export const dynamic = "force-dynamic";
// A full course outline or a two-language article can take a few minutes.
export const maxDuration = 300;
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
    return Response.json(
      await (p.task === "article"
        ? writeArticle(u, p)
        : p.task === "questions"
          ? generateQuestions(u, p)
          : courseAI(u, p)),
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
