/* El icono: abre lo que se está viendo en GitHub, o el inicio si la pestaña es otra cosa. */
const api = globalThis.browser || chrome;
api.action.onClicked.addListener((tab) => {
  const url = tab.url || '', es = /^https:\/\/(github\.com|raw\.githubusercontent\.com)\//.test(url);
  const abrir = { url: api.runtime.getURL('visor.html') + (es ? '?u=' + encodeURIComponent(url) : '') };
  if (tab.index >= 0) abrir.index = tab.index + 1;
  api.tabs.create(abrir);
});
/* Lo que pide la página de las aplicaciones a través de puente.js: abrir algo de GitHub con la sesión, y los dos pasos del inicio
   de sesión de una GitHub App, que github.com no deja leer a una página. No se acepta ninguna otra dirección. */
const CASA = 'https://patchamama.github.io/GitHub-File-Renderer/app/', PASOS = { 'device/code': ['client_id', 'scope'], 'oauth/access_token': ['client_id', 'device_code', 'grant_type', 'refresh_token'] };
async function atiende(m, tab) {
  if (m.op === 'open') {
    const url = String(m.url || ''); if (url && !/^https:\/\/github\.com\/[\w-]+\/[\w.-]+(\/(tree|blob)\/[^?#]+)?$/.test(url)) return { error: 'bad address' };
    await api.tabs.update(tab.id, { url: api.runtime.getURL('visor.html') + (url ? '?w&u=' + encodeURIComponent(url) : '') }); return {};
  }
  const campos = m.op === 'login' && Object.hasOwn(PASOS, m.path) && PASOS[m.path]; if (!campos) return { error: 'unknown' };
  const datos = new URLSearchParams(); for (const c of campos) if (m.with && typeof m.with[c] === 'string') datos.set(c, m.with[c]);
  const r = await fetch('https://github.com/login/' + m.path, { method: 'POST', credentials: 'omit', headers: { Accept: 'application/json' }, body: datos });
  return r.json().catch(() => ({ error: 'http_' + r.status }));
}
api.runtime.onMessage.addListener((m, de, responde) => {
  if (de.id !== api.runtime.id || !de.tab || de.frameId !== 0 || !String(de.url).startsWith(CASA)) return;
  atiende(m, de.tab).then(responde, (e) => responde({ error: 'network', text: String(e) })); return true;
});
/* Recién instalada: la página que la propuso se vuelve a cargar, encuentra la extensión y abre lo que se quería abrir */
api.runtime.onInstalled.addListener(async (x) => {
  if (x.reason !== 'install') return; const t = (await api.tabs.query({ url: CASA + '*' })).filter((y) => /\/app\/(index\.html)?([?#]|$)/.test(y.url)).sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
  if (t) { await api.tabs.reload(t.id); await api.tabs.update(t.id, { active: true }); }
});
/* Una web que cambia de página con código (location.href = 'otra.html') llega a una dirección que no existe: se recoge aquí */
api.declarativeNetRequest.updateSessionRules({
  removeRuleIds: [1],
  addRules: [{ id: 1, action: { type: 'redirect', redirect: { regexSubstitution: api.runtime.getURL('salto.html') + '?\\1' } },
    condition: { regexFilter: '^https://ghv\\.invalid/(.*)$', resourceTypes: ['sub_frame'] } }],
}).catch((e) => console.warn('salto:', e));
/* Firefox no tiene páginas aisladas dentro de una extensión. El marco se pide a un archivo público cualquiera y aquí se cambia su
   respuesta por marco.js: a ese servidor no le llega nada de lo que se ve; el atributo sandbox le quita además el origen. */
if (api.webRequest && api.webRequest.filterResponseData) {
  const f = { urls: ['https://patchamama.github.io/GitHub-File-Renderer/app/version.json*'], types: ['sub_frame'] }, propio = (r) => (r.documentUrl || r.originUrl || '').startsWith(api.runtime.getURL(''));
  api.webRequest.onBeforeRequest.addListener((r) => {
    if (!propio(r)) return; const s = api.webRequest.filterResponseData(r.requestId), listo = fetch(api.runtime.getURL('marco.js')).then((x) => x.text());
    s.ondata = () => {}; s.onstop = async () => { s.write(new TextEncoder().encode('<!doctype html><meta charset="utf-8"><script>' + await listo + '</script>')); s.close(); };
  }, f, ['blocking']);
  api.webRequest.onHeadersReceived.addListener((r) => (propio(r) ? { responseHeaders: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }, { name: 'Cache-Control', value: 'no-store' }] } : {}), f, ['blocking', 'responseHeaders']);
}
