/* For pages made for a mouse and a keyboard, on a screen that is touched. It is the first script of every page of an app:
     - it notes what the page listens to, and asks whether to help when only a mouse or a keyboard would do;
     - the mouse: a pointer moved like with a trackpad, or the finger itself; click, double and right click, wheel, drag, selection;
     - the keyboard: arrows or WASD, the usual keys of games, and a whole one;
     - a real mouse or keyboard that is connected takes over by itself;
     - on an iPhone it asks for the sensors of movement for pages that do not know they have to; in the Android app it gives pages Bluetooth.
   window.Pad: {mouse(on), keys(on), state()}. Settings: ask | on | off, in the page of the apps. */
(function () {
  'use strict';
  if (window.Pad) return;
  var ID = 7919, doc = document, top = window; try { while (top.parent !== top && top.parent.document) top = top.parent; } catch (e) { /* another site is around */ }
  var add = EventTarget.prototype.addEventListener, on = function (t, k, f, o) { add.call(t, k, f, o); };

  /* ---------- what the page listens to ---------- */
  var heard = { mouse: 0, touch: 0, keys: 0, move: 0 }, kinds = new Map(), MOUSE = /^(mousedown|mousemove|mouseup|dragstart|contextmenu)$/, TOUCH = /^(touchstart|touchmove|pointerdown|pointermove)$/, KEYS = /^(keydown|keyup)$/, MOVE = /^device(motion|orientation(absolute)?)$/;
  function broad(t) { return t === window || t === doc || t === doc.body || t === doc.documentElement || (t && t.tagName === 'CANVAS'); }
  function note(t, k) {
    if (!t || !(MOUSE.test(k) || TOUCH.test(k) || KEYS.test(k) || MOVE.test(k))) return; var s = kinds.get(t); if (!s) kinds.set(t, s = new Set()); s.add(k); if (MOVE.test(k)) { heard.move++; later(); return; } if (heard.ready) later();
  }
  EventTarget.prototype.addEventListener = function (k) { try { note(this || window, k); } catch (e) { /* never in the way */ } return add.apply(this || window, arguments); };
  function count() {
    var h = { mouse: 0, touch: 0, keys: 0 };
    kinds.forEach(function (s, t) { var frame = s.has('mousedown') && s.has('touchstart') && s.has('keydown') && s.has('dragstart'); if (frame) { h.touch++; return; }   // a library that listens to everything, such as React
      s.forEach(function (k) { if (MOUSE.test(k)) h.mouse++; if (TOUCH.test(k)) h.touch++; if (KEYS.test(k) && broad(t)) h.keys++; }); });
    [window, doc, doc.body].concat([].slice.call(doc.querySelectorAll('canvas,[onmousedown],[onmousemove],[draggable=true]'), 0, 40)).forEach(function (t) { if (!t) return; if (t.onmousedown || t.onmousemove || t.ondragstart || (t.draggable && t.getAttribute && t.getAttribute('draggable'))) h.mouse++; if (t.ontouchstart || t.onpointerdown || t.ontouchmove) h.touch++; if (t.onkeydown || t.onkeyup) h.keys++; });
    if (doc.querySelector('textarea, input:not([type=button], [type=checkbox], [type=radio], [type=range], [type=submit], [type=hidden], [type=color])') && !doc.querySelector('canvas')) h.keys = 0;   // it is for writing: the system has a keyboard for that
    heard.mouse = h.touch ? 0 : h.mouse; heard.keys = h.keys; heard.touch = h.touch; return heard;
  }
  if (top !== window) { window.Pad = { heard: count, frame: true }; heard.ready = true; var later = function () { if (top.Pad && top.Pad.look) top.Pad.look(); }; on(window, 'load', function () { setTimeout(later, 1500); }); return; }

  /* ---------- words and settings ---------- */
  var W = {
    en: { mouse: 'This page seems to be made for a mouse. Use a simulated one?', keys: 'This page seems to need a keyboard. Show the keys?', both: 'This page seems to be made for mouse and keyboard. Simulate them?', move: 'This page uses the movement sensors. Allow it?', yes: 'Yes', no: 'No', hold: 'Hold the button', right: 'Right click', style: 'Trackpad or finger', board: 'Keys', off: 'Close', abc: 'All the keys', wasd: 'Arrows or WASD', help: 'Slide to move · tap to click · hold to drag · two fingers: wheel, or right click', help2: 'The finger is the mouse · two fingers: wheel, or right click', pick: 'Mouse' },
    es: { mouse: 'Esta página parece hecha para ratón. ¿Usar uno simulado?', keys: 'Esta página parece necesitar un teclado. ¿Mostrar las teclas?', both: 'Esta página parece hecha para ratón y teclado. ¿Simularlos?', move: 'Esta página usa los sensores de movimiento. ¿Permitirlo?', yes: 'Sí', no: 'No', hold: 'Mantener pulsado', right: 'Clic derecho', style: 'Panel táctil o dedo', board: 'Teclas', off: 'Cerrar', abc: 'Todas las teclas', wasd: 'Flechas o WASD', help: 'Desliza para mover · toca para hacer clic · mantén para arrastrar · dos dedos: rueda o clic derecho', help2: 'El dedo es el ratón · dos dedos: rueda o clic derecho', pick: 'Ratón' },
    de: { mouse: 'Diese Seite scheint für eine Maus gemacht zu sein. Eine simulieren?', keys: 'Diese Seite scheint eine Tastatur zu brauchen. Tasten zeigen?', both: 'Diese Seite scheint für Maus und Tastatur gemacht zu sein. Beide simulieren?', move: 'Diese Seite nutzt die Bewegungssensoren. Erlauben?', yes: 'Ja', no: 'Nein', hold: 'Taste halten', right: 'Rechtsklick', style: 'Trackpad oder Finger', board: 'Tasten', off: 'Schließen', abc: 'Alle Tasten', wasd: 'Pfeile oder WASD', help: 'Wischen bewegt · Tippen klickt · Halten zieht · zwei Finger: Rad oder Rechtsklick', help2: 'Der Finger ist die Maus · zwei Finger: Rad oder Rechtsklick', pick: 'Maus' },
    it: { mouse: 'Questa pagina sembra fatta per il mouse. Usarne uno simulato?', keys: 'Questa pagina sembra aver bisogno di una tastiera. Mostrare i tasti?', both: 'Questa pagina sembra fatta per mouse e tastiera. Simularli?', move: 'Questa pagina usa i sensori di movimento. Consentire?', yes: 'Sì', no: 'No', hold: 'Tieni premuto', right: 'Clic destro', style: 'Trackpad o dito', board: 'Tasti', off: 'Chiudi', abc: 'Tutti i tasti', wasd: 'Frecce o WASD', help: 'Scorri per muovere · tocca per cliccare · tieni per trascinare · due dita: rotella o clic destro', help2: 'Il dito è il mouse · due dita: rotella o clic destro', pick: 'Mouse' },
    pt: { mouse: 'Esta página parece feita para mouse. Usar um simulado?', keys: 'Esta página parece precisar de um teclado. Mostrar as teclas?', both: 'Esta página parece feita para mouse e teclado. Simulá-los?', move: 'Esta página usa os sensores de movimento. Permitir?', yes: 'Sim', no: 'Não', hold: 'Manter pressionado', right: 'Clique direito', style: 'Painel tátil ou dedo', board: 'Teclas', off: 'Fechar', abc: 'Todas as teclas', wasd: 'Setas ou WASD', help: 'Deslize para mover · toque para clicar · segure para arrastar · dois dedos: roda ou clique direito', help2: 'O dedo é o mouse · dois dedos: roda ou clique direito', pick: 'Mouse' },
    fr: { mouse: 'Cette page semble faite pour une souris. En simuler une ?', keys: "Cette page semble avoir besoin d'un clavier. Afficher les touches ?", both: 'Cette page semble faite pour souris et clavier. Les simuler ?', move: 'Cette page utilise les capteurs de mouvement. Autoriser ?', yes: 'Oui', no: 'Non', hold: 'Maintenir appuyé', right: 'Clic droit', style: 'Pavé tactile ou doigt', board: 'Touches', off: 'Fermer', abc: 'Toutes les touches', wasd: 'Flèches ou WASD', help: 'Glissez pour déplacer · touchez pour cliquer · maintenez pour faire glisser · deux doigts : molette ou clic droit', help2: 'Le doigt est la souris · deux doigts : molette ou clic droit', pick: 'Souris' }
  };
  var me = doc.currentScript.src, pc = me.indexOf('/__app/web/') > 0, set = {}, t = W.en, ready = (pc ? fetch('/__app/api/look').then(function (r) { return r.json(); }) : Promise.resolve().then(function () { return JSON.parse(localStorage.getItem('look')); })).catch(function () { return {}; }).then(function (l) { set = l || {}; t = W[set.lang] || W.en; });
  var where = 'pad ' + location.pathname, mine = {}; try { mine = JSON.parse(localStorage.getItem(where)) || {}; } catch (e) { /* private window */ }
  function keep(o) { Object.assign(mine, o); try { localStorage.setItem(where, JSON.stringify(mine)); } catch (e) { /* it is asked again */ } }
  function touchy() { return matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0; }
  var real = { mouse: false, keys: false };
  function lacks(k) { return touchy() && !real[k] && !(k === 'mouse' && matchMedia('(any-pointer: fine)').matches && matchMedia('(any-hover: hover)').matches); }

  /* ---------- the layer over the page ---------- */
  var host, root, glass, arrow, bar, board, asked = false;
  function layer() {
    if (host) return; host = doc.createElement('div'); host.id = 'pad-layer'; host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none'; root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>*{box-sizing:border-box;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}[hidden]{display:none!important}:host{font:600 15px system-ui,sans-serif}button{font:inherit;color:#fff;background:#1d2230e0;border:1px solid #ffffff38;border-radius:12px;min-width:46px;min-height:46px;padding:0 12px;cursor:pointer;touch-action:none}button:active,button[aria-pressed=true]{background:#4b63e8}button:focus-visible{outline:3px solid #9db4ff}#bar,#say,#ask,#board{zoom:var(--k,1)}#glass{position:absolute;inset:0;pointer-events:auto;touch-action:none}#arrow{position:absolute;left:0;top:0;width:26px;height:32px;margin:-2px 0 0 -3px;filter:drop-shadow(0 1px 2px #0008);will-change:transform}#arrow.down{transform-origin:0 0}#bar{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:6px;pointer-events:auto;opacity:.86}#bar svg{display:block;margin:auto}#say{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 56px);transform:translateX(-50%);width:max-content;max-width:min(calc(92vw / var(--k,1)),560px);padding:9px 14px;border-radius:12px;background:#1d2230e8;color:#fff;font-weight:500;text-align:center;transition:opacity .4s}#ask{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(calc(94vw / var(--k,1)),520px);padding:16px;border-radius:16px;background:#1d2230;color:#fff;font-weight:500;pointer-events:auto;box-shadow:0 12px 40px #0009;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end}#ask p{flex:1 1 240px;margin:0;line-height:1.4}#ask .yes{background:#4b63e8}#board{position:absolute;left:0;right:0;bottom:0;padding:8px max(8px,env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));opacity:.82}#play{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}#cross{display:grid;grid-template-columns:repeat(3,clamp(46px,calc(13vw / var(--k,1)),68px));grid-auto-rows:clamp(46px,calc(13vw / var(--k,1)),68px);gap:5px}#cross button,#acts button,#all button{pointer-events:auto;padding:0;width:100%;height:100%;font-size:19px}#acts{display:grid;grid-template-columns:repeat(3,clamp(46px,calc(14vw / var(--k,1)),74px));grid-auto-rows:clamp(46px,calc(12vw / var(--k,1)),60px);gap:5px}#acts button{font-size:14px}#acts .wide{grid-column:span 3}#all{display:grid;gap:4px;margin-bottom:8px}#all div{display:flex;gap:4px;justify-content:center}#all button{flex:1 1 0;min-width:0;height:44px;max-width:64px;font-size:16px;border-radius:8px}#all button.big{flex-grow:1.8;max-width:110px;font-size:13px}</style><div id="glass" hidden></div><svg id="arrow" viewBox="0 0 26 32" hidden><path d="M3 2v23l6-5 4 10 5-2-4-10h8z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg><div id="bar" hidden role="toolbar"></div><div id="say" hidden role="status"></div><div id="board" hidden></div>';
    glass = root.getElementById('glass'); arrow = root.getElementById('arrow'); bar = root.getElementById('bar'); board = root.getElementById('board'); (doc.body || doc.documentElement).append(host); wire(); size(); on(window, 'resize', size);
  }
  /** A page from before phones is drawn small, as on a computer: what is laid over it is made larger by as much */
  function size() { root.host.style.setProperty('--k', (function () { var w = Math.min(screen.width || innerWidth, screen.height || innerWidth), o = innerWidth > innerHeight ? Math.max(screen.width, screen.height) : w; return matchMedia('(any-pointer: coarse)').matches && innerWidth > o * 1.2 ? Math.min(4, innerWidth / o) : 1; })()); }
  var tell; function say(text) { var s = root.getElementById('say'); s.textContent = text; s.hidden = false; s.style.opacity = 1; clearTimeout(tell); tell = setTimeout(function () { s.style.opacity = 0; tell = setTimeout(function () { s.hidden = true; }, 500); }, 4200); }
  function button(text, label, f) { var b = doc.createElement('button'); b.type = 'button'; b.innerHTML = text; b.setAttribute('aria-label', label); b.title = label; if (f) b.onclick = f; return b; }
  function question(text, yes, no) { layer(); var q = doc.createElement('div'), p = doc.createElement('p'); q.id = 'ask'; q.setAttribute('role', 'dialog'); q.setAttribute('aria-label', text); p.textContent = text; var y = button('', t.yes, function () { q.remove(); yes(); }), n = button('', t.no, function () { q.remove(); no(); }); y.textContent = t.yes; n.textContent = t.no; y.className = 'yes'; q.append(p, n, y); root.append(q); }

  /* ---------- the mouse ---------- */
  var m = { on: false, x: 0, y: 0, over: null, down: null, held: false, buttons: 0, clicks: 0, last: 0, caught: null, sel: null, drag: null };
  function at(x, y) {   // what is under the pointer, also inside the frames of this site
    host.style.display = 'none'; var e = doc.elementFromPoint(x, y), w = window, dx = 0, dy = 0; try { while (e && e.tagName === 'IFRAME' && e.contentDocument) { var r = e.getBoundingClientRect(); dx += r.left + e.clientLeft; dy += r.top + e.clientTop; w = e.contentWindow; var i = w.document.elementFromPoint(x - dx, y - dy); if (!i) break; e = i; } } catch (x2) { /* another site */ } host.style.display = ''; while (e && e.shadowRoot && e.shadowRoot.elementFromPoint) { var q = e.shadowRoot.elementFromPoint(x - dx, y - dy); if (!q || q === e) break; e = q; } return { el: e || doc.documentElement, win: w, dx: dx, dy: dy };
  }
  function fire(kind, p, o) {
    var w = p.win, C = /^pointer/.test(kind) ? w.PointerEvent : kind === 'wheel' ? w.WheelEvent : /^drag|^drop/.test(kind) ? w.DragEvent : w.MouseEvent, still = /enter$|leave$/.test(kind);
    var i = Object.assign({ bubbles: !still, cancelable: !still, composed: true, view: w, clientX: m.x - p.dx, clientY: m.y - p.dy, screenX: m.x + (window.screenX || 0), screenY: m.y + (window.screenY || 0), button: 0, buttons: m.buttons, movementX: 0, movementY: 0, pointerId: ID, pointerType: 'mouse', isPrimary: true, width: 1, height: 1, pressure: m.buttons ? 0.5 : 0 }, o || {}), e = new C(kind, i);
    if (e.movementX !== i.movementX) ['movementX', 'movementY'].forEach(function (k) { Object.defineProperty(e, k, { value: i[k] }); }); return p.el.dispatchEvent(e);
  }
  function up(e) { var l = []; while (e && e.nodeType === 1) { l.push(e); e = e.parentElement; } return l; }
  function hover(p) {
    if (m.over && m.over.el === p.el) return; var was = m.over, a = was ? up(was.el) : [], b = up(p.el);
    if (was && was.el.isConnected) { ['pointerout', 'mouseout'].forEach(function (k) { fire(k, was, { relatedTarget: p.el }); }); a.filter(function (e) { return b.indexOf(e) < 0; }).forEach(function (e) { ['pointerleave', 'mouseleave'].forEach(function (k) { fire(k, { el: e, win: was.win, dx: was.dx, dy: was.dy }); }); }); }
    ['pointerover', 'mouseover'].forEach(function (k) { fire(k, p, { relatedTarget: was && was.el }); }); b.filter(function (e) { return a.indexOf(e) < 0; }).reverse().forEach(function (e) { ['pointerenter', 'mouseenter'].forEach(function (k) { fire(k, { el: e, win: p.win, dx: p.dx, dy: p.dy }); }); }); m.over = p;
  }
  function place() { arrow.style.transform = 'translate(' + m.x + 'px,' + m.y + 'px)' + (m.buttons ? ' scale(.86)' : ''); }
  function caret(p) { var d = p.win.document, x = m.x - p.dx, y = m.y - p.dy, c; host.style.display = 'none'; try { if (d.caretPositionFromPoint) { c = d.caretPositionFromPoint(x, y); c = c && [c.offsetNode, c.offset]; } else if (d.caretRangeFromPoint) { c = d.caretRangeFromPoint(x, y); c = c && [c.startContainer, c.startOffset]; } } catch (e) { c = null; } host.style.display = ''; return c && c[0] && c[0].nodeType === 3 ? c : null; }
  function move(dx, dy) {
    var x = Math.max(0, Math.min(innerWidth - 1, m.x + dx)), y = Math.max(0, Math.min(innerHeight - 1, m.y + dy)); m.x = x; m.y = y; place();
    var p = at(x, y), mv = { movementX: dx, movementY: dy }, lock = doc.pointerLockElement; if (lock) p = { el: lock, win: window, dx: 0, dy: 0 }; hover(p); arrow.toggleAttribute('hidden', !!lock);
    if (m.drag) { carry(p); return; }
    var to = m.caught && m.caught.isConnected ? Object.assign({}, m.down || p, { el: m.caught }) : p; fire('pointermove', to, mv); var ok = fire('mousemove', p, mv);
    if (m.down && ok) {
      var from = m.down; if (from.lift && Math.hypot(m.x - from.x, m.y - from.y) > 5) { begin(from); return; }
      if (from.range) { slide(from.range, from); return; } if (m.sel) { var c = caret(p); if (c) { try { from.win.getSelection().setBaseAndExtent(m.sel[0], m.sel[1], c[0], c[1]); } catch (e) { /* in another part */ } } }
    }
  }
  function slide(r, p) { var b = r.getBoundingClientRect(), k = Math.max(0, Math.min(1, (m.x - p.dx - b.left) / b.width)), lo = +r.min || 0, hi = r.max === '' ? 100 : +r.max, st = +r.step || 1, v = lo + Math.round(k * (hi - lo) / st) * st; if (String(v) === r.value) return; r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }
  function press(n) {
    n = n || 0; m.buttons = n === 2 ? 2 : 1; place(); var p = at(m.x, m.y); if (doc.pointerLockElement) p = { el: doc.pointerLockElement, win: window, dx: 0, dy: 0 }; hover(p); var now = Date.now(); m.clicks = now - m.last < 450 && m.before === p.el ? m.clicks + 1 : 1; m.last = now; m.before = p.el;
    fire('pointerdown', p, { button: n }); var ok = fire('mousedown', p, { button: n, detail: m.clicks }); p.x = m.x; p.y = m.y; m.down = p; m.sel = null; if (n || !ok) { p.lift = null; return; }
    var f = p.el.closest && p.el.closest('input,textarea,select,button,a[href],[tabindex],[contenteditable=""],[contenteditable=true]'), had = p.win.document.activeElement; if (f) f.focus({ preventScroll: true }); else if (had && had.blur && had !== p.win.document.body) had.blur();
    p.lift = p.el.closest && p.el.closest('[draggable=true],img:not([draggable=false]),a[href]:not([draggable=false])'); if (p.lift && p.lift.getAttribute('draggable') !== 'true' && !kinds.size) p.lift = null; if (p.el.type === 'range') { p.range = p.el; slide(p.el, p); }
    if (!p.lift && !/^(CANVAS|INPUT|SELECT|BUTTON|VIDEO)$/.test(p.el.tagName) && getComputedStyle(p.el).userSelect !== 'none') { p.win.getSelection().removeAllRanges(); m.sel = caret(p); }
  }
  function release(n) {
    n = n || 0; if (!m.down) { m.buttons = 0; return; } var from = m.down, p = at(m.x, m.y); if (doc.pointerLockElement) p = { el: doc.pointerLockElement, win: window, dx: 0, dy: 0 }; m.buttons = 0; m.down = null; place(); if (m.drag) { drop(p); return; }
    var to = m.caught && m.caught.isConnected ? Object.assign({}, from, { el: m.caught }) : p; fire('pointerup', to, { button: n }); fire('mouseup', p, { button: n, detail: m.clicks }); m.caught = null; if (from.range) from.range.dispatchEvent(new Event('change', { bubbles: true }));
    var both = up(from.el).filter(function (e) { return p.el === e || e.contains(p.el); })[0]; if (!both || (m.sel && String(from.win.getSelection()) && Math.hypot(m.x - from.x, m.y - from.y) > 5)) return; var c = Object.assign({}, p, { el: both });
    if (n === 2) { fire('contextmenu', c, { button: 2 }); fire('auxclick', c, { button: 2 }); return; }
    var pick = both.closest && both.closest('select'); if (pick) { try { pick.showPicker(); return; } catch (e) { /* older: the click will do */ } } fire('click', c, { detail: m.clicks }); if (m.clicks === 2) fire('dblclick', c, { detail: 2 });
  }
  /* What is dragged with the drag and drop of HTML */
  function begin(from) { var d; try { d = new from.win.DataTransfer(); } catch (e) { from.lift = null; return; } var s = { el: from.lift, win: from.win, dx: from.dx, dy: from.dy }; if (from.lift.href) d.setData('text/uri-list', from.lift.href); from.lift = null; if (!fire('dragstart', s, { dataTransfer: d })) return; fire('pointercancel', s); m.drag = { from: s, data: d, over: null, ok: false }; carry(at(m.x, m.y)); }
  function carry(p) { var g = m.drag, o = { dataTransfer: g.data }; fire('drag', g.from, o); if (!g.over || g.over.el !== p.el) { if (g.over) fire('dragleave', g.over, o); fire('dragenter', p, o); g.over = p; } g.ok = !fire('dragover', p, o); }
  function drop(p) { var g = m.drag, o = { dataTransfer: g.data }; m.drag = null; if (g.ok) fire('drop', p, o); else if (g.over) fire('dragleave', g.over, o); fire('dragend', g.from, o); }
  /* The browser does not know our pointer, so holding on to it is done here */
  ['setPointerCapture', 'releasePointerCapture', 'hasPointerCapture'].forEach(function (k, i) { var was = Element.prototype[k]; Element.prototype[k] = function (id) { if (id !== ID) return was.apply(this, arguments); if (!i) m.caught = this; else if (i === 1) m.caught = null; else return m.caught === this; }; });

  function wheel(dx, dy) { var p = at(m.x, m.y); if (!fire('wheel', p, { deltaX: dx, deltaY: dy, deltaMode: 0 })) return; var e = p.el; while (e && e !== p.win.document.documentElement) { var s = getComputedStyle(e); if ((e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(s.overflowY) && dy) || (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(s.overflowX) && dx)) { e.scrollBy(dx, dy); return; } e = e.parentElement; } p.win.scrollBy(dx, dy); }

  /* ---------- the fingers on the glass ---------- */
  function wire() {
    var f = {}, g = null, tapped = 0; function n() { return Object.keys(f).length; } function finger() { return (mine.style || set.padStyle) === 'finger'; } function speed() { return (+set.padSpeed || 14) / 10; }
    on(glass, 'pointerdown', function (e) {
      if (e.pointerType === 'mouse') return; e.preventDefault(); glass.setPointerCapture(e.pointerId); f[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (n() === 1) { g = { x: e.clientX, y: e.clientY, at: Date.now(), far: 0, two: false, pressed: false }; if (finger()) { move(e.clientX - m.x, e.clientY - m.y); press(); g.pressed = true; } else if (Date.now() - tapped < 260) { press(); g.pressed = true; g.second = true; } else g.wait = setTimeout(function () { if (g && !g.two && g.far < 9 && !m.held) { press(); g.pressed = true; if (navigator.vibrate) navigator.vibrate(18); } }, 460); }
      else if (g) { clearTimeout(g.wait); if (g.pressed && !g.two && !m.held && g.far < 12) { m.clicks = 0; m.buttons = 0; var d = m.down; m.down = null; m.sel = null; if (d) { fire('pointerup', d); fire('mouseup', d); } g.pressed = false; } g.two = true; }
    });
    on(glass, 'pointermove', function (e) {
      var was = f[e.pointerId]; if (!was || !g) return; e.preventDefault(); var dx = e.clientX - was.x, dy = e.clientY - was.y; was.x = e.clientX; was.y = e.clientY; g.far += Math.abs(dx) + Math.abs(dy);
      if (g.two) { if (n() > 1) wheel(-dx, -dy); return; } if (g.far > 9) clearTimeout(g.wait); if (finger()) { move(e.clientX - m.x, e.clientY - m.y); return; } var fast = Math.min(2.4, 1 + Math.hypot(dx, dy) / 22) * speed(); move(dx * fast, dy * fast);
    });
    function lift(e) {
      if (!f[e.pointerId]) return; delete f[e.pointerId]; if (n() || !g) return; clearTimeout(g.wait); var short = Date.now() - g.at < 320 && g.far < 12;
      if (g.two) { if (short) { press(2); release(2); } } else if (g.pressed) { release(); if (g.second) tapped = 0; } else if (short) { if (!m.held) { press(); release(); tapped = Date.now(); } else hold(false); } g = null;
    }
    on(glass, 'pointerup', lift); on(glass, 'pointercancel', lift); on(glass, 'contextmenu', function (e) { e.preventDefault(); });
    ['touchstart', 'touchmove'].forEach(function (k) { on(glass, k, function (e) { e.preventDefault(); }, { passive: false }); });   // the page behind neither scrolls nor grows
    var ICON = { hold: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2v8H5V9a7 7 0 0 1 7-7Z" fill="currentColor"/></svg>', right: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2v8h7V9a7 7 0 0 0-7-7Z" fill="currentColor"/></svg>', style: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12V5a2 2 0 0 1 4 0v6l5 1a2 2 0 0 1 2 2l-1 6H10l-5-6a2 2 0 0 1 3-2Z"/></svg>', keys: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>' };
    var h = button(ICON.hold, t.hold, function () { hold(!m.held); }), s = button(ICON.style, t.style, function () { keep({ style: finger() ? 'track' : 'finger' }); s.setAttribute('aria-pressed', String(finger())); say(finger() ? t.help2 : t.help); }); h.id = 'hold'; s.setAttribute('aria-pressed', String(finger()));
    bar.append(h, button(ICON.right, t.right, function () { press(2); release(2); }), s, button(ICON.keys, t.board, function () { keys(!k.on, true); }), button('✕', t.off, function () { mouse(false, true); }));
  }
  function hold(on2) { m.held = on2; root.getElementById('hold').setAttribute('aria-pressed', String(on2)); if (on2 && !m.down) press(); if (!on2 && m.down) release(); }
  function mouse(go, chosen) {
    layer(); if (chosen) keep({ mouse: go }); if (go === m.on) return; m.on = go; glass.hidden = bar.hidden = !go; arrow.toggleAttribute('hidden', !go);   // a drawing has no .hidden
    if (go) { if (!m.x) { m.x = innerWidth / 2; m.y = innerHeight / 2; } place(); say((mine.style || set.padStyle) === 'finger' ? t.help2 : t.help); } else { if (m.down) release(); m.held = false; if (m.over) { fire('mouseout', m.over); m.over = null; } }
  }

  /* ---------- the keyboard ---------- */
  var k = { on: false, full: false, wasd: false }, CODE = { ' ': ['Space', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Shift: ['ShiftLeft', 16], Control: ['ControlLeft', 17], Alt: ['AltLeft', 18], Tab: ['Tab', 9], Backspace: ['Backspace', 8], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], '-': ['Minus', 189], '+': ['Equal', 187], ',': ['Comma', 188], '.': ['Period', 190], '/': ['Slash', 191] }, mods = {};
  function code(key) { return CODE[key] || (/^[a-z]$/i.test(key) ? ['Key' + key.toUpperCase(), key.toUpperCase().charCodeAt(0)] : /^[0-9]$/.test(key) ? ['Digit' + key, 48 + +key] : /^F\d+$/.test(key) ? [key, 111 + +key.slice(1)] : [key, key.charCodeAt(0)]); }
  function strike(kind, key, again) {
    var c = code(key), e0 = doc.activeElement, w = window; try { while (e0 && e0.tagName === 'IFRAME' && e0.contentDocument) { w = e0.contentWindow; e0 = w.document.activeElement; } } catch (e) { /* another site */ }
    if (mods.Shift && /^[a-z]$/.test(key)) key = key.toUpperCase(); function send(k2, n) { var e = new w.KeyboardEvent(k2, { key: key, code: c[0], bubbles: true, cancelable: true, composed: true, view: w, repeat: !!again, shiftKey: !!mods.Shift, ctrlKey: !!mods.Control, altKey: !!mods.Alt }); ['keyCode', 'which'].forEach(function (f) { Object.defineProperty(e, f, { get: function () { return n; } }); }); if (k2 === 'keypress') Object.defineProperty(e, 'charCode', { get: function () { return n; } }); return (e0 || w.document.body || w.document.documentElement).dispatchEvent(e); }
    if (/^(Shift|Control|Alt)$/.test(key)) mods[key] = kind === 'keydown'; var ok = send(kind, c[1]); if (kind === 'keydown' && ok && (key.length === 1 || key === 'Enter')) send('keypress', key === 'Enter' ? 13 : key.charCodeAt(0));
  }
  function cap(key, text, cls) {
    var b = button('', key === ' ' ? 'Space' : key), rep, down = false; b.textContent = text || key; if (cls) b.className = cls;
    function off() { if (!down) return; down = false; clearTimeout(rep); clearInterval(rep); b.removeAttribute('aria-pressed'); strike('keyup', b.dataset.now); }
    on(b, 'pointerdown', function (e) { e.preventDefault(); if (down) return; b.setPointerCapture(e.pointerId); down = true; b.dataset.now = b.dataset.key || key; b.setAttribute('aria-pressed', 'true'); strike('keydown', b.dataset.now); rep = setTimeout(function () { rep = setInterval(function () { strike('keydown', b.dataset.now, true); }, 45); }, 420); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (x) { on(b, x, off); }); on(b, 'contextmenu', function (e) { e.preventDefault(); }); on(b, 'touchstart', function (e) { e.preventDefault(); }, { passive: false }); return b;
  }
  function build() {
    var play = doc.createElement('div'), cross = doc.createElement('div'), acts = doc.createElement('div'), all = doc.createElement('div'), A = [['ArrowUp', '▲', 'w', 2, 1], ['ArrowLeft', '◀', 'a', 1, 2], ['ArrowDown', '▼', 's', 2, 2], ['ArrowRight', '▶', 'd', 3, 2]], caps = A.map(function (a) { var b = cap(a[0], a[1]); b.style.gridColumn = a[3]; b.style.gridRow = a[4]; return b; });
    play.id = 'play'; cross.id = 'cross'; acts.id = 'acts'; all.id = 'all'; all.hidden = true; function turn() { k.wasd = !k.wasd; caps.forEach(function (b, i) { b.dataset.key = k.wasd ? A[i][2] : A[i][0]; b.textContent = k.wasd ? A[i][2].toUpperCase() : A[i][1]; }); keep({ wasd: k.wasd }); }
    var w = button('⇄', t.wasd, turn), abc = button('ABC', t.abc, function () { k.full = !k.full; all.hidden = !k.full; abc.setAttribute('aria-pressed', String(k.full)); }), x = button('✕', t.off, function () { keys(false, true); }); w.style.gridArea = '1 / 1'; x.style.gridArea = '1 / 3'; cross.append.apply(cross, caps.concat(w, x)); if (mine.wasd) turn();
    acts.append(cap('Escape', 'Esc'), cap('Control', 'Ctrl'), abc, cap('Shift', 'Shift'), cap('Enter', '↵', ''), cap('z', 'Z'), cap(' ', '␣', 'wide'));
    ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm,.-'].forEach(function (r) { var d = doc.createElement('div'); r.split('').forEach(function (c) { d.append(cap(c, c.toUpperCase())); }); all.append(d); }); all.children[0].append(cap('Backspace', '⌫', 'big')); all.children[2].prepend(cap('Tab', 'Tab', 'big')); all.children[2].append(cap('Alt', 'Alt', 'big')); play.append(cross, acts); board.append(all, play);
  }
  function keys(go, chosen) { layer(); if (chosen) keep({ keys: go }); if (go && !board.children.length) build(); k.on = go; board.hidden = !go; }

  /* ---------- a real one that is connected ---------- */
  on(window, 'pointermove', function (e) { if (e.isTrusted && e.pointerType === 'mouse' && !real.mouse && (e.movementX || e.movementY)) { real.mouse = true; if (m.on) mouse(false); } }, true);
  on(window, 'pointerdown', function (e) { if (e.isTrusted && e.pointerType === 'touch') real.mouse = false; }, true);
  on(window, 'keydown', function (e) { if (!e.isTrusted || !e.code || e.key === 'Unidentified' || e.keyCode === 229 || /^(INPUT|TEXTAREA)$/.test((doc.activeElement || {}).tagName)) return; real.keys = true; if (k.on) keys(false); }, true);

  /* ---------- asking ---------- */
  var due; function later() { clearTimeout(due); due = setTimeout(look, 900); }
  function look() {
    ready.then(function () {
      var h = count(), M = h.mouse, K = h.keys, T = h.touch; [].forEach.call(doc.querySelectorAll('iframe'), function (f) { try { var i = f.contentWindow.Pad && f.contentWindow.Pad.heard(); if (i) { M += i.mouse; K += i.keys; T += i.touch; } } catch (e) { /* another site */ } }); if (T) M = 0;
      sensors(); function wants(what, n, chosen) { var s = set[what] || 'ask'; return !lacks(what === 'pad' ? 'mouse' : 'keys') || s === 'off' || chosen === false ? '' : s === 'on' || chosen ? 'on' : n ? 'ask' : ''; }
      var a = wants('pad', M, mine.mouse), b = wants('keys', K, mine.keys); if (a === 'on' && !m.on) mouse(true); if (b === 'on' && !k.on) keys(true); a = a === 'ask' && !m.on; b = b === 'ask' && !k.on; if (asked || !(a || b)) return; asked = true;
      question(a && b ? t.both : a ? t.mouse : t.keys, function () { if (a) mouse(true, true); if (b) keys(true, true); }, function () { keep(a && b ? { mouse: false, keys: false } : a ? { mouse: false } : { keys: false }); });
    });
  }
  /** An iPhone gives its movement only after a touch and a question, which pages from before do not know */
  var moved = false; function sensors() { var D = window.DeviceMotionEvent, O = window.DeviceOrientationEvent, r = (D && D.requestPermission) || (O && O.requestPermission); if (moved || !heard.move || !r) return; moved = true; var seen = false; on(window, 'devicemotion', function () { seen = true; }, { once: true }); setTimeout(function () { if (!seen) question(t.move, function () { [D, O].forEach(function (C) { if (C && C.requestPermission) C.requestPermission().catch(function () { /* it was refused */ }); }); }, function () { /* the page goes on without them */ }); }, 700); }
  on(window, 'load', function () { heard.ready = true; setTimeout(look, 1200); setTimeout(look, 6000); });
  window.Pad = { mouse: function (go) { ready.then(function () { mouse(go === undefined ? !m.on : go, true); }); }, keys: function (go) { ready.then(function () { keys(go === undefined ? !k.on : go, true); }); }, state: function () { return { mouse: m.on, keys: k.on, touch: touchy(), heard: count(), real: real }; }, look: look };

  /* ---------- Bluetooth in the Android app: its browser has none, the program lends it. As the standard Web Bluetooth ---------- */
  var phone = window.Phone; if (!phone || !phone.bluetooth || navigator.bluetooth) return;
  var calls = {}, next = 1, line = Promise.resolve(), gear = {}, BASE = '-0000-1000-8000-00805f9b34fb'; function uuid(u) { return typeof u === 'number' ? ('0000000' + u.toString(16)).slice(-8) + BASE : /^[0-9a-f]{4}$/i.test(u) ? '0000' + u.toLowerCase() + BASE : String(u).toLowerCase(); }
  function call(op, o) { var run = function () { return new Promise(function (ok, no) { var id = next++; calls[id] = [ok, no]; phone.bluetooth(JSON.stringify(Object.assign({ id: id, op: op }, o))); }); }; return op === 'stop' ? run() : line = line.catch(function () { /* the next goes on */ }).then(run); }
  function view(b) { var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new DataView(a.buffer); } function text(v) { var a = new Uint8Array(v.buffer || v, v.byteOffset || 0, v.byteLength), s = ''; a.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s); }
  window.__bluetooth = function (r) { if (r.event === 'value') { var c = gear[r.device + r.service + r.characteristic]; if (c) { c.value = view(r.value); c.dispatchEvent(new Event('characteristicvaluechanged')); } return; } if (r.event === 'gone') { var d = gear[r.device]; if (d) { d.gatt.connected = false; d.dispatchEvent(new Event('gattserverdisconnected')); } return; } var p = calls[r.id]; if (!p) return; delete calls[r.id]; if (r.error) p[1](new DOMException(r.error, r.name || 'NetworkError')); else p[0](r); };
  function target(o) { var e = new EventTarget(); return Object.assign(e, o); }
  function characteristic(dev, s, c) { var a = { device: dev.id, service: s.uuid, characteristic: c.uuid }, x = target({ service: s, uuid: c.uuid, properties: c.properties, value: null, readValue: function () { return call('read', a).then(function (r) { x.value = view(r.value); x.dispatchEvent(new Event('characteristicvaluechanged')); return x.value; }); }, writeValue: function (v) { return call('write', Object.assign({ value: text(v), response: !!c.properties.write }, a)).then(function () { x.value = view(text(v)); }); }, writeValueWithResponse: function (v) { return call('write', Object.assign({ value: text(v), response: true }, a)).then(function () { /* done */ }); }, writeValueWithoutResponse: function (v) { return call('write', Object.assign({ value: text(v), response: false }, a)).then(function () { /* done */ }); }, startNotifications: function () { return call('notify', Object.assign({ on: true }, a)).then(function () { return x; }); }, stopNotifications: function () { return call('notify', Object.assign({ on: false }, a)).then(function () { return x; }); } }); return gear[dev.id + s.uuid + c.uuid] = gear[dev.id + s.uuid + c.uuid] || x; }
  function some(l, u, what) { l = u === undefined ? l : l.filter(function (x) { return x.uuid === uuid(u); }); if (!l.length) throw new DOMException('No ' + what + ' found', 'NotFoundError'); return l; }
  function service(dev, s) { var x = target({ device: dev, uuid: s.uuid, isPrimary: true, getCharacteristics: function (u) { return Promise.resolve().then(function () { return some(s.characteristics, u, 'characteristics').map(function (c) { return characteristic(dev, x, c); }); }); }, getCharacteristic: function (u) { return x.getCharacteristics(u).then(function (l) { return l[0]; }); } }); return x; }
  function device(d) { if (gear[d.device]) return gear[d.device]; var x = target({ id: d.device, name: d.name || undefined }), known = null; x.gatt = { device: x, connected: false, connect: function () { return call('connect', { device: d.device }).then(function (r) { known = r.services; x.gatt.connected = true; return x.gatt; }); }, disconnect: function () { x.gatt.connected = false; call('disconnect', { device: d.device }).catch(function () { /* it is gone */ }); }, getPrimaryServices: function (u) { return Promise.resolve().then(function () { if (!x.gatt.connected) throw new DOMException('Not connected', 'NetworkError'); return some(known, u, 'services').map(function (s) { return service(x, s); }); }); }, getPrimaryService: function (u) { return x.gatt.getPrimaryServices(u).then(function (l) { return l[0]; }); } }; return gear[d.device] = x; }
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: target({ getAvailability: function () { return Promise.resolve(phone.hasBluetooth()); }, requestDevice: function (o) { o = o || {}; return call('choose', { filters: (o.filters || []).map(function (f) { return { services: (f.services || []).map(uuid), name: f.name || '', prefix: f.namePrefix || '' }; }) }).then(device); } }) });
})();
