const cacheName = "vetluna-next-v3";
const assets = [
  "calendar-event.svg",
  "chevron-right.svg",
  "clock.svg",
  "dog.svg",
  "folder.svg",
  "heart.svg",
  "home.svg",
  "icon-192.png",
  "icon-512.png",
  "luna.jpg",
  "menu-2.svg",
  "pill.svg",
  "share-2.svg",
  "x.svg",
].map((name) => `/vetluna-assets/${name}`);

async function prepareOfflinePage() {
  const cache = await caches.open(cacheName);
  const response = await fetch("/", { cache: "reload" });
  if (!response.ok) throw new Error("No se pudo guardar la página de VetLuna.");

  const html = await response.clone().text();
  const chunks = new Set(
    Array.from(
      html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css))"/g),
      ([, url]) => url,
    ),
  );
  await cache.addAll(["/manifest.webmanifest", ...assets, ...chunks]);
  await cache.put("/", response);
}

self.addEventListener("install", (event) => {
  event.waitUntil(prepareOfflinePage().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key === "vetluna-v1" ||
              (key.startsWith("vetluna-next-") && key !== cacheName),
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const isHome = request.mode === "navigate" && url.pathname === "/";
  const isAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/vetluna-assets/") ||
    url.pathname === "/manifest.webmanifest";
  if (!isHome && !isAsset) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const key = isHome ? "/" : request;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(key, response.clone()).catch(() => {});
        return response;
      } catch {
        return (await cache.match(key)) ?? Response.error();
      }
    })(),
  );
});
