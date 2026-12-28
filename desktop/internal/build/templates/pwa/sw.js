/* Keeps the whole app in the device and answers from there, with or without a network. */
const VERSION = [[.Version]], EXPIRES = [[.Expires]], FILES = [[.Files]], PREFIX = VERSION.replace(/\d+$/, '');
const expired = () => EXPIRES && new Date() > new Date(EXPIRES + 'T23:59:59');
const tell = (m) => self.clients.matchAll({ includeUncontrolled: true }).then((all) => all.forEach((c) => c.postMessage(m)));
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(VERSION), todo = FILES.slice(); let now = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (todo.length) {
      const f = todo.pop(), r = await fetch(f, { cache: 'reload' });
      if (!r.ok) throw new Error(f + ': ' + r.status);
      await cache.put(new URL(f, registration.scope), r); tell({ now: ++now, all: FILES.length });
    }
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((n) => n.startsWith(PREFIX) && n !== VERSION).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  e.respondWith((async () => {
    const page = e.request.mode === 'navigate';
    if (expired() && !/\/(index\.html|icon-\d+\.png)?$/.test(u.pathname)) return page ? Response.redirect(new URL('index.html', registration.scope)) : new Response(null, { status: 410 });
    if (u.pathname.endsWith('/')) u.pathname += 'index.html';
    const cache = await caches.open(VERSION), had = await cache.match(u.href, { ignoreSearch: true }), range = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range') || '');
    if (!had) return fetch(e.request);
    if (!range) return had;
    const b = await had.blob(), from = +range[1], to = range[2] ? Math.min(+range[2], b.size - 1) : b.size - 1;   // video and sound ask for parts
    return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': had.headers.get('content-type') || '', 'Content-Range': `bytes ${from}-${to}/${b.size}`, 'Content-Length': to - from + 1 } });
  })());
});
