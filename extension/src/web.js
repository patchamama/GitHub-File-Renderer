/* Prepara una página HTML del repositorio: estilos, scripts y módulos van dentro; imágenes y lo demás los pide injerto.js cuando hacen falta.
   Todo lo que el repositorio llama por su nombre se resuelve sobre https://ghv.invalid/, un dominio que no puede existir. Lo de fuera se deja como está. */
const VIRTUAL = 'https://ghv.invalid/';
const PUNTO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function base64(texto) { const b = new TextEncoder().encode(texto); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); }
const comoData = (b) => new Promise((ok, mal) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = mal; f.readAsDataURL(b); });
async function cambia(texto, re, f) { const m = [...texto.matchAll(re)], r = await Promise.all(m.map((x) => f(...x))); let s = '', i = 0; m.forEach((x, n) => { s += texto.slice(i, x.index) + r[n]; i = x.index + x[0].length; }); return s + texto.slice(i); }

class Web {
  constructor(repo, pagina) { this.r = repo; this.pagina = pagina; }
  dir(ruta) { return VIRTUAL + this.r.repo + '/' + partes(ruta); }
  /** Dirección virtual -> archivo del repositorio, o ''. Entiende carpetas, páginas sin .html y rutas que empiezan por / */
  ruta(url) {
    if (!url.startsWith(VIRTUAL)) return '';
    let p = url.slice(VIRTUAL.length).split(/[?#]/)[0]; try { p = decodeURIComponent(p); } catch { /* tal cual */ }
    const hay = (x) => { x = x.replace(/\/$/, ''); if (this.r.hay.has(x)) return x; for (const y of [(x ? x + '/' : '') + 'index.html', x + '.html']) if (this.r.hay.has(y)) return y; return ''; };
    if (p.startsWith(this.r.repo + '/')) return hay(p.slice(this.r.repo.length + 1)) || (this.r.carpetas.has(p.slice(this.r.repo.length + 1).replace(/\/$/, '')) ? p.slice(this.r.repo.length + 1).replace(/\/$/, '') : '');
    const nombre = this.r.repo.split('/')[1] + '/', variantes = p.startsWith(nombre) ? [p.slice(nombre.length), p] : [p];
    for (let c = this.pagina; c;) { c = c.includes('/') ? c.slice(0, c.lastIndexOf('/')) : ''; for (const v of variantes) { const x = hay((c ? c + '/' : '') + v); if (x) return x; } }
    return '';
  }
  abs(valor, base) { try { return new URL(valor, base).href; } catch { return ''; } }
  async css(texto, base, vistos = new Set()) {
    texto = await cambia(texto, /@import\s+(?:url\(\s*)?(['"]?)([^'")\s;]+)\1\s*\)?\s*([^;]*);/g, async (todo, _, v, medio) => {
      const u = this.abs(v, base), p = this.ruta(u); if (!p || vistos.has(p)) return p ? '' : todo;
      try { const c = await this.css(await this.r.texto(p), u, new Set([...vistos, p])); return medio.trim() ? `@media ${medio}{${c}}` : c; } catch { return ''; }
    });
    return cambia(texto, /url\(\s*(['"]?)([^'")]+)\1\s*\)/g, async (todo, _, v) => {
      if (/^(data:|blob:|#)/.test(v)) return todo; const p = this.ruta(this.abs(v, base)); if (!p) return todo;
      try { return `url("${await comoData(await this.r.archivo(p))}")`; } catch { return todo; }
    });
  }
  /** Un módulo y todos los que importa, para el mapa de importaciones */
  async modulo(u, mapa) {
    if (mapa[u] !== undefined) return; const p = this.ruta(u); if (!p) return; mapa[u] = '';
    try { mapa[u] = 'data:text/javascript;base64,' + base64(await this.importa(await this.r.texto(p), u, mapa)); } catch { delete mapa[u]; }
  }
  async importa(texto, u, mapa) {
    const pone = async (todo, antes, c, v, fin = '') => { if (!/^(\.{0,2}\/|https:\/\/ghv\.invalid\/)/.test(v)) return todo; const a = this.abs(v, u); await this.modulo(a, mapa); return antes + c + a + c + fin; };
    texto = await cambia(texto, /(\b(?:import|export)\s*(?:[\w*{}\s,$]+?\bfrom\s*|[\w*{}\s,$]*\}\s*from\s*)?)(['"])([^'"\n]+)\2/g, pone);
    texto = await cambia(texto, /(\bimport\(\s*)(['"`])([^'"`$\n]+)\2(\s*\))/g, pone);
    return texto.replace(/\bimport\.meta\.url\b/g, JSON.stringify(u));
  }
  async prepara(html, ajustes) {
    const d = new DOMParser().parseFromString(html, 'text/html'), propia = d.querySelector('base[href]'), base = propia ? this.abs(propia.getAttribute('href'), this.dir(this.pagina)) : this.dir(this.pagina), mapa = {}, tareas = [];
    d.querySelectorAll('base, meta[http-equiv="Content-Security-Policy" i]').forEach((x) => x.remove());
    const virtual = (v) => { const u = v && this.abs(v.trim(), base); return u && u.startsWith(VIRTUAL) ? u : ''; };
    for (const l of d.querySelectorAll('link[href]')) {
      const u = virtual(l.getAttribute('href')); if (!u) continue;
      if (!l.relList.contains('stylesheet')) { l.remove(); continue; }
      tareas.push((async () => { const s = d.createElement('style'), p = this.ruta(u); for (const a of ['media', 'id', 'title']) if (l.hasAttribute(a)) s.setAttribute(a, l.getAttribute(a)); s.dataset.ghvHref = u; try { s.textContent = p ? await this.css(await this.r.texto(p), u) : ''; } catch { /* sin este estilo */ } if (l.hasAttribute('disabled')) s.media = 'not all'; l.replaceWith(s); })());
    }
    for (const s of d.querySelectorAll('style')) tareas.push(this.css(s.textContent, base).then((t) => { s.textContent = t; }));
    for (const x of d.querySelectorAll('[style*="url("]')) tareas.push(this.css(x.getAttribute('style'), base).then((t) => x.setAttribute('style', t)));
    for (const s of d.querySelectorAll('script[type=importmap]')) { try { for (const [k, v] of Object.entries(JSON.parse(s.textContent).imports || {})) { const u = this.abs(v, base); mapa[k] = u; if (u.startsWith(VIRTUAL) && !u.endsWith('/')) tareas.push(this.modulo(u, mapa).then(() => { mapa[k] = mapa[u] || u; })); } } catch { /* mapa mal escrito */ } s.remove(); }
    for (const s of d.querySelectorAll('script')) {
      const modulo = s.type === 'module', v = s.getAttribute('src');
      if (v === null) { if (modulo) tareas.push(this.importa(s.textContent, base, mapa).then((t) => { s.textContent = t; })); continue; }
      const u = virtual(v); if (!u) continue; s.removeAttribute('integrity'); s.removeAttribute('crossorigin');
      if (modulo) { s.removeAttribute('src'); s.textContent = `import ${JSON.stringify(u)}`; tareas.push(this.modulo(u, mapa)); continue; }
      const p = this.ruta(u); tareas.push((p ? this.r.texto(p) : Promise.reject()).then((t) => { s.setAttribute('src', 'data:text/javascript;charset=utf-8;base64,' + base64(t)); s.dataset.ghvSrc = u; }, () => s.removeAttribute('src')));
    }
    for (const x of d.querySelectorAll('img, video, audio, source, track, input[type=image], embed, iframe, object, image, use')) {
      for (const a of ['src', 'poster', 'data', 'href', 'xlink:href']) {
        const v = x.getAttribute(a), u = v && !v.startsWith('#') && virtual(v); if (!u) continue;
        x.setAttribute('data-ghv-' + a.replace(':', '-'), v); if (x.localName === 'img') x.setAttribute(a, PUNTO); else x.removeAttribute(a);
      }
      const ss = x.getAttribute('srcset'), primero = ss && !ss.trim().startsWith('data:') && ss.trim().split(/[\s,]+/)[0];
      if (primero && virtual(primero)) { x.removeAttribute('srcset'); if (x.localName === 'source') x.setAttribute('data-ghv-srcset', primero); else if (!x.hasAttribute('data-ghv-src')) { x.setAttribute('data-ghv-src', primero); x.setAttribute('src', PUNTO); } }
    }
    await Promise.all(tareas);
    const pon = (tag, f) => { const x = d.createElement(tag); f(x); return x; }, cabeza = [pon('base', (x) => { x.href = base; }), pon('script', (x) => { x.textContent = '(' + injerto + ')(' + JSON.stringify({ ...ajustes, base, virtual: VIRTUAL, punto: PUNTO }).replace(/</g, '\\u003c') + ')'; })];
    if (Object.keys(mapa).length) cabeza.push(pon('script', (x) => { x.type = 'importmap'; x.textContent = JSON.stringify({ imports: mapa }).replace(/</g, '\\u003c'); }));
    d.head.prepend(...cabeza);
    return (d.doctype ? '<!doctype html>\n' : '') + d.documentElement.outerHTML;
  }
}
