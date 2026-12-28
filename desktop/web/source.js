/* Where the files come from. Two ways with the same functions:
     GitHub itself, from the browser alone (this page may even be a file on the disk), with the token of the person if there is one;
     the local program that opened this page (/__app/), which keeps the token and the content to itself. */
(function (root) {
  'use strict';
  var API = 'https://api.github.com', RAW = 'https://raw.githubusercontent.com', trees = {}, blobs = new Map();
  var TYPES = { html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', bmp: 'image/bmp', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogv: 'video/ogg', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', aac: 'audio/aac', m4a: 'audio/mp4', flac: 'audio/flac', pdf: 'application/pdf', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', wasm: 'application/wasm', xml: 'application/xml', txt: 'text/plain', md: 'text/markdown' };
  function ext(p) { var m = /\.([a-z0-9]+)$/i.exec(p); return m ? m[1].toLowerCase() : ''; }
  function escaped(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  function read(store, k) { try { return root[store].getItem(k) || ''; } catch (e) { return ''; } }
  function fail(r) { var e = new Error('GitHub ' + r.status); e.code = r.status; e.limit = r.status === 429 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0'); throw e; }
  function get(url, accept) {
    var t = S.token(), h = { Accept: accept };
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(url, { headers: h }).then(function (r) { return r.ok ? r : fail(r); });
  }
  var local = null;
  var S = root.Source = {
    app: null,
    types: TYPES, ext: ext, type: function (p) { return TYPES[ext(p)] || ''; },
    token: function () { return read('sessionStorage', 'gb-token') || read('localStorage', 'gb-token'); },
    setToken: function (t, remember) {
      try { sessionStorage.removeItem('gb-token'); localStorage.removeItem('gb-token'); if (t) (remember ? localStorage : sessionStorage).setItem('gb-token', t); } catch (e) { /* private window */ }
      trees = {}; blobs.clear();
    },
    remembered: function () { return !!read('localStorage', 'gb-token'); },
    /** Asks the program behind this page, if there is one, what app it is. */
    start: function () {
      if (!/\/__app\/web\//.test(location.pathname)) {
        // An app of its own on a web server: app.config.json next to this page says what to open.
        if (location.protocol === 'file:') return Promise.resolve(null);
        return fetch('app.config.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (a) { if (a && a.files) { a.files.dir = true; local = 'pack'; } return (S.app = a); });
      }
      return fetch('/__app/api/app').then(function (r) { if (!r.ok) { var e = new Error(String(r.status)); e.code = r.status; throw e; } return r.json(); }).then(function (a) { local = 'program'; return (S.app = a); });
    },
    local: function () { return local; },
    /** -> {entries: [{path, dir, size}], short, ref} */
    tree: function (repo, ref) {
      var k = repo + '@' + ref;
      if (trees[k]) return trees[k];
      var p;
      if (local === 'pack' && !repo) {
        var seen = {}, list = [];
        S.app.files.forEach(function (f) { var d = f.split('/'); for (var i = 1; i < d.length; i++) { var n = d.slice(0, i).join('/'); if (!seen[n]) { seen[n] = 1; list.push({ path: n, dir: true }); } } list.push({ path: f }); });
        p = Promise.resolve({ entries: list, ref: '' });
      } else if (local === 'program') {
        p = fetch('/__app/api/tree?' + new URLSearchParams(repo ? { repo: repo, ref: ref } : {})).then(function (r) { return r.ok ? r.json() : fail(r); }).then(function (d) { d.ref = ref; return d; });
      } else {
        p = (ref ? Promise.resolve(ref) : get(API + '/repos/' + escaped(repo), 'application/vnd.github+json').then(function (r) { return r.json(); }).then(function (d) { return d.default_branch; })).then(function (branch) {
          return get(API + '/repos/' + escaped(repo) + '/git/trees/' + encodeURIComponent(branch) + '?recursive=1', 'application/vnd.github+json').then(function (r) { return r.json(); }).then(function (d) {
            return { ref: branch, short: d.truncated, entries: d.tree.filter(function (e) { return e.type !== 'commit'; }).map(function (e) { return { path: e.path, dir: e.type === 'tree', size: e.size || 0 }; }) };
          });
        });
      }
      p.catch(function () { delete trees[k]; });
      return (trees[k] = p);
    },
    /** A file as a Blob with the type its name says. */
    file: function (repo, ref, path) {
      var k = repo + '@' + ref + ':' + path, had = blobs.get(k), p;
      if (had) return had;
      if (local === 'pack' && !repo) p = fetch('app/' + escaped(path)).then(function (r) { return r.ok ? r : fail(r); });
      else if (local === 'program') p = fetch('/__app/api/raw?' + new URLSearchParams(repo ? { repo: repo, ref: ref, path: path } : { path: path })).then(function (r) { return r.ok ? r : fail(r); });
      // Public files come from the plain server, which has no limit per hour; it refuses a page that sends a token.
      else if (!S.token()) p = fetch(RAW + '/' + escaped(repo) + '/' + escaped(ref) + '/' + escaped(path)).then(function (r) { return r.ok ? r : fail(r); });
      else p = get(API + '/repos/' + escaped(repo) + '/contents/' + escaped(path) + '?ref=' + encodeURIComponent(ref), 'application/vnd.github.raw+json');
      p = p.then(function (r) { return r.arrayBuffer(); }).then(function (b) { return new Blob([b], { type: S.type(path) || 'application/octet-stream' }); });
      p.catch(function () { blobs.delete(k); });
      blobs.set(k, p);
      if (blobs.size > 300) blobs.delete(blobs.keys().next().value);
      return p;
    },
    data: function (blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(blob); }); },
    /** owner/repo, owner/repo@ref, or any address of github.com, raw.githubusercontent.com or *.github.io -> {repo, ref, path} */
    parse: function (text) {
      var m;
      text = text.trim().replace(/^git@github\.com:/, 'https://github.com/').replace(/^(www\.)?github\.com\//, 'https://github.com/');
      if ((m = /^https?:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)\/(.*)$/.exec(text))) return { repo: m[1], ref: m[2], path: decodeURIComponent(m[3].split(/[?#]/)[0]) };
      if ((m = /^https?:\/\/(?:www\.)?github\.com\/([^/?#]+)\/([^/?#]+?)(?:\.git)?(?:\/(?:blob|tree|raw)\/([^/?#]+)\/?([^?#]*))?(?:[/?#].*)?$/.exec(text))) return { repo: m[1] + '/' + m[2], ref: m[3] ? decodeURIComponent(m[3]) : '', path: decodeURIComponent(m[4] || '').replace(/\/$/, '') };
      if ((m = /^https?:\/\/([^./]+)\.github\.io\/([^/?#]+)/.exec(text))) return { repo: m[1] + '/' + m[2], ref: '', path: '' };
      if ((m = /^([\w-]+\/[\w.-]+?)(?:@(\S+))?$/.exec(text))) return { repo: m[1], ref: m[2] || '', path: '' };
      return null;
    }
  };
})(window);
