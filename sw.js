
// ============================================
// P14 SMART MONITOR
// SERVICE WORKER - VERSION 1.0
// ============================================

const CACHE_NAME = "p14-smart-monitor-v1";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json"
];


// INSTALL

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME).then(cache => {

            return cache.addAll(APP_FILES);

        }).then(() => self.skipWaiting())

    );

});


// ACTIVATE

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys().then(keys => {

            return Promise.all(

                keys
                    .filter(key =>
                        key.startsWith("p14-smart-monitor-") &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))

            );

        }).then(() => self.clients.claim())

    );

});


// FETCH

self.addEventListener("fetch", event => {

    const request = event.request;
    const url = new URL(request.url);

    // Only handle GET requests

    if (request.method !== "GET") {
        return;
    }

    // Do not cache ThingSpeak API requests
    // or other external resources

    if (url.origin !== self.location.origin) {
        return;
    }

    // Network first, cache fallback

    event.respondWith(

        fetch(request).then(response => {

            if (response.ok) {

                const responseCopy = response.clone();

                caches.open(CACHE_NAME).then(cache => {

                    cache.put(request, responseCopy);

                });

            }

            return response;

        }).catch(async () => {

            const cachedResponse =
                await caches.match(request);

            if (cachedResponse) {
                return cachedResponse;
            }

            if (request.mode === "navigate") {

                const fallback =
                    await caches.match("./index.html");

                if (fallback) {
                    return fallback;
                }

            }

            return new Response(
                "Offline - Resource unavailable",
                {
                    status: 503,
                    headers: {
                        "Content-Type": "text/plain"
                    }
                }
            );

        })

    );

});
