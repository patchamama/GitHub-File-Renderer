/* The home of the apps: cards, ways to add one, the repositories of an account, settings. It is the same in the program of the
   computer, in the web app and in the phones; only the host behind it changes: /__app/connect/ (Go), or host.js with IndexedDB.
     ?app=ID opens that app, ?app=ID&settings shows its settings, ?all the cards also in a copy made for one app */
(function () {
  'use strict';
  var REPO = 'patchamama/GitHub-File-Renderer', EXAMPLES = [
    { name: 'exWeb', address: REPO + '/tree/main/examples/web', icon: 'https://raw.githubusercontent.com/' + REPO + '/main/examples/web/icon.svg', hue: 205 },
    { name: 'exGames', address: REPO + '/blob/main/examples/web/games.html', icon: 'https://raw.githubusercontent.com/' + REPO + '/main/examples/web/pictures/games.svg', hue: 25 },
    { name: 'exDevices', address: REPO + '/blob/main/examples/web/devices.html', icon: 'https://raw.githubusercontent.com/' + REPO + '/main/examples/web/pictures/devices.svg', hue: 160 },
    { name: 'exMd', address: REPO + '/blob/main/examples/markdown/README.md', letter: 'M', hue: 265 }];
  // Public pages and games: repositories are kept for use without a network, the websites need it
  var RECS = [
    { title: 'Calibre Chess Viewer', note: 'recChess', address: 'https://patchamama.github.io/calibre-chess-viewer/', letter: '♞', hue: 150 },
    { title: 'Pong', note: 'recKeys', address: 'jakesgordon/javascript-pong/tree/master', letter: '◧', hue: 215 },
    { title: 'Tetris', note: 'recKeys', address: 'jakesgordon/javascript-tetris/tree/master', letter: '▟', hue: 285 },
    { title: 'Racer', note: 'recKeys', address: 'jakesgordon/javascript-racer/blob/master/v4.final.html', letter: '⚑', hue: 5 },
    { title: 'PICO-8', note: 'recPico', address: 'https://www.lexaloffle.com/bbs/?cat=7', letter: '8', hue: 330 }];
  /** What an account is offered of its own: only the repositories it has. The viewer may read the folder of the books, not the key */
  var OWN = { patchamama: [
    { repo: 'chessreader-resources', lends: 'books', title: 'Calibre Chess Viewer', note: 'recBooks', address: RECS[0].address, letter: '♞', hue: 150 },
    { repo: 'calibre-library', title: 'Calibre Library', note: 'recOwn', letter: '▤', hue: 35 },
    { repo: 'fritz_und_fertig_chess_ajedrez', title: 'Fritz & Fertig', note: 'recOwn', letter: '♚', hue: 5 },
    { repo: 'taekwondo-learn-path', path: 'app', title: 'Taekwondo & Hapkido', note: 'recOwn', letter: '道', hue: 215 }] };
  var LANGS = { en: 'English', es: 'Español', de: 'Deutsch', it: 'Italiano', pt: 'Português', fr: 'Français' };
  var SKIN = { win95: 'Windows 95', win2000: 'Windows 2000', macosx: 'Mac OS X', ios: 'iOS', android: 'Android' }, LOOKS = { minimal: '#3455eb', custom: 'linear-gradient(90deg,#e11d48,#f59e0b,#10b981,#3b82f6)', ios: 'linear-gradient(#5ac8fa,#007aff)', android: '#d0bcff', macosx: 'linear-gradient(#cfe4ff,#2f7ce0)', win95: '#008080', win2000: 'linear-gradient(90deg,#0a246a,#a6caf0)', sketch: '#fbf8ef' };
  var $ = function (id) { return document.getElementById(id); }, all$ = function (q) { return [].slice.call(document.querySelectorAll(q)); }, t;
  function el(tag, set) { var e = Object.assign(document.createElement(tag), set || {}); for (var i = 2; i < arguments.length; i++) if (arguments[i]) e.append(arguments[i]); return e; }
  function put(o) { Object.keys(o).forEach(function (k) { $(k).textContent = o[k]; }); }

  /* ---------- the host. An error has .code, as GitHub answers ---------- */
  function wrong(code, text) { var e = new Error(text || code); e.code = code; return e; }
  function whole(d) { d.whole = !d.busy && d.groups.every(function (g) { return !g.want || g.have === g.pieces; }); return d; }
  function pcAsk(what, args, body) {
    return fetch('/__app/connect/' + what + '?' + new URLSearchParams(args || {}), body ? { method: 'POST', headers: { 'X-App': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}).catch(function () { throw wrong(0); }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw wrong(r.status === 502 ? 0 : r.status, d.error); return d; }); });
  }
  var pc = {
    host: true, apps: function () { return pcAsk('apps'); }, open: function (x) { return pcAsk('open', x.id && { app: x.id }, x); }, state: function (id) { return pcAsk('state', { app: id }); }, code: function (id) { return pcAsk('code', { app: id }); }, forget: function (id) { return pcAsk('forget', { app: id }, {}); },
    accounts: function (x) { return pcAsk('accounts', null, x); }, repos: function (q) { return pcAsk('repos', q); }, tree: function (q) { return pcAsk('tree', q); }, prefs: function (p) { return pcAsk('prefs', null, p && { prefs: p }); }, browse: function (url) { return pcAsk('browse', null, { url: url }); }, alone: function (id) { return pcAsk('copy', { app: id }, {}); }, pick: function () { return pcAsk('pick', null, {}); }, update: function (go) { return pcAsk('update', null, go && {}); },
    offline: function (id) { return pcAsk('offline', { app: id }).then(whole); },
    keep: function (id, ids, tick) {   // the program does it; here one only looks
      return pcAsk('offline', { app: id }, { want: ids, drop: true }).then(function look() { return pc.offline(id).then(function (d) { var a = 0, n = 0; d.groups.forEach(function (g) { if (g.want) { a += g.size; n += g.kept; } }); if (tick) tick(n, a); return d.whole ? d : new Promise(function (ok) { setTimeout(ok, 1500); }).then(look); }); });
    }
  };
  var host = window.AppConnection || pc, query = new URLSearchParams(location.search), id = query.get('app') || '', settings = query.has('settings'), without = false, list = [], info = {}, home = '/', prefs = LOOK.last(), about = {}, state = null, VIEWS = ['home', 'recs', 'scanner', 'ask', 'sign', 'device', 'ext', 'repos', 'tree', 'allow', 'wait', 'settings', 'prefs'];

  function show(x) { VIEWS.forEach(function (n) { $(n).hidden = n !== x; }); $('homeGo').hidden = x === 'home'; if (x !== 'scanner') camera(false); window.scrollTo(0, 0); }
  function why(e) { return t['e' + e.code] || e.message || t.e0; }

  /* ---------- words and looks ---------- */
  function words() {
    var l = LANGS[prefs.lang] ? prefs.lang : 'en'; t = window.WORDS[l]; document.documentElement.lang = l;
    put({ homeTitle: t.home, exTitle: t.examples, exHide: t.hide, addHead: t.addTitle, recsGo: t.recs, recsTitle: t.recs, recsText: t.recsText, mineLabel: t.mine, scanLabel: t.scan, scanText: t.scanText, askLabel: t.address, askText: t.addressText, localLabel: t.local, localText: t.localText, scanTitle: t.scan, picture: t.picture, codeLabel: t.code, codeGo: t.open, whereLabel: t.where, whereHelp: t.whereHelp, keyLabel: t.key, keyHelp: t.keyHelp, makeOne: t.make, deployLabel: t.deploy, deployText: t.deployText, askGo: t.open,
      signTitle: t.mine, system: t.system, systemText: t.systemText, withKey: t.withKey, accountKey: t.accountKey, makeAll: t.makeAll, signGo: t.signIn, reposTitle: t.mine, signOut: t.signOut, allLabel: t.all, whole: t.whole, published: t.deploy, filesLabel: t.files, treeBack: '← ' + t.back, allowTitle: t.allow, allowText: t.allowText, allowGo: t.allowGo, allowNo: t.allowNo, waitTitle: t.wait, waitText: t.waitText, early: t.early,
      extAsk: t.extAsk, extTitle: t.extTitle, extLead: t.extLead, githubGo: t.github, githubText: t.githubText, deviceTitle: t.github, deviceText: t.deviceText, deviceGo: t.deviceGo, choose: t.choose,
      setOpen: t.open, aloneLabel: t.alone, alone: t.aloneGo, offLabel: t.off, offText: t.offText, offGo: t.offGo, shareLabel: t.share, shareText: t.shareText, share: t.shareGo, ownTitle: t.ownKey, ownMake: t.make, ownPaste: t.paste, ownGo: t.use, forgetLabel: t.forget, forgetText: t.forgetText, forget: t.forgetGo,
      padHead: t.padHead, padLabel: t.padMouse, keysLabel: t.padKeys, padStyleLabel: t.padStyle, padSpeedLabel: t.padSpeed, padText: t.padText, sourceLabel: t.source, updatesLabel: t.updates, autoCheckLabel: t.autoCheck, autoTakeLabel: t.autoTake, prefsTitle: t.settings, langLabel: t.language, modeLabel: t.mode, skinLabel: t.skin, accentLabel: t.accent, radiusLabel: t.radius, fontLabel: t.font, browserLabel: host.browsers ? t.openWith : t.browser, browserText: host.browsers ? t.openText : t.browserText, viewLabel: t.view, jumpNo: t.jumpNo, jumpGet: t.jumpGet, exShow: t.showEx, check: t.check, newsGo: t.update, newsNo: t.later });
    all$('.back').forEach(function (b) { b.textContent = '← ' + t.back; }); $('prefsGo').setAttribute('aria-label', t.settings); $('homeGo').setAttribute('aria-label', t.home); $('homeGo').title = t.home; $('signMore').setAttribute('aria-label', t.withKey);
    ['search', 'filter'].forEach(function (k) { var w = k === 'search' ? t.search : t.filter; $(k).placeholder = w; $(k).setAttribute('aria-label', w); }); $('account').setAttribute('aria-label', t.account);
  }
  function options(box, all, now) { box.replaceChildren.apply(box, all.map(function (o) { return el('option', { value: o[0], textContent: o[1], selected: o[0] === (now || '') }); })); }
  function day(d, time) { try { return new Date(d).toLocaleString(document.documentElement.lang, time ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }); } catch (e) { return ''; } }
  function called() { return t.version.replace('{0}', about.version) + (about.date ? ' · ' + day(about.date + 'T12:00') : ''); }
  /** When this version came to this device: the day it was seen here for the first time */
  function since() { var had = {}; try { had = JSON.parse(localStorage.getItem('since')) || {}; if (had.version !== about.version) { had = { version: about.version, at: Date.now() }; localStorage.setItem('since', JSON.stringify(had)); } } catch (e) { had = { at: Date.now() }; } return day(had.at, true); }
  function set(change) { Object.assign(prefs, change); LOOK.put(prefs); words(); host.prefs(prefs).catch(function () { /* it stays in this browser */ }); preferences(); }
  function preferences() {
    options($('lang'), Object.keys(LANGS).map(function (k) { return [k, LANGS[k]]; }), prefs.lang || 'en'); options($('mode'), [['', t.auto], ['light', t.light], ['dark', t.dark]], prefs.mode); options($('font'), [['', t.fontSans], ['serif', t.fontSerif], ['mono', t.fontMono], ['hand', t.fontHand]], prefs.font);
    $('accent').value = prefs.accent || '#3455eb'; $('radius').value = prefs.radius === undefined ? 16 : prefs.radius; $('own2').hidden = prefs.skin !== 'custom'; $('exShow').hidden = !prefs.hide;
    $('skins').replaceChildren.apply($('skins'), LOOK.skins.map(function (k) { var i = el('i'), b = el('button', { type: 'button', onclick: function () { set({ skin: k }); $('skins').querySelector('[aria-pressed=true]').focus(); } }, i, SKIN[k] || t[k]); i.style.background = LOOKS[k]; b.setAttribute('aria-pressed', String((prefs.skin || 'minimal') === k)); return b; }));
    var ask = [['ask', t.padAsk], ['on', t.padOn], ['off', t.padOff]]; options($('pad'), ask, prefs.pad || 'ask'); options($('keys'), ask, prefs.keys || 'ask'); options($('padStyle'), [['track', t.padTrack], ['finger', t.padFinger]], prefs.padStyle || 'track'); $('padSpeed').value = prefs.padSpeed || 14;
    $('source').checked = !!prefs.source; $('autoCheck').checked = !prefs.nocheck; $('autoTake').checked = renews(); $('autoTake').disabled = !!prefs.nocheck;
    options($('view'), [['', t.viewGrid], ['small', t.viewSmall], ['list', t.viewList], ['details', t.viewDetails]], prefs.view);
    var w = host.browsers; $('browserRow').hidden = !about.browsers && !w; if (w) options($('browser'), (w.auto ? [['', t.openAuto], ['here', t.openHere]] : [['', t.openHere]]).concat(w.list), prefs.browser); if (about.browsers) options($('browser'), [['', t.browserAuto + (about.browsers[0] ? ' (' + about.browsers[0].name + ')' : '')]].concat(about.browsers.map(function (b) { return [b.id, b.name]; }), [['system', t.browserTabs]]), prefs.browser);
    about.version && put({ version: called(), updated: t.updated.replace('{0}', since()) }); $('check').hidden = !host.update; $('checkState').textContent = '';
  }
  ['lang', 'mode', 'view', 'font', 'browser', 'accent', 'pad', 'keys', 'padStyle'].forEach(function (k) { $(k).addEventListener('change', function () { var c = {}; c[k] = this.value; set(c); if (k === 'browser') elsewhere(true); }); }); $('radius').addEventListener('change', function () { set({ radius: +this.value }); });
  $('padSpeed').addEventListener('change', function () { set({ padSpeed: +this.value }); });
  $('source').addEventListener('change', function () { set({ source: this.checked }); });
  $('autoCheck').addEventListener('change', function () { set({ nocheck: !this.checked }); }); $('autoTake').addEventListener('change', function () { set({ auto: this.checked }); });
  $('prefsGo').addEventListener('click', function () { if (!$('prefs').hidden) return cards(); preferences(); show('prefs'); }); $('exShow').addEventListener('click', function () { set({ hide: false }); }); $('exHide').addEventListener('click', function () { set({ hide: true }); cards(); });

  /* ---------- the cards ---------- */
  function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function card(title, icon, letter, tone, open, more, note, source) {
    var i = el('i', { textContent: letter || title.slice(0, 1).toUpperCase() }); i.style.setProperty('--hue', tone === undefined ? hue(title) : tone);
    var pic = icon ? el('img', { alt: '', src: icon, onerror: function () { pic.replaceWith(i); } }) : i, li = el('li', {}, el('button', { type: 'button', className: 'card', onclick: open }, pic, el('span', { textContent: title }), note && el('small', { textContent: note }), source && el('small', { className: 'from', textContent: source })));
    if (more) { var g = el('button', { type: 'button', className: 'gear', onclick: more, innerHTML: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/></svg>' }); g.setAttribute('aria-label', t.appSettings.replace('{0}', title)); li.append(g); }
    return li;
  }
  /** Where an app comes from, to be read: owner/name and its page */
  function said(f) { var p = String(f || '').split('|'); return p.length < 3 ? String(f || '').replace(/^https?:\/\//, '').replace(/\/$/, '') : p[0] + (p[2] ? ' · ' + p[2] : ''); }
  /** What is already among the apps is not offered again */
  function from(a) { a = String(a).replace(/^https:\/\/github\.com\//, ''); var m = /^([^/]+\/[^/]+)\/(?:tree|blob)\/([^/]+)\/?(.*)$/.exec(a); return (m && !/^https:/.test(a) ? [m[1], m[2], m[3]].join('|') : a).replace(/\/+$/, '').toLowerCase(); }
  function fresh(all) { var had = list.map(function (a) { return String(a.from || '').replace(/\/+$/, '').toLowerCase(); }); return all.filter(function (x) { var i = had.indexOf(from(x.address)); return i < 0 || (x.lends && !list[i].lends); }); }
  /** The account of the person that has recommendations of its own, signed in here or only known by the computer */
  function owner() { return seen.accounts.map(function (a) { return a.login; }).concat(seen.found || []).filter(function (l) { return OWN[l.toLowerCase()]; })[0] || ''; }
  function recommended() {
    var who = owner(); if (!who) return Promise.resolve(RECS);
    return (seen.accounts.some(function (a) { return a.login === who; }) ? Promise.resolve() : host.accounts({ system: true }).then(function (a) { seen = a; })).then(function () { return host.repos({ account: who }); }).then(function (d) {
      var own = []; OWN[who.toLowerCase()].forEach(function (x) { d.repos.forEach(function (r) {
        if (r.full_name.toLowerCase() === (who + '/' + x.repo).toLowerCase()) own.push(Object.assign({}, x, { account: who, address: x.address || r.full_name + '/tree/' + r.default_branch + (x.path ? '/' + x.path : ''), lends: x.lends && r.full_name + '/' + x.lends }));
      }); });
      return own.concat(RECS.filter(function (x) { return !own.some(function (o) { return o.address === x.address; }); }));
    }).catch(function () { return RECS; });
  }
  function cards() {
    direct = false;
    id = ''; settings = false; without = false; history.replaceState(null, '', location.pathname);
    return host.apps().then(function (d) {
      list = d.apps; info = d; document.title = t.home; $('brand').textContent = d.title || 'Apps'; show('home');
      $('mineBox').hidden = !list.length; $('cards').replaceChildren.apply($('cards'), list.map(function (a) { return card(a.title, a.icon, '', undefined, function () { go(a.id, false); }, function () { go(a.id, true); }, null, said(a.from)); }));
      var left = fresh(EXAMPLES); $('exBox').hidden = !!prefs.hide || !!d.preset || !left.length; $('examples').replaceChildren.apply($('examples'), left.map(function (x) { return card(t[x.name], x.icon, x.letter, x.hue, function () { add({ address: x.address }); }); }));
      $('recsGo').hidden = !!d.preset || !fresh(RECS).length; $('ways').hidden = false; $('foot').textContent = about.version ? called() : ''; $('mineWay').hidden = !!d.preset; $('localWay').hidden = !host.pick || !!d.preset; $('mineText').textContent = t.mineText; $('extWay').hidden = !ext || !!d.preset; if (ext) put({ extLabel: ext.here() ? t.extOpen : t.extTitle, extText: ext.here() ? t.extOpenText : t.extText });
      if (!d.preset) host.accounts().then(function (a) { var f = (a.found || []).join(', '); $('mineText').textContent = a.accounts.length ? a.accounts.map(function (x) { return x.login; }).join(', ') : f ? t.found.replace('{0}', f) : t.mineText; seen = a; if (owner()) $('recsGo').hidden = false; }).catch(function () { /* later */ });
      if (d.preset && !list.length) ask();
    }).catch(function (e) { show('home'); put({ mineText: why(e) }); });
  }
  $('recsGo').addEventListener('click', function () {
    show('wait'); put({ waitTitle: t.recs, waitText: '' });
    recommended().then(function (all) { $('recList').replaceChildren.apply($('recList'), fresh(all).map(function (x) { return card(x.title, '', x.letter, x.hue, function () { add({ address: x.address, title: x.title, account: x.account, lends: x.lends, own: true }); }, null, t[x.note]); })); show('recs'); });
  });
  function go(x, set) { id = x; settings = set; without = false; history.replaceState(null, '', '?app=' + id + (set ? '&settings' : '')); var m = document.querySelector('link[rel=manifest]'); if (m) m.href = 'manifest.webmanifest?app=' + id; return look(); }
  all$('.back').forEach(function (b) { b.addEventListener('click', cards); }); $('logo').addEventListener('click', cards); $('homeGo').addEventListener('click', cards);

  /* ---------- another browser, on phones ---------- */
  /** The address that takes along what is open here: a QR as it came, or the app that was asked for. What is after the # reaches no server */
  function here() {
    if (linked()) return Promise.resolve(location.href); var one = id; if (!one) return Promise.resolve(SITE);
    return host.code(one).then(function (d) { return d.code; }, function () { return host.state(one).then(function (s) { return s.repo ? word({ repo: s.repo, ref: s.ref, path: s.path }) : ''; }); }).then(function (w) { return SITE + (w && '#' + w); }).catch(function () { return SITE; });
  }
  /** Goes to the browser that was chosen, once in each visit. No page can ask whether another program is installed: Bluefy is offered,
      and goes by itself from the first time that it did open. It says whether it is leaving */
  function elsewhere(chosen) {
    var w = host.browsers, to = prefs.browser || (w && w.auto) || ''; $('jump').hidden = true; if (!w || !to || to === 'here' || to === w.here || (!chosen && w.been())) return false;
    var sure = chosen ? !!prefs.browser : !!prefs.browser || w.known(), name = w.list.filter(function (x) { return x[0] === to; })[0][1]; if (!sure && w.refused()) return false;
    var at = here(); put({ jumpTitle: t.jump.replace('{0}', name), jumpText: sure || to !== 'bluefy' ? t.jumpText.replace('{0}', name) : t.jumpBluefy, jumpGo: t.jumpGo.replace('{0}', name) }); $('jumpGet').hidden = to !== 'bluefy'; $('jump').hidden = false;
    $('jumpGo').onclick = function () { at.then(function (u) { w.go(to, u); }); }; if (sure) at.then(function (u) { w.go(to, u); }); return sure;
  }
  $('jumpNo').addEventListener('click', function () { $('jump').hidden = true; if (host.browsers) host.browsers.refuse(); });

  /* ---------- opening one ---------- */
  /** Going back from an app shows the cards. When it was opened by its own icon there is nothing behind it */
  function leave() { if (direct) { location.replace(home); return; } history.replaceState(null, '', location.pathname); location.assign(home); }
  var direct = !!id && !settings;
  window.addEventListener('pageshow', function (e) { if (e.persisted) { direct = false; cards(); } });
  function look() {
    return host.state(id).then(function (s) {
      home = s.home; state = s; document.title = s.title;
      if (settings) return details(s);
      if (s.asksBackend && !without) { show('allow'); return; }
      document.querySelector('div.wait').hidden = !!s.fail; $('early').hidden = true;
      if (s.fail) { show('wait'); put({ waitTitle: s.title, waitText: s.fail }); return; }
      if (!s.ready && !without) { show('wait'); put({ waitTitle: s.title, waitText: t[s.step === 'files' ? 'filesStep' : s.step] || t.waitText }); setTimeout(look, 700); return; }
      if (host.web && !without) return first();
      leave();
    }).catch(function (e) { if (e.code === 404 && !list.length) return cards(); if (e.code === 401 || e.code === 404) return ask(null, e); show('wait'); document.querySelector('div.wait').hidden = true; put({ waitTitle: t.wait, waitText: why(e) }); });
  }
  function add(x) {
    show('wait'); put({ waitTitle: t.wait, waitText: t.waitText }); $('early').hidden = true; document.querySelector('div.wait').hidden = false;
    return host.open(x).then(function (a) { $('code').value = $('token').value = $('address').value = ''; list = list.length ? list : [a]; return go(a.id, false); }).catch(function (e) { var at = e.code === 404 || e.code === 401 ? onGitHub(x) : ''; if (at && !x.account && !x.token && ext && ext.here()) return ext.open(at).catch(function (o) { ask(x, o); }); if (x.account && !x.own) { show('tree'); $('treeState').textContent = why(e); } else ask(x, e); });
  }
  /* ---------- the extension of the browser: private repositories with the session of github.com, without a key ---------- */
  var ext = host.extension && host.extension.kind ? host.extension : null, wanted = '';
  /** What was asked for, as an address of github.com, or '' when it is something else */
  function onGitHub(x) {
    var w = String((x && (x.code || x.address)) || ''), c; try { c = /^app1\./.test(w) ? JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(w.slice(5).replace(/-/g, '+').replace(/_/g, '/')), function (y) { return y.charCodeAt(0); }))) : null; } catch (e) { return ''; }
    if (!c) { var m = /^(?:https?:\/\/(?:www\.)?github\.com\/)?([\w-]+\/[\w.-]+?)(?:\.git)?(?:\/(?:tree|blob)\/([^?#]+))?\/?(?:[?#].*)?$/.exec(w.trim()); return m ? 'https://github.com/' + m[1] + (m[2] ? '/tree/' + m[2] : '') : ''; }
    return c.repo ? 'https://github.com/' + c.repo + (c.ref ? '/tree/' + c.ref + (c.path ? '/' + String(c.path).split('/').map(encodeURIComponent).join('/') : '') : '') : '';
  }
  function offer(url) {   // how to put it in this browser. No page may install one from a file: it is unpacked by hand until a shop has it
    wanted = url || ''; ext.later(wanted); show('ext'); put({ extGet: t.wait, extNote: '' }); $('extSteps').replaceChildren(); $('extGet').disabled = true;
    return ext.about().then(function (v) {
      var fox = ext.kind === 'firefox', one = v.store || (fox && v.signed), page = { edge: 'edge://extensions', brave: 'brave://extensions' }[ext.browser] || 'chrome://extensions', from = v.store || ext.files + (fox ? one ? 'firefox.xpi' : 'firefox-unsigned.zip' : 'chrome.zip');
      $('extGet').disabled = false; $('extGet').onclick = function () { ext.later(wanted); if (v.store) host.browse(from); else location.assign(from); }; put({ extGet: one ? t.extInstall : t.extGet, extNote: t.extNote });
      $('extSteps').replaceChildren.apply($('extSteps'), (one ? [] : fox ? [t.extFox1, t.extFox2] : [t.extStep1.replace('{0}', page), t.extStep2, t.extStep3]).map(function (w, i) {
        var li = el('li', { textContent: w }); if (one || fox || i) return li;   // a page may not open that address: it is copied
        var b = el('button', { type: 'button', className: 'plain', textContent: '⧉ ' + page }); b.onclick = function () { navigator.clipboard.writeText(page).then(function () { b.textContent = '✓ ' + page; }); }; li.append(' ', b); return li;
      }));
      if (!one && !fox) put({ extNote: t.extNote + ' ' + t.extWhy });
      var show = $('extShow'); show.hidden = one || fox; if (!show.hidden) { show.src = ext.files + 'steps-' + (LANGS[prefs.lang] ? prefs.lang : 'en') + '.gif'; show.alt = [t.extStep1.replace('{0}', page), t.extStep2].join(' '); }
    }).catch(function (e) { put({ extGet: t.extGet, extNote: why(e) }); });
  }
  $('goExt').addEventListener('click', function () { if (ext.here()) ext.open('').catch(function (e) { put({ extText: why(e) }); }); else offer(''); });
  $('extGo').addEventListener('click', function () { if (ext.here()) ext.open(wanted).catch(function (e) { $('fail').textContent = why(e); }); else offer(wanted); });

  function ask(x, e) {
    wanted = e && (e.code === 404 || e.code === 401) ? onGitHub(x) : ''; $('extBox').hidden = !ext || !wanted || (ext.mobile && ext.kind !== 'firefox'); if (ext) $('extGo').textContent = ext.here() ? t.extOpen : t.extTitle;
    put({ askTitle: info.preset ? t.key : t.address, askLead: info.preset ? t.preset : '' }); $('whereRow').hidden = $('deployRow').hidden = !!info.preset; $('fail').textContent = e ? why(e) : ''; if (x && x.address) $('address').value = x.address; if (x && x.code) $('address').value = plain(x.code); show('ask'); (!$('extBox').hidden ? $('extGo') : info.preset || (e && (e.code === 404 || e.code === 401)) ? $('token') : $('address')).focus();
  }
  $('goAsk').addEventListener('click', function () { ask(); });
  $('goLocal').addEventListener('click', function () { $('goLocal').disabled = true; host.pick().then(function (d) { if (d.path) return add({ local: d.path }); }).catch(function (e) { $('localText').textContent = why(e); }).then(function () { $('goLocal').disabled = false; }); });
  $('ask').addEventListener('submit', function (e) { e.preventDefault(); var w = bare($('address').value), x = { token: $('token').value, deploy: $('deploy').checked }; x[/^app1\./.test(w) || info.preset ? 'code' : 'address'] = w; add(x); });
  $('allow').addEventListener('submit', function (e) { e.preventDefault(); show('wait'); host.open({ id: id, keep: true, backend: true }).then(look).catch(function (e) { put({ waitText: why(e) }); }); });
  $('allowNo').addEventListener('click', function () { without = true; look(); }); $('setOpen').addEventListener('click', function () { go(id, false); });

  /* ---------- keys: GitHub only makes them on its page, which can be opened filled in ---------- */
  function keyPage(repo) {
    var n = repo ? repo.split('/')[1] : '', p = new URLSearchParams({ name: ('Apps ' + (n || 'all')).slice(0, 40), description: repo ? 'Reads ' + repo + ' and nothing else' : 'Reads repositories', expires_in: '365', contents: 'read', pages: 'read' }); if (repo) p.set('target_name', repo.split('/')[0]);
    waiting = true; return host.browse('https://github.com/settings/personal-access-tokens/new?' + p);
  }
  var waiting = false;
  window.addEventListener('focus', function () {   // coming back from GitHub: the key that was copied is put in its place
    var into = [['settings', 'ownToken'], ['ask', 'token'], ['sign', 'accountToken']].filter(function (p) { return !$(p[0]).hidden; })[0]; if (!waiting || !into || !navigator.clipboard || !navigator.clipboard.readText) return;
    navigator.clipboard.readText().then(function (w) { if (/^github_pat_\w+$/.test(w.trim())) { $(into[1]).value = w.trim(); waiting = false; navigator.clipboard.writeText('').catch(function () { /* it stays there */ }); } }).catch(function () { /* it is pasted by hand */ });
  });
  function repoOf(s) { var m = /^(?:https?:\/\/(?:www\.)?github\.com\/)?([\w-]+\/[\w.-]+)/.exec(String(s).trim()); return m ? m[1].replace(/\.git$/, '') : ''; }
  $('makeOne').addEventListener('click', function () { keyPage(repoOf($('address').value)); }); $('makeAll').addEventListener('click', function () { keyPage(''); });

  /* ---------- accounts and their repositories ---------- */
  var seen = { accounts: [] }, repos = [], shown = null, turn = 0;
  function sign() { turnIn++; $('systemBox').hidden = !host.host; $('githubBox').hidden = !host.github; $('signFail').textContent = ''; show('sign'); }
  function signed(x) { $('signFail').textContent = ''; $('system').disabled = $('signGo').disabled = true; return host.accounts(x).then(function (a) { seen = a; $('accountToken').value = ''; mine(); }).catch(function (e) { show('sign'); $('systemBox').hidden = !host.host; $('signFail').textContent = why(e); }).then(function () { $('system').disabled = $('signGo').disabled = false; }); }
  $('goMine').addEventListener('click', function () { if (seen.accounts.length) return mine(); if ((seen.found || []).length) { show('wait'); put({ waitTitle: t.mine, waitText: '' }); return signed({ system: true }); } sign(); });
  $('system').addEventListener('click', function () { signed({ system: true }); }); $('signForm').addEventListener('submit', function (e) { e.preventDefault(); signed({ token: $('accountToken').value }); }); $('signMore').addEventListener('click', sign);
  /* Signing in with GitHub, only to read: the GitHub App shows a short code, and it is written in github.com */
  var turnIn = 0;
  $('githubGo').addEventListener('click', function () {
    if (!host.github.can()) { if (ext) return offer(''); $('signFail').textContent = t.githubNo; return; }
    var now = ++turnIn, going = function () { return now === turnIn && !$('device').hidden; }; show('device'); put({ deviceCode: '…', deviceState: '' }); $('deviceGo').disabled = true;
    host.github.start().then(function (d) {
      if (!going()) return; put({ deviceCode: d.user_code, deviceState: t.deviceWait }); $('deviceGo').disabled = false;
      $('deviceGo').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText(d.user_code).catch(function () { /* it is typed by hand */ }); host.browse('https://github.com/login/device'); };
      return host.github.wait(d, going).then(function (k) { return host.accounts({ token: k }); }).then(function (a) { seen = a; mine(); });
    }).catch(function (e) { if (e.code === -3 || !going()) return; $('deviceGo').disabled = true; put({ deviceCode: '', deviceState: e.code === -2 ? t.deviceEnd + (e.message ? ' (' + e.message + ')' : '') : why(e) }); });
  });
  $('choose').addEventListener('click', function () { host.browse(host.github.choose); chose = true; });
  var chose = false; window.addEventListener('focus', function () { if (chose && !$('repos').hidden) { chose = false; find(); } });
  $('signOut').addEventListener('click', function () { host.accounts({ forget: $('account').value }).then(function (a) { seen = a; cards(); }); });
  function mine() { options($('account'), seen.accounts.map(function (a) { return [a.login, a.login]; }), seen.accounts.length && seen.accounts[0].login); $('account').hidden = $('signOut').hidden = !seen.accounts.length; $('everywhere').checked = !seen.accounts.length; show('repos'); return find(); }
  function when(s) { try { return new Date(s).toLocaleDateString(document.documentElement.lang); } catch (e) { return ''; } }
  function find() {
    $('chooseBox').hidden = !host.github || !seen.accounts.some(function (a) { return a.app && a.login === $('account').value; });
    var now = ++turn, wide = $('everywhere').checked, q = $('search').value.trim(); $('reposState').textContent = wide && !q ? t.typeName : t.waitText; $('repoList').replaceChildren(); if (wide && !q) return;
    return host.repos(wide ? { account: $('account').value, all: '1', q: q } : { account: $('account').value }).then(function (d) { if (now !== turn) return; repos = d.repos || []; draw(); }).catch(function (e) { if (now === turn) $('reposState').textContent = why(e); });
  }
  function draw() {
    var q = $('everywhere').checked ? '' : $('search').value.trim().toLowerCase(), some = repos.filter(function (r) { return !q || (r.full_name + ' ' + (r.description || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 200); $('reposState').textContent = some.length ? '' : t.none;
    $('repoList').replaceChildren.apply($('repoList'), some.map(function (r) { return el('li', {}, el('button', { type: 'button', onclick: function () { inside(r.full_name); } }, el('b', { textContent: r.full_name }), r.private && el('em', { textContent: t.private }), el('small', { textContent: [r.description, when(r.pushed_at)].filter(Boolean).join(' · ') }))); }));
  }
  var typing; $('search').addEventListener('input', function () { if (!$('everywhere').checked) return draw(); clearTimeout(typing); typing = setTimeout(find, 450); }); $('everywhere').addEventListener('change', find); $('account').addEventListener('change', find); $('treeBack').addEventListener('click', function () { show('repos'); });
  function inside(name) {
    put({ treeTitle: name.split('/')[1], treeAbout: '', treeState: t.waitText }); $('fileList').replaceChildren(); $('filter').value = ''; shown = { name: name, files: [] }; show('tree');
    return host.tree({ account: $('account').value, repo: name }).then(function (d) { shown = { name: d.repo.full_name, ref: d.repo.default_branch, files: d.files || [] }; put({ treeAbout: d.repo.description || name }); pages(); }).catch(function (e) { $('treeState').textContent = why(e); });
  }
  function pages() {
    var q = $('filter').value.trim().toLowerCase(), some = shown.files.filter(function (f) { return f.toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { var p = /\.(html?|md|markdown)$/i; return p.test(b) - p.test(a) || a.split('/').length - b.split('/').length || a.localeCompare(b); }).slice(0, 300); $('treeState').textContent = shown.files.length ? some.length ? '' : t.none : t.noPages;
    $('fileList').replaceChildren.apply($('fileList'), some.map(function (f) { var n = f.lastIndexOf('/'); return el('li', {}, el('button', { type: 'button', onclick: function () { pick(f); } }, el('b', { textContent: f.slice(n + 1) }), n > 0 && el('small', { textContent: f.slice(0, n) }))); }));
  }
  $('filter').addEventListener('input', pages);
  function pick(f) { return add({ code: word({ repo: shown.name, ref: shown.ref, path: f || '' }), account: $('account').value }); }
  $('whole').addEventListener('click', function () { pick(''); }); $('published').addEventListener('click', function () { add({ address: shown.name, deploy: true, account: $('account').value }); });
  /** What a code without a key says, as an address that can be read */
  function plain(w) { try { var c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(w.slice(5).replace(/-/g, '+').replace(/_/g, '/')), function (x) { return x.charCodeAt(0); }))); return c.site || (c.token ? w : 'https://github.com/' + c.repo + (c.ref ? '/tree/' + c.ref + (c.path ? '/' + c.path : '') : '')); } catch (e) { return w; } }
  function word(c) { return 'app1.' + btoa(String.fromCharCode.apply(null, new TextEncoder().encode(JSON.stringify(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

  /* ---------- the camera ---------- */
  /* A QR holds a link, so that the camera of any phone opens it too; what matters is after the #, which no server receives */
  var SITE = host.web ? new URL('./', location.href).href : 'https://patchamama.github.io/GitHub-File-Renderer/app/';
  function bare(w) { return String(w).trim().replace(/^https?:\/\/\S*#(?=app1\.)/, ''); }
  var stream = null, eye = document.createElement('canvas');
  function read(source, w, h) {
    if (!w || !h) return ''; var k = Math.min(1, 1200 / Math.max(w, h)), g = eye.getContext('2d', { willReadFrequently: true }); eye.width = Math.round(w * k); eye.height = Math.round(h * k); g.drawImage(source, 0, 0, eye.width, eye.height);
    var d = g.getImageData(0, 0, eye.width, eye.height), q = window.jsQR(d.data, d.width, d.height); return q ? bare(q.data) : '';
  }
  function known(w) { return /^app1\./.test(w) || /^https:\/\/[^\s/]+\.[^\s]+$/.test(w); }
  function scanned(w) { add(/^app1\./.test(w) ? { code: w } : { address: w }); }
  function camera(on) {
    if (!on) { if (stream) stream.getTracks().forEach(function (x) { x.stop(); }); stream = null; $('video').hidden = true; return; }
    $('scanFail').textContent = ''; show('scanner'); var m = navigator.mediaDevices;
    (m && m.getUserMedia ? m.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }) : Promise.reject()).then(function (s) {
      if ($('scanner').hidden) { s.getTracks().forEach(function (x) { x.stop(); }); return; } stream = s; $('video').hidden = false; $('video').srcObject = s; $('video').play();
      (function next() { if (!stream) return; var w = read($('video'), $('video').videoWidth, $('video').videoHeight); if (known(w)) { camera(false); scanned(w); return; } setTimeout(next, 220); })();
    }).catch(function () { $('scanFail').textContent = t.noCamera; });
  }
  $('goScan').addEventListener('click', function () { camera(true); }); $('picture').addEventListener('click', function () { $('file').click(); }); $('codeForm').addEventListener('submit', function (e) { e.preventDefault(); scanned(bare($('code').value)); });
  $('file').addEventListener('change', function () {
    var f = $('file').files[0], im = new Image(); if (!f) return; $('file').value = '';
    im.onload = function () { var w = read(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(im.src); if (known(w)) scanned(w); else $('scanFail').textContent = t.noQr; };
    im.onerror = function () { $('scanFail').textContent = t.noQr; }; im.src = URL.createObjectURL(f);
  });

  /* ---------- the settings of an app ---------- */
  function details(s) {
    put({ setTitle: s.title, aloneText: host.web ? t.alonePhone : t.aloneText, aloneState: '', shareFail: '' }); $('shared').hidden = $('own').hidden = true; $('share').hidden = false; $('aloneBox').hidden = !!(info.single && !query.has('all')); $('shareBox').hidden = !!s.local; $('offline').hidden = !!s.site; show('settings'); offline();
  }
  function size(n) { return n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB'; }
  /** In the browser the first visit brings what is needed to go on without a network */
  function first() {
    return host.offline(id).then(function (d) {
      if (d.whole || !navigator.onLine) return leave();
      show('wait'); put({ waitTitle: t.saving, waitText: t.savingText }); $('early').hidden = false; $('early').onclick = leave;
      return host.keep(id, null, function (n, all) { put({ waitTitle: t.saving + ' ' + Math.floor(n / all * 100) + ' %' }); }).then(leave, function (e) { if (e.name === 'QuotaExceededError') put({ waitText: t.full }); else leave(); });
    });
  }
  function offline() {
    return host.offline(id).then(function (d) {
      $('groups').replaceChildren.apply($('groups'), d.groups.map(function (g) {
        var i = el('input', { type: 'checkbox', value: g.id, checked: g.want }), l = document.documentElement.lang; return el('label', { className: 'check' }, i, el('span', { textContent: (g.title && (g.title[l] || g.title.en)) || g.id }, el('small', { textContent: ' · ' + size(g.size) + (g.have === g.pieces ? ' ✓' : '') })));
      }));
      $('offGo').hidden = !d.groups.length; $('offState').textContent = d.whole ? t.offAll : '';
    });
  }
  $('offGo').addEventListener('click', function () {
    var ids = all$('#groups input:checked').map(function (i) { return i.value; }); $('offGo').disabled = true; $('bar2').hidden = false;
    host.keep(id, ids, function (n, all) { $('bar2').max = all || 1; $('bar2').value = n; $('offState').textContent = t.offPart.replace('{0}', size(n)).replace('{1}', size(all)); }).then(offline, function (e) { $('offState').textContent = e.name === 'QuotaExceededError' ? t.full : t.e0; }).then(function () { $('offGo').disabled = false; $('bar2').hidden = true; });
  });
  /** What to do with an app that is open with an account: it gets a key of its own, for that repository only */
  function own(then) { put({ ownText: t.ownText.replace('{0}', '«' + state.repo.split('/')[1] + '»') }); $('shareBox').open = true; $('own').hidden = false; $('share').hidden = true; $('own').scrollIntoView({ block: 'nearest' }); after = then; }
  var after = null;
  $('ownMake').addEventListener('click', function () { keyPage(state.repo); });
  $('own').addEventListener('submit', function (e) { e.preventDefault(); var w = $('ownToken').value.trim(); if (!w) return; $('ownGo').disabled = true; $('shareFail').textContent = ''; host.open({ code: word({ repo: state.repo, ref: state.ref, path: state.path, token: w }) }).then(function (a) { id = a.id; $('ownToken').value = ''; $('own').hidden = true; $('share').hidden = false; (after || code)(); }).catch(function (x) { $('shareFail').textContent = why(x); }).then(function () { $('ownGo').disabled = false; }); });
  function code() {
    host.code(id).then(function (d) { var q = window.qrcode(0, 'M'); q.addData(SITE + '#' + d.code); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); $('word').value = d.code; $('shared').hidden = false; $('shareFail').textContent = ''; }).catch(function (e) { if (e.code === 409) own(code); else $('shareFail').textContent = why(e); });
  }
  function alone() {
    $('aloneState').textContent = t.waitText; $('alone').disabled = true;
    host.alone(id).then(function (d) { $('aloneState').textContent = d.hint ? t.aloneHint : d.path ? t.aloneDone.replace('{0}', d.path) : ''; }).catch(function (e) { $('aloneState').textContent = ''; if (e.code === 409) own(alone); else $('aloneState').textContent = why(e); }).then(function () { $('alone').disabled = false; });
  }
  $('share').addEventListener('click', code); $('alone').addEventListener('click', alone);
  $('forget').addEventListener('click', function () { host.forget(id).then(function () { list = []; return cards(); }); });

  /* ---------- new versions ---------- */
  /** The web app renews itself unless the person said no; the programs, only when they said yes */
  function renews() { return !prefs.nocheck && (host.web ? prefs.auto !== false : !!prefs.auto); }
  function news(asked) {
    if (!host.update) return; if (asked) $('checkState').textContent = t.waitText;
    return host.update().then(function (d) { try { localStorage.setItem('checked', Date.now()); } catch (e) { /* private window */ } if (asked) $('checkState').textContent = d.news ? '' : t.latest; if (d.news && !d.news.package && (asked ? host.web && renews() : renews() && !$('home').hidden)) { $('news').hidden = false; $('newsGo').click(); return; } if (d.news) { $('newsText').textContent = t.news.replace('{0}', d.news.version); $('news').hidden = false; } }).catch(function (e) { if (asked) $('checkState').textContent = why(e); });
  }
  $('check').addEventListener('click', function () { news(true); }); $('newsNo').addEventListener('click', function () { $('news').hidden = true; });
  $('newsGo').addEventListener('click', function () {
    $('newsGo').hidden = $('newsNo').hidden = true; $('newsText').textContent = t.updating;
    host.update(true).then(function (d) { if (!d.again) { $('news').hidden = true; $('newsGo').hidden = $('newsNo').hidden = false; return; } (function back(n) { setTimeout(function () { fetch('/__app/connect/prefs').then(function (r) { if (!r.ok) throw 0; location.reload(); }).catch(function () { if (n) back(n - 1); }); }, 1500); })(60); }).catch(function (e) { $('newsText').textContent = why(e); $('newsNo').hidden = false; });
  });

  /* ---------- the beginning ---------- */
  function linked() { var w = bare(location.href); return /^app1\./.test(w) ? w : ''; }   // never opened by itself: the person decides, unless it is a repository of an account signed in here
  /** The account of this device that owns the repository of a code without a key, or '' */
  function mineIs(w) {
    var c; try { c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(w.slice(5).replace(/-/g, '+').replace(/_/g, '/')), function (x) { return x.charCodeAt(0); }))); } catch (e) { return Promise.resolve(''); }
    if (c.site || c.token || !c.repo) return Promise.resolve('');
    return host.accounts().then(function (a) { return a.accounts.map(function (x) { return x.login; }).filter(function (l) { return l.toLowerCase() === String(c.repo).split('/')[0].toLowerCase(); })[0] || ''; }).catch(function () { return ''; });
  }
  window.addEventListener('hashchange', function () { if (linked()) location.reload(); });
  window.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'n') { e.preventDefault(); cards(); } });
  words();
  host.prefs().then(function (d) { about = d; if (d.version) { words(); since(); } if (d.prefs && (d.prefs.skin || d.prefs.view || d.prefs.lang || d.prefs.mode || d.prefs.browser || d.prefs.hide || d.prefs.auto || d.prefs.source || d.prefs.pad || d.prefs.keys || d.prefs.padStyle || d.prefs.padSpeed || d.prefs.nocheck)) { prefs = d.prefs; LOOK.put(prefs); } words(); if (!$('prefs').hidden) preferences(); }).catch(function () { /* those of this browser */ }).then(host.apps).then(function (d) {
    list = d.apps; info = d; var last = 0; try { last = +localStorage.getItem('checked') || 0; } catch (e) { /* private window */ } if (Date.now() - last > 864e5 && !prefs.nocheck) setTimeout(function () { news(false); }, 1200);
    var left = ext && ext.here() ? ext.later() : ''; if (left) { show('wait'); put({ waitTitle: t.wait, waitText: '' }); return ext.open(left).catch(cards); }   // the extension has just been installed
    if (elsewhere() && !linked()) return cards();
    var known = id && list.some(function (a) { return a.id === id; });
    if (linked() && !known && navigator.standalone && id) return add({ code: linked() });   // the first time from an icon of the home screen of an iPhone
    if (linked() && !known) { var w = linked(); history.replaceState(null, '', location.pathname); return mineIs(w).then(function (login) { if (login) return add({ code: w, account: login, own: true }); show('scanner'); $('code').value = w; $('codeGo').focus(); }); }
    if (known) return look();
    if (query.has('all')) return cards();
    if (d.single && !list.length) return add({ single: true });
    if ((d.preset || d.single) && list.length === 1) return go(list[0].id, false);
    return $('prefs').hidden ? cards() : null;   // the person was quicker
  }).catch(cards);
})();
