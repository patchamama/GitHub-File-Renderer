/* Books, Word documents and PDF for view.js, which brings this file only when one is opened: Papers.show(file, address, page, lang).
   Books are shown by calibre-chess-viewer, a page of its own in a frame: it asks for the book and gets it from here, not from the network. */
(function () {
  'use strict';
  var VIEWER = 'https://patchamama.github.io/calibre-chess-viewer/';
  var SAY = {
    en: ['Opening…', 'This file could not be shown.', 'Download', 'Page'], es: ['Abriendo…', 'No se pudo mostrar este archivo.', 'Descargar', 'Página'], de: ['Wird geöffnet…', 'Diese Datei konnte nicht angezeigt werden.', 'Herunterladen', 'Seite'],
    it: ['Apertura…', 'Non è stato possibile mostrare questo file.', 'Scarica', 'Pagina'], pt: ['Abrindo…', 'Não foi possível mostrar este arquivo.', 'Baixar', 'Página'], fr: ['Ouverture…', 'Ce fichier n’a pas pu être affiché.', 'Télécharger', 'Page']
  };
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; }
  function script(src) { return new Promise(function (ok, no) { var s = el('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); }
  function bytes(at) { return fetch(at).then(function (r) { if (!r.ok) throw r; return r.arrayBuffer(); }); }

  function book(name, at, page) {
    var f = el('iframe', 'paper'), home = new URL(VIEWER).origin, coming = bytes(at);
    return new Promise(function (ok, no) {
      coming.catch(no);
      addEventListener('message', function (e) {
        var port = e.ports[0]; if (e.source !== f.contentWindow || e.origin !== home || !port || !e.data || e.data.app !== 'book') return;
        coming.then(function (b) { var copy = b.slice(0); port.postMessage({ file: copy, name: name }, [copy]); ok(); }, function (x) { port.postMessage({ code: x && x.status || 0 }); });
      });
      f.title = name; f.allow = 'fullscreen; clipboard-write; autoplay'; f.src = VIEWER + '#lent'; page.replaceChildren(f);
    });
  }

  function word(name, at, page) {
    return Promise.all([bytes(at), script('vendor/jszip.js').then(function () { return script('vendor/docx.js'); })]).then(function (r) {
      var box = el('div', 'word');
      return window.docx.renderAsync(r[0], box, null, { className: 'docx', ignoreLastRenderedPageBreak: false, renderAltChunks: false, useBase64URL: true }).then(function () {
        box.querySelectorAll('a[href]').forEach(function (a) { var h = a.getAttribute('href'); if (h[0] === '#') return; if (!/^(https?|mailto):/i.test(h)) a.removeAttribute('href'); else { a.target = '_blank'; a.rel = 'noopener noreferrer'; } });
        page.replaceChildren(box);
        function fit() {   // the sheet has the width of the paper: on a phone it is made smaller
          var w = 0; box.style.zoom = 1; box.querySelectorAll('section.docx').forEach(function (s) { w = Math.max(w, s.offsetWidth); }); if (w) box.style.zoom = Math.min(1, page.clientWidth / (w + 24));
        }
        fit(); addEventListener('resize', fit);
      });
    });
  }

  function pdf(name, at, page, say) {
    if (navigator.pdfViewerEnabled) { location.replace(at); return new Promise(function () { /* the browser shows it */ }); }
    return Promise.all([bytes(at), import(new URL('vendor/pdf.mjs', document.baseURI).href)]).then(function (r) {
      var lib = r[1]; lib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.mjs', document.baseURI).href;
      return lib.getDocument({ data: new Uint8Array(r[0]) }).promise;
    }).then(function (doc) {
      return doc.getPage(1).then(function (first) {
        var size = first.getViewport({ scale: 1 }), box = el('div', 'pdf'), eye = new IntersectionObserver(function (all) { all.forEach(function (e) { if (e.isIntersecting) draw(e.target); else { e.target.replaceChildren(); e.target.dataset.on = ''; } }); }, { rootMargin: '800px' });
        function draw(d) {
          if (d.dataset.on) return; d.dataset.on = '1';
          doc.getPage(+d.dataset.n).then(function (p) {
            var one = p.getViewport({ scale: 1 }), w = d.clientWidth, v = p.getViewport({ scale: w / one.width * Math.min(3, window.devicePixelRatio || 1) }), c = el('canvas'); d.style.aspectRatio = one.width + '/' + one.height; c.width = v.width; c.height = v.height;
            return p.render({ canvas: c, viewport: v }).promise.then(function () { if (d.dataset.on) d.replaceChildren(c); });
          }).catch(function () { d.textContent = say[1]; });
        }
        for (var n = 1; n <= doc.numPages; n++) { var d = el('div', 'sheet'); d.dataset.n = n; d.style.aspectRatio = size.width + '/' + size.height; d.setAttribute('role', 'img'); d.setAttribute('aria-label', say[3] + ' ' + n + ' / ' + doc.numPages); box.append(d); }
        page.replaceChildren(box); [].forEach.call(box.children, function (d) { eye.observe(d); });
      });
    });
  }

  window.Papers = { show: function (file, at, page, lang) {
    var say = SAY[lang] || SAY[(navigator.language || '').slice(0, 2)] || SAY.en, name = file.replace(/^.*\//, ''), wait = el('p', 'wait', say[0]), way = /\.pdf$/i.test(file) ? pdf : /\.docx$/i.test(file) ? word : book;
    document.title = name; document.body.classList.add('papers', way === book ? 'book' : 'sheets'); page.replaceChildren(wait);
    return way(name, at, page, say).catch(function (e) {
      if (e && e.status === 404) throw e; console.error(e); var p = el('p', 'wait', say[1] + ' '), a = el('a', '', say[2]); a.href = at; a.download = name; p.append(a); document.body.classList.remove('book'); page.replaceChildren(p);
    });
  } };
})();
