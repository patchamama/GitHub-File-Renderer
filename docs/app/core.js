/* What the web app knows: which repositories it opens, the key to read each, and how to answer without a network. The page
   (host.js) and the service worker (sw.js) share it; both read the same IndexedDB and the same caches.
     Core.open({code} | {address, token})  asks GitHub, remembers it and gives {id, title, entry, ...}      Core.apps()  all of them
     Core.app(id) -> {conn, file(path), groups(), keep(ids, tick), drop(), step(), forget()}   or null when there is no such app
     Core.decode(code)  Core.encode(conn)   what a QR carries: the address and the key */
(function (root) {
  'use strict';
  var API = 'https://api.github.com', RAW = 'https://raw.githubusercontent.com', FRESH = 120000, PREFIX = 'app1.', MOST = 4000, BYTES = 600 * 1048576;
  var KIND = { html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', ico: 'image/x-icon', wasm: 'application/wasm', mp3: 'audio/mpeg', ogg: 'audio/ogg', aac: 'audio/aac', m4a: 'audio/mp4', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', epub: 'application/epub+zip', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', md: 'text/markdown; charset=utf-8', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
  /* Signing in with GitHub: the public number and the name of the GitHub App (Contents, Metadata and Pages, read-only), and the address of
     extension/relay.js for browsers without the extension. Without a number it is not offered */
  var GITHUB = { client: '', slug: '', relay: '' };
  function wrong(code, text) { var e = new Error(text || String(code)); e.code = code; return e; }

  /* ---------- memory: one small table ---------- */
  var base = null;
  function db() {
    return base = base || new Promise(function (ok, no) { var r = indexedDB.open('github-app', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { base = null; no(r.error); }; });
  }
  function kv(way, f) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('kv', way), q = f(t.objectStore('kv')); t.oncomplete = function () { ok(q && q.result); }; t.onerror = t.onabort = function () { no(t.error); }; }); }); }
  var get = function (k) { return kv('readonly', function (s) { return s.get(k); }); }, set = function (k, v) { return kv('readwrite', function (s) { return s.put(v, k); }); }, del = function (k) { return kv('readwrite', function (s) { return s.delete(k); }); };

  /* ---------- GitHub ---------- */
  function escape(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  function ask(c, url, accept, more) {
    var h = Object.assign({ Accept: accept }, more || {}); if (c.token) h.Authorization = 'Bearer ' + c.token;
    return fetch(url, { headers: h, cache: 'no-store' }).catch(function () { throw wrong(0); }).then(function (r) { if (r.ok || r.status === 304) return r; throw wrong(r.status); });
  }
  function remote(c, path, etag) {
    if (!c.token) return fetch(RAW + '/' + c.repo + '/' + escape(c.ref) + '/' + escape(path), { cache: 'no-cache' }).catch(function () { throw wrong(0); }).then(function (r) { if (r.ok) return r; throw wrong(r.status); });
    return ask(c, API + '/repos/' + c.repo + '/contents/' + escape(path) + '?ref=' + encodeURIComponent(c.ref), 'application/vnd.github.raw+json', etag ? { 'If-None-Match': etag } : null);
  }
  /* ---------- addresses and codes ---------- */
  function address(s) {
    s = String(s || '').trim().replace(/\/$/, ''); if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(s)) s = 'https://' + s;   // an address without its beginning: no owner has a dot in the name
    if (/^https?:\/\//.test(s) && !/^https?:\/\/(www\.)?github\.com(\/|$)/.test(s)) return check({ site: s });
    if (/^https?:\/\//.test(s)) { var u = new URL(s); if (!/^(www\.)?github\.com$/.test(u.hostname)) throw wrong(400); s = decodeURIComponent(u.pathname).replace(/^\/|\/$/g, ''); }
    var p = s.split('/'), c = { repo: p[0] + '/' + String(p[1] || '').replace(/\.git$/, ''), ref: '', path: '', token: '' };
    if (p[2] === 'tree' || p[2] === 'blob') { c.ref = p[3] || ''; c.path = p.slice(4).join('/'); }
    return check(c);
  }
  var LENDS = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}\/[^\\]+$/;
  function check(c) {
    if (c.site) { var u; try { u = new URL(c.site); } catch (e) { throw wrong(400); } if (u.protocol !== 'https:' || u.username || u.hostname.indexOf('.') < 0) throw wrong(400); return { site: u.href, repo: '', ref: '', path: '', token: '' }; }
    if (!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(c.repo) || /\/\.{1,2}$/.test(c.repo) || !/^[A-Za-z0-9._/-]{0,200}$/.test(c.ref || '') || /(^|\/)\.\.(\/|$)/.test(c.path || '')) throw wrong(400);
    return { repo: c.repo, ref: c.ref || '', path: c.path || '', token: c.token || '' };
  }
  function decode(s) {
    try { var b = atob(s.trim().slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/')); return check(JSON.parse(new TextDecoder().decode(Uint8Array.from(b, function (x) { return x.charCodeAt(0); })))); } catch (e) { throw wrong(400); }
  }
  function encode(c) { return PREFIX + btoa(String.fromCharCode.apply(null, new TextEncoder().encode(JSON.stringify(c.site ? { site: c.site } : { repo: c.repo, ref: c.ref, path: c.path, token: c.token })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

  /* ---------- the apps ---------- */
  function kind(path) { return KIND[path.replace(/^.*\./, '').toLowerCase()] || 'application/octet-stream'; }
  /** What the reader (view.html) shows: Markdown, and code with its colors */
  function reads(path) { return /\.(md|markdown|txt|log|css|scss|less|js|mjs|cjs|jsx|ts|tsx|json|jsonc|geojson|webmanifest|xml|xsd|xsl|py|java|kt|kts|go|rs|rb|php|pl|r|lua|swift|c|h|cc|cpp|hpp|cs|vb|m|sql|sh|bash|zsh|ps1|bat|cmd|yml|yaml|toml|ini|cfg|conf|properties|diff|patch|graphql|csv|tsv|tex|gradle|vue|ino|epub|mobi|azw|azw3|prc|fb2|fbz|fb2\.zip|cbz|htmlz|docx|pdf)$/i.test(path) || /(^|\/)(Makefile|Dockerfile|LICENSE|\.gitignore|\.editorconfig)$/.test(path); }
  function page(path) { return /\.(html?|md|markdown)$/i.test(path) ? 1 : 0; }
  function key(path) { return 'https://kept.invalid/' + escape(path); }
  function apps() { return get('apps').then(function (l) { return l || []; }); }
  function name(c) { return root.crypto.subtle.digest('SHA-256', new TextEncoder().encode([c.repo.toLowerCase(), c.ref, c.path].concat(c.site || []).join('\n'))).then(function (b) { return Array.from(new Uint8Array(b).slice(0, 5), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
  /** What the repository has published: the branch and folder of GitHub Pages; without permission to ask for that, the usual places */
  function published(c) {
    return ask(c, API + '/repos/' + c.repo + '/pages', 'application/vnd.github+json').then(function (r) { return r.json(); }, function (e) { if (e.code === 0) throw e; return {}; }).then(function (p) {
      return ask(c, API + '/repos/' + c.repo, 'application/vnd.github+json').then(function (r) { return r.json(); }).then(function (r) {
        var places = (p.source && p.build_type !== 'workflow' ? [[p.source.branch, p.source.path.replace(/^\/|\/$/g, '')]] : []).concat([['gh-pages', ''], [r.default_branch, 'docs'], [r.default_branch, 'dist'], [r.default_branch, 'public'], [r.default_branch, '']]);
        return places.reduce(function (q, w) { return q.catch(function (e) { if (e.code !== 404) throw e; var x = { repo: c.repo, ref: w[0], token: c.token }; return remote(x, (w[1] ? w[1] + '/' : '') + 'index.html').then(function () { c.ref = w[0]; c.path = w[1]; }); }); }, Promise.reject(wrong(404))).catch(function (e) {
          if (e.code === 404 && !r.private && r.has_pages) { var o = c.repo.split('/'); c.site = p.html_url || 'https://' + o[0].toLowerCase() + '.github.io/' + (o[1].toLowerCase() === o[0].toLowerCase() + '.github.io' ? '' : o[1] + '/'); c.repo = c.ref = c.path = ''; return; }   // a workflow publishes it: it is in no branch, but everybody can see it
          throw e.code === 404 ? wrong(410) : e;
        });
      });
    });
  }
  /** Without a title of its own an app is called like its repository, and a part of one by its own name */
  function called(c) {
    var repo = c.repo.split('/')[1], p = c.path.replace(/^\/|\/$/g, ''), last = p.replace(/\/(README|index)\.[^/]*$/i, '').replace(/^.*\//, '').replace(/\.[^.]*$/, '');
    return (!p ? repo : /^(README|index|docs)$/.test(last) ? repo + ' · ' + p : last).replace(/-/g, ' ');
  }
  /** A page chosen by itself has the name and the picture it says it has, not those of the folder it is in */
  function itself(c, text) {
    var t = /<title[^>]*>([^<]{1,80})<\/title>/i.exec(text), l = /<link\b[^>]*\brel=["']?(?:shortcut )?icon["']?[^>]*>/i.exec(text), h = l && /\bhref=["']?([^"'\s>]+)/i.exec(l[0]);
    if (t && t[1].trim()) c.title = c.short = t[1].trim().replace(/\s+/g, ' ').replace(/&amp;/g, '&');
    if (h && !/^(data:|[a-z]+:|\/\/)/i.test(h[1])) { var u = decodeURIComponent(new URL(h[1].replace(/^\//, ''), 'https://x.invalid/' + (h[1][0] === '/' ? '' : c.entry)).pathname.slice(1)); if (/\.(svg|png|ico|jpe?g|webp|gif)$/i.test(u)) c.icon = u; }
  }
  /** A website that is already published: it is shown as it is, from its own address */
  function website(c, named) {
    c.title = c.short = named || new URL(c.site).pathname.replace(/^\/|\/$/g, '').replace(/^.*\//, '').replace(/-/g, ' ') || new URL(c.site).hostname; c.icon = ''; c.color = '#14171c'; c.dir = c.packs = c.entry = '';
    return fetch(c.site, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw wrong(r.status); return r.text(); }).then(function (t) {   // not every site lets itself be read; then its address is enough
      var n = /<title[^>]*>([^<]{1,80})<\/title>/i.exec(t), l = /<link\b[^>]*\brel=["']?(?:shortcut )?icon["']?[^>]*>/i.exec(t), h = l && /\bhref=(?:"([^"]+)"|'([^']+)')/i.exec(l[0]); if (n && !named) c.title = c.short = n[1].trim(); if (h) { h = h[1] || h[2]; c.icon = /^data:image\//.test(h) ? h.length < 8000 ? h : '' : new URL(h, c.site).href; }
    }, function (e) { if (e.code) throw e; }).then(function () { return c; });
  }
  /** Where GitHub Pages shows the same thing, for browsers that cannot be given the files of a repository */
  function twin(c) {
    var o = c.repo.split('/'), base = 'https://' + o[0].toLowerCase() + '.github.io/' + (o[1].toLowerCase() === o[0].toLowerCase() + '.github.io' ? '' : o[1] + '/'), p = c.path.replace(/^\/|\/$/g, '');
    var places = /\.(md|markdown)$/i.test(p) ? [] : [p, p.replace(/^(docs|dist|public)(\/|$)/, '')].filter(function (x, i, l) { return l.indexOf(x) === i; });
    return places.reduce(function (q, x) { return q.catch(function (e) { if (e.code === 0) throw e; var u = base + escape(x) + (x && !/\.[A-Za-z0-9]+$/.test(x) ? '/' : ''); return fetch(u, { credentials: 'omit' }).catch(function () { throw wrong(0); }).then(function (r) { if (!r.ok) throw wrong(501); return u; }); }); }, Promise.reject(wrong(501)));
  }
  /** What everybody can see needs no key: one that is wrong or has expired is left out. What is not found without a key may be
      private: then the accounts of this device are tried, first the one of its owner */
  function open(what) {
    return begin(what).catch(function (e) { if (e.code !== 404 || what.token || what.account) throw e; return signed(what, e); }).catch(function (e) { if (e.code !== 401 || !what.token || what.code) throw e; return begin(Object.assign({}, what, { token: '' })).catch(function () { throw e; }); });
  }
  function signed(what, e) {
    var word = String(what.code || '').trim(), c = /^app1\./.test(word) ? decode(word) : address(what.address || word), owner = c.repo.split('/')[0].toLowerCase(); if (c.token || c.site) throw e;
    return accounts().then(function (l) {
      return l.map(function (a) { return a.login; }).sort(function (a, b) { return (b.toLowerCase() === owner) - (a.toLowerCase() === owner); }).reduce(function (p, login) { return p.catch(function () { return begin(Object.assign({}, what, { account: login })); }); }, Promise.reject(e));
    }).catch(function () { throw e; });
  }
  function begin(what) {
    var c; return Promise.resolve().then(function () {
      var word = String(what.code || '').trim();
      c = /^app1\./.test(word) ? decode(word) : address(what.address || word);
      if (what.token) c.token = String(what.token).trim();
      if (c.site) { if (what.lends && what.account) { if (!LENDS.test(what.lends) || /(^|\/)\.\.?(\/|$)/.test(what.lends)) throw wrong(400); c.lends = what.lends; c.account = what.account; } return null; }
      return !c.token && what.account ? accounts().then(function (l) { l.forEach(function (a) { if (a.login === what.account) { c.token = a.token; c.account = a.login; } }); }) : null;
    }).then(function () {
      if (c.site) return null;
      if (what.deploy) return published(c);
      return c.ref && !c.account ? null : ask(c, API + '/repos/' + c.repo, 'application/vnd.github+json').then(function (r) { return r.json(); }).then(function (r) { c.ref = c.ref || r.default_branch; c.private = r.private; });
    }).then(function () {
      if (c.site) return website(c, what.title);
      var dir = c.path.replace(/^\/|\/$/g, ''), entry = '';
      if (/\.[A-Za-z0-9]+$/.test(dir)) { entry = dir.replace(/^.*\//, ''); dir = dir.replace(/\/?[^/]*$/, ''); }
      var at = function (n) { return dir ? dir + '/' + n : n; };
      return remote(c, at('app.json')).then(function (r) { return r.json(); }, function (e) { if (e.code === 404) return {}; throw e; }).then(function (m) {
        c.dir = dir; c.title = m.title || called(c); c.short = m.short || c.title; c.icon = m.icon ? at(m.icon) : ''; c.color = m.color || '#14171c'; c.packs = m.packs ? at(m.packs) : ''; c.program = !!m.backend;
        var names = entry || m.entry ? [entry || m.entry] : ['index.html', 'README.md'];
        return names.reduce(function (p, n) { return p.catch(function (e) { if (e.code !== 404 && e.code !== -1) throw e; return remote(c, at(n)).then(function (r) { c.entry = at(n); return entry && entry !== m.entry && /\.html?$/i.test(n) ? r.text().then(function (t) { itself(c, t); }) : null; }); }); }, Promise.reject(wrong(-1)));
      });
    }).then(function () { if (what.title) c.title = c.short = String(what.title).slice(0, 80); return name(c); }).then(function (id) { c.id = id; delete live[id]; return apps(); }).then(function (l) {
      var i = l.findIndex(function (x) { return x.id === c.id; }); if (i < 0) l.push(c); else l[i] = c; return set('apps', l);
    }).then(function () { if (root.navigator.storage && root.navigator.storage.persist) root.navigator.storage.persist().catch(function () { /* the browser decides */ }); return c; });
  }
  /* ---------- accounts: whose repositories the person looks at ---------- */
  /** What github.com does not let a page read: the steps of signing in. The extension does it (host.js puts it here), or the relay */
  var way = { ask: function (path, fields) {
    if (!GITHUB.relay) return Promise.reject(wrong(0));
    return fetch(GITHUB.relay + '/login/' + path, { method: 'POST', credentials: 'omit', headers: { Accept: 'application/json' }, body: new URLSearchParams(fields) }).catch(function () { throw wrong(0); }).then(function (r) { return r.json(); });
  } };
  function kept() { return get('accounts').then(function (l) { return l || []; }); }
  function due(a) { return a.refresh && a.until - Date.now() < 36e5; }
  /** The keys of the GitHub App last eight hours and are renewed with another, good for one use: the pages and the worker take turns */
  function accounts() {
    return kept().then(function (l) {
      if (!l.some(due) || !root.navigator.locks) return l;
      return root.navigator.locks.request('accounts', function () {
        return kept().then(function (l) {
          return l.reduce(function (p, a) { return p.then(function () {
            return !due(a) ? null : way.ask('oauth/access_token', { client_id: a.client, grant_type: 'refresh_token', refresh_token: a.refresh }).then(function (d) { if (d.access_token) take(a, d); else if (d.error === 'bad_refresh_token') delete a.refresh; });
          }).catch(function () { /* no way to ask now: the one there is goes on until it ends */ }); }, Promise.resolve()).then(function () { return set('accounts', l); }).then(function () { return l; });
        });
      });
    });
  }
  function take(a, d) { a.token = d.access_token; a.client = a.client || GITHUB.client; if (d.refresh_token) { a.refresh = d.refresh_token; a.until = Date.now() + d.expires_in * 1000; } return a; }
  function sign(token) { var c = token.access_token ? take({}, token) : { token: String(token).trim() }; return ask(c, API + '/user', 'application/vnd.github+json').then(function (r) { return r.json(); }).then(function (u) { return accounts().then(function (l) { l = l.filter(function (a) { return a.login !== u.login; }); l.push(Object.assign(c, { login: u.login })); return set('accounts', l); }); }); }
  function signOut(login) { return accounts().then(function (l) { return set('accounts', l.filter(function (a) { return a.login !== login; })); }); }
  function as(login, url) { return accounts().then(function (l) { return ask(l.filter(function (a) { return a.login === login; })[0] || {}, API + url, 'application/vnd.github+json'); }).then(function (r) { return r.json(); }); }
  /** What a website may read of an account: only the folder it was lent. frame.html asks for it, and the key stays here */
  function lend(c, path, list) {
    var p = c.lends.split('/'), repo = p[0] + '/' + p[1]; if (/(^|\/)\.\.?(\/|$)|^\/|\\/.test(path)) return Promise.reject(wrong(400));
    return accounts().then(function (l) {
      var a = l.filter(function (x) { return x.login === c.account; })[0]; if (!a) throw wrong(401);
      return ask(a, API + '/repos/' + repo + '/contents/' + escape(p.slice(2).concat(path || []).join('/')), list ? 'application/vnd.github+json' : 'application/vnd.github.raw+json');
    }).then(function (r) { return !list ? r : r.json().then(function (d) { return new Response(JSON.stringify({ repo: repo, files: d.map(function (e) { return { path: e.name, dir: e.type === 'dir', size: e.size }; }) })); }); });
  }
  /** What a person let the GitHub App read is said by its installations */
  function granted(login) {
    return as(login, '/user/installations?per_page=100').then(function (d) {
      return Promise.all(d.installations.map(function (i) { return (function next(n, all) { return as(login, '/user/installations/' + i.id + '/repositories?per_page=100&page=' + n).then(function (r) { all = all.concat(r.repositories); return r.repositories.length === 100 && n < 10 ? next(n + 1, all) : all; }); })(1, []); }));
    }).then(function (l) { return [].concat.apply([], l).sort(function (a, b) { return String(b.pushed_at).localeCompare(String(a.pushed_at)); }); });
  }
  function repos(q) {
    if (!q.all) return kept().then(function (l) { return l.some(function (a) { return a.login === q.account && a.client; }) ? granted(q.account) : listed(q); });
    return listed(q);
  }
  function listed(q) {
    if (q.all) return (/^[\w-]+\/[\w.-]+$/.test(q.q) ? as(q.account, '/repos/' + q.q).then(function (r) { return [r]; }) : Promise.reject()).catch(function () { return as(q.account, '/search/repositories?per_page=50&q=' + encodeURIComponent(q.q.replace('/', ' ') + ' in:name')).then(function (d) { return d.items; }); });
    var all = []; return (function next(n) { return as(q.account, '/user/repos?per_page=100&sort=pushed&page=' + n).then(function (l) { all = all.concat(l); return l.length === 100 && n < 10 ? next(n + 1) : all; }); })(1);
  }
  function look(q) {
    return as(q.account, '/repos/' + q.repo).then(function (r) { return as(q.account, '/repos/' + r.full_name + '/git/trees/' + encodeURIComponent(r.default_branch) + '?recursive=1').catch(function (e) { if (e.code === 409) return { tree: [] }; throw e; }).then(function (t) { return { repo: r, short: t.truncated, files: t.tree.filter(function (e) { return e.type === 'blob' && (/\.(html?|png|jpe?g|gif|webp|svg)$/i.test(e.path) || reads(e.path)); }).map(function (e) { return e.path; }).sort(function (a, b) { return page(b) - page(a); }).slice(0, 5000) }; }); });
  }
  var live = {};
  /** An app opened with an account that renews its key goes on with the newest one */
  function renewed(c, l) {
    if (!c || !c.account || !/^ghu_/.test(c.token)) return Promise.resolve(c);
    return accounts().then(function (k) { var a = k.filter(function (x) { return x.login === c.account; })[0]; if (!a || a.token === c.token) return c; c.token = a.token; return set('apps', l).then(function () { return c; }); });
  }
  function app(id) { return apps().then(function (l) { return renewed(l.filter(function (x) { return x.id === id; })[0], l); }).then(function (c) { if (!c) return null; if (!live[id] || live[id].conn.token !== c.token) live[id] = App(c); return live[id]; }); }

  function App(c) {
  var packs = null, seen = { at: 0, sha: '' }, FILES = 'files-' + c.id, PACKS = 'packs-' + c.id, WANT = 'want-' + c.id;
  function forget() { delete live[c.id]; return Promise.all([caches.delete(FILES), caches.delete(PACKS), del(WANT), apps().then(function (l) { return set('apps', l.filter(function (x) { return x.id !== c.id; })); })]); }
  /** The commit the branch is at, asked again every two minutes; without a network the last one known */
  function current() {
    if (Date.now() - seen.at < FRESH) return Promise.resolve(seen.sha);
    return ask(c, API + '/repos/' + c.repo + '/commits/' + encodeURIComponent(c.ref), 'application/vnd.github.sha').then(function (r) { return r.text(); }).then(function (t) { seen = { at: Date.now(), sha: t.trim() }; return seen.sha; }, function (e) { seen = { at: Date.now(), sha: e.code === 0 ? '' : '?' + Date.now() }; return seen.sha; });   // without a key GitHub answers 60 times an hour: then every file is asked for by itself, never taken for the last one
  }

  /* ---------- files ---------- */
  /** A file by itself: the kept one while the branch has not moved, and also when there is no network */
  function single(c, path) {
    return caches.open(FILES).then(function (cache) {
      return cache.match(key(path)).then(function (had) {
        return current().then(function (sha) {
          if (had && (!sha || had.headers.get('X-Commit') === sha)) return had;
          return remote(c, path, had && had.headers.get('X-Etag')).then(function (r) {
            return (r.status === 304 ? had.blob() : r.blob()).then(function (b) {
              var h = { 'Content-Type': kind(path), 'X-Commit': sha, 'X-Etag': r.headers.get('ETag') || (had && had.headers.get('X-Etag')) || '' };
              return cache.put(key(path), new Response(b, { headers: h })).catch(function () { /* no room: it is shown all the same */ }).then(function () { return new Response(b, { headers: h }); });
            });
          }, function (e) { if (had && e.code !== 404) return had; throw e; });
        });
      });
    });
  }
  function unzip(blob) { return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob(); }
  function plain(r) { return r.blob().then(function (b) { return b.slice(0, 2).arrayBuffer().then(function (a) { a = new Uint8Array(a); return a[0] === 31 && a[1] === 139 ? unzip(b) : b; }); }); }
  function index(c) {
    if (!c.packs) return Promise.resolve(null);
    if (packs && Date.now() - packs.at < FRESH) return Promise.resolve(packs.x);
    return single(c, c.packs).then(plain).then(function (b) { return b.text(); }).then(function (t) { packs = { at: Date.now(), x: JSON.parse(t) }; return packs.x; });
  }
  var coming = {};
  function piece(c, x, n) {
    var p = x.pieces[n], name = p[0]; if (!/^[A-Za-z0-9_-]{8,80}$/.test(name)) throw wrong(500);
    return caches.open(PACKS).then(function (cache) {
      return cache.match(key(name)).then(function (had) {
        if (had) return had.blob();
        return coming[name] = coming[name] || remote(c, c.packs.replace(/[^/]*$/, '') + name + '.gz').then(plain).then(function (b) {
          if (b.size !== p[2]) throw wrong(0, 'a pack arrived damaged');
          return cache.put(key(name), new Response(b)).catch(function (e) { b.lost = e; /* no room: it is shown all the same */ }).then(function () { return b; });
        }).finally(function () { delete coming[name]; });
      });
    });
  }
  function file(path) {
    return Promise.resolve().then(function () {
      return index(c).then(function (x) {
        var inner = c.dir && path.indexOf(c.dir + '/') === 0 ? path.slice(c.dir.length + 1) : path, i = inner.lastIndexOf('/'), e = x && (x.files[i < 0 ? '' : inner.slice(0, i)] || {})[inner.slice(i + 1)];
        if (!e) return single(c, path);
        return piece(c, x, e[0]).then(function (b) { return new Response(b.slice(e[1], e[1] + e[2]), { headers: { 'Content-Type': kind(path) } }); });
      });
    });
  }

  /* ---------- without a network ---------- */
  function usual(x) {
    var l = (root.navigator.language || 'en').slice(0, 2), some = x.groups.some(function (g) { return g.for && g.for.indexOf(l) >= 0; }); if (!some) l = 'en';
    return x.groups.filter(function (g) { return g.for && (g.for.indexOf('*') >= 0 || g.for.indexOf(l) >= 0); }).map(function (g) { return g.id; });
  }
  function tree(c) {
    return ask(c, API + '/repos/' + c.repo + '/git/trees/' + encodeURIComponent(c.ref) + '?recursive=1', 'application/vnd.github+json').then(function (r) { return r.json(); }).then(function (t) {
      var l = t.tree.filter(function (e) { return e.type === 'blob' && (!c.dir || e.path.indexOf(c.dir + '/') === 0); }), n = l.reduce(function (a, e) { return a + (e.size || 0); }, 0);
      return t.truncated || l.length > MOST || n > BYTES ? null : { files: l.map(function (e) { return e.path; }), size: n };
    });
  }
  /** -> {groups: [{id, title, size, pieces, have, want}], whole: true when all that is wanted is here} */
  function groups() {
    if (c.site) return Promise.resolve({ groups: [], whole: true });
    return Promise.resolve().then(function () {
      return index(c).then(function (x) {
        if (!x) return get(WANT).then(function (w) { return { groups: [], whole: w === 'done' }; });
        return Promise.all([get(WANT), caches.open(PACKS).then(function (k) { return k.keys(); })]).then(function (d) {
          var want = Array.isArray(d[0]) ? d[0] : usual(x), here = {}; d[1].forEach(function (r) { here[decodeURIComponent(r.url.replace(/^.*\//, ''))] = true; });
          var g = x.groups.map(function (e) { var have = e.pieces.filter(function (n) { return here[x.pieces[n][0]]; }).length; return { id: e.id, title: e.title, size: e.size, pieces: e.pieces.length, have: have, want: want.indexOf(e.id) >= 0 }; });
          return { groups: g, whole: g.every(function (e) { return !e.want || e.have === e.pieces; }) };
        });
      });
    });
  }
  var running = null;
  /** Brings what is wanted; tick(done, all) in bytes or files. ids: a new choice, else the one before or the usual one */
  function keep(ids, tick, stop) {
    if (running && !ids) return running;
    var job = Promise.resolve().then(function () {
      return (ids ? set(WANT, ids) : Promise.resolve()).then(function () { return index(c); }).then(function (x) {
        if (!x) return tree(c).then(function (t) {
          if (!t) return null;
          var n = 0; return each(t.files, 4, function (p) { return single(c, p).catch(function (e) { if (e.code === 0) throw e; }).then(function () { if (tick) tick(++n, t.files.length); }); }, stop).then(function () { return set(WANT, 'done'); });
        });
        return groups().then(function (g) {
          var todo = [], all = 0, done = 0; g.groups.forEach(function (e, i) { if (e.want) x.groups[i].pieces.forEach(function (n) { if (todo.indexOf(n) < 0) { todo.push(n); all += x.pieces[n][1]; } }); });
          return caches.open(PACKS).then(function (cache) {
            return each(todo, 3, function (n) { return cache.match(key(x.pieces[n][0])).then(function (h) { return h ? null : piece(c, x, n).then(function (b) { if (b.lost) throw b.lost; }); }).then(function () { done += x.pieces[n][1]; if (tick) tick(done, all); }); }, stop);
          });
        });
      });
    });
    running = job.finally(function () { running = null; }); return running;
  }
  function each(list, many, f, stop) {
    var i = 0; function next() { return i < list.length && !(stop && stop()) ? f(list[i++]).then(next) : null; }
    var all = []; for (var n = 0; n < many; n++) all.push(Promise.resolve().then(next)); return Promise.all(all);
  }
  /** Removes the packs no wanted group needs */
  function drop() {
    return index(c).then(function (x) {
      if (!x) return null;
      return groups().then(function (g) { var need = {}; g.groups.forEach(function (e, i) { if (e.want) x.groups[i].pieces.forEach(function (n) { need[x.pieces[n][0]] = true; }); }); return caches.open(PACKS).then(function (k) { return k.keys().then(function (l) { return Promise.all(l.map(function (r) { return need[decodeURIComponent(r.url.replace(/^.*\//, ''))] ? null : k.delete(r); })); }); }); });
    });
  }
  /** One more pack, from the service worker, while the app is in use */
  function step() { var n = 0; return running || keep(null, function () { n++; }, function () { return n >= 2; }); }
  return { conn: c, file: file, groups: groups, keep: keep, drop: drop, step: step, forget: forget };
  }
  root.Core = { reads: reads, github: GITHUB, way: way, memo: function (k, v) { return v === undefined ? get(k) : set(k, v); }, accounts: accounts, sign: sign, signOut: signOut, lend: lend, repos: repos, tree: look, open: open, twin: twin, apps: apps, app: app, encode: encode, decode: decode, address: address, kind: kind, wrong: wrong };
})(self);
