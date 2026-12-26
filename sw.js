// Install only the core game. Optional artwork, print tools and guides are cached as used.
const CACHE_NAME = "hissan-puzzle-v137";
const CORE = [
  "./", "./styles.css?v=113", "./lobby.css?v=1", "./learning-usage.js?v=1", "./script.js?v=113",
  "./assets/round-hp-v1.woff2", "./assets/icon-192.png", "./assets/backgrounds/quest-v1-16x9/background001.webp",
  "./assets/rewards/characters/char005.webp", "./assets/rewards/characters/char023.webp",
  "./assets/rewards/characters/char050.webp", "./assets/rewards/characters/char001.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("hissan-puzzle-v") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function respond(request, isPage) {
  const url = new URL(request.url);
  // Page selection (including printed sets) happens in the client. Don't persist query values.
  const key = isPage ? url.origin + (url.pathname === "/index.html" ? "/" : url.pathname) : request;
  const cache = await caches.open(CACHE_NAME).catch(() => null);
  const cached = await cache?.match(key).catch(() => null);
  if (cached && !isPage) return cached;
  try {
    const response = await fetch(request);
    if (cache && response.status === 200 && response.type === "basic" && !response.redirected &&
        !response.headers.get("Cache-Control")?.includes("no-store") &&
        (isPage ? response.headers.get("Content-Type")?.includes("text/html") : !response.headers.get("Content-Type")?.includes("text/html"))) {
      await cache.put(key, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    if (cached) return cached;
    if (isPage) {
      const home = await cache?.match("./");
      if (home) return home;
    }
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  const isPage = request.mode === "navigate" && !url.pathname.split("/").pop().includes(".");
  if (!isPage && !["script","style","font","image"].includes(request.destination)) return;
  event.respondWith(respond(request, isPage));
});
