/* A Markdown page as GitHub shows it, a file of code with its colors, or a book, a Word document or a PDF: ?file=docs/read.md (in the web app also ?app=ID). Pictures, sounds and links are found from
   the place of the file; a link to another Markdown page opens here, one to HTML opens that page. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), app = q.get('app'), file = q.get('file') || 'README.md', root = new URL(app ? 'app/' + app + '/' : '/', location.href).href;
  function path(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  function here(p) { return location.pathname + '?' + (app ? 'app=' + app + '&' : '') + 'file=' + encodeURIComponent(p); }
  var at = root + path(file) + (/\.(md|markdown)$/i.test(file) ? '' : '?raw'), page = document.getElementById('page'), look = {}; try { look = JSON.parse(localStorage.getItem('look')) || {}; } catch (e) { /* private window */ }
  var asked = app ? Promise.resolve(look) : fetch('/__app/api/look').then(function (r) { return r.ok ? r.json() : look; }).catch(function () { return look; });   // in the program the settings are asked for: this app has an address of its own
  asked.then(function (l) { look = l; if (l.mode) document.documentElement.dataset.mode = l.mode; });
  var TABS = { en: ['Page', 'Source'], es: ['Página', 'Fuente'], de: ['Seite', 'Quelltext'], it: ['Pagina', 'Sorgente'], pt: ['Página', 'Fonte'], fr: ['Page', 'Source'] };
  /** The text as it was written, with its lines numbered, beside the page */
  function source(text) {
    var names = TABS[look.lang] || TABS.en, box = document.getElementById('source'), pre = el('pre', 'raw'), c = el('code'), h = window.hljs; c.textContent = text; try { c.innerHTML = h.highlight(text, { language: 'markdown' }).value; } catch (e) { /* plain is good enough */ }
    pre.append(el('span', 'lines', text.replace(/\n$/, '').split('\n').map(function (x, i) { return i + 1; }).join('\n')), c); box.append(pre, copy(text)); document.getElementById('tabs').hidden = false;
    var pair = [['tabPage', 'page'], ['tabSource', 'source']]; function show(n) { pair.forEach(function (p, i) { document.getElementById(p[1]).hidden = i !== n; var t = document.getElementById(p[0]); t.setAttribute('aria-selected', String(i === n)); t.tabIndex = i === n ? 0 : -1; }); document.getElementById('toc').style.visibility = n ? 'hidden' : ''; window.scrollTo(0, 0); }
    pair.forEach(function (p, i) { var t = document.getElementById(p[0]); t.textContent = names[i]; t.onclick = function () { show(i); }; t.onkeydown = function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { show(1 - i); document.getElementById(pair[1 - i][0]).focus(); } }; }); show(0);
  }
  /** A file that is not Markdown: its lines numbered, with the colors of its language; a table for what is one */
  var LANG = { js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', py: 'python', xml: 'xml', xsd: 'xml', xsl: 'xml', vue: 'xml', sh: 'bash', bash: 'bash', zsh: 'bash', yml: 'yaml', rb: 'ruby', rs: 'rust', kt: 'kotlin', kts: 'kotlin', cs: 'csharp', vb: 'vbnet', h: 'c', hpp: 'cpp', cc: 'cpp', ino: 'cpp', m: 'objectivec', pl: 'perl', toml: 'ini', cfg: 'ini', conf: 'ini', properties: 'ini', patch: 'diff', jsonc: 'json', geojson: 'json', webmanifest: 'json', makefile: 'makefile' }, PLAIN = /^(txt|log|csv|tsv|license|gitignore|editorconfig)$/;
  function cells(text, by) { var rows = [[]], w = '', q = false, i, c; for (i = 0; i < text.length; i++) { c = text[i]; if (q) { if (c === '"' && text[i + 1] === '"') { w += c; i++; } else if (c === '"') q = false; else w += c; } else if (c === '"' && !w) q = true; else if (c === by || c === '\n') { rows[rows.length - 1].push(w.replace(/\r$/, '')); w = ''; if (c === '\n') rows.push([]); } else w += c; } if (w || rows[rows.length - 1].length) rows[rows.length - 1].push(w); return rows.filter(function (r) { return r.length; }); }
  function code(text) {
    var ext = file.replace(/^.*[./]/, '').toLowerCase(), h = window.hljs, lang = LANG[ext] || ext, shown = text, box = el('div', 'file'), pre = el('pre', 'raw'), c = el('code'), save = el('a', 'save', '⤓');
    if (lang === 'json' && text.trim().indexOf('\n') < 0) try { shown = JSON.stringify(JSON.parse(text), null, 2); } catch (e) { /* as it is */ }
    c.textContent = shown; if (h && !PLAIN.test(ext) && shown.length < 1e6) try { c.innerHTML = h.getLanguage(lang) ? h.highlight(shown, { language: lang }).value : h.highlightAuto(shown.slice(0, 2e5)).value; if (!h.getLanguage(lang) && shown.length > 2e5) c.textContent = shown; } catch (e) { /* plain is good enough */ }
    pre.append(el('span', 'lines', shown.replace(/\n$/, '').split('\n').map(function (x, i) { return i + 1; }).join('\n')), c); save.href = URL.createObjectURL(new Blob([text])); save.download = file.replace(/^.*\//, ''); save.setAttribute('aria-label', 'Download'); box.append(pre, copy(text), save);
    if (/^[ct]sv$/.test(ext)) { var rows = cells(text, ext === 'tsv' ? '\t' : (text.split('\n')[0].split(';').length > text.split('\n')[0].split(',').length ? ';' : ',')), tb = el('table'), wide = el('div', 'wide'); rows.slice(0, 2000).forEach(function (r, i) { var tr = tb.insertRow(); r.forEach(function (x) { tr.append(el(i ? 'td' : 'th', '', x)); }); }); wide.append(tb); page.append(wide); }
    page.append(box); document.body.classList.add('code'); document.title = file.replace(/^.*\//, '');
  }
  function copy(text) { var b = el('button', 'copy', '⧉'); b.type = 'button'; b.setAttribute('aria-label', 'Copy'); b.onclick = function () { navigator.clipboard.writeText(text).then(function () { b.textContent = '✓'; setTimeout(function () { b.textContent = '⧉'; }, 1500); }); }; return b; }
  var ICON = { note: 'ℹ', tip: '💡', important: '❗', warning: '⚠', caution: '⛔' };
  function slug(s, used) { var a = s.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-'), n = used[a]; used[a] = (n || 0) + 1; return n ? a + '-' + n : a; }
  function parts(text) {   // the data at the top of some pages is shown as a table, as GitHub does
    var m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text); if (!m) return [null, text]; return [m[1].split(/\r?\n/).map(function (l) { return /^([\w-]+):\s*(.*)$/.exec(l); }).filter(Boolean), text.slice(m[0].length)];
  }
  /** Notes at the foot: [^1] in the text, [^1]: at the beginning of a line */
  function notes(text) {
    function step(l) { var m = /^\s*(`{3,}|~{3,})(.*)$/.exec(l); if (!m) return; if (!fence) fence = m[1]; else if (m[1][0] === fence[0] && m[1].length >= fence.length && !m[2].trim()) fence = ''; }   // a longer fence holds shorter ones
    var found = {}, order = [], fence = '', body = text.split('\n').filter(function (l) { step(l); var m = !fence && /^\[\^([\w-]+)\]:\s+(.*)$/.exec(l); if (m) found[m[1]] = m[2]; return !m; }).join('\n'); if (!Object.keys(found).length) return text;
    fence = ''; body = body.split('\n').map(function (l) { step(l); return fence ? l : l.replace(/(`[^`]*`)|\[\^([\w-]+)\]/g, function (all, code, k) { if (code || !found[k]) return all; var n = order.indexOf(k); if (n < 0) n = order.push(k) - 1; return '<sup><a href="#fn-' + k + '" id="ref-' + k + '">' + (n + 1) + '</a></sup>'; }); }).join('\n');
    return body + '\n\n---\n\n' + order.map(function (k, n) { return (n + 1) + '. <span id="fn-' + k + '"></span>' + found[k] + ' <a href="#ref-' + k + '">↩</a>'; }).join('\n');
  }
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; }
  /** A block of code of the kind quiz: "? question", "- [ ] wrong", "- [x] right" and "> why". On GitHub it is read as text */
  function quiz(code) {
    var box = el('div', 'quiz'), now = null;
    code.split('\n').forEach(function (l) {
      var m; if ((m = /^\?\s*(.+)/.exec(l))) { now = { set: el('fieldset'), good: 0, why: '' }; now.set.append(el('legend', '', m[1])); box.append(now.set); now.out = el('p', 'said'); now.out.setAttribute('role', 'status'); }
      else if (now && (m = /^-\s*\[( |x)\]\s*(.+)/i.exec(l))) { (function (q, right) { var b = el('button', '', m[2]); b.type = 'button'; b.onclick = function () { b.className = right ? 'right' : 'wrong'; b.setAttribute('aria-pressed', 'true'); q.out.textContent = (right ? '✓ ' : '✗ ') + (right ? q.why : ''); if (right) q.set.querySelectorAll('button').forEach(function (x) { x.disabled = true; }); }; q.set.append(b); })(now, m[1] !== ' '); now.set.append(now.out); }
      else if (now && (m = /^>\s*(.+)/.exec(l))) now.why = m[1];
    });
    return box;
  }
  /** A link to a video that stands alone becomes its picture; the player is asked for when it is pressed */
  function video(a) {
    var m = /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})(?:[^\w-].*)?$/.exec(a.href), p = a.parentNode; if (!m || p.tagName !== 'P' || p.textContent.trim() !== a.textContent.trim() || p.children.length !== 1) return;
    var b = el('button', 'tube'), im = el('img'), had = a.querySelector('img'), name = (had ? had.alt : a.textContent) || 'YouTube'; b.type = 'button'; im.src = 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg'; im.alt = ''; b.append(im, el('i', '', '▶'), el('span', '', name));
    b.onclick = function () { var f = el('iframe', 'tube'); f.src = 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1'; f.title = name; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f); }; p.replaceWith(b);
  }
  /** Diagrams: the library is large, so it is brought only to the pages that have one */
  function diagrams(all) {
    if (!all.length) return; var s = el('script'); s.src = 'vendor/mermaid.js'; s.onload = function () {
      var dark = getComputedStyle(document.documentElement).colorScheme === 'dark'; window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'default' });
      all.reduce(function (p, x, n) { return p.then(function () { return window.mermaid.render('diagram' + n, x.text); }).then(function (r) { x.box.innerHTML = r.svg; x.box.setAttribute('role', 'img'); }).catch(function (e) { x.box.className = 'bad'; x.box.textContent = 'Diagram: ' + e.message; var d = document.getElementById('ddiagram' + n); if (d) d.remove(); }); }, Promise.resolve());
    }; document.head.append(s);
  }
  function paint(text) {
    var p = parts(text), used = {}, list = document.getElementById('list'), drawn = []; p[1] = notes(p[1]);
    page.innerHTML = DOMPurify.sanitize(marked.parse(p[1], { gfm: true }), { ADD_ATTR: ['open', 'target', 'align', 'width', 'height'], FORBID_TAGS: ['style', 'form'] });
    if (p[0] && p[0].length) { var tb = document.createElement('table'), a = tb.insertRow(), b = tb.insertRow(); p[0].forEach(function (x) { var h = document.createElement('th'); h.textContent = x[1]; a.append(h); b.insertCell().textContent = x[2].replace(/^["']|["']$/g, ''); }); page.prepend(tb); }
    page.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(function (h) {
      if (!h.id) h.id = slug(h.textContent, used); var l = document.createElement('a'); l.className = 'anchor'; l.href = '#' + h.id; l.setAttribute('aria-label', h.textContent);
      if (/H[123]/.test(h.tagName)) { var i = document.createElement('li'), k = document.createElement('a'); k.href = '#' + h.id; k.textContent = h.textContent; i.className = h.tagName; i.append(k); list.append(i); } h.append(l);
    });
    document.getElementById('toc').hidden = list.children.length < 3;
    page.querySelectorAll('blockquote').forEach(function (b) { var f = b.querySelector('p'), m = f && /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i.exec(f.textContent); if (!m) return; var k = m[1].toLowerCase(), t = document.createElement('p'); f.innerHTML = f.innerHTML.replace(/^\s*\[![A-Z]+\]\s*(<br>)?/i, ''); t.className = 'mark'; t.textContent = ICON[k] + ' ' + k[0].toUpperCase() + k.slice(1); b.className = 'alert ' + k; b.prepend(t); });
    page.querySelectorAll('p').forEach(function (x) { if (/^\[TOC\]$/i.test(x.textContent.trim())) { var c = el('ol', 'index'); [].forEach.call(list.children, function (i) { if (i.className !== 'H1') c.append(i.cloneNode(true)); }); x.replaceWith(c); } });
    page.querySelectorAll('pre code').forEach(function (c) {
      var m = /language-([\w+#-]+)/.exec(c.className), n = m && m[1], h = window.hljs; if (n === 'quiz') { c.parentNode.replaceWith(quiz(c.textContent)); return; } if (n === 'mermaid') { var x = el('div', 'diagram', '…'); drawn.push({ box: x, text: c.textContent }); c.parentNode.replaceWith(x); return; } try { if (h) c.innerHTML = n && h.getLanguage(n) ? h.highlight(c.textContent, { language: n }).value : n ? c.innerHTML : h.highlightAuto(c.textContent).value; } catch (e) { /* plain is good enough */ }
      c.parentNode.append(copy(c.textContent));
    });
    page.querySelectorAll('table').forEach(function (x) { var d = document.createElement('div'); d.className = 'wide'; x.replaceWith(d); d.append(x); });
    function real(u) { var r = u.startsWith('/') && !u.startsWith('//') ? new URL(u.slice(1), root) : new URL(u, at); var g = /^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:blob|raw)\//.test(r.href); return g ? new URL(r.href.replace('github.com', 'raw.githubusercontent.com').replace(/\/(blob|raw)\//, '/')) : r; }
    page.querySelectorAll('[src],[poster]').forEach(function (x) { ['src', 'poster'].forEach(function (k) { var u = x.getAttribute(k); if (u && !/^(data|blob):/.test(u)) x.setAttribute(k, real(u).href); }); });
    page.querySelectorAll('source[srcset],img[srcset]').forEach(function (x) { x.setAttribute('srcset', x.getAttribute('srcset').split(',').map(function (s) { var w = s.trim().split(/\s+/); w[0] = real(w[0]).href; return w.join(' '); }).join(', ')); });
    page.querySelectorAll('a[href]').forEach(function (l) {
      var h = l.getAttribute('href'); if (h[0] === '#') return; var u; try { u = h.startsWith('/') ? new URL(h.slice(1), root) : new URL(h, at); } catch (e) { return; }
      if (!u.href.startsWith(root)) { l.target = '_blank'; l.rel = 'noopener'; return; }
      var p = decodeURIComponent(u.href.slice(root.length).split(/[?#]/)[0]); l.href = /\.(md|markdown)$/i.test(p) ? here(p) + u.hash : !p || p.endsWith('/') ? here(p + 'README.md') : u.href;
    });
    page.querySelectorAll('p > a').forEach(video); diagrams(drawn);
    var h1 = page.querySelector('h1'); document.title = h1 ? h1.textContent : file.replace(/^.*\//, '');
    if (location.hash) { var to = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (to) to.scrollIntoView(); }
  }
  document.getElementById('path').textContent = file; document.getElementById('back').onclick = function () { history.back(); }; document.getElementById('back').hidden = history.length < 2;
  document.getElementById('list').addEventListener('click', function () { document.getElementById('toc').open = false; });
  /** Books, Word and PDF have their own part, papers.js */
  function papers() { return asked.then(function (l) { return new Promise(function (ok, no) { var s = el('script'); s.src = 'papers.js'; s.onload = ok; s.onerror = no; document.head.append(s); }).then(function () { return window.Papers.show(file, at, page, l.lang); }); }); }
  (/\.(epub|mobi|azw|azw3|prc|fb2|fbz|fb2\.zip|cbz|htmlz|docx|pdf)$/i.test(file) ? papers() : fetch(at).then(function (r) { if (!r.ok) throw r; return r.text(); }).then(function (text) { if (!/\.(md|markdown)$/i.test(file)) return code(text); paint(text); return asked.then(function (l) { if (l.source) source(text); }); })).catch(function (e) { page.textContent = e && e.status ? 'Not found: ' + file : 'No connection'; });
})();
