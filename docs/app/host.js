/* The host of connect.js in the web app: everything is done here, in the browser, with core.js. In the app for Android,
   window.Phone (MainActivity.java) puts icons on the home screen and tells its version. */
(function () {
  'use strict';
  var HOME = new URL('./', location.href).href, phone = window.Phone, all = new URLSearchParams(location.search).has('all'), made = phone && phone.preset ? phone.preset() : '', apple = navigator.standalone !== undefined && !phone, ready = navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function () {
    return navigator.serviceWorker.controller || new Promise(function (ok) { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 3000); });
  });
  function version(now) { return fetch('version.json' + (now && now !== 'all' ? '?new' : ''), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { return now === 'android' ? d.android : now === 'all' ? d : d.version; }).catch(function () { if (now && now !== 'all') throw Core.wrong(0); return ''; }); }
  function newer(a, b) { a = String(a).split('.'); b = String(b).split('.'); for (var i = 0; i < 3; i++) if ((+a[i] || 0) !== (+b[i] || 0)) return (+a[i] || 0) > (+b[i] || 0); return false; }
  var began = version('all').then(function (d) { return d.version; });
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', function () { Promise.all([began, version('all')]).then(function (v) { var h = document.getElementById('home'); if (v[1].version !== v[0] && h && !h.hidden) location.reload(); }); });   // it was renewed without asking, as was chosen
  /** Brings the newest worker, and tells it to take all the pages of its version; then everything begins again with them */
  function renew() {
    return navigator.serviceWorker.getRegistration().then(function (r) {
      if (!r) return null; return r.update().then(function () { var w = r.installing || r.waiting; return !w || w.state === 'activated' ? null : new Promise(function (ok, no) { w.addEventListener('statechange', function () { if (w.state === 'activated') ok(); if (w.state === 'redundant') no(Core.wrong(0)); }); }); }).then(function () {
        return new Promise(function (ok, no) { var c = new MessageChannel(); c.port1.onmessage = function (e) { if (e.data === 'taken') ok(); else no(Core.wrong(0)); }; r.active.postMessage('take', [c.port2]); });
      });
    }).then(function () { location.reload(); return new Promise(function () { /* until it does */ }); });
  }
  function path(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  function icon(c) { if (c.site) return c.icon; return c.icon ? HOME + 'app/' + c.id + '/' + path(c.icon) : ''; }
  function home(c) { return c.site ? HOME + 'frame.html?app=' + c.id : /\.(md|markdown)$/i.test(c.entry) ? HOME + 'view.html?app=' + c.id + '&file=' + encodeURIComponent(c.entry) : HOME + 'app/' + c.id + '/' + path(c.entry); }
  function app(id) { return ready.then(function () { return Core.app(id); }).then(function (a) { if (!a) throw Core.wrong(404); return a; }); }
  /** A key can be given away when it was made for that: not the one of an account */
  function free(c) { if ((c.account && c.private) || /^gh[a-z]_/.test(c.token)) throw Core.wrong(409); return c; }
  /** The picture of an app as PNG, for its icon on the home screen */
  function picture(c) {
    return new Promise(function (ok) { var im = new Image(), k = document.createElement('canvas'); k.width = k.height = 192; im.onload = function () { try { k.getContext('2d').drawImage(im, 0, 0, 192, 192); ok(k.toDataURL('image/png').split(',')[1]); } catch (e) { ok(''); } }; im.onerror = function () { ok(''); }; im.src = icon(c) || HOME + 'icon-192.png'; });
  }
  /** On an iPhone an icon of the home screen has a memory of its own, and begins at the address that was shown. The address takes
      the app along, after the #: that part is never sent to any server */
  function onHome(c) {
    var w = Core.encode(free(c)), m = document.querySelector('link[rel=manifest]'); if (m) m.remove(); document.title = c.title; history.replaceState(null, '', '?app=' + c.id + '#' + w);
    return picture(c).then(function (p) { var l = document.querySelector('link[rel=apple-touch-icon]'); if (p && l) l.href = 'data:image/png;base64,' + p; return { hint: true }; });
  }
  window.AppConnection = {
    host: false, web: true,
    apps: function () { return ready.then(Core.apps).then(function (l) { return { preset: !!made && !all, apps: l.map(function (c) { return { id: c.id, title: c.title, icon: icon(c), from: c.site || [c.repo, c.ref, c.path].join('|'), lends: !!c.lends }; }) }; }); },
    open: function (x) { return Core.open(made && !all && !/^app1\./.test(x.code || '') && !x.address ? { code: made, token: x.token || x.code } : x); },
    state: function (id) { return app(id).then(function (a) { var c = a.conn; return { title: c.title, home: home(c), ready: true, noProgram: c.program, repo: c.repo, ref: c.ref, path: c.path, private: c.private, site: !!c.site }; }); },
    code: function (id) { return app(id).then(function (a) { return { code: Core.encode(free(a.conn)) }; }); },
    forget: function (id) { return app(id).then(function (a) { return a.forget(); }); },
    offline: function (id) { return app(id).then(function (a) { return a.groups(); }); },
    keep: function (id, ids, tick) { return app(id).then(function (a) { return a.keep(ids, tick).then(function () { return ids ? a.drop() : null; }); }); },
    accounts: function (x) { return (x ? x.forget ? Core.signOut(x.forget) : Core.sign(x.token) : Promise.resolve()).then(Core.accounts).then(function (l) { return { accounts: l.map(function (a) { return { login: a.login }; }) }; }); },
    repos: function (q) { return Core.repos(q).then(function (l) { return { repos: l }; }); }, tree: Core.tree,
    prefs: function (p) { return (p ? Core.memo('auto', !!p.auto && !p.nocheck) : Promise.resolve()).then(function () { return ready; }).then(function () { return version('all'); }).then(function (v) { return { version: v.version, date: v.date }; }); },
    browse: function (url) { window.open(url, '_blank', 'noopener'); return Promise.resolve(); },
    alone: function (id) { return app(id).then(function (a) { if (apple) return onHome(a.conn); if (!phone) return { hint: true }; return picture(a.conn).then(function (p) { phone.pin(id, a.conn.title, p); return {}; }); }); }
  };
  /** The pages of the app are renewed here. The Android program around them seldom changes, and is fetched from its page */
  window.AppConnection.update = function (go) {
    return Promise.all([version(true), version(false), version('android')]).then(function (v) {
      if (newer(v[0], v[1])) return go ? renew() : { news: { version: v[0] } };
      if (!phone || made || !newer(v[2], phone.version())) return { news: null };
      if (!go) return { news: { version: v[2], package: true } }; window.open('https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-android.apk', '_blank'); return { news: null };
    });
  };
})();
