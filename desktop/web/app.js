/* The viewer: folders on the left, the file on the right, the place in the address (#/owner/repo@ref/path), so that Back works. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, t = I18N.t, app = null, at = {}, opened = new Set(), turn = 0, urls = [];
  var LANG = { js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', py: 'python', html: 'xml', htm: 'xml', xml: 'xml', svg: 'xml', vue: 'xml', md: 'markdown', sh: 'bash', bash: 'bash', zsh: 'bash', yml: 'yaml', yaml: 'yaml', rb: 'ruby', rs: 'rust', kt: 'kotlin', cs: 'csharp', h: 'c', c: 'c', hpp: 'cpp', cc: 'cpp', cpp: 'cpp', cxx: 'cpp', m: 'objectivec', ps1: 'powershell', psm1: 'powershell', bat: 'dos', cmd: 'dos', toml: 'ini', cfg: 'ini', conf: 'ini', ini: 'ini', properties: 'ini', mk: 'makefile', ex: 'elixir', exs: 'elixir', hs: 'haskell', tex: 'latex', jsonc: 'json', webmanifest: 'json', geojson: 'json', gradle: 'groovy' };
  var NAMES = { makefile: 'makefile', dockerfile: 'dockerfile', 'go.mod': 'go', '.gitignore': 'plaintext', license: 'plaintext' };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function kind(p) {
    var e = Source.ext(p), type = Source.type(p);
    return /^(md|markdown|mdown)$/.test(e) ? 'markdown' : /^html?$/.test(e) ? 'html' : e === 'pdf' ? 'pdf' : /^image\//.test(type) ? 'image' : /^video\//.test(type) ? 'video' : /^audio\//.test(type) ? 'audio' : 'text';
  }
  function hash(repo, ref, path) { return '#/' + (repo ? repo + (ref ? '@' + encodeURIComponent(ref) : '') : '-') + '/' + path.split('/').map(encodeURIComponent).join('/'); }
  function place() {
    var m = /^#\/(-|[^/]+\/[^/@]+)(?:@([^/]+))?\/?([^?]*)$/.exec(location.hash);
    return m ? { repo: m[1] === '-' ? '' : m[1], ref: decodeURIComponent(m[2] || ''), path: decodeURIComponent(m[3]) } : null;
  }
  function go(path) { location.hash = hash(at.repo, at.ref, path); }
  function blobURL(b) { var u = URL.createObjectURL(b); urls.push(u); return u; }
  function file(path) { return Source.file(at.repo, at.ref, path); }

  /* ---------- folders ---------- */
  function children(dir) {
    var pre = dir ? dir + '/' : '';
    return at.entries.filter(function (e) { return e.path.indexOf(pre) === 0 && e.path !== dir && e.path.indexOf('/', pre.length) < 0; })
      .sort(function (a, b) { return (b.dir ? 1 : 0) - (a.dir ? 1 : 0) || a.path.localeCompare(b.path, undefined, { numeric: true }); });
  }
  function row(e, level, name) {
    var b = el('button', 'row ' + (e.dir ? 'dir' : 'file ' + kind(e.path)), name || e.path.split('/').pop());
    b.type = 'button'; b.style.paddingLeft = 10 + level * 14 + 'px'; b.dataset.path = e.path; b.setAttribute('role', 'treeitem'); b.setAttribute('aria-level', level + 1);
    if (e.dir) b.setAttribute('aria-expanded', String(opened.has(e.path)));
    if (e.path === at.path) b.setAttribute('aria-current', 'page');
    b.addEventListener('click', function () { if (e.dir) { if (opened.has(e.path)) opened.delete(e.path); else opened.add(e.path); paintTree(); var again = $('tree').querySelector('[data-path="' + CSS.escape(e.path) + '"]'); if (again) again.focus(); } else { go(e.path); if (innerWidth < 760) side(false); } });
    return b;
  }
  function paintTree() {
    var out = document.createDocumentFragment(), word = $('filter').value.trim().toLowerCase();
    if (word) at.entries.filter(function (e) { return !e.dir && e.path.toLowerCase().indexOf(word) >= 0; }).slice(0, 300).forEach(function (e) { out.append(row(e, 0, e.path)); });
    else (function walk(dir, level) { children(dir).forEach(function (e) { out.append(row(e, level)); if (e.dir && opened.has(e.path)) walk(e.path, level + 1); }); })('', 0);
    $('tree').replaceChildren(out);
  }
  $('tree').addEventListener('keydown', function (e) {
    var rows = [].slice.call(this.querySelectorAll('.row')), i = rows.indexOf(document.activeElement), r = rows[i];
    if (i < 0) return;
    if (e.key === 'ArrowDown' && rows[i + 1]) rows[i + 1].focus(); else if (e.key === 'ArrowUp' && rows[i - 1]) rows[i - 1].focus();
    else if ((e.key === 'ArrowRight' && r.getAttribute('aria-expanded') === 'false') || (e.key === 'ArrowLeft' && r.getAttribute('aria-expanded') === 'true')) r.click(); else return;
    e.preventDefault();
  });
  function side(v) { document.body.classList.toggle('noside', !v); $('menu').setAttribute('aria-expanded', String(v)); }
  function crumbs() {
    var nav = $('crumbs'), parts = at.path ? at.path.split('/') : [];
    nav.replaceChildren();
    function add(text, path, last) { var a = el(last ? 'span' : 'a', null, text); if (!last) a.href = hash(at.repo, at.ref, path); else a.setAttribute('aria-current', 'page'); nav.append(a); if (!last) nav.append(el('i', null, '/')); }
    add(at.repo || (app && app.title) || t('root'), '', !parts.length);
    parts.forEach(function (p, i) { add(p, parts.slice(0, i + 1).join('/'), i === parts.length - 1); });
  }

  /* ---------- a file ---------- */
  function highlighted(text, name) {
    var pre = el('pre', 'source'), code = el('code'), l = hljs.getLanguage(name) ? name : '';
    code.textContent = text;
    if (l && text.length < 400000) { code.innerHTML = hljs.highlight(text, { language: l, ignoreIllegals: true }).value; code.className = 'hljs'; }
    pre.append(code);
    return pre;
  }
  function language(path) { var n = path.split('/').pop().toLowerCase(), e = Source.ext(path); return NAMES[n] || LANG[e] || e; }
  function source(path, blob) {
    return blob.arrayBuffer().then(function (b) {
      if (new Uint8Array(b, 0, Math.min(b.byteLength, 8000)).indexOf(0) >= 0) return el('p', 'note', t('binary'));
      var text = new TextDecoder().decode(b), box = el('div', 'code'), nums = el('pre', 'nums', text.replace(/\n$/, '').split('\n').map(function (x, i) { return i + 1; }).join('\n'));
      nums.setAttribute('aria-hidden', 'true');
      if (text.length >= 400000) box.append(el('p', 'note', t('big')));
      box.append(nums, highlighted(text, language(path)));
      return box;
    });
  }
  /** A link of a document: inside this repository (also written as a full address of GitHub) it opens here. */
  function inside(from, link) {
    var p = Page.resolve(from, link), g;
    if (p !== null) return p;
    g = at.repo && /^https?:/.test(link) && Source.parse(link);
    return g && g.path && g.repo.toLowerCase() === at.repo.toLowerCase() ? g.path : null;
  }
  function markdown(path, blob) {
    return blob.text().then(function (text) {
      var box = el('article', 'markdown'), front = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(text), used = {};
      box.innerHTML = DOMPurify.sanitize(marked.parse(front ? text.slice(front[0].length) : text, { gfm: true }), { FORBID_TAGS: ['style', 'form'], ADD_ATTR: ['align'] });
      box.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(function (h) { var id = h.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-'); if (id in used) id += '-' + (++used[id]); else used[id] = 0; h.id = 'md-' + id; });
      box.querySelectorAll('pre code').forEach(function (c) { var l = /language-([\w+#-]+)/.exec(c.className), n = l && (LANG[l[1].toLowerCase()] || l[1].toLowerCase()); if (n && hljs.getLanguage(n)) { c.innerHTML = hljs.highlight(c.textContent, { language: n, ignoreIllegals: true }).value; c.classList.add('hljs'); } });
      box.querySelectorAll('img[src],video[src],audio[src],source[src]').forEach(function (m) {
        var p = inside(path, m.getAttribute('src'));
        if (p) { m.removeAttribute('src'); file(p).then(function (b) { m.src = blobURL(b); if (m.tagName === 'SOURCE' && m.parentNode.load) m.parentNode.load(); }, function () { m.alt = (m.alt || p) + ' (?)'; }); }
      });
      box.querySelectorAll('source[srcset]').forEach(function (m) { var p = inside(path, m.getAttribute('srcset').split(/\s/)[0]); if (p) { m.removeAttribute('srcset'); file(p).then(function (b) { m.srcset = blobURL(b); }, function () { m.remove(); }); } });
      box.querySelectorAll('a[href]').forEach(function (a) {
        var u = a.getAttribute('href'), p;
        if (u[0] === '#') { a.addEventListener('click', function (e) { e.preventDefault(); var h = document.getElementById('md-' + decodeURIComponent(u.slice(1)).toLowerCase()); if (h) h.scrollIntoView(); }); return; }
        if ((p = inside(path, u)) !== null) a.href = hash(at.repo, at.ref, p.replace(/\/$/, '')); else { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      });
      return box;
    });
  }
  function preview(path, blob) {
    var k = kind(path), e;
    if (k === 'markdown') return markdown(path, blob);
    if (k === 'html') return blob.text().then(function (h) { return Page.frame(h, path, file, go); });
    e = el(k === 'pdf' ? 'iframe' : k === 'image' ? 'img' : k, k === 'pdf' ? 'page' : 'media');
    if (k === 'image') e.alt = path; else if (k === 'pdf') e.title = path; else e.controls = true;
    e.src = blobURL(blob);
    return Promise.resolve(e);
  }
  function showFile(mine) {
    var path = at.path, view = $('view'), k = kind(path), bar = el('div', 'tabs'), body = el('div', 'pane'), both = k !== 'text' && !/^(video|audio|pdf)$/.test(k) && (k !== 'image' || Source.ext(path) === 'svg');
    bar.setAttribute('role', 'tablist');
    view.replaceChildren(bar, body); body.append(el('p', 'note', t('loading')));
    return file(path).then(function (blob) {
      if (mine !== turn) return;
      function tab(name, make, on) {
        var b = el('button', 'tab', t(name)); b.type = 'button'; b.setAttribute('role', 'tab');
        b.addEventListener('click', function () { bar.querySelectorAll('.tab').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); }); make(path, blob).then(function (e) { if (mine === turn) { body.className = 'pane ' + name + ' ' + k; body.replaceChildren(e); } }, failed); });
        bar.append(b); if (on) b.click();
      }
      if (k !== 'text') tab('preview', preview, true);
      if (both || k === 'text') tab('source', source, k === 'text');
      var save = el('a', 'do', t('download')); save.href = blobURL(blob); save.download = path.split('/').pop(); bar.append(save);
      if (at.repo) { var out = el('a', 'do', t('external')); out.href = 'https://github.com/' + at.repo + '/blob/' + encodeURIComponent(at.ref) + '/' + path.split('/').map(encodeURIComponent).join('/'); out.target = '_blank'; out.rel = 'noopener noreferrer'; bar.append(out); }
    });
  }
  function size(n) { return !n ? '' : n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
  function showFolder(mine) {
    var view = $('view'), list = children(at.path), box = el('div', 'folder'), readme = list.filter(function (e) { return /^readme\.(md|markdown)$/i.test(e.path.split('/').pop()); })[0];
    if (at.short) box.append(el('p', 'note', t('short')));
    if (!list.length) box.append(el('p', 'note', t('empty')));
    list.forEach(function (e) { var a = el('a', 'item ' + (e.dir ? 'dir' : 'file ' + kind(e.path)), e.path.split('/').pop()); a.href = hash(at.repo, at.ref, e.path); if (!e.dir) a.append(el('small', null, size(e.size))); box.append(a); });
    view.replaceChildren(box);
    if (readme) return file(readme.path).then(function (b) { return markdown(readme.path, b); }).then(function (m) { if (mine === turn) view.append(m); });
  }
  function failed(e) { $('view').replaceChildren(el('p', 'note error', e.code === 410 ? t('expired') : e.limit ? t('limit') : e.code === 404 || e.code === 401 || e.code === 403 ? t('missing') : t('failed') + ': ' + e.message)); }
  function welcome() { var b = el('div', 'welcome'); b.append(el('h1', null, t('welcome')), el('p', null, t('hint'))); $('view').replaceChildren(b); $('tree').replaceChildren(); $('crumbs').replaceChildren(); document.body.classList.add('noside'); }

  function show() {
    var p = place(), mine = ++turn;
    urls.splice(0).forEach(URL.revokeObjectURL);
    if (!p && app && (app.repo || app.entry)) { location.replace(hash(app.browse ? app.repo || '' : '', app.browse ? app.ref || '' : '', app.entry || '')); return; }
    if (!p) { at = {}; welcome(); return; }
    var same = at.entries && at.repo === p.repo && (at.ref === p.ref || !p.ref);
    $('view').replaceChildren(el('p', 'note', t('loading')));
    Source.tree(p.repo, p.ref).then(function (d) {
      if (mine !== turn) return;
      if (!same) { opened.clear(); $('filter').value = ''; if (innerWidth >= 760) side(true); }
      at = { repo: p.repo, ref: p.ref || d.ref || '', path: p.path, entries: d.entries, short: d.short };
      p.path.split('/').slice(0, -1).reduce(function (a, x) { a = a ? a + '/' + x : x; opened.add(a); return a; }, '');
      var e = at.entries.filter(function (x) { return x.path === p.path; })[0], dir = !p.path || (e && e.dir);
      document.title = (p.path.split('/').pop() || p.repo || (app && app.title) || '') + ' · ' + ((app && app.title) || t('app'));
      if (p.repo) $('address').value = p.repo + (p.ref ? '@' + p.ref : '');
      paintTree(); crumbs(); $('view').scrollTop = 0;
      if (dir && p.path) { opened.add(p.path); paintTree(); }
      var here = $('tree').querySelector('[aria-current]'); if (here) here.scrollIntoView({ block: 'nearest' });
      return dir ? showFolder(mine) : showFile(mine);
    }).catch(function (e) { if (mine === turn) failed(e); });
  }

  /* ---------- settings ---------- */
  function words() {
    $('menu').textContent = '☰ ' + t('files'); $('address').placeholder = t('address'); $('address').setAttribute('aria-label', t('address')); $('open').querySelector('button').textContent = t('open'); $('settings').textContent = t('settings'); $('filter').placeholder = t('filter'); $('filter').setAttribute('aria-label', t('filter')); $('tree').setAttribute('aria-label', t('files'));
    var d = $('prefs'), s = d.querySelectorAll('label > span'); d.querySelector('h2').textContent = t('settings'); ['language', 'theme', 'token', 'remember'].forEach(function (k, i) { s[i].textContent = t(k); }); $('tokenHelp').textContent = t('tokenHelp'); d.querySelector('button').textContent = t('done');
    [].forEach.call($('theme').options, function (o) { o.textContent = t(o.value); });
  }
  function theme(v) { if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v; }
  var saved = 'auto'; try { saved = localStorage.getItem('gb-theme') || 'auto'; } catch (e) { /* private window */ }
  theme(saved); $('theme').value = saved;
  $('theme').addEventListener('change', function () { theme(this.value); try { localStorage.setItem('gb-theme', this.value); } catch (e) { /* private window */ } });
  $('lang').addEventListener('change', function () { I18N.set(this.value); words(); show(); });
  $('settings').addEventListener('click', function () { $('lang').value = I18N.lang(); $('token').value = Source.token(); $('remember').checked = Source.remembered(); $('prefs').showModal(); });
  $('prefs').addEventListener('close', function () { if (Source.local() !== 'program' && ($('token').value.trim() !== Source.token() || $('remember').checked !== Source.remembered())) { Source.setToken($('token').value.trim(), $('remember').checked); at = {}; show(); } });
  $('menu').addEventListener('click', function () { side(document.body.classList.contains('noside')); });
  $('filter').addEventListener('input', paintTree);
  $('open').addEventListener('submit', function (e) { e.preventDefault(); var p = Source.parse($('address').value); if (!p) { $('address').setCustomValidity(t('address')); $('address').reportValidity(); return; } var h = hash(p.repo, p.ref, p.path); if (h === location.hash) show(); else location.hash = h; });
  $('address').addEventListener('input', function () { this.setCustomValidity(''); });
  addEventListener('hashchange', show);

  Source.start().then(function (a) {
    app = a;
    if (a && a.lang) I18N.prefer(a.lang);
    if (Source.local() === 'program') $('tokenRow').hidden = $('rememberRow').hidden = $('tokenHelp').hidden = true;
    if (a && !a.browse) document.body.classList.add('closed');   // one document and nothing around it
    if (a && a.expires && new Date() > new Date(a.expires + 'T23:59:59')) { words(); $('view').replaceChildren(el('p', 'note error', t('expired'))); return; }
    words(); show();
  }, function (e) { words(); failed(e); });
})();
