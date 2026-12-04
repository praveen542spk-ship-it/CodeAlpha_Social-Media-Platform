const CACHE_NAME = "vibeshare-cache-v3";

// Install Event - activate immediately
self.addEventListener("install", () => {
  self.skipWaiting();
});

// Activate Event - clear all old caches and take control immediately
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch Event - Network-First for HTML/navigation so new deployments always show immediately
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    e.request.url.startsWith("chrome-extension://") ||
    e.request.url.includes("/api/")
  ) {
    return;
  }

  if (e.request.mode === "navigate" || e.request.destination === "document") {
    e.respondWith(
      fetch(e.request)
        .then((networkResponse) => {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
          return networkResponse;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
        }
        return networkResponse;
      })
      .catch(() => caches.match(e.request))
  );
});
