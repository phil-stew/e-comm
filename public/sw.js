self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// No caching yet — presence of a fetch handler is what satisfies
// installability checks on some browsers.
self.addEventListener("fetch", () => {});
