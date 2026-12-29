/* The look is put on before the page is painted, from what this browser remembers; connect.js corrects it with the settings of the program. */
window.LOOK = {
  skins: ['minimal', 'custom', 'ios', 'android', 'macosx', 'win95', 'win2000', 'sketch'],
  views: ['', 'small', 'list', 'details'],
  put: function (p) {
    var r = document.documentElement; r.dataset.skin = LOOK.skins.indexOf(p.skin) >= 0 ? p.skin : 'minimal'; if (p.mode === 'light' || p.mode === 'dark') r.dataset.mode = p.mode; else delete r.dataset.mode; if (p.view && LOOK.views.indexOf(p.view) > 0) r.dataset.view = p.view; else delete r.dataset.view;
    ['--accent', '--radius', '--font'].forEach(function (k) { r.style.removeProperty(k); });
    if (r.dataset.skin === 'custom') { if (/^#[0-9a-f]{6}$/i.test(p.accent)) { r.style.setProperty('--accent', p.accent); var c = parseInt(p.accent.slice(1), 16); r.style.setProperty('--on', ((c >> 16) * 299 + (c >> 8 & 255) * 587 + (c & 255) * 114) / 1000 > 150 ? '#111' : '#fff'); } r.style.setProperty('--radius', Math.max(0, Math.min(28, p.radius | 0)) + 'px'); r.style.setProperty('--font', { serif: 'Georgia, "Times New Roman", serif', mono: 'ui-monospace, Consolas, monospace', hand: '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive' }[p.font] || 'system-ui, sans-serif'); } else r.style.removeProperty('--on');
    try { localStorage.setItem('look', JSON.stringify(p)); } catch (e) { /* private window */ }
  },
  last: function () { try { return JSON.parse(localStorage.getItem('look')) || {}; } catch (e) { return {}; } }
};
LOOK.put(LOOK.last());
