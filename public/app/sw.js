/* Answers for the app: its own pages from the device, and everything under app/ from the repository it opens or from what is kept. */
importScripts('core.js');
const VERSION = '2.10.0', PAGES = ['./', 'version.json', 'index.html', 'connect.css', 'connect.js', 'look.js', 'words.js', 'core.js', 'host.js', 'keys.js', 'pad.js', 'view.html', 'frame.html', 'view.css', 'view.js', 'papers.js', 'vendor/jszip.js', 'vendor/docx.js', 'vendor/marked.js', 'vendor/purify.js', 'vendor/highlight.js', 'vendor/mermaid.js', 'qr-read.js', 'qr-write.js', 'icon.svg', 'icon-192.png', 'icon-512.png'], HOME = new URL('./', location).href;
/* The pages of one version are kept together. This worker may be newer than the pages in use: they are changed when the person
   says so in the settings (memory 'ask'); if not, at once. 'shell' remembers the version in use. */
let using = null;
async function take() {
  const c = await caches.open('shell-' + VERSION); await c.addAll(PAGES.map((p) => new Request(p, { cache: 'reload' })));
  await Core.memo('shell', using = VERSION);
  await Promise.all((await caches.keys()).filter((n) => n.startsWith('shell-') && n !== 'shell-' + VERSION).map((n) => caches.delete(n)));
}
async function pages() { using = using || await Core.memo('shell') || VERSION; return caches.open('shell-' + using); }
self.addEventListener('install', (e) => e.waitUntil((async () => { if (!await Core.memo('shell') || !await Core.memo('ask')) await take(); await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => { if (e.data === 'take') e.waitUntil(take().then(() => e.ports[0].postMessage('taken'), () => e.ports[0].postMessage('failed'))); });

async function part(request, r) {   // sound and video ask for a part
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || ''); if (!range) return r;
  const b = await r.blob(), from = range[1] ? +range[1] : Math.max(0, b.size - +range[2]), to = range[1] && range[2] ? Math.min(+range[2], b.size - 1) : b.size - 1;
  if (from >= b.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || '', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${to}/${b.size}`, 'Content-Length': String(to - from + 1) } });
}
/* pad.js goes before any other script of the page, because it notes what the page listens to; keys.js goes at the end */
function wear(t) { const tag = (n) => '<script src="' + HOME + n + '"></script>', at = [/<head(\s[^>]*)?>/i, /<html(\s[^>]*)?>/i, /<!doctype[^>]*>/i].map((x) => x.exec(t.slice(0, 65536))).find(Boolean), n = at ? at.index + at[0].length : 0; return t.slice(0, n) + tag('pad.js') + t.slice(n) + '\n' + tag('keys.js'); }
async function content(request, id, path) {
  if (path.endsWith('__app/settings')) return Response.redirect(HOME + (new URL(request.url).searchParams.has('all') ? '?all' : '?app=' + id + '&settings'));
  const app = await Core.app(id);
  if (!app) return request.mode === 'navigate' ? Response.redirect(HOME) : new Response(null, { status: 404 });
  if (!path || path.endsWith('/')) path += 'index.html';
  const raw = new URL(request.url).searchParams.has('raw');
  if (!raw && ((request.mode === 'navigate' && /\.(md|markdown)$/i.test(path)) || (request.destination === 'document' && Core.reads(path)))) return Response.redirect(HOME + 'view.html?app=' + id + '&file=' + encodeURIComponent(path));
  try {
    const r = await app.file(path);   // Ctrl+N and ten touches at the top show all the apps
    if (request.mode === 'navigate' && /^text\/html/.test(r.headers.get('Content-Type'))) return new Response(wear(await r.text()), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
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
  // Its own pages are kept together, as one version. A new one is another sw.js: it brings all of them before it takes over.
  if (u.search === '?new') return;   // the question whether there is one goes to the network
  // The reader of PDF is large, and only browsers without one of their own need it: it is kept the first time.
  e.respondWith(pages().then((c) => c.match(HOME + path).then((had) => had || fetch(e.request).then((r) => { if (r.ok && /^vendor\/pdf\./.test(path)) e.waitUntil(c.put(HOME + path, r.clone())); return r; }))));
});
