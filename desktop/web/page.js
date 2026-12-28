/* Shows a web page of a repository as it would look published. The page is somebody else's program, so it runs in a frame of its
   own origin, without a way to the token or to this page: everything it needs is handed to it. Files named in the HTML and the
   CSS go inside as data; what its scripts ask for while they run (fetch, XHR, new pictures and sounds) comes by message. */
(function (root) {
  'use strict';
  /** Address inside the repository of a link of a file, or null when it leads outside. */
  function resolve(from, link) {
    if (!link || /^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(link)) return null;
    var u = new URL(link, 'http://r/' + from.split('/').map(encodeURIComponent).join('/'));
    try { return decodeURIComponent(u.pathname.slice(1)); } catch (e) { return null; }
  }
  // Runs inside the frame, before the scripts of the page.
  function bridge() {
    var waiting = {}, n = 0, Real = { fetch: window.fetch };
    function outside(u) { return /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u); }
    function ask(url) { return new Promise(function (ok, no) { var id = ++n; waiting[id] = [ok, no]; parent.postMessage({ gb: 'file', id: id, url: url }, '*'); }); }
    addEventListener('message', function (e) { var w = e.source === parent && e.data && waiting[e.data.gb]; if (!w) return; delete waiting[e.data.gb]; if (e.data.blob) w[0](e.data.blob); else w[1](new TypeError('not found')); });
    window.fetch = function (input, o) { var u = typeof input === 'string' ? input : input.url || String(input); return outside(u) ? Real.fetch.call(window, input, o) : ask(u).then(function (b) { return new Response(b, { headers: { 'Content-Type': b.type } }); }, function () { return new Response(null, { status: 404 }); }); };
    var XHR = window.XMLHttpRequest;
    window.XMLHttpRequest = function () {
      var x = new XHR(), open = x.open, send = x.send, wait = null;
      x.open = function (m, u) { u = String(u); if (outside(u)) { wait = null; return open.apply(x, arguments); } wait = ask(u).then(function (b) { return URL.createObjectURL(b); }, function () { return 'data:,'; }).then(function (at) { return at; }); x.pending = [m, arguments[2]]; };
      x.send = function (b) { if (!wait) return send.call(x, b); wait.then(function (at) { open.call(x, 'GET', at, true); send.call(x); }); };
      return x;
    };
    [[HTMLImageElement, 'src'], [HTMLScriptElement, 'src'], [HTMLMediaElement, 'src'], [HTMLSourceElement, 'src'], [HTMLLinkElement, 'href'], [HTMLIFrameElement, 'src']].forEach(function (k) {
      var d = Object.getOwnPropertyDescriptor(k[0].prototype, k[1]);
      Object.defineProperty(k[0].prototype, k[1], { configurable: true, enumerable: true, get: d.get, set: function (v) { var me = this; v = String(v); if (!v || outside(v)) d.set.call(me, v); else ask(v).then(function (b) { d.set.call(me, URL.createObjectURL(b)); }, function () { me.dispatchEvent(new Event('error')); }); } });
    });
    var put = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (k, v) { var name = String(k).toLowerCase(); if ((name === 'src' || (name === 'href' && this.tagName === 'LINK')) && name in this && !outside(String(v)) && String(v)) this[name] = v; else put.call(this, k, v); };
    var Sound = window.Audio; window.Audio = function (u) { var a = new Sound(); if (u) a.src = u; return a; };
    ['localStorage', 'sessionStorage'].forEach(function (k) {   // a frame like this has none: it lasts while the page is open
      var m = {}; Object.defineProperty(window, k, { value: { getItem: function (i) { return i in m ? m[i] : null; }, setItem: function (i, v) { m[i] = String(v); }, removeItem: function (i) { delete m[i]; }, clear: function () { m = {}; }, key: function (i) { return Object.keys(m)[i] || null; }, get length() { return Object.keys(m).length; } } });
    });
    addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'), u = a && a.getAttribute('href');
      if (!u || e.defaultPrevented) return;
      if (u[0] === '#') { e.preventDefault(); var to = document.getElementById(decodeURIComponent(u.slice(1))); if (to) to.scrollIntoView(); } else if (!outside(u)) { e.preventDefault(); parent.postMessage({ gb: 'go', url: u }, '*'); } else if (/^(https?:)?\/\//.test(u)) { a.target = '_blank'; a.rel = 'noopener'; }
    });
  }
  function css(text, from, file) {
    var found = [], re = /url\(\s*(['"]?)([^'")]+)\1\s*\)|@import\s+(['"])([^'"]+)\3/g;
    text.replace(re, function (all, q, a, q2, b) { var p = resolve(from, a || b); if (p) found.push(p); return all; });
    return Promise.all(found.map(function (p) {
      return file(p).then(function (b) { return /\.css$/i.test(p) ? b.text().then(function (t) { return css(t, p, file); }).then(function (t) { return new Blob([t], { type: 'text/css' }); }) : b; }).then(Source.data).catch(function () { return ''; });
    })).then(function (data) {
      var at = {};
      found.forEach(function (p, i) { at[p] = data[i]; });
      return text.replace(re, function (all, q, a, q2, b) { var p = resolve(from, a || b); return p && at[p] ? (a ? 'url("' + at[p] + '")' : '@import "' + at[p] + '"') : all; });
    });
  }
  root.Page = {
    resolve: resolve,
    /** -> the frame with the page; file(path) gives a Blob, go(path) opens another file */
    frame: function (html, path, file, go) {
      var doc = new DOMParser().parseFromString(html, 'text/html'), base = doc.querySelector('base[href]'), from = path, jobs = [];
      if (base) { var b = resolve(path, base.getAttribute('href')); if (b !== null) { from = b + (/\/$|^$/.test(b) ? '_' : ''); base.remove(); } }
      function put(el, attr) {
        var p = resolve(from, el.getAttribute(attr));
        if (p) jobs.push(file(p).then(function (blob) {
          if (el.tagName === 'LINK' && /stylesheet/i.test(el.rel)) return blob.text().then(function (t) { return css(t, p, file); }).then(function (t) { var s = doc.createElement('style'); s.textContent = t; if (el.media) s.media = el.media; el.replaceWith(s); });
          return Source.data(blob).then(function (d) { el.setAttribute(attr, d); el.removeAttribute('integrity'); });
        }).catch(function () { /* the page shows its own gap */ }));
      }
      doc.querySelectorAll('img[src],script[src],source[src],video[src],audio[src],track[src],input[src],embed[src]').forEach(function (el) { put(el, 'src'); });
      doc.querySelectorAll('link[href]').forEach(function (el) { if (/stylesheet|icon/i.test(el.rel)) put(el, 'href'); });
      doc.querySelectorAll('video[poster]').forEach(function (el) { put(el, 'poster'); });
      doc.querySelectorAll('image[href],use[href]').forEach(function (el) { put(el, 'href'); });
      doc.querySelectorAll('img[srcset],source[srcset]').forEach(function (el) { if (resolve(from, el.getAttribute('srcset').trim().split(/\s/)[0])) el.removeAttribute('srcset'); });
      doc.querySelectorAll('style').forEach(function (el) { jobs.push(css(el.textContent, from, file).then(function (t) { el.textContent = t; })); });
      doc.querySelectorAll('[style*="url("]').forEach(function (el) { jobs.push(css(el.getAttribute('style'), from, file).then(function (t) { el.setAttribute('style', t); })); });
      return Promise.all(jobs).then(function () {
        var s = doc.createElement('script'), f = document.createElement('iframe');
        s.textContent = '(' + bridge + ')()';
        doc.head.prepend(s);
        f.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-pointer-lock');
        f.setAttribute('allow', 'autoplay; fullscreen');
        f.className = 'page'; f.title = path;
        f.srcdoc = '<!doctype html>' + doc.documentElement.outerHTML;
        function listen(e) {
          if (!f.isConnected && f.wasShown) { removeEventListener('message', listen); return; }
          if (e.source !== f.contentWindow || !e.data) return;
          f.wasShown = true;
          var p = resolve(from, String(e.data.url || '')), to = f.contentWindow;
          if (e.data.gb === 'go' && p) go(p);
          if (e.data.gb === 'file') (p ? file(p) : Promise.reject()).then(function (blob) { to.postMessage({ gb: e.data.id, blob: blob }, '*'); }, function () { to.postMessage({ gb: e.data.id }, '*'); });
        }
        addEventListener('message', listen);
        return f;
      });
    }
  };
})(window);
