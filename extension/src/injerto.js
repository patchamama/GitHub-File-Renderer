/* Va dentro de cada web, antes que su código. Pide al visor los archivos del repositorio que la página usa mientras funciona,
   avisa de los enlaces y presta una memoria (localStorage) que el visor guarda por repositorio. */
function injerto(c) {
  'use strict';
  const V = c.virtual, cima = window.top, puesto = new WeakMap(), espera = new Map();
  const di = (op, x) => cima.postMessage(Object.assign({ ghv: 'web', clave: c.clave, op }, x), '*');
  const pide = (op, url) => new Promise((ok, mal) => { const p = new MessageChannel(); p.port1.onmessage = (e) => { p.port1.close(); if (e.data.error) mal(new Error(e.data.error)); else ok(e.data.valor); }; cima.postMessage({ ghv: 'web', clave: c.clave, op, url }, '*', [p.port2]); });
  const abs = (v) => { try { return new URL(String(v).trim(), document.baseURI).href; } catch (e) { return ''; } };
  const virtual = (v) => { if (v === null || v === undefined || v === '' || String(v)[0] === '#') return ''; const u = abs(v); return u.startsWith(V) ? u : ''; };
  const pon = Element.prototype.setAttribute, lee = Element.prototype.getAttribute, quita = Element.prototype.removeAttribute, tiene = Element.prototype.hasAttribute;
  const marca = (a) => 'data-ghv-' + a.replace(':', '-'), XL = 'http://www.w3.org/1999/xlink';
  const escribe = (el, a, v) => { if (a === 'xlink:href') el.setAttributeNS(XL, a, v); else pon.call(el, a, v); };
  const blobs = new Map(), blob = (u) => { const k = u.split('#')[0]; if (!blobs.has(k)) { const p = pide('archivo', k).then((b) => URL.createObjectURL(b)); p.catch(() => blobs.delete(k)); blobs.set(k, p); } return blobs.get(k); };

  /* ---------- imágenes y demás: las de una página larga se piden al acercarse a ellas ---------- */
  const ojo = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { ojo.unobserve(x.target); trae(x.target, 'src'); } }), { rootMargin: '900px' });
  function trae(el, a) {
    const v = lee.call(el, marca(a)), u = virtual(v); if (!u) return; const n = el.localName;
    const sigue = () => lee.call(el, marca(a)) === v, falla = () => { if (sigue()) el.dispatchEvent(new Event('error')); };
    if (n === 'iframe') { pide('pagina', u).then((h) => { if (sigue()) el.srcdoc = h; }).catch(falla); return; }
    if (n === 'link') { pide('css', u).then((t) => { if (!sigue()) return; const s = document.createElement('style'); s.textContent = t; if (el.media) s.media = el.media; el.after(s); el.dispatchEvent(new Event('load')); }).catch(falla); return; }
    blob(u).then((b) => { if (!sigue()) return; escribe(el, a, b + (u.includes('#') ? u.slice(u.indexOf('#')) : '')); if (n === 'source' && el.parentNode && el.parentNode.load) el.parentNode.load(); }).catch(falla);
  }
  function anota(el, a, v) {
    if (el.localName === 'link' && !/stylesheet/i.test(el.rel)) return;
    pon.call(el, marca(a), v);
    if (el.localName === 'img' && a === 'src' && el.isConnected && el.loading !== 'eager') { ojo.unobserve(el); ojo.observe(el); } else trae(el, a);
  }
  const NOMBRES = { img: ['src'], video: ['src', 'poster'], audio: ['src'], source: ['src', 'srcset'], track: ['src'], input: ['src'], embed: ['src'], iframe: ['src'], object: ['data'], image: ['href', 'xlink:href'], use: ['href', 'xlink:href'], script: ['src'], link: ['href'] };
  const suyo = (el, a) => { const l = NOMBRES[el.localName]; return !!l && l.includes(a); };
  const limpia = (el, a) => { if (tiene.call(el, marca(a))) quita.call(el, marca(a)); };
  Element.prototype.setAttribute = function (a, v) { const n = String(a).toLowerCase(); if (suyo(this, n)) { if (virtual(v)) return anota(this, n, v); limpia(this, n); } return pon.call(this, a, v); };
  Element.prototype.getAttribute = function (a) { const n = String(a).toLowerCase(); if (suyo(this, n) && tiene.call(this, marca(n))) return lee.call(this, marca(n)); return lee.call(this, a); };
  [[HTMLImageElement, 'src'], [HTMLMediaElement, 'src'], [HTMLVideoElement, 'poster'], [HTMLSourceElement, 'src'], [HTMLTrackElement, 'src'], [HTMLInputElement, 'src'], [HTMLEmbedElement, 'src'], [HTMLIFrameElement, 'src'], [HTMLObjectElement, 'data'], [HTMLScriptElement, 'src'], [HTMLLinkElement, 'href']].forEach(([K, a]) => {
    const d = Object.getOwnPropertyDescriptor(K.prototype, a);
    Object.defineProperty(K.prototype, a, { configurable: true, enumerable: true,
      get() { return tiene.call(this, marca(a)) ? abs(lee.call(this, marca(a))) : d.get.call(this); },
      set(v) { if (virtual(v) && suyo(this, a)) return anota(this, a, String(v)); limpia(this, a); d.set.call(this, v); } });
  });
  function mira(el) {
    if (el.nodeType !== 1) return; const l = NOMBRES[el.localName]; if (!l) return;
    for (const a of l) {
      if (el.localName === 'script') continue;
      const v = lee.call(el, a);
      if (tiene.call(el, marca(a)) && (!v || v === c.punto)) { if (puesto.get(el) !== lee.call(el, marca(a))) { puesto.set(el, lee.call(el, marca(a))); anota(el, a, lee.call(el, marca(a))); } }
      else if (v && a !== 'srcset' && virtual(v)) { if (el.localName === 'img') pon.call(el, 'src', c.punto); else quita.call(el, a); puesto.set(el, v); anota(el, a, v); }
    }
  }
  const SEL = Object.keys(NOMBRES).join();
  function fondo(el) {   // un fondo puesto por código: style.backgroundImage = 'url(...)'
    const s = lee.call(el, 'style') || ''; if (!s.includes('url(')) return;
    const m = /url\(\s*(['"]?)([^'")]+)\1\s*\)/.exec(s); if (!m || /^(data|blob):/.test(m[2]) || !virtual(m[2])) return;
    blob(virtual(m[2])).then((b) => { if (lee.call(el, 'style') === s) pon.call(el, 'style', s.replace(m[0], 'url("' + b + '")')); }).catch(() => {});
  }
  new MutationObserver((l) => l.forEach((m) => {
    if (m.type === 'attributes') { if (m.attributeName === 'style') fondo(m.target); else mira(m.target); return; }
    m.addedNodes.forEach((n) => { if (n.nodeType !== 1) return; mira(n); if (tiene.call(n, 'style')) fondo(n); n.querySelectorAll(SEL).forEach(mira); n.querySelectorAll('[style*="url("]').forEach(fondo); });
  })).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'href', 'xlink:href', 'poster', 'data', 'style'] });

  /* ---------- datos ---------- */
  const red = window.fetch;
  window.fetch = function (q, o) {
    const u = virtual(q instanceof Request ? q.url : q); if (!u) return red.call(window, q, o);
    return pide('archivo', u).then((b) => { const r = new Response(b, { status: 200, headers: { 'Content-Type': b.type } }); Object.defineProperty(r, 'url', { value: u }); return r; }, (e) => { if (e.message === '404') return new Response('', { status: 404, statusText: 'Not Found' }); throw new TypeError('Failed to fetch'); });
  };
  const X = XMLHttpRequest.prototype, abre = X.open, manda = X.send;
  X.open = function (m, u, ...r) { const v = virtual(u); if (v) espera.set(this, v); else espera.delete(this); return v ? abre.call(this, 'GET', 'data:,', true) : abre.call(this, m, u, ...r); };
  X.send = function (b) { const u = espera.get(this); if (!u) return manda.call(this, b); espera.delete(this); const va = (d) => { abre.call(this, 'GET', d, true); manda.call(this); }; blob(u).then(va, () => va('blob:null/no')); };
  function memoria(datos, op) {
    const m = new Map(Object.entries(datos || {})), f = { getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null), setItem: (k, v) => { m.set(String(k), String(v)); di(op, { k: String(k), v: String(v) }); }, removeItem: (k) => { m.delete(String(k)); di(op, { k: String(k), v: null }); }, clear: () => { m.clear(); di(op, { k: null }); }, key: (n) => [...m.keys()][n] ?? null };
    return new Proxy({}, { get: (_, k) => (k === 'length' ? m.size : Object.hasOwn(f, k) ? f[k] : m.has(k) ? m.get(k) : undefined), set: (_, k, v) => { f.setItem(k, v); return true; }, deleteProperty: (_, k) => { f.removeItem(k); return true; }, has: (_, k) => k in f || m.has(k), ownKeys: () => [...m.keys()], getOwnPropertyDescriptor: (_, k) => (m.has(k) ? { value: m.get(k), enumerable: true, configurable: true, writable: true } : undefined) });
  }
  const da = (o, k, d) => { try { Object.defineProperty(o, k, Object.assign({ configurable: true }, d)); } catch (e) { /* el navegador no deja */ } };
  da(window, 'localStorage', { value: memoria(c.local, 'local') }); da(window, 'sessionStorage', { value: memoria(c.sesion, 'sesion') });
  let galletas = ''; da(document, 'cookie', { get: () => galletas, set: (v) => { const x = String(v).split(';')[0], k = x.split('=')[0]; galletas = galletas.split('; ').filter((y) => y && y.split('=')[0] !== k).concat(x).join('; '); } });

  /* ---------- enlaces ---------- */
  const salta = (h) => { if (location.hash === h) { const id = decodeURIComponent(h.slice(1)), x = document.getElementById(id); if (x) x.scrollIntoView(); } else location.hash = h || '#'; };
  const va = (u, nueva) => { const aqui = u.split('#')[0] === c.base.split('#')[0]; if (aqui && !nueva && u.includes('#')) return salta(u.slice(u.indexOf('#'))); di('va', { url: u, nueva: !!nueva }); };
  function clic(e) {
    if (e.defaultPrevented || (e.type === 'auxclick' && e.button !== 1)) return;
    const a = e.composedPath().find((x) => x.localName === 'a' && (x.href || lee.call(x, 'href'))); if (!a) return;
    const u = abs(typeof a.href === 'string' ? a.href : lee.call(a, 'href') || lee.call(a, 'xlink:href')); if (!/^https?:/.test(u)) return;
    e.preventDefault();
    if (u.startsWith(V) && tiene.call(a, 'download')) { blob(u).then((b) => { const x = document.createElement('a'); pon.call(x, 'href', b); x.download = a.download || decodeURIComponent(u.split(/[?#]/)[0].split('/').pop()); x.click(); }).catch(() => {}); return; }
    va(u, e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1);
  }
  window.addEventListener('click', clic); window.addEventListener('auxclick', clic);
  const ventana = window.open; window.open = function (u, ...r) { const v = abs(u || ''); if (u && /^https?:/.test(v)) { di('va', { url: v, nueva: true }); return null; } return ventana.call(window, u, ...r); };
  for (const k of ['pushState', 'replaceState']) { const f = history[k]; history[k] = function (s, t, u) { try { return u === undefined || u === null ? f.call(history, s, t) : f.call(history, s, t, location.href.split('#')[0] + (abs(u).includes('#') ? abs(u).slice(abs(u).indexOf('#')) : '')); } catch (e) { /* sin historial propio */ } }; }
  if (c.principal) {
    window.addEventListener('hashchange', () => di('ancla', { ancla: location.hash }));
    document.addEventListener('DOMContentLoaded', () => { di('titulo', { titulo: document.title }); if (location.hash) salta(location.hash); });
  }
}
