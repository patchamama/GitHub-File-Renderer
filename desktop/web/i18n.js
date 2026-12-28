/* Texts of the viewer and of the wizard. */
(function (root) {
  'use strict';
  var T = {
    en: {
      app: 'GitHub Browser', files: 'Files', open: 'Open', address: 'owner/repository or a GitHub address', filter: 'Filter files', settings: 'Settings', language: 'Language', theme: 'Theme', auto: 'System', light: 'Light', dark: 'Dark',
      token: 'GitHub token', remember: 'Remember it in this browser', tokenHelp: 'Only for private repositories. A fine-grained token with read access to the contents of one repository is enough. It is sent to GitHub and nowhere else.', done: 'Done',
      preview: 'Preview', source: 'Source', download: 'Download', external: 'Open on GitHub', loading: 'Loading…', welcome: 'Open any GitHub repository', hint: 'Write owner/repository or paste an address. Folders are on the left; Markdown, pictures, video, PDF and web pages are shown rendered.',
      empty: 'This folder is empty.', binary: 'This file has no preview.', missing: 'Not found. A private repository needs a token.', limit: 'GitHub allows no more requests for now. With a token there are many more per hour.', failed: 'It could not be loaded', short: 'The repository is so large that GitHub leaves some files out of the list.', big: 'Large file: the source is shown without colours.', root: 'Root', expired: 'This app has expired.', close: 'Back to the files'
    },
    es: {
      app: 'Navegador de GitHub', files: 'Archivos', open: 'Abrir', address: 'propietario/repositorio o una dirección de GitHub', filter: 'Filtrar archivos', settings: 'Ajustes', language: 'Idioma', theme: 'Tema', auto: 'Sistema', light: 'Claro', dark: 'Oscuro',
      token: 'Token de GitHub', remember: 'Recordarlo en este navegador', tokenHelp: 'Solo para repositorios privados. Basta un token «fine-grained» con lectura del contenido de un repositorio. Se envía a GitHub y a ningún otro sitio.', done: 'Listo',
      preview: 'Vista', source: 'Código', download: 'Descargar', external: 'Ver en GitHub', loading: 'Cargando…', welcome: 'Abre cualquier repositorio de GitHub', hint: 'Escribe propietario/repositorio o pega una dirección. Las carpetas están a la izquierda; Markdown, imágenes, vídeo, PDF y páginas web se muestran renderizados.',
      empty: 'Esta carpeta está vacía.', binary: 'Este archivo no tiene vista previa.', missing: 'No encontrado. Un repositorio privado necesita un token.', limit: 'GitHub no admite más peticiones por ahora. Con un token hay muchas más por hora.', failed: 'No se pudo cargar', short: 'El repositorio es tan grande que GitHub deja archivos fuera de la lista.', big: 'Archivo grande: el código se muestra sin colores.', root: 'Raíz', expired: 'Esta aplicación ha caducado.', close: 'Volver a los archivos'
    },
    de: {
      app: 'GitHub-Browser', files: 'Dateien', open: 'Öffnen', address: 'Besitzer/Repository oder eine GitHub-Adresse', filter: 'Dateien filtern', settings: 'Einstellungen', language: 'Sprache', theme: 'Design', auto: 'System', light: 'Hell', dark: 'Dunkel',
      token: 'GitHub-Token', remember: 'In diesem Browser merken', tokenHelp: 'Nur für private Repositorys. Ein „fine-grained“ Token mit Leserecht auf den Inhalt eines Repositorys genügt. Es geht an GitHub und sonst nirgendwohin.', done: 'Fertig',
      preview: 'Vorschau', source: 'Quelltext', download: 'Herunterladen', external: 'Auf GitHub ansehen', loading: 'Lädt …', welcome: 'Öffne ein beliebiges GitHub-Repository', hint: 'Gib Besitzer/Repository ein oder füge eine Adresse ein. Links stehen die Ordner; Markdown, Bilder, Videos, PDF und Webseiten werden gerendert angezeigt.',
      empty: 'Dieser Ordner ist leer.', binary: 'Für diese Datei gibt es keine Vorschau.', missing: 'Nicht gefunden. Ein privates Repository braucht ein Token.', limit: 'GitHub nimmt gerade keine weiteren Anfragen an. Mit einem Token sind es viel mehr pro Stunde.', failed: 'Laden fehlgeschlagen', short: 'Das Repository ist so groß, dass GitHub Dateien in der Liste auslässt.', big: 'Große Datei: Quelltext ohne Farben.', root: 'Wurzel', expired: 'Diese App ist abgelaufen.', close: 'Zurück zu den Dateien'
    }
  };
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var lang = read('gb-lang');
  if (!T[lang]) lang = Object.keys(T).find(function (l) { return (navigator.language || '').slice(0, 2) === l; }) || 'en';
  root.I18N = {
    all: T, lang: function () { return lang; }, set: function (l) { if (T[l]) { lang = l; document.documentElement.lang = l; try { localStorage.setItem('gb-lang', l); } catch (e) { /* private window */ } } },
    chosen: function () { return !!T[read('gb-lang')]; }, prefer: function (l) { if (T[l] && !root.I18N.chosen()) lang = l; document.documentElement.lang = lang; },
    t: function (k) { return T[lang][k] || T.en[k] || k; }
  };
  document.documentElement.lang = lang;
})(window);
