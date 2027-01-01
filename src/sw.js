// Keeps the site on the device, so it opens with no signal. The build fills in
// the file list and a version made from the files' contents.

const CACHE = 'expense-tracker-__VERSION__';
const FILES = ['__FILES__'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('message', (event) => {
  if (event.data === 'use-new-version') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Other sites share this address, so only this site's own old copies go.
      for (const name of await caches.keys()) if (name.startsWith('expense-tracker-') && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })()
  );
});

/** What the copy holds, or nothing. Safari can fail to open it just after a restart, and the page then comes from the network. */
const saved = (request) =>
  caches
    .open(CACHE)
    .then((cache) => cache.match(request, { ignoreSearch: true, ignoreVary: true }))
    .catch(() => undefined);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(saved(request.mode === 'navigate' ? './index.html' : request).then((copy) => copy ?? fetch(request)));
});
