/* The host of connect.js in the web app: everything is done here, in the browser, with core.js. In the app for Android,
   window.Phone (MainActivity.java) puts icons on the home screen and tells its version. */
(function () {
  'use strict';
  var HOME = new URL('./', location.href).href, phone = window.Phone, all = new URLSearchParams(location.search).has('all'), made = phone && phone.preset ? phone.preset() : '', apple = navigator.standalone !== undefined && !phone, worker = navigator.serviceWorker, serves = true;
  /** Some browsers, like Bluefy on an iPhone, have no service worker, or refuse it. Then nobody can answer for the files of a
      repository, and only what is published at an address of its own is opened */
  var ready = (worker ? worker.register('sw.js', { updateViaCache: 'none' }).then(function () { return worker.ready; }).then(function () {
    return worker.controller || new Promise(function (ok) { worker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 3000); });
  }) : Promise.reject()).catch(function () { serves = false; });
  function version(now) { return fetch('version.json' + (now && now !== 'all' ? '?new' : ''), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { return now === 'android' ? d.android : now === 'all' ? d : d.version; }).catch(function () { if (now && now !== 'all') throw Core.wrong(0); return ''; }); }
  function newer(a, b) { a = String(a).split('.'); b = String(b).split('.'); for (var i = 0; i < 3; i++) if ((+a[i] || 0) !== (+b[i] || 0)) return (+a[i] || 0) > (+b[i] || 0); return false; }
  var looked = Date.now(), began = version('all').then(function (d) { return d.version; });
  if (worker && worker.controller) worker.addEventListener('controllerchange', function () { Promise.all([began, version('all')]).then(function (v) { var h = document.getElementById('home'); if (v[1].version !== v[0] && h && !h.hidden) location.reload(); }); });   // it was renewed by itself
  if (worker) document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - looked > 36e5) { looked = Date.now(); worker.getRegistration().then(function (r) { return r && r.update(); }).catch(function () { /* without a network */ }); } });   // a page that stays open for days
  /** Brings the newest worker, and tells it to take all the pages of its version; then everything begins again with them */
  function renew() {
    return (serves ? worker.getRegistration() : Promise.resolve()).then(function (r) {
      if (!r) return null; return r.update().then(function () { var w = r.installing || r.waiting; return !w || w.state === 'activated' ? null : new Promise(function (ok, no) { w.addEventListener('statechange', function () { if (w.state === 'activated') ok(); if (w.state === 'redundant') no(Core.wrong(0)); }); }); }).then(function () {
        return new Promise(function (ok, no) { var c = new MessageChannel(); c.port1.onmessage = function (e) { if (e.data === 'taken') ok(); else no(Core.wrong(0)); }; r.active.postMessage('take', [c.port2]); });
      });
    }).then(function () { location.reload(); return new Promise(function () { /* until it does */ }); });
  }
  function path(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  function icon(c) { if (c.site) return c.icon; return c.icon ? HOME + 'app/' + c.id + '/' + path(c.icon) : ''; }
  function home(c) { return c.site && !serves && !c.lends ? c.site : c.site ? HOME + 'frame.html?app=' + c.id : Core.reads(c.entry) ? HOME + 'view.html?app=' + c.id + '&file=' + encodeURIComponent(c.entry) : HOME + 'app/' + c.id + '/' + path(c.entry); }
  function app(id) { return ready.then(function () { return Core.app(id); }).then(function (a) { if (!a) throw Core.wrong(404); return a; }); }
  /** Without a service worker: the published page of what was asked for */
  function outside(x) {
    return Promise.resolve().then(function () { var w = String(x.code || x.address || '').trim(), c = /^app1\./.test(w) ? Core.decode(w) : Core.address(w); return c.site ? x : Core.twin(c).then(function (site) { return { address: site, title: x.title }; }); }).then(Core.open);
  }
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
    open: function (x) { return ready.then(function () { x = made && !all && !/^app1\./.test(x.code || '') && !x.address ? { code: made, token: x.token || x.code } : x; return serves ? Core.open(x) : outside(x); }); },
    state: function (id) { return app(id).then(function (a) { var c = a.conn; return { title: c.title, home: home(c), ready: true, noProgram: c.program, repo: c.repo, ref: c.ref, path: c.path, private: c.private, site: !!c.site }; }); },
    code: function (id) { return app(id).then(function (a) { return { code: Core.encode(free(a.conn)) }; }); },
    forget: function (id) { return app(id).then(function (a) { return a.forget(); }); },
    offline: function (id) { return app(id).then(function (a) { return a.groups(); }); },
    keep: function (id, ids, tick) { return app(id).then(function (a) { return a.keep(ids, tick).then(function () { return ids ? a.drop() : null; }); }); },
    accounts: function (x) { return (x ? x.forget ? Core.signOut(x.forget) : Core.sign(x.token) : Promise.resolve()).then(Core.accounts).then(function (l) { return { accounts: l.map(function (a) { return { login: a.login, app: !!a.client }; }) }; }); },
    repos: function (q) { return Core.repos(q).then(function (l) { return { repos: l }; }); }, tree: Core.tree,
    prefs: function (p) { return (p ? Core.memo('ask', p.auto === false || !!p.nocheck) : Promise.resolve()).then(function () { return ready; }).then(function () { return version('all'); }).then(function (v) { return { version: v.version, date: v.date }; }); },
    browse: function (url) { window.open(url, '_blank', 'noopener'); return Promise.resolve(); },
    alone: function (id) { return app(id).then(function (a) { if (apple) return onHome(a.conn); if (!phone) return { hint: true }; return picture(a.conn).then(function (p) { phone.pin(id, a.conn.title, p); return {}; }); }); }
  };
  /** The browsers of a phone and how a page reaches them; the program for Android has its own window and needs none */
  window.AppConnection.browsers = (function () {
    var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), droid = /Android/.test(ua); if (phone || !(ios || droid)) return null;
    var now = /Bluefy/i.test(ua) || (ios && navigator.bluetooth) ? 'bluefy' : /FxiOS|Firefox/.test(ua) ? 'firefox' : /EdgiOS|EdgA/.test(ua) ? 'edge' : navigator.brave ? 'brave' : /SamsungBrowser/.test(ua) ? 'samsung' : /CriOS|Chrome/.test(ua) ? 'chrome' : 'safari';
    var APPLE = { bluefy: 'bluefy://open?url=*', safari: 'x-safari-', chrome: 'googlechromes://', firefox: 'firefox://open-url?url=*', edge: 'microsoft-edge-https://', brave: 'brave://open-url?url=*' }, PACKAGE = { chrome: 'com.android.chrome', firefox: 'org.mozilla.firefox', edge: 'com.microsoft.emmx', brave: 'com.brave.browser', samsung: 'com.sec.android.app.sbrowser' }, NAME = { bluefy: 'Bluefy', safari: 'Safari', chrome: 'Chrome', firefox: 'Firefox', edge: 'Edge', brave: 'Brave', samsung: 'Samsung Internet' };
    function kept(box, k, v) { try { return v === undefined ? box.getItem(k) : box.setItem(k, v); } catch (e) { return ''; } }
    function link(to, url) {
      if (droid) { var u = url.replace(/#.*/, ''); return 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=' + u.split(':')[0] + ';package=' + PACKAGE[to] + ';S.browser_fallback_url=' + encodeURIComponent(u) + ';end'; }   // the # belongs to the intent, and a key never goes before it
      var a = APPLE[to]; return a.slice(-1) === '*' ? a.slice(0, -1) + encodeURIComponent(url) : to === 'safari' ? a + url : a + url.replace(/^https?:\/\//, '');
    }
    return { here: now, auto: ios ? 'bluefy' : '', list: Object.keys(ios ? APPLE : PACKAGE).map(function (k) { return [k, NAME[k]]; }), link: link,
      been: function () { return !!kept(sessionStorage, 'jumped'); }, known: function () { return kept(localStorage, 'bluefy') === 'yes'; }, refused: function () { return kept(localStorage, 'bluefy') === 'no'; }, refuse: function () { kept(sessionStorage, 'jumped', '1'); if (kept(localStorage, 'bluefy') !== 'yes') kept(localStorage, 'bluefy', 'no'); },
      go: function (to, url) {   // the page is covered when the other one opens: that is how it is known that it is there
        kept(sessionStorage, 'jumped', '1'); var left = function () { if (!document.hidden) return; document.removeEventListener('visibilitychange', left); if (to === 'bluefy') kept(localStorage, 'bluefy', 'yes'); }; document.addEventListener('visibilitychange', left); setTimeout(function () { document.removeEventListener('visibilitychange', left); }, 20000);
        window.AppConnection.leave(link(to, url));
      } };
  })();
  /** The extension of the browser reads with the session that is open in github.com, so private repositories need no key. puente.js, its
      part in this page, leaves its version in <html data-ghv> and answers */
  window.AppConnection.extension = (function () {
    var ua = navigator.userAgent, mobile = /iPhone|iPad|iPod|Android|Mobile/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), n = 0, open = {}, KEY = 'extension-pending';
    var kind = phone ? '' : /Firefox\//.test(ua) ? 'firefox' : !mobile && /Chrome\//.test(ua) ? 'chrome' : '';
    function here() { return document.documentElement.dataset.ghv || ''; }
    document.addEventListener('ghv-answer', function (e) { var d; try { d = JSON.parse(e.detail); } catch (x) { return; } if (open[d.n]) { open[d.n](d.r || {}); delete open[d.n]; } });
    function ask(m) { return new Promise(function (ok, no) { m.n = ++n; open[m.n] = ok; setTimeout(function () { if (open[m.n]) { delete open[m.n]; no(Core.wrong(0)); } }, 30000); document.dispatchEvent(new CustomEvent('ghv-ask', { detail: JSON.stringify(m) })); }); }
    var before = Core.way.ask; Core.way.ask = function (path, fields) { return here() ? ask({ op: 'login', path: path, with: fields }).then(function (r) { if (r.error === 'network') throw Core.wrong(0); return r; }) : before(path, fields); };
    return { kind: kind, mobile: mobile, here: here, browser: /Edg\//.test(ua) ? 'edge' : navigator.brave ? 'brave' : 'chrome',
      open: function (url) { return ask({ op: 'open', url: url || '' }).then(function (r) { if (r.error) throw Core.wrong(400); return new Promise(function () { /* the tab goes there */ }); }); },
      about: function () { return fetch('../extension/version.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw Core.wrong(r.status); return r.json(); }); }, files: new URL('../extension/', HOME).href,
      /** What was to be opened, for when the extension is there: the page is loaded again by it */
      later: function (url) { try { if (url === undefined) { var d = JSON.parse(localStorage.getItem(KEY)); localStorage.removeItem(KEY); return d && Date.now() - d.at < 36e5 ? d.url : ''; } localStorage.setItem(KEY, JSON.stringify({ url: url, at: Date.now() })); } catch (e) { /* private window */ } return ''; } };
  })();
  /** Signing in with GitHub, as apps do: GitHub shows what is asked for and the person writes a short code there */
  window.AppConnection.github = !Core.github.client ? null : {
    can: function () { return !!(Core.github.relay || window.AppConnection.extension.here()); },
    choose: 'https://github.com/apps/' + Core.github.slug + '/installations/new',
    start: function () { return Core.way.ask('device/code', { client_id: Core.github.client, scope: 'offline_access' }).then(function (d) { if (!d.device_code) throw Core.wrong(-2, d.error_description || d.error); return d; }); },
    wait: function (d, going) {
      var pause = (d.interval || 5) * 1000, end = Date.now() + d.expires_in * 1000;
      return new Promise(function (ok) { setTimeout(ok, pause); }).then(function again() {
        if (!going()) throw Core.wrong(-3); if (Date.now() > end) throw Core.wrong(-2, 'expired_token');
        return Core.way.ask('oauth/access_token', { client_id: Core.github.client, device_code: d.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }).catch(function (e) { if (e.code === 0) return { error: 'authorization_pending' }; throw e; }).then(function (r) {
          if (!going()) throw Core.wrong(-3); if (r.access_token) return r;
          if (r.error === 'slow_down') pause = Math.max(pause + 5000, (r.interval || 0) * 1000); else if (r.error !== 'authorization_pending') throw Core.wrong(-2, r.error);
          return new Promise(function (ok) { setTimeout(ok, pause); }).then(again);
        });
      });
    }
  };
  window.AppConnection.leave = function (url) { location.href = url; };
  /** The pages of the app are renewed here. The Android program around them seldom changes, and is fetched from its page */
  window.AppConnection.update = function (go) {
    return Promise.all([version(true), version(false), version('android')]).then(function (v) {
      if (newer(v[0], v[1])) return go ? renew() : { news: { version: v[0] } };
      if (!phone || made || !newer(v[2], phone.version())) return { news: null };
      if (!go) return { news: { version: v[2], package: true } }; window.open('https://github.com/patchamama/GitHub-File-Renderer/releases/latest/download/apps-android.apk', '_blank'); return { news: null };
    });
  };
})();
