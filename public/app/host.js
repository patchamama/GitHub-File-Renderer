/* The host of connect.js in the web app: everything is done here, in the browser, with core.js. */
(function () {
  'use strict';
  var HOME = new URL('./', location.href).href, ready = navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function () {
    return navigator.serviceWorker.controller || new Promise(function (ok) { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 3000); });
  });
  function path(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  function home(c) { return /\.(md|markdown|txt)$/i.test(c.entry) ? HOME + 'view.html?app=' + c.id + '&file=' + path(c.entry) : HOME + 'app/' + c.id + '/' + path(c.entry); }
  function app(id) { return ready.then(function () { return Core.app(id); }).then(function (a) { if (!a) throw Core.wrong(404); return a; }); }
  window.AppConnection = {
    host: false, web: true,
    apps: function () { return ready.then(Core.apps).then(function (l) { return { apps: l.map(function (c) { return { id: c.id, title: c.title, icon: c.icon ? HOME + 'app/' + c.id + '/' + path(c.icon) : '' }; }) }; }); },
    open: function (x) { return Core.open(x); },
    state: function (id) { return app(id).then(function (a) { return { title: a.conn.title, home: home(a.conn), ready: true, noProgram: a.conn.program }; }); },
    code: function (id) { return app(id).then(function (a) { return { code: Core.encode(a.conn) }; }); },
    forget: function (id) { return app(id).then(function (a) { return a.forget(); }); },
    offline: function (id) { return app(id).then(function (a) { return a.groups(); }); },
    keep: function (id, ids, tick) { return app(id).then(function (a) { return a.keep(ids, tick).then(function () { return ids ? a.drop() : null; }); }); }
  };
})();
