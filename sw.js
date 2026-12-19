const key = "little-architect-1.0";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll([
          "./",
          "index.html",
          "style.css",
          "game.js",
          "matter.min.js",
          "icon-192.png",
          "icon-512.png",
          "favicon.ico",
          "manifest.webmanifest",
        ]),
      ),
  );
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  if (
    e.request.method === "GET" &&
    e.request.url.startsWith(self.registration.scope)
  )
    e.respondWith(
      caches
        .open(key)
        .then((c) => c.match(e.request, { ignoreSearch: true }))
        .then((hit) => hit || fetch(e.request)),
    );
};
