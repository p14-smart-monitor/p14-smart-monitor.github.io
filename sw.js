
// ============================================
// P14 SMART MONITOR
// SERVICE WORKER - VERSION 2.0
// AUTOMATIC THINGSPEAK CONNECTION
// ============================================

const CACHE_NAME = "p14-smart-monitor-v2";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];


// INSTALL

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME).then(cache => {

            return cache.addAll(
                APP_FILES.map(file =>
                    new Request(file, {
                        cache: "reload"
                    })
                )
            );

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

    // Never cache ThingSpeak API requests
    // or other external resources

    if (url.origin !== self.location.origin) {
        return;
    }

    // Network first, cache fallback

    event.respondWith(

        fetch(request, {
            cache: "no-cache"
        }).then(async response => {

            if (response.ok) {

                const responseCopy = response.clone();

                try {

                    const cache =
                        await caches.open(CACHE_NAME);

                    await cache.put(
                        request,
                        responseCopy
                    );

                } catch (error) {

                    console.log("Cache update skipped");

                }

            }

            return response;

        }).catch(async () => {

            const cache =
                await caches.open(CACHE_NAME);

            const cachedResponse =
                await cache.match(request);

            if (cachedResponse) {
                return cachedResponse;
            }

            if (request.mode === "navigate") {

                const fallback =
                    await cache.match("./index.html");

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
