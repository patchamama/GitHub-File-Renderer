/* Lectura de GitHub con la sesión que ya está abierta en el navegador. Solo hace peticiones GET: no puede cambiar nada. */
const GH = 'https://github.com/';
class Fallo extends Error { constructor(code) { super('GitHub ' + code); this.code = code; } }
const partes = (p) => p.split('/').map(encodeURIComponent).join('/');
async function pide(url, json) {
  let r;
  for (let n = 0; ; n++) {
    try { r = await fetch(url, { credentials: 'include', headers: json ? { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } : {} }); } catch { throw new Fallo(0); }
    if (r.status !== 429 || n === 3) break;
    await new Promise((ok) => setTimeout(ok, 1500 * (n + 1)));
  }
  if (/^https:\/\/github\.com\/(login|session)/.test(r.url)) throw new Fallo(401);
  if (!r.ok) throw new Fallo(r.status);
  return r;
}
async function pideJson(url) { const r = await pide(url, true); try { return await r.json(); } catch { throw new Fallo(500); } }

const NO_SON = new Set(['settings', 'notifications', 'search', 'login', 'marketplace', 'explore', 'topics', 'orgs', 'features', 'sponsors', 'codespaces', 'issues', 'pulls', 'new', 'stars', 'trending', 'users', 'apps', 'about', 'collections', 'dashboard']);
/** Dirección de GitHub -> { repo, resto: 'rama/carpeta/archivo', ancla, consulta } o null */
function lee(dir) {
  let u; try { u = new URL(dir); } catch { return null; }
  const p = u.pathname.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  if (p.length < 2) return null;
  const de = { repo: p[0] + '/' + p[1].replace(/\.git$/, ''), resto: '', ancla: u.hash.slice(1), consulta: '' };
  if (u.hostname === 'raw.githubusercontent.com') { de.resto = p.slice(2).join('/'); return p.length > 3 ? de : null; }
  if (u.hostname !== 'github.com' || NO_SON.has(p[0])) return null;
  if (['blob', 'tree', 'raw', 'edit', 'blame', 'commits'].includes(p[2])) de.resto = p.slice(3).join('/');
  return de;
}
const TIPOS = { html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', bmp: 'image/bmp', pdf: 'application/pdf', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac', opus: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', wasm: 'application/wasm', xml: 'application/xml', txt: 'text/plain', md: 'text/plain', csv: 'text/csv', vtt: 'text/vtt', epub: 'application/epub+zip' };
const ext = (p) => (/\.([^./]+)$/.exec(p) || [, ''])[1].toLowerCase();

/** Busca en los datos de una página la parte que dice la rama, el commit y la ruta */
function conRama(o, n = 0) { if (!o || typeof o !== 'object' || n > 6) return null; if (o.refInfo && o.refInfo.currentOid && typeof o.path === 'string') return o; for (const x of Object.values(o)) { const v = conRama(x, n + 1); if (v) return v; } return null; }

class Repo {
  /** Abre un repositorio. La rama y la carpeta las separa GitHub, porque una rama puede llevar barras en el nombre */
  static async abre(repo, resto) {
    const u = GH + repo + (resto ? '/tree/' + partes(resto) : ''); let v = conRama(await pideJson(u));
    if (!v) {   // la página de un archivo solo dice la rama dentro de su HTML
      const h = new DOMParser().parseFromString(await (await pide(u)).text(), 'text/html');
      for (const s of h.querySelectorAll('script[type="application/json"]')) { try { v = conRama(JSON.parse(s.textContent)); } catch { /* otro */ } if (v) break; }
    }
    if (!v) throw new Fallo(500);
    const yo = new Repo(); yo.repo = repo; yo.rama = v.refInfo.name; yo.commit = v.refInfo.currentOid; yo.ruta = (v.path || '').replace(/^\/$/, '');
    if (!/^[0-9a-f]{40,64}$/.test(yo.commit || '')) throw new Fallo(500);
    const l = await pideJson(GH + repo + '/tree-list/' + yo.commit + '?include_directories=true');
    yo.archivos = l.paths || []; yo.hay = new Set(yo.archivos); yo.carpetas = new Set(['']);
    for (const f of yo.archivos) for (let i = f.indexOf('/'); i > 0; i = f.indexOf('/', i + 1)) yo.carpetas.add(f.slice(0, i));
    for (const c of l.directories || []) yo.carpetas.add(c);
    yo.guardados = new Map(); yo.peso = 0; yo.activos = 0; yo.cola = [];
    return yo;
  }
  contenido(carpeta) {
    const pre = carpeta ? carpeta + '/' : '', c = new Set(), f = [];
    for (const p of this.archivos) if (p.startsWith(pre)) { const r = p.slice(pre.length), i = r.indexOf('/'); if (i < 0) f.push(r); else c.add(r.slice(0, i)); }
    const orden = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    return { carpetas: [...c].sort(orden), archivos: f.sort(orden) };
  }
  /** Un archivo, con su tipo. Seis a la vez como mucho, y los ya traídos no se vuelven a pedir */
  archivo(ruta) {
    let p = this.guardados.get(ruta); if (p) return p;
    p = new Promise((ok, mal) => { this.cola.push([ruta, ok, mal]); this.sigue(); }); this.guardados.set(ruta, p);
    p.then((b) => { this.peso += b.size; for (const [k, q] of this.guardados) { if (this.peso < 2e8) break; if (k !== ruta) { this.guardados.delete(k); q.then((x) => { this.peso -= x.size; }, () => {}); break; } } }, () => this.guardados.delete(ruta));
    return p;
  }
  sigue() {
    if (this.activos >= 6 || !this.cola.length) return; this.activos++;
    const [ruta, ok, mal] = this.cola.shift();
    pide(GH + this.repo + '/raw/' + this.commit + '/' + partes(ruta)).then((r) => r.blob()).then((b) => ok(new Blob([b], { type: TIPOS[ext(ruta)] || 'application/octet-stream' })), mal).finally(() => { this.activos--; this.sigue(); });
  }
  texto(ruta) { return this.archivo(ruta).then((b) => b.text()); }
  enGitHub(ruta, tipo) { return GH + this.repo + '/' + (tipo || (this.hay.has(ruta) ? 'blob' : 'tree')) + '/' + partes(this.rama) + (ruta ? '/' + partes(ruta) : ''); }
}
/** Quién tiene la sesión abierta, o '' */
async function quien() { const t = await (await pide(GH)).text(); const m = /<meta name="user-login" content="([^"]*)"/.exec(t); return m ? m[1] : ''; }
async function buscaRepos(q, pagina) {
  const d = await pideJson(GH + 'search?' + new URLSearchParams({ q, type: 'repositories', s: 'updated', o: 'desc', p: pagina || 1 }));
  const v = Object.values(d.payload || {}).find((x) => x && Array.isArray(x.results)) || d.payload || {};
  return { repos: (v.results || []).map((x) => ({ nombre: x.repo.repository.owner_login + '/' + x.repo.repository.name, texto: (x.hl_trunc_description || '').replace(/<[^>]*>/g, ''), privado: x.public === false, idioma: x.language || '' })), paginas: v.page_count || 1 };
}
