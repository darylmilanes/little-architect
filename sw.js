const key = "little-architect-2.0";
const assets = [
  "index.html",
  "style.css",
  "game.js",
  "worlds.js",
  "discover.js",
  "projects.js",
  "archie.webp",
  "construction.js",
  "lessons.js",
  "lab.js",
  "challenges.js",
  "matter.min.js",
  "icon-192.png",
  "icon-512.png",
  "favicon.ico",
  "manifest.webmanifest",
];
const root = self.registration.scope;
const pointer = new URL("__active__", root).href;
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll(
          assets.map((f) => new Request(new URL(f, root), { cache: "reload" })),
        ),
      ),
  );
self.onactivate = (e) =>
  e.waitUntil(
    Promise.all([self.clients.claim(), caches.delete("little-architect-1.5")]),
  );
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(root)) return;
  url.search = "";
  const file = url.href === root ? "index.html" : url.href.slice(root.length);
  if (!assets.includes(file)) return;
  e.respondWith(
    (async () => {
      const base = await caches.open(key),
        active = await base.match(pointer);
      const revision = active ? await active.text() : null;
      const store = revision ? await caches.open(revision) : base;
      // A new document can otherwise reuse the previous page's in-memory scripts.
      if (revision && file === "index.html") {
        const page = await store.match(file);
        if (page) {
          const html = (await page.text()).replace(
            /(src|href)="([a-zA-Z0-9_.-]+)"/g,
            (all, attr, path) =>
              assets.includes(path)
                ? attr + '="' + path + "?v=" + revision + '"'
                : all,
          );
          return new Response(html, {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "no-store",
            },
          });
        }
      }
      return (await store.match(file)) || (await fetch(e.request));
    })(),
  );
};
async function json(url) {
  const r = await fetch(url, { cache: "no-store", credentials: "omit" });
  if (!r.ok) throw Error("GitHub is unavailable. Try again later.");
  return r.json();
}
async function gitId(bytes) {
  const header = new TextEncoder().encode("blob " + bytes.byteLength + "\0");
  const data = new Uint8Array(header.length + bytes.byteLength);
  data.set(header);
  data.set(new Uint8Array(bytes), header.length);
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-1", data)),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
async function refresh() {
  const repo = "darylmilanes/little-architect",
    api = "https://api.github.com/repos/" + repo;
  const { sha, commit } = await json(api + "/commits/main?ts=" + Date.now());
  const { tree } = await json(api + "/git/trees/" + commit.tree.sha);
  const id = key + "-" + sha + "-" + Date.now(),
    stage = await caches.open(id);
  try {
    const requests = await Promise.all(
      assets.map(async (file) => {
        const entry = tree.find((t) => t.path === file && t.type === "blob");
        if (!entry)
          throw Error(
            "The new version needs a GitHub Pages update. Please try again shortly.",
          );
        const url = new URL(file, root);
        const r = await fetch(url.href + "?revision=" + sha, {
          cache: "no-store",
        });
        if (!r.ok || (await gitId(await r.clone().arrayBuffer())) !== entry.sha)
          throw Error(
            "GitHub Pages is still publishing " +
              sha.slice(0, 7) +
              ". Please retry shortly.",
          );
        return [url.href, r];
      }),
    );
    await Promise.all(requests.map(([url, r]) => stage.put(url, r)));
    const base = await caches.open(key),
      prev = await base.match(pointer);
    await base.put(pointer, new Response(id));
    if (prev) await caches.delete(await prev.text());
    return { sha };
  } catch (error) {
    await caches.delete(id);
    throw error;
  }
}
let pending;
self.onmessage = (e) => {
  if (e.data !== "refresh" || !e.ports[0]) return;
  pending ??= refresh().finally(() => {
    pending = null;
  });
  e.waitUntil(
    pending.then(
      (result) => e.ports[0].postMessage(result),
      (err) =>
        e.ports[0].postMessage({
          error: err.message || "Check your connection.",
        }),
    ),
  );
};
