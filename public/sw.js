// For the installed app: when a page cannot be reached, a short "no
// connection" page is shown instead of the browser's error. Nothing else is
// kept: no pages, files or personal data are ever stored here.
const KEEP = "ala-offline-1";
addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(KEEP)
      .then((c) => c.add(new Request("/offline.html", { cache: "reload" })))
      .then(() => skipWaiting()),
  ),
);
addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("ala-offline-") && k !== KEEP) await caches.delete(k);
      // Pages start loading at once, without waiting for this worker.
      await registration.navigationPreload?.enable();
      await clients.claim();
    })(),
  ),
);
addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate" || e.request.method !== "GET") return;
  e.respondWith(
    (async () => {
      try {
        return (await e.preloadResponse) || (await fetch(e.request));
      } catch {
        return (await caches.match("/offline.html")) || Response.error();
      }
    })(),
  );
});
