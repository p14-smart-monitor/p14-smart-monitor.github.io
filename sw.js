
// ============================================
// P14 SMART MONITOR V3.0
// AI POWERED PWA SERVICE WORKER
// Istanbul Okan University - Group 25
// ============================================

"use strict";

const CACHE_NAME = "p14-smart-monitor-v3";

const APP_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./ai-engine.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];

// INSTALL NEW APPLICATION VERSION

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)

            .then(cache => {

                return cache.addAll(

                    APP_FILES.map(file =>

                        new Request(file, {
                            cache: "reload"
                        })

                    )

                );

            })

            .then(() => self.skipWaiting())

    );

});

// ACTIVATE AND REMOVE OLD CACHE

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys()

            .then(keys => {

                return Promise.all(

                    keys

                        .filter(key =>

                            key.startsWith(
                                "p14-smart-monitor-"
                            ) &&

                            key !== CACHE_NAME

                        )

                        .map(key =>
                            caches.delete(key)
                        )

                );

            })

            .then(() => self.clients.claim())

    );

});

// NETWORK FIRST - CACHE FALLBACK

self.addEventListener("fetch", event => {

    const request = event.request;
    const url = new URL(request.url);

    // ONLY HANDLE GET REQUESTS

    if (request.method !== "GET") {
        return;
    }

    // NEVER CACHE THINGSPEAK OR EXTERNAL APIs

    if (url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(

        fetch(request, {
            cache: "no-cache"
        })

        .then(async response => {

            if (response.ok) {

                const responseCopy =
                    response.clone();

                try {

                    const cache =
                        await caches.open(CACHE_NAME);

                    await cache.put(
                        request,
                        responseCopy
                    );

                } catch (error) {

                    console.warn(
                        "Cache update skipped:",
                        error
                    );

                }

            }

            return response;

        })

        .catch(async () => {

            const cache =
                await caches.open(CACHE_NAME);

            const cachedResponse =
                await cache.match(request);

            if (cachedResponse) {
                return cachedResponse;
            }

            // OFFLINE APPLICATION FALLBACK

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
