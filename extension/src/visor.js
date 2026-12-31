/* El visor: inicio, carpetas y archivos. La dirección de la pestaña dice qué se ve: ?r=dueño/repo&ref=rama&p=ruta#ancla */
const api = globalThis.browser || chrome, $ = (id) => document.getElementById(id), hoja = $('hoja');
const el = (tag, x, ...h) => { const e = document.createElement(tag); Object.assign(e, x); e.append(...h); return e; };
const con = (t, ...v) => t.replace(/\{(\d)\}/g, (_, n) => v[n]);
const PERMISOS = { origins: ['https://github.com/*', 'https://*.githubusercontent.com/*', 'https://ghv.invalid/*'] };
let repo = null, turno = 0, marco = null, clave = '', web = null, urls = [];
$('inicio').title = $('inicio').ariaLabel = T.inicio; $('fuente').title = $('fuente').ariaLabel = T.fuente; $('recarga').title = $('recarga').ariaLabel = T.recarga;

const donde = () => { const q = new URLSearchParams(location.search); return { u: q.get('u'), w: q.has('w'), r: q.get('r'), ref: q.get('ref') || '', p: q.get('p') || '', q: q.get('q') || '', f: q.has('f') }; };
function direccion(r, ref, p, ancla, q, f) { const s = new URLSearchParams(); s.set('r', r); s.set('ref', ref); if (p) s.set('p', p); if (q) s.set('q', q); if (f) s.set('f', ''); return 'visor.html?' + s + (ancla ? '#' + ancla : ''); }
const aRuta = (p, ancla, q, f) => direccion(repo.repo, repo.rama, p, ancla, q, f);
function ve(dir, nueva) { if (nueva) { api.tabs.create({ url: new URL(dir, location.href).href }); return; } history.pushState(null, '', dir); muestra(); }
function fuera(u, nueva) { const l = lee(u); if (l && /^https:\/\/(github\.com\/[^/]+\/[^/]+\/?($|[?#]|tree\/|blob\/)|raw\.)/.test(u)) return ve('visor.html?u=' + encodeURIComponent(u), nueva); if (/^(https?|mailto):/.test(u)) window.open(u, '_blank', 'noopener'); }
function blobUrl(b) { const u = URL.createObjectURL(b); urls.push(u); return u; }

async function muestra(otraVez) {
  const yo = ++turno, d = donde(); marco = null; web = null; vista = null; urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  hoja.className = ''; hoja.replaceChildren(el('p', { className: 'espera', textContent: T.cargando })); $('aviso').hidden = true;
  for (const x of ['rama', 'estrella', 'fuente', 'recarga', 'github']) $(x).hidden = true;
  try {
    if (api.permissions && !(await api.permissions.contains(PERMISOS))) return permiso();
    if (d.u) {
      const l = lee(d.u); if (!l) { history.replaceState(null, '', 'visor.html'); return muestra(); }
      const r = await Repo.abre(l.repo, l.resto); if (yo !== turno) return; repo = r; history.replaceState(null, '', direccion(r.repo, r.rama, d.w ? await portada(r) : r.ruta, l.ancla)); if (yo !== turno) return; return muestra();
    }
    if (!d.r) return await inicio(yo);
    if (otraVez || !repo || repo.repo !== d.r || (d.ref && repo.rama !== d.ref)) { const r = await Repo.abre(d.r, d.ref); if (yo !== turno) return; repo = r; }
    migas(d.p); $('github').href = repo.enGitHub(d.p); $('github').hidden = $('recarga').hidden = false; $('rama').textContent = repo.rama; $('rama').hidden = false;
    document.title = (d.p.split('/').pop() || repo.repo.split('/')[1]) + ' · ' + repo.repo;
    if (repo.hay.has(d.p) || repo.carpetas.has(d.p)) recuerda(d);
    if (repo.hay.has(d.p)) await archivo(d, yo); else if (repo.carpetas.has(d.p)) await carpeta(d.p, yo); else throw new Fallo(404);
  } catch (e) { if (yo === turno) falla(e); }
}
/** Lo que el render abriría de una carpeta: lo que dice su app.json o su index.html. Sin ellos, la carpeta */
async function portada(r) {
  if (r.hay.has(r.ruta)) return r.ruta; const en = (n) => (r.ruta ? r.ruta + '/' : '') + n; let e = '';
  if (r.hay.has(en('app.json'))) { try { e = String(JSON.parse(await r.texto(en('app.json'))).entry || ''); } catch { /* sin él */ } }
  return [e && en(e), en('index.html')].find((x) => x && r.hay.has(x)) || r.ruta;
}
function falla(e) {
  console.error(e); const c = e.code === undefined ? 500 : e.code, t = T['e' + (c === 403 ? 404 : c)] || T.e500;
  hoja.className = 'texto'; hoja.replaceChildren(el('div', { className: 'caja' }, el('p', { textContent: t }), ...(c === 401 || c === 404 ? [el('a', { className: 'boton', href: GH + 'login', target: '_blank', rel: 'noopener', textContent: T.entrar })] : [])));
}
function permiso() {
  const b = el('button', { type: 'button', className: 'boton', textContent: T.dar }); b.onclick = () => api.permissions.request(PERMISOS).then((si) => { if (si) muestra(); });
  hoja.className = 'texto'; hoja.replaceChildren(el('div', { className: 'caja' }, el('p', { textContent: T.permiso }), b));
}
function migas(p) {
  const m = $('migas'); m.replaceChildren(el('a', { href: aRuta(''), textContent: repo.repo.split('/')[1] })); let a = '';
  for (const x of p ? p.split('/') : []) { a += (a ? '/' : '') + x; m.append(el('i', { textContent: '/' }), el('a', { href: aRuta(a), textContent: x })); } m.scrollLeft = 1e6;
}

/* ---------- inicio: mis repositorios y búsqueda ---------- */
/* El historial y los favoritos quedan solo en este navegador. Cada entrada: { r repositorio, ref rama, p ruta, q consulta, t título, d fecha } */
const leeLista = async (k) => (await api.storage.local.get(k))[k] || [], misma = (a) => (b) => a.r === b.r && a.ref === b.ref && a.p === b.p && a.q === b.q;
let turnoLista = Promise.resolve(); const cambiaLista = (k, f) => (turnoLista = turnoLista.then(async () => { await api.storage.local.set({ [k]: f(await leeLista(k)) }); }).catch(console.error));
let vista = null;
function recuerda(d) {
  vista = { r: repo.repo, ref: repo.rama, p: d.p, q: d.q, t: d.p.split('/').pop() || repo.repo.split('/')[1], d: Date.now() }; const v = vista;
  if (!api.extension?.inIncognitoContext) cambiaLista('historial', (l) => [v, ...l.filter((x) => !misma(v)(x))].slice(0, 500)); estrella();
}
function nombra(t) { if (!vista) return; const v = vista; v.t = t; const pon = (l) => l.map((x) => (misma(v)(x) ? { ...x, t } : x)); cambiaLista('historial', pon); cambiaLista('favoritos', pon); }
async function estrella() { const v = vista, si = (await leeLista('favoritos')).some(misma(v)), b = $('estrella'); if (v !== vista) return; b.hidden = false; b.textContent = si ? '★' : '☆'; b.setAttribute('aria-pressed', String(si)); b.title = b.ariaLabel = si ? T.quita : T.pon; }
$('estrella').onclick = async () => { const v = vista; await cambiaLista('favoritos', (l) => (l.some(misma(v)) ? l.filter((x) => !misma(v)(x)) : [{ ...v }, ...l])); estrella(); };
function entrada(x, k, repinta) {
  const f = fila(x.p ? (repo_ico(x)) : '📘', x.t, direccion(x.r, x.ref, x.p, '', x.q), k === 'historial' ? new Date(x.d).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '', x.r + (x.p ? ' / ' + x.p : ''));
  const b = el('button', { type: 'button', className: 'quita', textContent: '✕', title: k === 'historial' ? T.borra : T.quita }); b.ariaLabel = b.title + ': ' + x.t; b.onclick = async () => { await cambiaLista(k, (l) => l.filter((y) => !misma(x)(y))); repinta(); };
  return el('div', { className: 'entrada' }, f, b);
}
const repo_ico = (x) => (/\.[^/.]+$/.test(x.p) ? icono(x.p) : '📁');
async function listas(fav, his) {
  const pinta = async () => {
    const f = await leeLista('favoritos'), h = await leeLista('historial'); fav.replaceChildren(...(f.length ? [el('h2', { textContent: '★ ' + T.favoritos }), ...f.map((x) => entrada(x, 'favoritos', pinta))] : []));
    if (!h.length) return his.replaceChildren();
    const q = el('input', { type: 'search', placeholder: T.buscaHist, ariaLabel: T.buscaHist }), caja = el('div'), todo = el('button', { type: 'button', className: 'boton', textContent: T.vacia }); let tope = 12;
    todo.onclick = async () => { if (!todo.dataset.si) { todo.dataset.si = 1; todo.textContent = T.seguro; setTimeout(() => { delete todo.dataset.si; todo.textContent = T.vacia; }, 5000); return; } await cambiaLista('historial', () => []); pinta(); };
    const muestraH = () => { const t = q.value.toLowerCase(), l = h.filter((x) => (x.t + ' ' + x.r + ' ' + x.p).toLowerCase().includes(t)); caja.replaceChildren(...l.slice(0, tope).map((x) => entrada(x, 'historial', pinta)), ...(l.length ? [] : [el('p', { textContent: T.nada })])); if (l.length > tope) { const m = el('button', { type: 'button', className: 'boton mas', textContent: T.mas }); m.onclick = () => { tope += 50; muestraH(); }; caja.append(m); } };
    q.oninput = muestraH; muestraH(); his.replaceChildren(el('h2', { textContent: '🕘 ' + T.historial }), el('div', { className: 'linea dentro' }, q, todo), caja);
  };
  await pinta();
}
const fila = (icono, texto, href, nota, extra) => el('a', { className: 'fila', href }, el('span', { className: 'ico', textContent: icono }), el('span', { className: 'nombre' }, texto, ...(extra ? [el('small', { textContent: extra })] : [])), ...(nota ? [el('em', { textContent: nota })] : []));
async function inicio(yo) {
  document.title = 'Visor de GitHub'; $('migas').replaceChildren(); repo = null;
  const q = el('input', { type: 'search', placeholder: T.buscaRepo, ariaLabel: T.buscaRepo }), todo = el('input', { type: 'checkbox' }), dir = el('input', { type: 'url', placeholder: 'https://github.com/…', ariaLabel: T.dir }), lista = el('section', { className: 'lista' }), titulo = el('h2'), fav = el('section', { className: 'lista' }), his = el('section', { className: 'lista' });
  const f = el('form', { className: 'linea' }, dir, el('button', { className: 'boton', textContent: T.abrir })); f.onsubmit = (e) => { e.preventDefault(); const v = dir.value.trim(), u = /^https?:/.test(v) ? v : GH + v.replace(/^(github\.com)?\//, ''); if (lee(u)) ve('visor.html?u=' + encodeURIComponent(u)); };
  hoja.className = 'texto'; hoja.replaceChildren(el('div', { className: 'linea' }, q, el('label', {}, todo, ' ' + T.todos)), fav, titulo, lista, his, el('h2', { textContent: T.dir }), f);
  await listas(fav, his); if (yo !== turno) return;
  const yoSoy = await quien(); if (yo !== turno) return;
  if (!yoSoy) { todo.checked = true; hoja.prepend(el('div', { className: 'caja' }, el('p', { textContent: T.entra }), el('a', { className: 'boton', href: GH + 'login', target: '_blank', rel: 'noopener', textContent: T.entrar }))); }
  let vez = 0, reloj;
  async function busca(pagina) {
    const mio = ++vez, t = q.value.trim(), b = [t, yoSoy && !todo.checked ? 'user:' + yoSoy : ''].filter(Boolean).join(' '); titulo.textContent = !t && yoSoy && !todo.checked ? con(T.mios, yoSoy) : T.hallados; titulo.hidden = !b; if (!b) return lista.replaceChildren();
    try {
      const d = await buscaRepos(b, pagina); if (mio !== vez || yo !== turno) return; if (pagina === 1) lista.replaceChildren(); else lista.querySelector('.mas')?.remove();
      lista.append(...d.repos.map((r) => fila(r.privado ? '🔒' : '📘', r.nombre, 'visor.html?r=' + encodeURIComponent(r.nombre), r.privado ? T.privado : r.idioma, r.texto))); if (!lista.children.length) lista.textContent = T.nada;
      if (d.paginas > pagina) { const m = el('button', { type: 'button', className: 'boton mas', textContent: T.mas }); m.onclick = () => busca(pagina + 1); lista.append(m); }
    } catch (e) { if (mio === vez) lista.textContent = T['e' + e.code] || T.e500; }
  }
  q.oninput = () => { clearTimeout(reloj); reloj = setTimeout(() => busca(1), 500); }; todo.onchange = () => busca(1); await busca(1);
}

/* ---------- carpetas ---------- */
const ICONO = { md: '📝', markdown: '📝', html: '🌐', htm: '🌐', pdf: '📕', epub: '📚', zip: '🗜️', json: '⚙️' };
const icono = (p) => { const t = TIPOS[ext(p)] || ''; return ICONO[ext(p)] || (t.startsWith('image/') ? '🖼️' : t.startsWith('audio/') ? '🎵' : t.startsWith('video/') ? '🎬' : '📄'); };
async function carpeta(p, yo) {
  const pre = p ? p + '/' : '', c = repo.contenido(p), q = el('input', { type: 'search', placeholder: T.busca, ariaLabel: T.busca }), lista = el('section', { className: 'lista' });
  const normal = () => lista.replaceChildren(...(p ? [fila('⬆️', '..', aRuta(p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''))] : []), ...c.carpetas.map((x) => fila('📁', x, aRuta(pre + x))), ...c.archivos.map((x) => fila(icono(x), x, aRuta(pre + x))));
  q.oninput = () => {
    const t = q.value.toLowerCase().split(/\s+/).filter(Boolean); if (!t.length) return normal();
    const h = repo.archivos.filter((f) => { const x = f.toLowerCase(); return t.every((y) => x.includes(y)); });
    lista.replaceChildren(...h.slice(0, 200).map((f) => fila(icono(f), f.split('/').pop(), aRuta(f), '', f)), ...(h.length > 200 ? [el('p', { textContent: con(T.cortado, 200, h.length) })] : h.length ? [] : [el('p', { textContent: T.nada })]));
  };
  normal(); hoja.className = 'texto'; hoja.replaceChildren(el('div', { className: 'linea' }, q), lista);
  const leeme = c.archivos.find((x) => /^readme\.(md|markdown)$/i.test(x)) || c.archivos.find((x) => /^index\.md$/i.test(x));
  if (leeme) { const a = el('article', { className: 'md' }); hoja.append(a); const t = await repo.texto(pre + leeme); if (yo === turno) { markdown(a, t, pre + leeme); alAncla(); } }
}

/* ---------- archivos ---------- */
async function archivo(d, yo) {
  const p = d.p, x = ext(p), tipo = TIPOS[x] || '', md = /^(md|markdown|mdown)$/.test(x), html = /^html?$/.test(x);
  if (md || html || x === 'svg') { const b = $('fuente'); b.hidden = false; b.setAttribute('aria-pressed', String(d.f)); b.onclick = () => ve(aRuta(p, '', d.q, !d.f)); }
  if (html && !d.f) return pagina(p, d.q, yo);
  const b = await repo.archivo(p); if (yo !== turno) return;
  const baja = () => el('a', { className: 'boton', href: blobUrl(b), download: p.split('/').pop(), textContent: '⬇ ' + T.descarga });
  if (md && !d.f) { const a = el('article', { className: 'md' }); hoja.className = 'texto'; hoja.replaceChildren(a); markdown(a, await b.text(), p); return alAncla(); }
  if (tipo.startsWith('image/') && !d.f) { hoja.className = 'medio'; const i = el('img', { src: blobUrl(b), alt: p.split('/').pop() }); i.onclick = () => i.classList.toggle('real'); return hoja.replaceChildren(i); }
  if (tipo === 'application/pdf') { hoja.className = 'llena'; return hoja.replaceChildren(el('iframe', { src: blobUrl(b) + (location.hash || ''), title: p }), el('div', { className: 'pie' }, baja())); }
  if (/^(audio|video)\//.test(tipo)) { hoja.className = 'medio'; return hoja.replaceChildren(el(tipo.slice(0, 5), { src: blobUrl(b), controls: true })); }
  const cab = new Uint8Array(await b.slice(0, 8000).arrayBuffer()); if (yo !== turno) return; hoja.className = 'texto';
  if (cab.includes(0) || b.size > 3e6 || ['application/epub+zip', 'font/woff2', 'font/woff'].includes(tipo)) return hoja.replaceChildren(el('div', { className: 'caja' }, el('p', { textContent: T.sin }), el('p', { textContent: p.split('/').pop() + ' · ' + (b.size / 1e6).toFixed(1) + ' MB' }), baja()));
  codigo(await b.text(), x);
}
function codigo(t, x) {
  const c = el('code'), l = { mjs: 'javascript', htm: 'html', svg: 'xml', yml: 'yaml' }[x] || x; c.textContent = t;
  if (t.length < 4e5 && hljs.getLanguage(l)) c.innerHTML = hljs.highlight(t, { language: l }).value;
  hoja.replaceChildren(el('pre', { className: 'codigo' }, el('span', { className: 'num', textContent: t.replace(/\n$/, '').split('\n').map((_, i) => i + 1).join('\n') }), c));
}

/* ---------- Markdown ---------- */
const slug = (s, u) => { const a = s.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-'), n = u[a] || 0; u[a] = n + 1; return n ? a + '-' + n : a; };
function notas(t) {
  let v = ''; const def = {}, orden = [], cada = (f) => t.split('\n').map((l) => { const m = /^\s*(`{3,}|~{3,})/.exec(l); if (m) { if (!v) v = m[1]; else if (m[1][0] === v[0] && m[1].length >= v.length) v = ''; return l; } return v ? l : f(l); });
  t = cada((l) => { const m = /^\[\^([^\]]+)\]:\s+(.*)$/.exec(l); if (!m) return l; def[m[1]] = m[2]; return null; }).filter((l) => l !== null).join('\n'); if (!Object.keys(def).length) return t;
  t = cada((l) => l.replace(/(`[^`]*`)|\[\^([^\]]+)\]/g, (todo, cod, k) => { if (cod || !(k in def)) return todo; let n = orden.indexOf(k); if (n < 0) n = orden.push(k) - 1; return `<sup><a href="#nota-${n + 1}" id="cita-${n + 1}">${n + 1}</a></sup>`; })).join('\n');
  return t + '\n\n---\n\n' + orden.map((k, n) => `${n + 1}. <span id="nota-${n + 1}"></span>${def[k]} <a href="#cita-${n + 1}">↩</a>`).join('\n');
}
const ojo = new IntersectionObserver((l) => l.forEach((x) => { if (!x.isIntersecting) return; ojo.unobserve(x.target); const i = x.target; repo.archivo(i.dataset.ruta).then((b) => { i.src = blobUrl(b); }, () => i.classList.add('rota')); }), { rootMargin: '900px' });
/** Dirección escrita en un Markdown -> { p, ancla, q } dentro del repositorio, { fuera } o null */
function resuelve(v, de) {
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(v)) {
    const l = lee(v); if (l && l.repo.toLowerCase() === repo.repo.toLowerCase() && (l.resto === repo.rama || l.resto.startsWith(repo.rama + '/'))) return { p: l.resto.slice(repo.rama.length + 1), ancla: l.ancla, q: '' };
    return { fuera: v };
  }
  const u = new URL(v, 'https://ghv.invalid/' + partes(de)); let p = u.pathname.slice(1); try { p = decodeURIComponent(p); } catch { /* tal cual */ } p = p.replace(/\/$/, '');
  return { p, ancla: u.hash.slice(1), q: u.search.slice(1) };
}
function markdown(caja, texto, ruta) {
  const cab = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(texto); if (cab) texto = texto.slice(cab[0].length);
  const sano = DOMPurify.sanitize(marked.parse(notas(texto.replace(/\r\n/g, '\n')), { gfm: true }), { FORBID_TAGS: ['style', 'form', 'iframe'], FORBID_ATTR: ['style'], ADD_ATTR: ['target'], RETURN_DOM_FRAGMENT: true }), usados = {};
  sano.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => { const s = slug(h.textContent, usados); if (!h.id) h.id = s; });
  sano.querySelectorAll('blockquote').forEach((q) => { const p = q.querySelector('p'), m = p && /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i.exec(p.textContent); if (!m) return; q.className = 'aviso ' + m[1].toLowerCase(); const n = p.firstChild; n.textContent = n.textContent.replace(/^\s*\[![A-Z]+\]\s*/i, ''); });
  sano.querySelectorAll('source').forEach((s) => { const v = (s.getAttribute('srcset') || '').split(/[\s,]+/)[0], r = v && resuelve(v, ruta); if (r && r.p) { s.removeAttribute('srcset'); if (repo.hay.has(r.p) && matchMedia(s.media || 'all').matches) repo.archivo(r.p).then((b) => { s.srcset = blobUrl(b); }); } });
  sano.querySelectorAll('img').forEach((i) => { const r = resuelve(i.getAttribute('src') || '', ruta); if (r.fuera !== undefined && !r.p) { i.loading = 'lazy'; return; } i.removeAttribute('src'); i.removeAttribute('srcset'); if (!repo.hay.has(r.p)) { i.classList.add('rota'); return; } i.dataset.ruta = r.p; ojo.observe(i); });
  sano.querySelectorAll('a[href]').forEach((a) => { const v = a.getAttribute('href'); if (v[0] === '#') return; const r = resuelve(v, ruta); if (r.fuera) { a.target = '_blank'; a.rel = 'noopener'; return; } a.href = aRuta(r.p, r.ancla, r.q); a.removeAttribute('target'); });
  const dibujos = [];
  sano.querySelectorAll('pre > code').forEach((c) => { const l = (/language-(\S+)/.exec(c.className) || [])[1]; if (l === 'mermaid') { const d = el('div', { className: 'dibujo' }); dibujos.push([d, c.textContent]); c.parentNode.replaceWith(d); } else if (l && hljs.getLanguage(l)) c.innerHTML = hljs.highlight(c.textContent, { language: l }).value; });
  sano.querySelectorAll('table').forEach((t) => { const d = el('div', { className: 'tabla' }); t.replaceWith(d); d.append(t); });
  const h1 = sano.querySelector('h1'); if (h1 && vista && vista.p === ruta) nombra(h1.textContent.trim().slice(0, 200)); caja.replaceChildren(sano); if (dibujos.length) dibuja(dibujos);
}
function dibuja(l) {
  const va = async () => { mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default' }); for (const [i, [d, t]] of l.entries()) { try { d.innerHTML = (await mermaid.render('dibujo' + turno + '_' + i, t)).svg; } catch { d.replaceChildren(el('pre', { textContent: t })); } } };
  if (window.mermaid) va(); else document.head.append(el('script', { src: 'vendor/mermaid.js', onload: va }));
}
function alAncla() {
  const h = location.hash.slice(1); if (!h) { scrollTo(0, 0); return; } let d = h; try { d = decodeURIComponent(h); } catch { /* tal cual */ }
  const x = [d, h, d.replace(/^user-content-/, '')].map((k) => document.getElementById(k) || document.getElementsByName(k)[0]).find(Boolean); if (!x) return;
  for (let p = x; p; p = p.parentElement) if (p.localName === 'details') p.open = true; x.scrollIntoView();
}

/* ---------- webs ---------- */
async function pagina(p, q, yo) {
  const de = 'web:' + repo.repo, datos = (await api.storage.local.get(de))[de] || {}, w = new Web(repo, p); let s = {}; try { s = JSON.parse(sessionStorage.getItem(de)) || {}; } catch { /* vacía */ }
  const k = crypto.randomUUID(), html = await w.prepara(await repo.texto(p), { clave: k, principal: true, local: datos, sesion: s }); if (yo !== turno) return;
  web = w; clave = k; marco = el('iframe', { className: 'web', title: p }); marco.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-downloads allow-pointer-lock allow-presentation'); marco.allow = 'fullscreen; autoplay; clipboard-write; gamepad'; marco.allowFullscreen = true; marco.preparada = html;
  marco.consulta = q; marco.src = MARCO + (q && MARCO === 'marco.html' ? '?' + q : '') + location.hash; hoja.className = 'llena'; hoja.replaceChildren(marco); marco.focus();
}
const MARCO = api.runtime.getURL('').startsWith('moz-') ? 'https://patchamama.github.io/GitHub-File-Renderer/app/version.json' : 'marco.html', hijo = (v) => { for (let n = 0; v && n < 9; n++) { if (marco && v === marco.contentWindow) return true; if (v === v.parent) return false; v = v.parent; } return false; };
const guarda = {}; function apunta(m) { const de = 'web:' + repo.repo; guarda[de] = (guarda[de] || Promise.resolve()).then(async () => { const d = (await api.storage.local.get(de))[de] || {}; cambiaDato(d, m); await api.storage.local.set({ [de]: d }); }).catch(console.error); }
function cambiaDato(d, m) { if (m.k === null) for (const k of Object.keys(d)) delete d[k]; else if (m.v === null) delete d[m.k]; else d[m.k] = m.v; }
function navega(url, nueva) {
  if (!url.startsWith(VIRTUAL)) return fuera(url, nueva); const r = web.ruta(url), u = new URL(url), ancla = u.hash.slice(1);
  if (!r) { $('aviso').textContent = T.e404.split('.')[0] + ': ' + decodeURIComponent(u.pathname.split('/').slice(3).join('/')); $('aviso').hidden = false; return; }
  ve(aRuta(r, ancla, u.search.slice(1)), nueva);
}
addEventListener('message', async (e) => {
  const m = e.data; if (!m || !marco || !hijo(e.source)) return;
  if (m.ghv === 'listo' && e.source === marco.contentWindow && marco.preparada) { const h = marco.preparada; marco.preparada = ''; marco.contentWindow.postMessage({ ghv: 'pagina', html: h, consulta: marco.consulta }, '*'); return; }
  if (m.ghv === 'salto' && typeof m.url === 'string') { navega(m.url); return; }
  if (m.ghv !== 'web' || m.clave !== clave) return;
  const port = e.ports[0];
  if (port) {
    try {
      const u = String(m.url), r = web.ruta(u); if (!r || !repo.hay.has(r)) throw new Fallo(404); let valor;
      if (m.op === 'archivo') valor = await repo.archivo(r); else if (m.op === 'css') valor = await web.css(await repo.texto(r), u);
      else if (m.op === 'pagina') valor = await new Web(repo, r).prepara(await repo.texto(r), { clave, principal: false, local: (await api.storage.local.get('web:' + repo.repo))['web:' + repo.repo] || {}, sesion: {} });
      port.postMessage({ valor });
    } catch (x) { port.postMessage({ error: String(x.code || 0) }); }
    return;
  }
  if (m.op === 'va') navega(String(m.url), m.nueva); else if (m.op === 'local') apunta(m);
  else if (m.op === 'sesion') { const de = 'web:' + repo.repo, d = JSON.parse(sessionStorage.getItem(de) || '{}'); cambiaDato(d, m); sessionStorage.setItem(de, JSON.stringify(d)); }
  else if (m.op === 'titulo' && m.titulo) { document.title = String(m.titulo).slice(0, 200); nombra(document.title); } else if (m.op === 'ancla') history.replaceState(null, '', location.pathname + location.search + String(m.ancla));
});

/* ---------- la propia página ---------- */
document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return; const u = new URL(a.href); if (u.origin !== location.origin) return; e.preventDefault(); if (a.getAttribute('href')[0] === '#') { history.pushState(null, '', a.getAttribute('href')); alAncla(); } else ve(u.href); });
$('inicio').onclick = () => ve('visor.html'); $('recarga').onclick = () => muestra(true);
let sitio = location.search; addEventListener('popstate', () => { if (location.search === sitio && !marco) alAncla(); else muestra(); sitio = location.search; }); const _ve = history.pushState.bind(history); history.pushState = (...a) => { _ve(...a); sitio = location.search; };
muestra();
