// Offline-Speicher für den Gym-Tracker.
// Die App-Dateien liegen nach dem ersten Öffnen auf dem Handy.
// Beim Start kommt die gespeicherte Version sofort; im Hintergrund
// wird die neueste Version nachgeladen (sichtbar beim nächsten Öffnen).
var CACHE = "gym-tracker-v2";
var FILES = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "icon.png",
  "manifest.webmanifest",
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(
        FILES.map(function (f) {
          return new Request(f, { cache: "reload" });
        }),
      );
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) {
              return k !== CACHE;
            })
            .map(function (k) {
              return caches.delete(k);
            }),
        );
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin)
    return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req, { cache: "no-cache" })
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) {
              c.put(req, copy);
            });
          }
          return res;
        })
        .catch(function () {
          return hit || caches.match("index.html");
        });
      return hit || net;
    }),
  );
});
