/* Página aislada: recibe una web ya preparada y la escribe en su lugar */
addEventListener('message', function (e) {
  if (e.source !== parent || !e.data || e.data.ghv !== 'pagina') return;
  if (e.data.consulta && !location.search) try { history.replaceState(null, '', '?' + e.data.consulta + location.hash); } catch (x) { /* sin consulta */ }
  document.open(); document.write(e.data.html); document.close();
});
parent.postMessage({ ghv: 'listo' }, '*');
