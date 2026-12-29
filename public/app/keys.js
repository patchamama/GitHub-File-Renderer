/* In the pages of an app: Ctrl+N, or ten touches on the top of the page, show all the apps, to add or remove one. */
(function () {
  'use strict';
  var me = document.currentScript.src; function all() { window.top.location.href = me.indexOf('/__app/web/') > 0 ? '/__app/settings?all' : new URL('./?all', me).href; }
  window.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'n') { e.preventDefault(); e.stopImmediatePropagation(); all(); } }, true);
  var at = [];
  window.addEventListener('pointerdown', function (e) { if (e.clientY > 90) { at = []; return; } var now = Date.now(); at = at.filter(function (t) { return now - t < 6000; }); at.push(now); if (at.length >= 10) { at = []; all(); } }, true);
})();
