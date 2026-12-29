/* Answers for the app: its own pages from the device, and everything under app/ from the repository it opens or from what is kept. */
importScripts('core.js');
const SHELL = 'shell-3', PAGES = ['./', 'index.html', 'connect.css', 'connect.js', 'look.js', 'words.js', 'core.js', 'host.js', 'keys.js', 'view.html', 'view.css', 'view.js', 'vendor/marked.js', 'vendor/purify.js', 'vendor/highlight.js', 'vendor/mermaid.js', 'qr-read.js', 'qr-write.js', 'icon.svg', 'icon-192.png', 'icon-512.png'], HOME = new URL('./', location).href;
self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PAGES.map((p) => new Request(p, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((n) => n.startsWith('shell-') && n !== SHELL).map((n) => caches.delete(n)))).then(() => self.clients.claim())));

async function part(request, r) {   // sound and video ask for a part
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || ''); if (!range) return r;
  const b = await r.blob(), from = range[1] ? +range[1] : Math.max(0, b.size - +range[2]), to = range[1] && range[2] ? Math.min(+range[2], b.size - 1) : b.size - 1;
  if (from >= b.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || '', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${to}/${b.size}`, 'Content-Length': String(to - from + 1) } });
}
async function content(request, id, path) {
  if (path.endsWith('__app/settings')) return Response.redirect(HOME + (new URL(request.url).searchParams.has('all') ? '?all' : '?app=' + id + '&settings'));
  const app = await Core.app(id);
  if (!app) return request.mode === 'navigate' ? Response.redirect(HOME) : new Response(null, { status: 404 });
  if (!path || path.endsWith('/')) path += 'index.html';
  if (request.mode === 'navigate' && /\.(md|markdown)$/i.test(path)) return Response.redirect(HOME + 'view.html?app=' + id + '&file=' + encodeURIComponent(path));
  try {
    const r = await app.file(path);   // Ctrl+N and ten touches at the top show all the apps
    if (request.mode === 'navigate' && /^text\/html/.test(r.headers.get('Content-Type'))) return new Response(new Blob([await r.blob(), '\n<script src="' + HOME + 'keys.js"></script>']), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    return await part(request, r);
  } catch (e) { return new Response(e.code === 404 ? 'Not found' : 'No connection', { status: e.code === 404 ? 404 : 503, headers: { 'Content-Type': 'text/plain' } }); }
}
async function manifest(id) {   // each app is installed by itself, with its name and its picture; without an app it is the collection
  const app = id && await Core.app(id), c = app && app.conn, own = [{ src: HOME + 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: HOME + 'icon-512.png', sizes: '512x512', type: 'image/png' }];
  return new Response(JSON.stringify({ id: HOME + (c ? '?app=' + id : ''), name: c ? c.title : 'Apps', short_name: c ? c.short : 'Apps', start_url: HOME + (c ? '?app=' + id : ''), scope: HOME, display: 'standalone', background_color: '#14171c', theme_color: c ? c.color : '#14171c',
    icons: (c && c.icon ? [{ src: HOME + 'app/' + id + '/' + c.icon, sizes: '512x512', type: Core.kind(c.icon), purpose: 'any' }] : []).concat(own) }), { headers: { 'Content-Type': 'application/manifest+json' } });
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return;
  const path = decodeURIComponent(u.href.slice(HOME.length).split(/[?#]/)[0]);
  const m = /^app\/([0-9a-f]{10})\/(.*)$/.exec(path);
  if (m) { e.respondWith(content(e.request, m[1], m[2])); e.waitUntil(Core.app(m[1]).then((a) => a && a.step()).catch(() => {})); return; }
  if (path === 'manifest.webmanifest') { e.respondWith(manifest(u.searchParams.get('app'))); return; }
  // its own pages: the newest when there is a network, the kept ones when not
  e.respondWith((async () => {
    const cache = await caches.open(SHELL), had = await cache.match(HOME + path), fresh = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(HOME + path, r.clone()); return r; });
    if (!had) return fresh;
    e.waitUntil(fresh.catch(() => {})); return had;
  })());
});
