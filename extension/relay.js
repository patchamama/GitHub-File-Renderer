/* Optional. Lets browsers without the extension sign in with GitHub: github.com does not let a page read these two answers, so this
   passes them on. For Cloudflare Workers or anything that runs export default { fetch }. It keeps nothing and has no secret; the keys
   do pass through it, so it must belong to whoever publishes the app. Its address goes in GITHUB.relay, in public/app/core.js. */
const SITE = 'https://patchamama.github.io', CLIENT = '';   // the same Client ID as in core.js
export default {
  async fetch(request) {
    const path = new URL(request.url).pathname, head = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Methods': 'POST', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (request.headers.get('Origin') !== SITE || !['/login/device/code', '/login/oauth/access_token'].includes(path)) return new Response(null, { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: head });
    const body = new URLSearchParams(await request.text()); if (!CLIENT || body.get('client_id') !== CLIENT) return new Response(null, { status: 403, headers: head });
    const r = await fetch('https://github.com' + path, { method: 'POST', headers: { Accept: 'application/json' }, body });
    return new Response(await r.text(), { status: r.status, headers: { ...head, 'Content-Type': 'application/json' } });
  },
};
