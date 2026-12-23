'use strict';

const CACHE_NAME = 'yout-ube-player-v1';
const APP_FILES = [
  './',
  './index.html',
  './app.css',
  './app.js',
  './manifest.webmanifest'
];

self.addEventListener('install', function onInstall(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function cacheFiles(cache) {
      return cache.addAll(APP_FILES);
    }).then(function activateNow() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function onActivate(event) {
  event.waitUntil(
    caches.keys().then(function clearOld(keys) {
      return Promise.all(keys.filter(function isOld(key) {
        return key !== CACHE_NAME;
      }).map(function remove(key) {
        return caches.delete(key);
      }));
    }).then(function claimClients() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function onFetch(event) {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request).then(function saveCopy(response) {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(function putCopy(cache) {
          cache.put(event.request, copy);
        });
      }
      return response;
    }).catch(function useCache() {
      return caches.match(event.request).then(function cachedResponse(response) {
        if (response) return response;
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
