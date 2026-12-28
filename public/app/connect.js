/* The home of the apps and the page that adds one. It is the same in the program of the computer, in the web app and in the phones;
   only the host behind it changes: /__app/connect/ (Go), or host.js with sw.js and IndexedDB (web app).
     ?app=ID opens that app, ?app=ID&settings shows its settings; without anything, the cards */
(function () {
  'use strict';
  var W = {
    en: { home: 'Your apps', add: 'Add an app', title: 'Add an app', lead: 'Scan the QR code you were given, or type the access code. It is asked for only once and stays on this device.', preset: 'Type your access key. It is asked for only once and stays on this device.', presetTitle: 'Open your app', scan: 'Scan a QR code', picture: 'Read it from a picture', stop: 'Stop the camera', noCamera: 'There is no camera to use here. Take the code from a picture, or type it.', noQr: 'There is no code of an app in that picture.', code: 'Access code', key: 'Access key', more: 'I have the address of a repository', address: 'Address', addressHelp: 'owner/name, or an address of github.com with its branch and folder.', token: 'Key (only for private repositories)', tokenHelp: 'A fine-grained token that can only read the contents of that repository is enough.', deploy: 'Open what it has published', deployHelp: 'The page of GitHub Pages of that repository, also of a private one.', host: 'Use the GitHub account of this computer (GitHub CLI or GITHUB_TOKEN)', examples: 'Examples:', go: 'Open', back: 'Back', wait: 'Opening…', waitText: 'The first time takes a little longer.', files: 'Getting its files…', python: 'Preparing Python…', requirements: 'Installing what it needs…', start: 'Starting…', allow: 'This app brings a program of its own', allowText: 'To work completely it runs Python scripts from its repository on this computer. Allow it only if you trust whoever gave you the app.', allowGo: 'Allow and open', allowNo: 'Open without it', set: '{0}', open: 'Open', settings: 'Settings of {0}', all: 'All the apps', share: 'Give it to somebody else', shareText: 'The code holds the address and the key: whoever scans it can read that repository. Use a key that only reads, and take it back on GitHub when it is no longer needed.', shareGo: 'Show the code', forget: 'Remove it', forgetText: 'The key and the kept files are removed from this device.', forgetGo: 'Remove', off: 'Use without internet', offText: 'What is ticked stays on this device, so the app works without a network.', offGo: 'Keep what is ticked', offAll: 'Everything needed is here: it works without internet.', offPart: '{0} of {1}', saving: 'Keeping it for use without internet…', savingText: 'Only this first time. You can start now; the rest goes on while you use it.', early: 'Start now', install: 'Install on this device', full: 'There is not enough room on this device.', bad: { 400: 'That is not a valid code or address.', 401: 'The key is not valid, or it has expired.', 403: 'GitHub does not allow it now. Wait a little or check the key.', 404: 'Not found. Check the code; a private repository also needs its key.', 409: 'This app was opened without a key of its own, so there is no code to give.', 410: 'That repository has nothing published.', 0: 'No connection. Check the network and try again.' } },
    es: { home: 'Tus aplicaciones', add: 'Agregar una aplicación', title: 'Agregar una aplicación', lead: 'Escanea el código QR que te dieron o escribe el código de acceso. Se pide una sola vez y queda en este dispositivo.', preset: 'Escribe tu clave de acceso. Se pide una sola vez y queda en este dispositivo.', presetTitle: 'Abrir tu aplicación', scan: 'Escanear un código QR', picture: 'Leerlo de una imagen', stop: 'Apagar la cámara', noCamera: 'Aquí no hay una cámara disponible. Lee el código de una imagen o escríbelo.', noQr: 'En esa imagen no hay un código de aplicación.', code: 'Código de acceso', key: 'Clave de acceso', more: 'Tengo la dirección de un repositorio', address: 'Dirección', addressHelp: 'dueño/nombre, o una dirección de github.com con su rama y carpeta.', token: 'Clave (solo para repositorios privados)', tokenHelp: 'Basta con un token «fine-grained» que solo pueda leer el contenido de ese repositorio.', deploy: 'Abrir lo que tiene publicado', deployHelp: 'La página de GitHub Pages de ese repositorio, aunque sea privado.', host: 'Usar la cuenta de GitHub de este equipo (GitHub CLI o GITHUB_TOKEN)', examples: 'Ejemplos:', go: 'Abrir', back: 'Volver', wait: 'Abriendo…', waitText: 'La primera vez tarda un poco más.', files: 'Obteniendo sus archivos…', python: 'Preparando Python…', requirements: 'Instalando lo que necesita…', start: 'Iniciando…', allow: 'Esta aplicación trae su propio programa', allowText: 'Para funcionar por completo ejecuta en este equipo scripts de Python de su repositorio. Permítelo solo si confías en quien te dio la aplicación.', allowGo: 'Permitir y abrir', allowNo: 'Abrir sin él', set: '{0}', open: 'Abrir', settings: 'Ajustes de {0}', all: 'Todas las aplicaciones', share: 'Dársela a otra persona', shareText: 'El código contiene la dirección y la clave: quien lo escanee puede leer ese repositorio. Usa una clave que solo lea y anúlala en GitHub cuando ya no haga falta.', shareGo: 'Mostrar el código', forget: 'Quitarla', forgetText: 'La clave y los archivos guardados se borran de este dispositivo.', forgetGo: 'Quitar', off: 'Usar sin internet', offText: 'Lo marcado queda en este dispositivo, así la aplicación funciona sin conexión.', offGo: 'Guardar lo marcado', offAll: 'Está todo lo necesario: funciona sin internet.', offPart: '{0} de {1}', saving: 'Guardando para usar sin internet…', savingText: 'Solo esta primera vez. Puedes empezar ya; lo demás sigue mientras la usas.', early: 'Empezar ya', install: 'Instalar en este dispositivo', full: 'No hay suficiente espacio en este dispositivo.', bad: { 400: 'No es un código ni una dirección válidos.', 401: 'La clave no es válida o ha caducado.', 403: 'GitHub no lo permite ahora. Espera un poco o revisa la clave.', 404: 'No se encuentra. Revisa el código; un repositorio privado necesita además su clave.', 409: 'Esta aplicación se abrió sin clave propia, así que no hay código que dar.', 410: 'Ese repositorio no tiene nada publicado.', 0: 'Sin conexión. Revisa la red e inténtalo de nuevo.' } },
    de: { home: 'Deine Apps', add: 'App hinzufügen', title: 'App hinzufügen', lead: 'Scanne den QR-Code, den du bekommen hast, oder gib den Zugangscode ein. Er wird nur einmal verlangt und bleibt auf diesem Gerät.', preset: 'Gib deinen Zugangsschlüssel ein. Er wird nur einmal verlangt und bleibt auf diesem Gerät.', presetTitle: 'App öffnen', scan: 'QR-Code scannen', picture: 'Aus einem Bild lesen', stop: 'Kamera ausschalten', noCamera: 'Hier ist keine Kamera verfügbar. Lies den Code aus einem Bild oder gib ihn ein.', noQr: 'In diesem Bild ist kein App-Code.', code: 'Zugangscode', key: 'Zugangsschlüssel', more: 'Ich habe die Adresse eines Repositorys', address: 'Adresse', addressHelp: 'Besitzer/Name oder eine Adresse von github.com mit Branch und Ordner.', token: 'Schlüssel (nur für private Repositorys)', tokenHelp: 'Es genügt ein „Fine-grained“-Token, das nur den Inhalt dieses Repositorys lesen darf.', deploy: 'Das Veröffentlichte öffnen', deployHelp: 'Die GitHub-Pages-Seite dieses Repositorys, auch eines privaten.', host: 'Das GitHub-Konto dieses Computers verwenden (GitHub CLI oder GITHUB_TOKEN)', examples: 'Beispiele:', go: 'Öffnen', back: 'Zurück', wait: 'Wird geöffnet…', waitText: 'Beim ersten Mal dauert es etwas länger.', files: 'Dateien werden geholt…', python: 'Python wird vorbereitet…', requirements: 'Benötigtes wird installiert…', start: 'Startet…', allow: 'Diese App bringt ein eigenes Programm mit', allowText: 'Um vollständig zu funktionieren, führt sie auf diesem Computer Python-Skripte aus ihrem Repository aus. Erlaube es nur, wenn du der Person vertraust, von der du die App hast.', allowGo: 'Erlauben und öffnen', allowNo: 'Ohne öffnen', set: '{0}', open: 'Öffnen', settings: 'Einstellungen von {0}', all: 'Alle Apps', share: 'Weitergeben', shareText: 'Der Code enthält Adresse und Schlüssel: Wer ihn scannt, kann das Repository lesen. Nimm einen Schlüssel, der nur lesen darf, und widerrufe ihn auf GitHub, wenn er nicht mehr gebraucht wird.', shareGo: 'Code zeigen', forget: 'Entfernen', forgetText: 'Schlüssel und gespeicherte Dateien werden von diesem Gerät gelöscht.', forgetGo: 'Entfernen', off: 'Ohne Internet benutzen', offText: 'Was angekreuzt ist, bleibt auf diesem Gerät, damit die App ohne Netz funktioniert.', offGo: 'Angekreuztes behalten', offAll: 'Alles Nötige ist da: Sie funktioniert ohne Internet.', offPart: '{0} von {1}', saving: 'Wird für die Nutzung ohne Internet gespeichert…', savingText: 'Nur dieses erste Mal. Du kannst schon beginnen, der Rest läuft weiter.', early: 'Jetzt beginnen', install: 'Auf diesem Gerät installieren', full: 'Auf diesem Gerät ist nicht genug Platz.', bad: { 400: 'Das ist kein gültiger Code und keine gültige Adresse.', 401: 'Der Schlüssel ist ungültig oder abgelaufen.', 403: 'GitHub erlaubt es gerade nicht. Warte etwas oder prüfe den Schlüssel.', 404: 'Nicht gefunden. Prüfe den Code; ein privates Repository braucht auch seinen Schlüssel.', 409: 'Diese App wurde ohne eigenen Schlüssel geöffnet, es gibt also keinen Code.', 410: 'Dieses Repository hat nichts veröffentlicht.', 0: 'Keine Verbindung. Prüfe das Netz und versuche es noch einmal.' } }
  };
  var lang = ['en', 'es', 'de'].filter(function (l) { return (navigator.language || '').slice(0, 2) === l; })[0] || 'en', t = W[lang], $ = function (id) { return document.getElementById(id); };
  document.documentElement.lang = lang;

  /* ---------- the host. An error has .code, as GitHub answers ---------- */
  function wrong(code, text) { var e = new Error(text || code); e.code = code; return e; }
  function whole(d) { d.whole = !d.busy && d.groups.every(function (g) { return !g.want || g.have === g.pieces; }); return d; }
  var pc = {
    ask: function (what, id, body) {
      return fetch('/__app/connect/' + what + (id ? '?app=' + id : ''), body ? { method: 'POST', headers: { 'X-App': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}).catch(function () { throw wrong(0); }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw wrong(r.status === 502 ? 0 : r.status, d.error); return d; }); });
    },
    host: true, apps: function () { return pc.ask('apps'); }, open: function (x) { return pc.ask('open', x.id, x); }, state: function (id) { return pc.ask('state', id); }, code: function (id) { return pc.ask('code', id); }, forget: function (id) { return pc.ask('forget', id, {}); },
    offline: function (id) { return pc.ask('offline', id).then(whole); },
    keep: function (id, ids, tick) {   // the program does it; here one only looks
      return pc.ask('offline', id, { want: ids, drop: true }).then(function look() { return pc.offline(id).then(function (d) { var a = 0, n = 0; d.groups.forEach(function (g) { if (g.want) { a += g.size; n += g.kept; } }); if (tick) tick(n, a); return d.whole ? d : new Promise(function (ok) { setTimeout(ok, 1500); }).then(look); }); });
    }
  };
  var host = window.AppConnection || pc, query = new URLSearchParams(location.search), id = query.get('app') || '', settings = query.has('settings'), without = false, list = [], preset = false, home = '/';

  function show(x) { ['home', 'ask', 'allow', 'wait', 'settings'].forEach(function (n) { $(n).hidden = n !== x; }); $('main').classList.toggle('wide', x === 'home'); if (x !== 'ask') camera(false); }
  function put(o) { Object.keys(o).forEach(function (k) { $(k).textContent = o[k]; }); }
  put({ homeTitle: t.home, add: t.add, scan: t.scan, picture: t.picture, scanStop: t.stop, moreLabel: t.more, addressLabel: t.address, addressHelp: t.addressHelp, tokenLabel: t.token, tokenHelp: t.tokenHelp, deployLabel: t.deploy, deployHelp: t.deployHelp, hostLabel: t.host, examplesLabel: t.examples, go: t.go, back: t.back, allowTitle: t.allow, allowText: t.allowText, allowGo: t.allowGo, allowNo: t.allowNo, waitTitle: t.wait, waitText: t.waitText, setOpen: t.open, shareLabel: t.share, shareText: t.shareText, share: t.shareGo, forgetLabel: t.forget, forgetText: t.forgetText, forget: t.forgetGo, offLabel: t.off, offText: t.offText, offGo: t.offGo, early: t.early, install: t.install, all: t.all });
  $('hostRow').hidden = !host.host;
  function why(e) { return t.bad[e.code] || e.message || t.bad[0]; }
  function fail(e) { form(); $('fail').textContent = why(e); $('fail').scrollIntoView({ block: 'nearest' }); $('go').disabled = false; }

  /* ---------- the cards ---------- */
  function cards() {
    id = ''; settings = false; without = false; history.replaceState(null, '', location.pathname);
    return host.apps().then(function (d) {
      list = d.apps; preset = !!d.preset;
      if (!list.length) return form();
      document.title = t.home; show('home');
      $('cards').replaceChildren.apply($('cards'), list.map(function (a) {
        var li = document.createElement('li'), b = document.createElement('button'), g = document.createElement('button'), im = document.createElement(a.icon ? 'img' : 'i'), s = document.createElement('span');
        b.type = g.type = 'button'; b.className = 'card'; g.className = 'gear'; g.textContent = '⚙'; g.setAttribute('aria-label', t.settings.replace('{0}', a.title)); s.textContent = a.title;
        if (a.icon) { im.alt = ''; im.src = a.icon; } else im.textContent = a.title.slice(0, 1).toUpperCase();
        b.addEventListener('click', function () { go(a.id, false); }); g.addEventListener('click', function () { go(a.id, true); }); b.append(im, s); li.append(b, g); return li;
      }));
    }).catch(fail);
  }
  function go(x, set) { id = x; settings = set; without = false; history.replaceState(null, '', '?app=' + id + (set ? '&settings' : '')); var m = document.querySelector('link[rel=manifest]'); if (m) m.href = 'manifest.webmanifest?app=' + id; return look(); }
  function form() {
    document.title = preset ? t.presetTitle : t.title; put({ title: preset ? t.presetTitle : t.title, lead: preset ? t.preset : t.lead, codeLabel: preset ? t.key : t.code }); $('more').hidden = $('scanRow').hidden = preset; $('back').hidden = !list.length; $('go').disabled = false; show('ask');
  }
  $('add').addEventListener('click', function () { $('fail').textContent = ''; form(); }); $('back').addEventListener('click', cards); $('all').addEventListener('click', cards);

  /* ---------- opening one ---------- */
  function leave() { location.assign(home); }
  function look() {
    return host.state(id).then(function (s) {
      home = s.home; document.title = s.title;
      if (settings) { put({ setTitle: s.title }); $('shared').hidden = true; $('shareFail').textContent = ''; $('all').hidden = preset; show('settings'); offline(); return; }
      if (s.asksBackend && !without) { show('allow'); return; }
      document.querySelector('div.wait').hidden = !!s.fail; $('early').hidden = true;
      if (s.fail) { show('wait'); put({ waitTitle: s.title, waitText: s.fail }); return; }
      if (!s.ready && !without) { show('wait'); put({ waitTitle: s.title, waitText: t[s.step] || t.waitText }); setTimeout(look, 700); return; }
      if (host.web && !without) return first();
      leave();
    }).catch(function (e) { if (e.code === 404 && !list.length) return cards(); fail(e); });
  }
  function add(x) {
    $('fail').textContent = ''; $('go').disabled = true; show('wait'); put({ waitTitle: t.wait, waitText: t.waitText }); $('early').hidden = true;
    return host.open(x).then(function (a) { $('code').value = $('token').value = $('address').value = ''; return go(a.id, false); }).catch(fail);
  }
  $('ask').addEventListener('submit', function (e) { e.preventDefault(); add({ code: bare($('code').value), address: $('address').value, token: $('token').value, deploy: $('deploy').checked, host: $('host').checked }); });
  [].forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { add({ address: b.dataset.try }); }); });
  $('allow').addEventListener('submit', function (e) { e.preventDefault(); show('wait'); host.open({ id: id, keep: true, backend: true }).then(look).catch(fail); });
  $('allowNo').addEventListener('click', function () { without = true; look(); });
  $('setOpen').addEventListener('click', function () { go(id, false); });

  /* A QR holds a link, so that the camera of any phone opens it too; what matters is after the #, which no server receives */
  var SITE = host.web ? new URL('./', location.href).href : 'https://patchamama.github.io/GitHub-File-Renderer/app/';
  function bare(word) { return String(word).trim().replace(/^https?:\/\/\S*#(?=app1\.)/, ''); }

  /* ---------- the camera ---------- */
  var stream = null, eye = document.createElement('canvas');
  function read(source, w, h) {
    if (!w || !h) return ''; var k = Math.min(1, 1200 / Math.max(w, h)), g = eye.getContext('2d', { willReadFrequently: true }); eye.width = Math.round(w * k); eye.height = Math.round(h * k); g.drawImage(source, 0, 0, eye.width, eye.height);
    var d = g.getImageData(0, 0, eye.width, eye.height), q = window.jsQR(d.data, d.width, d.height); return q ? bare(q.data) : '';
  }
  function known(word) { return /^app1\./.test(word) || /^https?:\/\/(www\.)?github\.com\//.test(word); }
  function camera(on) {
    if (!on) { if (stream) stream.getTracks().forEach(function (x) { x.stop(); }); stream = null; $('camera').hidden = true; $('scan').hidden = false; return; }
    $('fail').textContent = ''; var m = navigator.mediaDevices;
    (m && m.getUserMedia ? m.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }) : Promise.reject()).then(function (s) {
      stream = s; $('camera').hidden = false; $('scan').hidden = true; $('video').srcObject = s; $('video').play();
      (function next() { if (!stream) return; var word = read($('video'), $('video').videoWidth, $('video').videoHeight); if (known(word)) { camera(false); add({ code: word }); return; } setTimeout(next, 220); })();
    }).catch(function () { $('fail').textContent = t.noCamera; });
  }
  $('scan').addEventListener('click', function () { camera(true); }); $('scanStop').addEventListener('click', function () { camera(false); });
  $('picture').addEventListener('click', function () { $('file').click(); });
  $('file').addEventListener('change', function () {
    var f = $('file').files[0], im = new Image(); if (!f) return; $('file').value = '';
    im.onload = function () { var word = read(im, im.naturalWidth, im.naturalHeight); URL.revokeObjectURL(im.src); if (known(word)) add({ code: word }); else $('fail').textContent = t.noQr; };
    im.onerror = function () { $('fail').textContent = t.noQr; }; im.src = URL.createObjectURL(f);
  });

  /* ---------- without internet ---------- */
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
        var l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'), m = document.createElement('small'); l.className = 'check'; i.type = 'checkbox'; i.value = g.id; i.checked = g.want; s.textContent = (g.title && (g.title[lang] || g.title.en)) || g.id; m.textContent = ' · ' + size(g.size) + (g.have === g.pieces ? ' ✓' : ''); s.append(m); l.append(i, s); return l;
      }));
      $('offGo').hidden = !d.groups.length; $('offState').textContent = d.whole ? t.offAll : '';
    });
  }
  $('offGo').addEventListener('click', function () {
    var ids = [].map.call(document.querySelectorAll('#groups input:checked'), function (i) { return i.value; }); $('offGo').disabled = true; $('bar').hidden = false;
    host.keep(id, ids, function (n, all) { $('bar').max = all || 1; $('bar').value = n; $('offState').textContent = t.offPart.replace('{0}', size(n)).replace('{1}', size(all)); }).then(offline, function (e) { $('offState').textContent = e.name === 'QuotaExceededError' ? t.full : t.bad[0]; }).then(function () { $('offGo').disabled = false; $('bar').hidden = true; });
  });
  var asked = null; window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); asked = e; $('install').hidden = false; });
  $('install').addEventListener('click', function () { if (asked) { asked.prompt(); asked = null; $('install').hidden = true; } });

  /* ---------- giving it away, removing it ---------- */
  $('share').addEventListener('click', function () {
    host.code(id).then(function (d) { var q = window.qrcode(0, 'M'); q.addData(SITE + '#' + d.code); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); $('word').value = d.code; $('shared').hidden = false; $('shareFail').textContent = ''; }).catch(function (e) { $('shareFail').textContent = why(e); });
  });
  $('forget').addEventListener('click', function () { host.forget(id).then(function () { list = []; return cards(); }); });

  function linked() { var word = bare(location.href); return /^app1\./.test(word) ? word : ''; }   // never opened by itself: the person decides
  window.addEventListener('hashchange', function () { if (linked()) location.reload(); });
  host.apps().then(function (d) { list = d.apps; preset = !!d.preset; if (linked()) { var w = linked(); history.replaceState(null, '', location.pathname); form(); $('code').value = w; $('go').focus(); return; } if (id && list.some(function (a) { return a.id === id; })) return look(); if (preset && list.length === 1) return go(list[0].id, false); return cards(); }).catch(fail);
})();
