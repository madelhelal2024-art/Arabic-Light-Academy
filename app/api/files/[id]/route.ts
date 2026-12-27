import { unstable_cache } from "next/cache";
import { check, view, canRead, type Row, type State } from "../../../../lib/domain";
import {
  hosted,
  load,
  identify,
  errorResponse,
  fetchFile,
  signedDownload,
  local,
} from "../../../../lib/server";
import { writeFile, access } from "node:fs/promises";

// Pictures on published pages, and covers and preview pages of books on
// sale, are public. The books themselves are not.
function shown(state: State, file: Row) {
  const id = file.id;
  return (
    file.mode?.startsWith("image/") &&
    state.rows.some(
      (r) =>
        (r.kind === "publication" &&
          JSON.stringify(r.page).includes("/api/files/" + id)) ||
        (r.kind === "book" &&
          (r.status === "Published" || r.status === "Coming soon") &&
          (r.cover === id || r.previews?.includes(id))) ||
        // The picture of a lesson in a series volume's list.
        (r.kind === "readlesson" && r.status !== "Draft" && r.cover === id) ||
        // Covers of published courses, bundles and learning paths show
        // in the public catalogue.
        (r.kind === "course" && r.status === "Published" && r.file === id) ||
        (r.kind === "bundle" &&
          r.status === "Published" &&
          (r.cover === id || r.banner === id)),
    )
  );
}

// A page of a book shows dozens of covers at once, and each one read the whole
// database: together they ran out of time. A public picture is now kept after
// its first reading (a file never changes once uploaded) and checked again
// every hour. What is not public is never kept.
class NotKept extends Error {}
// Covers asked for at the same moment share one reading of the database.
let reading: ReturnType<typeof load> | undefined;
const loadOnce = () =>
  (reading ??= load().finally(() => {
    reading = undefined;
  }));
async function publicPicture(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    return await unstable_cache(
      async () => {
        const { state } = await loadOnce(),
          file = state.rows.find((r) => r.id === id && r.kind === "file");
        if (!file || file.direct || !shown(state, file)) throw new NotKept();
        const bytes = Buffer.from(await new Response(await fetchFile(id)).arrayBuffer());
        // One entry of the cache holds up to 2 MB.
        if (bytes.length > 1_400_000) throw new NotKept();
        return { type: file.mode!, data: bytes.toString("base64") };
      },
      ["public-picture", id],
      { revalidate: 3600 },
    )();
  } catch (e) {
    if (e instanceof NotKept) return null;
    throw e;
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (hosted && req.headers.get("sec-fetch-dest") === "image") {
      const kept = await publicPicture(id);
      if (kept)
        return new Response(Buffer.from(kept.data, "base64"), {
          headers: {
            "Content-Type": kept.type,
            "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "inline",
            "Content-Security-Policy": "default-src 'none'; frame-ancestors 'self'",
          },
        });
    }
    const { state } = await load(),
      u = await identify(state),
      file = state.rows.find((r) => r.id === id && r.kind === "file");
    check(file, "No such file", 404);
    const isPublished = shown(state, file);
    // A lesson of a series volume: free lessons are public, the others open
    // for the volume's owners.
    const lessonOpen = state.rows.some(
      (r) =>
        r.kind === "readlesson" &&
        (r.file === id || r.pdf === id) &&
        canRead(state, u || undefined, r),
    );
    check(
      isPublished ||
        lessonOpen ||
        (u &&
          (u.role === "admin" ||
            file.author === u.id ||
            view(state, u).rows.some((r) => r.file === id))),
    );
    // A large file is read straight from storage through a short-lived link.
    if (file.direct) {
      const link = await signedDownload(
        id,
        file.mode!.startsWith("application/vnd.") ? file.title : undefined,
      );
      if (link)
        return new Response(null, {
          status: 302,
          headers: { Location: link, "Cache-Control": "private, no-store" },
        });
    }
    return new Response(await fetchFile(id), {
      headers: {
        "Content-Type": file.mode!,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        // Office documents download; everything else opens in the browser.
        "Content-Disposition": file.mode!.startsWith("application/vnd.")
          ? "attachment; filename*=UTF-8''" + encodeURIComponent(file.title)
          : "inline",
        "Content-Security-Policy":
          file.mode === "text/html"
            ? // Lessons run scripts and may load libraries, fonts and media
              // over HTTPS, but as an opaque origin: no cookies, storage or
              // access to the academy, and no navigation of the portal.
              "sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads; default-src 'self' https: data: blob: 'unsafe-inline' 'unsafe-eval'; base-uri 'none'; frame-ancestors 'self'"
            : "default-src 'none'; frame-ancestors 'self'",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}

// Local runs only (tests): the upload a hosted academy sends to storage.
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    check(local, "Not found", 404);
    const { id } = await params,
      { state } = await load(),
      u = await identify(state),
      file = state.rows.find((r) => r.id === id && r.kind === "file");
    check(u?.role === "admin" && file?.direct, "Not allowed", 403);
    const there = await access(".test-state-" + id).then(
      () => true,
      () => false,
    );
    check(!there, "Already uploaded", 409);
    const bytes = Buffer.from(await req.arrayBuffer());
    check(bytes.length <= 50000000, "Files must be under 50 MB", 413);
    await writeFile(".test-state-" + id, bytes);
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
