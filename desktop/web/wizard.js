/* The wizard: account, repository, file, app, platforms, generate. The program behind this page keeps the credentials; the page never sees them. */
(function () {
  'use strict';
  var W = {
    en: { viewer: 'Open the browser of repositories', steps: ['Account', 'Repository', 'File', 'App', 'Platforms', 'Generate'], back: 'Back', next: 'Next', make: 'Generate', again: 'Another app',
      h: ['Which repositories do you want to use?', 'Choose the repository', 'Which file does the app open?', 'How should the app be?', 'Where should it run?', 'Check and generate'],
      p: ['The credentials stay in this program: they are never written into a generated app.', 'Your repositories, or any public one by its address.', 'A web page opens as the whole app. Markdown, a PDF or a picture opens in the viewer.', '', 'Computers get one program without installation. Phones get the web app, or a project to compile.', ''],
      cli: 'Use the GitHub session of this computer', cliHelp: 'Reads the session of the GitHub CLI (gh auth login).', pat: 'Use a token', none: 'Without an account', noneHelp: 'Public repositories only.', signed: 'Session of', search: 'Search, or owner/repository', use: 'Use', priv: 'private', whole: 'Allow choosing no file: the app opens the list of files',
      title: 'Name', id: 'Identifier', idHelp: 'Small letters, digits and hyphens. It keeps the saved data of the app together.', content: 'Content', inside: 'Inside the app (recommended)', insideHelp: 'Works without a network. Nobody can reach the repository through it.', online: 'Read from GitHub each time', onlineHelp: 'A tiny program that is always up to date. Needs a network.', scope: 'Folder to put inside', all: 'The whole repository', token: 'Read-only token for this repository', tokenHelp: 'Create a fine-grained token with “Contents: read-only” for this one repository. Whoever takes the program apart can find it, so never use another kind. Leave it empty and the app asks each person for it.',
      browse: 'May browse', browseHelp: 'Shows the folders and allows opening other repositories. Without it, the app shows only its content and does not name the repository.', langs: 'Language of the app', system: 'That of the system', until: 'Works until', never: 'Never expires', untilHelp: 'After that day the app opens nothing. One year unless you change it.', icon: 'Icon (PNG, square)',
      folder: 'Save in', phone: 'Needs the content inside the app.', pwa: 'Web app (PWA)', pwaHelp: 'A folder with index.html to upload to any https address. It installs on phones and works offline.', android: 'Android project', androidHelp: 'Compiles in Android Studio or GitHub Actions.', ios: 'iPhone and iPad project', iosHelp: 'Compiles on a Mac with Xcode and an Apple account.', here: 'this computer', missing: 'Not included in this build of the generator.',
      down: 'Downloading', files: 'files', making: 'Making', done: 'Ready', show: 'Open the folder', repo: 'Repository', file: 'File', list: 'List of files', unsigned: 'The programs are not signed: Windows and macOS warn the first time they are opened.' },
    es: { viewer: 'Abrir el navegador de repositorios', steps: ['Cuenta', 'Repositorio', 'Archivo', 'Aplicación', 'Plataformas', 'Generar'], back: 'Atrás', next: 'Siguiente', make: 'Generar', again: 'Otra aplicación',
      h: ['¿Qué repositorios quieres usar?', 'Elige el repositorio', '¿Qué archivo abre la aplicación?', '¿Cómo debe ser la aplicación?', '¿Dónde debe funcionar?', 'Revisa y genera'],
      p: ['Las credenciales se quedan en este programa: nunca se escriben en una aplicación generada.', 'Tus repositorios, o cualquiera público por su dirección.', 'Una página web se abre como la aplicación entera. Un Markdown, un PDF o una imagen se abren en el visor.', '', 'Los ordenadores reciben un programa sin instalación. Los móviles, la webapp o un proyecto para compilar.', ''],
      cli: 'Usar la sesión de GitHub de este ordenador', cliHelp: 'Lee la sesión de GitHub CLI (gh auth login).', pat: 'Usar un token', none: 'Sin cuenta', noneHelp: 'Solo repositorios públicos.', signed: 'Sesión de', search: 'Buscar, o propietario/repositorio', use: 'Usar', priv: 'privado', whole: 'No elegir archivo: la aplicación abre la lista de archivos',
      title: 'Nombre', id: 'Identificador', idHelp: 'Minúsculas, cifras y guiones. Mantiene juntos los datos guardados de la aplicación.', content: 'Contenido', inside: 'Dentro de la aplicación (recomendado)', insideHelp: 'Funciona sin conexión. Nadie puede llegar al repositorio a través de ella.', online: 'Leerlo de GitHub cada vez', onlineHelp: 'Un programa muy pequeño y siempre actualizado. Necesita conexión.', scope: 'Carpeta que se incluye', all: 'El repositorio entero', token: 'Token de solo lectura para este repositorio', tokenHelp: 'Crea un token «fine-grained» con «Contents: read-only» solo para este repositorio. Quien desmonte el programa puede encontrarlo, así que no uses otro tipo. Déjalo vacío y la aplicación se lo pedirá a cada persona.',
      browse: 'Permite navegar', browseHelp: 'Muestra las carpetas y permite abrir otros repositorios. Sin esto, la aplicación solo muestra su contenido y no nombra el repositorio.', langs: 'Idioma de la aplicación', system: 'El del sistema', until: 'Funciona hasta', never: 'No caduca', untilHelp: 'Después de ese día la aplicación no abre nada. Un año, si no lo cambias.', icon: 'Icono (PNG cuadrado)',
      folder: 'Guardar en', phone: 'Necesita el contenido dentro de la aplicación.', pwa: 'Webapp (PWA)', pwaHelp: 'Una carpeta con index.html para subir a cualquier dirección https. Se instala en móviles y funciona sin conexión.', android: 'Proyecto de Android', androidHelp: 'Se compila en Android Studio o en GitHub Actions.', ios: 'Proyecto de iPhone y iPad', iosHelp: 'Se compila en un Mac con Xcode y una cuenta de Apple.', here: 'este ordenador', missing: 'No está incluido en esta versión del generador.',
      down: 'Descargando', files: 'archivos', making: 'Creando', done: 'Listo', show: 'Abrir la carpeta', repo: 'Repositorio', file: 'Archivo', list: 'Lista de archivos', unsigned: 'Los programas no están firmados: Windows y macOS avisan la primera vez que se abren.' },
    de: { viewer: 'Repository-Browser öffnen', steps: ['Konto', 'Repository', 'Datei', 'App', 'Plattformen', 'Erstellen'], back: 'Zurück', next: 'Weiter', make: 'Erstellen', again: 'Weitere App',
      h: ['Welche Repositorys möchtest du verwenden?', 'Repository wählen', 'Welche Datei öffnet die App?', 'Wie soll die App sein?', 'Wo soll sie laufen?', 'Prüfen und erstellen'],
      p: ['Die Zugangsdaten bleiben in diesem Programm: Sie werden nie in eine erstellte App geschrieben.', 'Deine Repositorys oder ein beliebiges öffentliches über seine Adresse.', 'Eine Webseite wird zur ganzen App. Markdown, PDF oder ein Bild öffnen sich im Viewer.', '', 'Computer erhalten ein Programm ohne Installation. Handys die Web-App oder ein Projekt zum Kompilieren.', ''],
      cli: 'GitHub-Sitzung dieses Computers verwenden', cliHelp: 'Liest die Sitzung der GitHub CLI (gh auth login).', pat: 'Token verwenden', none: 'Ohne Konto', noneHelp: 'Nur öffentliche Repositorys.', signed: 'Sitzung von', search: 'Suchen oder Besitzer/Repository', use: 'Verwenden', priv: 'privat', whole: 'Keine Datei wählen: Die App öffnet die Dateiliste',
      title: 'Name', id: 'Kennung', idHelp: 'Kleinbuchstaben, Ziffern und Bindestriche. Hält die gespeicherten Daten der App zusammen.', content: 'Inhalt', inside: 'In der App (empfohlen)', insideHelp: 'Läuft ohne Netz. Niemand gelangt darüber an das Repository.', online: 'Jedes Mal von GitHub lesen', onlineHelp: 'Ein winziges Programm, immer aktuell. Braucht Netz.', scope: 'Enthaltener Ordner', all: 'Das ganze Repository', token: 'Nur-Lese-Token für dieses Repository', tokenHelp: 'Erstelle ein „fine-grained“ Token mit „Contents: read-only“ nur für dieses Repository. Wer das Programm zerlegt, kann es finden; nimm also nie eine andere Art. Bleibt es leer, fragt die App jede Person danach.',
      browse: 'Darf blättern', browseHelp: 'Zeigt die Ordner und erlaubt das Öffnen anderer Repositorys. Sonst zeigt die App nur ihren Inhalt und nennt das Repository nicht.', langs: 'Sprache der App', system: 'Die des Systems', until: 'Läuft bis', never: 'Läuft nie ab', untilHelp: 'Nach diesem Tag öffnet die App nichts mehr. Ein Jahr, wenn du es nicht änderst.', icon: 'Symbol (quadratisches PNG)',
      folder: 'Speichern in', phone: 'Braucht den Inhalt in der App.', pwa: 'Web-App (PWA)', pwaHelp: 'Ein Ordner mit index.html für eine beliebige https-Adresse. Auf Handys installierbar, läuft offline.', android: 'Android-Projekt', androidHelp: 'Wird mit Android Studio oder GitHub Actions kompiliert.', ios: 'iPhone- und iPad-Projekt', iosHelp: 'Wird auf einem Mac mit Xcode und Apple-Konto kompiliert.', here: 'dieser Computer', missing: 'In diesem Generator nicht enthalten.',
      down: 'Lädt herunter', files: 'Dateien', making: 'Erstellt', done: 'Fertig', show: 'Ordner öffnen', repo: 'Repository', file: 'Datei', list: 'Dateiliste', unsigned: 'Die Programme sind nicht signiert: Windows und macOS warnen beim ersten Öffnen.' }
  };
  var ALL = ['windows-amd64', 'windows-arm64', 'macos-arm64', 'macos-amd64', 'linux-amd64', 'linux-arm64', 'pwa', 'android', 'ios'];
  var NAMES = { 'windows-amd64': 'Windows', 'windows-arm64': 'Windows ARM', 'macos-arm64': 'macOS (Apple M)', 'macos-amd64': 'macOS (Intel)', 'linux-amd64': 'Linux', 'linux-arm64': 'Linux ARM' };
  var $ = function (i) { return document.getElementById(i); }, step = 0, repos = null, entries = [], start = {}, timer = 0, finished = false;
  var d = { user: null, account: '', repo: '', ref: '', priv: false, entry: '', list: false, title: '', id: '', bundled: true, scope: null, token: '', browse: false, lang: '', expires: '', never: false, icon: null, platforms: [], folder: '' };
  function w(k) { return W[I18N.lang()][k]; }
  function el(tag, attrs, kids) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { if (k === 'on') Object.keys(attrs.on).forEach(function (n) { e.addEventListener(n, attrs.on[n]); }); else if (k in e && k !== 'list') e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); }); [].concat(kids || []).forEach(function (c) { if (c) e.append(c); }); return e; }
  function api(name, body) { return fetch('/__app/api/' + name, body ? { method: 'POST', headers: { 'X-App': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}).then(function (r) { return r.json().catch(function () { return { error: r.status + '' }; }).then(function (v) { if (!r.ok) throw new Error(v.error || r.status); return v; }); }); }
  function problem(e) { $('problem').textContent = e ? e.message || e : ''; }
  function field(label, input, help) { return el('label', { className: 'field' }, [el('b', {}, label), input, help && el('small', {}, help)]); }
  function text(k, on) { return el('input', { type: 'text', value: d[k], autocomplete: 'off', spellcheck: false, on: { input: function () { d[k] = this.value.trim(); if (on) on(); ready(); } } }); }
  function choice(type, name, label, help, checked, change, off) { return el('label', { className: 'choice' }, [el('input', { type: type, name: name, checked: checked, disabled: !!off, on: { change: function () { change(this.checked); ready(); } } }), el('span', {}, [el('b', {}, label), help && el('small', {}, help)])]); }
  function size(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
  function page() { return /\.html?$/i.test(d.entry); }
  function folderOf(p) { return p.indexOf('/') < 0 ? '' : p.slice(0, p.lastIndexOf('/')); }
  function weight(f) { return entries.reduce(function (n, e) { return n + (!e.dir && (!f || e.path.indexOf(f + '/') === 0) ? e.size : 0); }, 0); }

  function choose(repo, ref) {
    problem(); $('next').disabled = true;
    return api('repo?repo=' + encodeURIComponent(repo)).then(function (r) {
      d.repo = r.full_name; d.ref = ref || r.default_branch; d.priv = r.private; d.entry = ''; d.list = false; d.scope = null;
      return api('tree?' + new URLSearchParams({ repo: d.repo, ref: d.ref }));
    }).then(function (t) { entries = t.entries; var first = ['index.html', 'site/index.html', 'docs/index.html', 'README.md'].filter(function (p) { return entries.some(function (e) { return e.path === p; }); })[0]; if (first) d.entry = first; go(2); }, function (e) { problem(e); ready(); });
  }
  var views = [
    function (box) {
      function sign(body, kind) { problem(); return api('account', body).then(function (a) { d.user = a.user; d.account = kind; repos = null; go(1); }, problem); }
      var tok = el('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_…', 'aria-label': w('pat') });
      box.append(
        el('div', { className: 'line' }, el('button', { type: 'button', className: 'act main', on: { click: function () { sign({ cli: true }, 'cli'); } } }, w('cli'))), el('p', {}, w('cliHelp')),
        el('form', { className: 'line', on: { submit: function (e) { e.preventDefault(); if (tok.value.trim()) sign({ token: tok.value.trim() }, 'token'); } } }, [tok, el('button', { className: 'act' }, w('pat'))]),
        el('div', { className: 'line' }, el('button', { type: 'button', className: 'act', on: { click: function () { sign({ token: '' }, 'none'); } } }, w('none'))), el('p', {}, w('noneHelp')));
    },
    function (box) {
      var q = el('input', { type: 'search', placeholder: w('search'), 'aria-label': w('search'), autocomplete: 'off', on: { input: paint } }), list = el('div', { className: 'pick' });
      if (d.user) box.append(el('p', {}, w('signed') + ' ' + d.user));
      box.append(el('form', { className: 'line', on: { submit: function (e) { e.preventDefault(); var p = Source.parse(q.value); if (p) choose(p.repo, p.ref); else problem(w('search')); } } }, [q, el('button', { className: 'act' }, w('use'))]), list);
      function paint() {
        var word = q.value.trim().toLowerCase();
        list.hidden = !(repos || []).length;
        list.replaceChildren.apply(list, (repos || []).filter(function (r) { return r.full_name.toLowerCase().indexOf(word) >= 0; }).slice(0, 200).map(function (r) { var b = el('button', { type: 'button', className: 'row' + (r.private ? ' lock' : ''), title: r.private ? w('priv') : '', on: { click: function () { choose(r.full_name); } } }, r.full_name); b.setAttribute('aria-pressed', String(r.full_name === d.repo)); return b; }));
      }
      paint();
      if (!repos && d.user) api('repos').then(function (r) { repos = r || []; paint(); }, problem);
    },
    function (box) {
      var q = el('input', { type: 'search', placeholder: I18N.t('filter'), 'aria-label': I18N.t('filter'), autocomplete: 'off', on: { input: paint } }), list = el('div', { className: 'pick' });
      function paint() {
        var word = q.value.trim().toLowerCase(), all = entries.filter(function (e) { return !e.dir && e.path.toLowerCase().indexOf(word) >= 0; });
        if (!word) all.sort(function (a, b) { return rank(a) - rank(b) || a.path.split('/').length - b.path.split('/').length; });
        list.replaceChildren.apply(list, all.slice(0, 300).map(function (e) { var b = el('button', { type: 'button', className: 'row', on: { click: function () { d.entry = e.path; d.list = false; d.scope = null; $('nofile').checked = false; paint(); ready(); } } }, [e.path, el('small', {}, size(e.size))]); b.setAttribute('aria-pressed', String(!d.list && e.path === d.entry)); return b; }));
      }
      function rank(e) { return e.path === d.entry ? 0 : /\.html?$/i.test(e.path) ? 1 : /\.md$/i.test(e.path) ? 2 : /\.pdf$/i.test(e.path) ? 3 : 4; }
      var no = choice('checkbox', 'nofile', w('whole'), '', d.list, function (v) { d.list = v; if (v) d.browse = true; paint(); });
      no.querySelector('input').id = 'nofile';
      box.append(el('div', { className: 'line' }, q), list, no); paint();
    },
    function (box) {
      if (!d.title) { d.title = d.repo.split('/')[1]; d.id = d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'app'; }
      if (d.scope === null) d.scope = weight('') < 60e6 || d.list ? '' : folderOf(d.entry);
      var id = text('id'), folders = ['']; if (!d.list) folderOf(d.entry).split('/').reduce(function (a, p) { if (!p) return a; a = a ? a + '/' + p : p; folders.push(a); return a; }, '');
      var scope = el('select', { on: { change: function () { d.scope = this.value; } } }, folders.map(function (f) { return el('option', { value: f, selected: f === d.scope }, (f || w('all')) + ' · ' + size(weight(f))); }));
      var token = el('input', { type: 'password', value: d.token, placeholder: 'github_pat_…', autocomplete: 'off', on: { input: function () { d.token = this.value.trim(); ready(); } } });
      var a = field(w('scope'), scope), b = field(w('token'), token, w('tokenHelp')), date = el('input', { type: 'date', value: d.expires, disabled: d.never, on: { input: function () { d.expires = this.value; ready(); } } });
      function which() { a.hidden = !d.bundled; b.hidden = d.bundled || !d.priv; }
      box.append(field(w('title'), text('title')), field(w('id'), id, w('idHelp')),
        el('div', { className: 'field', role: 'radiogroup', 'aria-label': w('content') }, [el('b', {}, w('content')), choice('radio', 'content', w('inside'), w('insideHelp'), d.bundled, function () { d.bundled = true; which(); }), choice('radio', 'content', w('online'), w('onlineHelp'), !d.bundled, function () { d.bundled = false; d.platforms = d.platforms.filter(function (p) { return p.indexOf('-') > 0; }); which(); })]), a, b,
        el('div', { className: 'field' }, choice('checkbox', 'browse', w('browse'), w('browseHelp'), d.browse, function (v) { d.browse = v; }, d.list)),
        field(w('until'), date, w('untilHelp')), el('div', { className: 'field' }, choice('checkbox', 'never', w('never'), '', d.never, function (v) { d.never = v; date.disabled = v; })),
        field(w('langs'), el('select', { on: { change: function () { d.lang = this.value; } } }, [['', w('system')], ['en', 'English'], ['es', 'Español'], ['de', 'Deutsch']].map(function (l) { return el('option', { value: l[0], selected: d.lang === l[0] }, l[1]); }))),
        field(w('icon'), el('input', { type: 'file', accept: 'image/png', on: { change: function () { var f = this.files[0]; d.icon = null; if (f) Source.data(f).then(function (u) { d.icon = u.split(',')[1]; }); } } })));
      which();
    },
    function (box) {
      if (!d.folder) d.folder = start.folder;
      if (!d.platforms.length) d.platforms = [start.platforms.indexOf(start.here) >= 0 ? start.here : start.platforms[0]];
      box.append(el('div', { className: 'grid' }, ALL.map(function (p) {
        var phone = p.indexOf('-') < 0, missing = start.platforms.indexOf(p) < 0, off = missing || (phone && !d.bundled);
        return choice('checkbox', p, phone ? w(p) : NAMES[p], missing ? w('missing') : phone && !d.bundled ? w('phone') : phone ? w(p + 'Help') : p === start.here ? w('here') : '', d.platforms.indexOf(p) >= 0, function (v) { d.platforms = d.platforms.filter(function (x) { return x !== p; }); if (v) d.platforms.push(p); }, off);
      })), field(w('folder'), text('folder')), el('p', {}, w('unsigned')));
    },
    function (box) {
      function row(k, v) { return [el('dt', {}, k), el('dd', {}, v)]; }
      box.append(el('dl', {}, [].concat(row(w('repo'), d.repo + ' @ ' + d.ref), row(w('file'), d.list ? w('list') : d.entry), row(w('title'), d.title), row(w('content'), d.bundled ? w('inside') + ' · ' + (d.scope || w('all')) + ' · ' + size(weight(d.scope)) : w('online')), row(w('until'), d.never ? w('never') : d.expires), row(w('steps')[4], d.platforms.map(function (p) { return NAMES[p] || w(p); }).join(', ')), row(w('folder'), d.folder))), el('div', { id: 'out', 'aria-live': 'polite' }));
    }
  ];
  function valid() { return [d.user !== null, !!d.repo, !!d.entry || d.list, d.title && /^[a-z0-9][a-z0-9-]{0,49}$/.test(d.id) && (d.never || d.expires) && (d.bundled || !d.token || /^github_pat_/.test(d.token)), d.platforms.length && d.folder, !timer][step]; }
  function ready() { $('next').disabled = !valid(); }
  function go(n) {
    step = n; problem(); finished = false;
    var box = $('step'); box.replaceChildren(el('h1', {}, w('h')[n])); if (w('p')[n]) box.append(el('p', {}, w('p')[n]));
    views[n](box); words(); ready(); box.scrollTop = 0; box.focus();
  }
  function words() {
    document.title = $('name').textContent = 'GitHub Browser App Generator'; $('viewer').textContent = w('viewer'); $('back').textContent = w('back'); $('back').hidden = !step; $('next').textContent = step === 5 ? (finished ? w('again') : w('make')) : w('next');
    $('steps').replaceChildren.apply($('steps'), w('steps').map(function (s, i) { var li = el('li', { className: i < step ? 'past' : '' }, s); if (i === step) li.setAttribute('aria-current', 'step'); return li; }));
  }
  function generate() {
    var app = { id: d.id, title: d.title, repo: d.repo, ref: d.ref, entry: d.list ? '' : d.entry, browse: d.browse, lang: d.lang, expires: d.never ? '' : d.expires, bundled: d.bundled, token: d.bundled ? '' : d.token, ask: !d.bundled && d.priv && !d.token }, out = $('out'), bar = el('progress'), note = el('p');
    problem(); $('next').disabled = $('back').disabled = true;
    api('generate', { app: app, scope: d.scope || '', icon: d.icon, platforms: d.platforms, folder: d.folder }).then(function () {
      out.replaceChildren(note, bar);
      timer = setInterval(function () {
        api('progress').then(function (s) {
          if (!timer) return;
          note.textContent = s.step === 'download' ? w('down') + ' · ' + s.files + ' ' + w('files') + ' · ' + size(s.bytes) : w('making') + ' ' + (NAMES[s.step] || w(s.step));
          if (s.step !== 'download') { bar.max = d.platforms.length; bar.value = d.platforms.indexOf(s.step); }
          if (s.running) return;
          clearInterval(timer); timer = 0; $('back').disabled = false; bar.remove(); note.textContent = ''; ready();
          if (s.error) { problem(s.error); return; }
          finished = true; words();
          s.results.forEach(function (r) { out.append(el('div', { className: 'result' }, [el('b', { className: r.error ? 'error' : 'ok' }, (NAMES[r.platform] || w(r.platform)) + ' · ' + (r.error || w('done') + ' · ' + size(r.size))), r.path])); });
          out.append(el('p', {}, el('button', { type: 'button', className: 'act main', on: { click: function () { api('show', {}).catch(problem); } } }, w('show'))));
        }, function (e) { clearInterval(timer); timer = 0; $('back').disabled = false; problem(e); ready(); });
      }, 500);
    }, function (e) { $('back').disabled = false; problem(e); ready(); });
  }
  $('next').addEventListener('click', function () { if (step < 5) go(step + 1); else if (finished) { d.entry = d.title = d.repo = ''; go(1); } else generate(); });
  $('back').addEventListener('click', function () { go(step - 1); });
  $('lang').value = I18N.lang(); $('lang').addEventListener('change', function () { I18N.set(this.value); if (!timer) go(step); });
  api('start').then(function (s) { start = s; d.expires = s.expires; go(0); }, problem);
})();
