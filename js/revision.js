/* ---- revisión ---- */
function revisarPt(p) {
  const f = [],
    a = [];
  if ((!p.lat || !p.lon) && !p.ref) f.push('Falta la ubicación (GPS o medida con cinta).');
  const k = TP[p.t].c.find(x => ['elemento', 'tipo', 'forma'].includes(x[0]))[0];
  if (!p[k]) f.push(`Falta «${TP[p.t].c.find(x => x[0] === k)[1].toLowerCase()}».`);
  if (!p.fotos.length) a.push('No tiene foto.');
  if (p.gps?.calidad === 'dudosa') a.push('La ubicación es dudosa. Repita la lectura o mida con cinta.');
  if (p.t === 'G') {
    const m = [
      ['rumbo_az', 'rumbo'],
      ['longitud_m', 'longitud'],
      ['abertura_mm', 'abertura'],
      ['salto_mm', 'desnivel (escriba 0 si no hay)'],
    ]
      .filter(x => vacio(p[x[0]]))
      .map(x => x[1]);
    if (m.length) f.push('Falta ' + m.join(', ') + '.');
    if (!vacio(p.rumbo_az) && (+p.rumbo_az < 0 || +p.rumbo_az > 360)) f.push('El rumbo debe estar entre 0 y 360°.');
    if (+p.salto_mm > 0 && (!p.lado_bajo || p.lado_bajo === 'Sin desnivel'))
      a.push('Tiene desnivel, pero no dice qué lado bajó.');
    if (p.patron === 'Poligonal' && +p.salto_mm > 0)
      a.push('El patrón poligonal sugiere secado, pero hay desnivel. Revise si hay otro mecanismo.');
  }
  if (p.ori?.az?.dudosa) a.push('El azimut es dudoso: las lecturas difieren más de 5°. Repítalo o mida con brújula.');
  if (p.ori?.inc?.dudosa) a.push('La inclinación es dudosa: las lecturas difieren más de 2°.');
  if (!vacio(p.hacia_az) && (+p.hacia_az < 0 || +p.hacia_az > 360)) f.push('El azimut debe estar entre 0 y 360°.');
  Object.values(p.par || {}).forEach(x => {
    if (x.dud) a.push('Una medida por paralaje es dudosa. Use una base más larga o cinta.');
  });
  if (p.fotos.some(x => x.med?.some(m => m.dud))) a.push('Hay una medida dudosa sobre la foto.');
  if (esVecino(p) && !p.permiso) a.push('No dice si el vecino autorizó el registro.');
  if (p.t === 'E' && p.permiso === 'No' && p.fotos.length)
    a.push('El vecino no autorizó el registro y hay fotos. Retírelas.');
  return { f, a };
}
function revisarH(h) {
  if (!h.inicio) return { f: h.motivo ? [] : ['Está planeado y sin registrar.'], a: [] };
  if (esPt(h)) return revisarPt(h);
  const r = revisar(hidS(h));
  r.f = r.f.filter(x => !/^Falta el (proyecto|titular|municipio)/.test(x));
  if (h.profPlan && h.prof && +h.prof < +h.profPlan && h.term !== 'Rechazo')
    r.a.push(`Llegó a ${nz(h.prof)} m y se habían planeado ${nz(h.profPlan)} m.`);
  return r;
}
function revisarP(p = P, L = HS) {
  const f = [],
    a = [];
  [
    ['inmueble', 'el inmueble o dirección'],
    ['municipio', 'el municipio'],
    ['titular', 'el titular'],
    ['entorno', 'el entorno (urbano o rural)'],
  ].forEach(([k, t]) => {
    if (!p[k]) f.push('Falta ' + t + '.');
  });
  if (p.entorno) {
    const n = itemsRV(p).filter(r => !p.rev[r[0]]);
    if (n.length) f.push(`Revisión mínima: ${n.length} sin marcar.`);
    itemsRV(p).forEach(r => {
      if (p.rev[r[0]] === 'Sí' && r[2] && !L.some(h => h.t === r[2] && h.inicio))
        a.push(`Marcó «${r[1].toLowerCase()}», pero no hay un hito de ${TP[r[2]].n.toLowerCase()}.`);
    });
  }
  if (!p.resp?.nombre) f.push('Falta el responsable. Escríbalo en la pantalla inicial, en Ajustes.');
  gruposSinMuestra(L).forEach(x => a.push(x));
  if (avisoColapso(L)) a.push(avisoColapso(L));
  const fu = L.filter(h => h.fueraPlan && !h.inicio && !h.motivo).map(numH);
  if (fu.length) a.push(`Ya no están en el plan: ${fu.join(', ')}. Anote el motivo.`);
  if (p.rev.redes === 'Sí')
    a.push(
      'Hay redes en los sitios de perforación. Confirme su ubicación con la empresa de servicios antes de perforar.',
    );
  const m = MINH[p.tipo],
    S = L.filter(h => esS(h) && !h.motivo);
  if (m && S.length < m[0])
    a.push(
      `Hay ${S.length} sondeos. La NSR-10 (Tabla H.3.2-1) pide al menos ${m[0]} por unidad de construcción para esta categoría. En casas del título E el mínimo es otro; se revisa en StrataLab.`,
    );
  const g = L.filter(h => h.inicio && h.lat && h.lon);
  for (let i = 0; i < g.length; i++)
    for (let j = i + 1; j < g.length; j++) {
      const d = Math.hypot(
          (g[i].lat - g[j].lat) * 110574,
          (g[i].lon - g[j].lon) * 111320 * Math.cos((g[i].lat * Math.PI) / 180),
        ),
        e = Math.max(+g[i].prec || 0, +g[j].prec || 0);
      if (e && d < e && !g[i].ref && !g[j].ref && !(esS(g[i]) && esS(g[j]) && d > 3))
        a.push(
          `${numH(g[i])} y ${numH(g[j])} están a ${nz(d, 1)} m y el error supuesto del GPS es de ${e} m. Mida con cinta.`,
        );
    }
  if (!p.firmaP) a.push('Falta la firma de la visita.');
  return { f, a };
}
