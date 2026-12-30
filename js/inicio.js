/* Arranque */
(async () => {
  await abrirDB();
  if (db) {
    const c = await tx('cfg', 'readonly', s => s.get('cfg'));
    if (c) CFG = { ...CFG, ...c };
    navigator.storage?.persist?.();
  }
  history.replaceState(null, '');
  await actualizarDatos();
  await inicio();
  cargarRecursos().catch(e => {
    console.error(e);
    aviso('Faltan archivos del PDF. ' + e.message);
  });
  if ('serviceWorker' in navigator && window.isSecureContext && /^https?:$/.test(location.protocol)) {
    const habia = !!navigator.serviceWorker.controller;
    try {
      const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      if (!r) return;
      // Otra app de la misma cuenta de GitHub puede borrar esta copia: si falta, se vuelve a guardar
      if (habia && navigator.onLine) {
        const c = await caches.open('strata-campo-' + VERSION);
        if ((await c.keys()).length < ARCHIVOS.length)
          c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' }))).then(
            () => aviso('Lista para usar sin señal.'),
            e => console.error(e),
          );
      }
      const ver = w =>
        w?.addEventListener('statechange', () => {
          if (w.state === 'activated')
            aviso(habia ? 'Hay una versión nueva. Cierre la app y vuelva a abrirla.' : 'Lista para usar sin señal.');
          if (w.state === 'redundant' && !habia) aviso('No quedó lista para usar sin señal. Falta algún archivo.');
        });
      ver(r.installing);
      r.addEventListener('updatefound', () => {
        if (r.installing) ver(r.installing);
      });
    } catch (e) {
      console.error(e);
    }
  }
})();
