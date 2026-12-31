/* En la página de las aplicaciones (y solo en ella): le dice que la extensión está y lleva sus peticiones a fondo.js */
(() => {
  const api = globalThis.browser || chrome, raiz = document.documentElement;
  document.addEventListener('ghv-ask', async (e) => {
    let m; try { m = JSON.parse(e.detail); } catch { return; }
    let r; try { r = await api.runtime.sendMessage({ op: m.op, url: m.url, path: m.path, with: m.with }); } catch (x) { r = { error: String(x) }; }
    document.dispatchEvent(new CustomEvent('ghv-answer', { detail: JSON.stringify({ n: m.n, r }) }));
  });
  raiz.dataset.ghv = api.runtime.getManifest().version;
})();
