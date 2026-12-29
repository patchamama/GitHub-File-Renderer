/* In the pages of an app: Ctrl+N, or ten touches on the top of the page, show all the apps, to add or remove one. A small tab
   at the right edge has a menu that begins with all the apps, but not in a program made for a single app; a page may have its own button for it (id "apps"),
   or a place in its own menu (data-apps), which is hidden where there are no apps. */
(function () {
  'use strict';
  var me = document.currentScript.src, pc = me.indexOf('/__app/web/') > 0; function all() { window.top.location.href = pc ? '/__app/settings?all' : new URL('./?all', me).href; }
  window.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'n') { e.preventDefault(); e.stopImmediatePropagation(); all(); } }, true);
  var at = [];
  window.addEventListener('pointerdown', function (e) { if (e.clientY > 90) { at = []; return; } var now = Date.now(); at = at.filter(function (t) { return now - t < 6000; }); at.push(now); if (at.length >= 10) { at = []; all(); } }, true);

  if (window.top !== window) return;
  var WORDS = { en: ['See all the apps', 'Hide this button', 'Mouse', 'Keys'], es: ['Ver todas las apps', 'Ocultar este botón', 'Ratón', 'Teclas'], de: ['Alle Apps ansehen', 'Diesen Knopf ausblenden', 'Maus', 'Tasten'], it: ['Vedi tutte le app', 'Nascondi questo pulsante', 'Mouse', 'Tasti'], pt: ['Ver todos os apps', 'Ocultar este botão', 'Mouse', 'Teclas'], fr: ['Voir toutes les applis', 'Masquer ce bouton', 'Souris', 'Touches'] };
  function look() { try { return JSON.parse(localStorage.getItem('look')) || {}; } catch (e) { return {}; } }
  /** How many apps there are: the program says it; the web app has them in its own memory */
  function count() {
    if (pc) return fetch('/__app/api/look').then(function (r) { return r.json(); });
    return new Promise(function (ok) { var o = indexedDB.open('github-app'); o.onerror = function () { ok({}); }; o.onupgradeneeded = function () { o.transaction.abort(); }; o.onsuccess = function () { var d = o.result; try { var q = d.transaction('kv').objectStore('kv').get('apps'); q.onsuccess = function () { ok(Object.assign(look(), { apps: (q.result || []).length })); d.close(); }; q.onerror = function () { ok({}); d.close(); }; } catch (e) { ok({}); d.close(); } }; });
  }
  function hidden() { try { return sessionStorage.getItem('no-apps-tab'); } catch (e) { return ''; } }
  var GRID = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>';
  count().then(function (l) {
    var pad = window.Pad && !window.Pad.frame && window.Pad.state().touch && window.Pad; var one = l.single || (window.Phone && window.Phone.preset && window.Phone.preset()) ? !(l.apps > 1) : false; if (one && !pad) return; var w = WORDS[l.lang] || WORDS.en; if (!one) document.querySelectorAll('[data-apps]').forEach(function (e) { e.hidden = false; e.addEventListener('click', function (c) { c.preventDefault(); all(); }); }); var own = document.getElementById('apps');
    if (own) { if (one) return; own.innerHTML = GRID; own.setAttribute('aria-label', w[0]); own.title = w[0]; own.hidden = false; own.onclick = all; return; }
    if (hidden() || !document.body) return;
    var box = document.createElement('div'), s = box.attachShadow({ mode: 'closed' }); box.style.cssText = 'all:initial;position:fixed;right:0;top:50%;z-index:2147483647';
    s.innerHTML = '<style>div{position:relative;transform:translateY(-50%);display:flex;align-items:center;font:600 15px system-ui,sans-serif}button{font:inherit;border:0;margin:0;cursor:pointer;color:#fff;background:#1d2230}#tab{width:26px;height:64px;padding:0 0 0 3px;border-radius:12px 0 0 12px;opacity:.5}#tab:hover,#tab:focus-visible,#tab[aria-expanded=true]{opacity:1}nav{display:grid;background:#1d2230;border-radius:12px 0 0 12px;overflow:hidden}nav button{min-height:48px;padding:0 18px;text-align:left}nav button:hover,nav button:focus-visible{background:#39425c}nav button+button{border-top:1px solid #fff3;font-weight:400}[hidden]{display:none}button:focus-visible{outline:2px solid #9db4ff;outline-offset:-2px}</style><div><button id="tab" type="button" aria-expanded="false">' + GRID + '</button><nav hidden></nav></div>';
    var tab = s.getElementById('tab'), nav = s.querySelector('nav'), shut = function () { nav.hidden = true; tab.setAttribute('aria-expanded', 'false'); }; tab.setAttribute('aria-label', w[0]);
    function item(text, f) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = function () { shut(); f(); }; nav.append(b); }
    if (!one) item('▦ ' + w[0], all); if (pad) { item('🖱 ' + w[2], function () { pad.mouse(); }); item('⌨ ' + w[3], function () { pad.keys(); }); } item(w[1], function () { box.remove(); try { sessionStorage.setItem('no-apps-tab', '1'); } catch (e) { /* private window */ } });
    tab.onclick = function () { nav.hidden = !nav.hidden; tab.setAttribute('aria-expanded', String(!nav.hidden)); if (!nav.hidden) nav.firstChild.focus(); };
    window.addEventListener('pointerdown', function (e) { if (e.target !== box) shut(); }, true); box.id = 'apps-tab'; document.body.append(box);
    function size() { s.querySelector('div').style.zoom = (function () { var w = Math.min(screen.width || innerWidth, screen.height || innerWidth), o = innerWidth > innerHeight ? Math.max(screen.width, screen.height) : w; return matchMedia('(any-pointer: coarse)').matches && innerWidth > o * 1.2 ? Math.min(4, innerWidth / o) : 1; })(); } size(); window.addEventListener('resize', size);   // a page from before phones is drawn small
  }).catch(function () { /* the page goes on without it */ });
})();
