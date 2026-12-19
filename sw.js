const key = "little-architect-1.3";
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
          "lessons.js",
          "lab.js",
          "challenges.js",
          "matter.min.js",
          "icon-192.png",
          "icon-512.png",
          "favicon.ico",
          "manifest.webmanifest",
        ]),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    Promise.all([self.clients.claim(), caches.delete("little-architect-1.2")]),
  );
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
