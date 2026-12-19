import { check, view } from "../../../../lib/domain";
import {
  load,
  identify,
  errorResponse,
  fetchFile,
} from "../../../../lib/server";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params,
      { state } = await load(),
      u = await identify(state),
      file = state.rows.find((r) => r.id === id && r.kind === "file");
    check(file, "No such file", 404);
    // Pictures on published pages, and covers and preview pages of books on
    // sale, are public. The books themselves are not.
    const isPublished =
      file.mode?.startsWith("image/") &&
      state.rows.some(
        (r) =>
          (r.kind === "publication" &&
            JSON.stringify(r.page).includes("/api/files/" + id)) ||
          (r.kind === "book" &&
            r.status === "Published" &&
            (r.cover === id || r.previews?.includes(id))) ||
          // Covers of published courses, bundles and learning paths show
          // in the public catalogue.
          (r.kind === "course" && r.status === "Published" && r.file === id) ||
          (r.kind === "bundle" &&
            r.status === "Published" &&
            (r.cover === id || r.banner === id)),
      );
    check(
      isPublished ||
        (u &&
          (u.role === "admin" ||
            file.author === u.id ||
            view(state, u).rows.some((r) => r.file === id))),
    );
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
