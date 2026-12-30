/* ---- pantallas ---- */
const sec = (id, t, x, n = '') =>
  `<details class="sec" data-p="${id}" ${abiertos.has(id) ? 'open' : ''}><summary><h2>${t}</h2><span class="mu">${n}</span></summary><div class="cu">${x}</div></details>`;
document.addEventListener(
  'toggle',
  e => {
    const t = e.target;
    if (t.matches?.('details[data-p]')) t.open ? abiertos.add(t.dataset.p) : abiertos.delete(t.dataset.p);
  },
  true,
);
const tri = (b, [k, t], nota = '') => {
  const v = cur[b][k];
  return `<div class="tri"><span>${H(t)}${nota}</span><div class="chips">${['Sí', 'No'].map(x => `<label><input type="radio" name="${b}.${k}" data-c="${b}.${k}" value="${x}" ${v === x ? 'checked' : ''} aria-label="${H(t)}: ${x}"><span>${x}</span></label>`).join('')}</div></div>`;
};
function sellarRev(k, v) {
  const p = cur,
    a = p.rev[k];
  if (a && a !== v && p.revF[k] && p.revF[k] !== hoy()) (p.revAnt[k] ??= []).push({ r: a, f: p.revF[k] });
  p.revF[k] = hoy();
}
const galeria = (d, x, ok = () => true) =>
  `<div class="fotos">${d.fotos.map((f, i) => (!ok(f) ? '' : `<figure><img src="${f.vista || f.data}" alt="${H(OP.foto[f.tipo])}"><figcaption>${H(OP.foto[f.tipo])}${f.fecha ? ', ' + H(f.fecha) : ''}${f.niv ? '<br>' + H(nivT(f)) : ''}${f.med?.length ? `<br><b>${H(medT(f))}</b>` : ''}</figcaption>${x ? x(f, i) : ''}<input data-k="fotos.${i}.cap" placeholder="Descripción" value="${H(f.cap)}" aria-label="Descripción">${esPr(d) || f.tipo === 'color' ? '' : `<button class="btn" data-a="medirF" data-i="${i}">Medir</button>`}<button class="btn dan" data-a="delF" data-i="${i}">Quitar</button></figure>`)).join('')}</div>`;
const subir = (t, n, x = '') =>
  `<label class="btn">${n}<input type="file" accept="image/*" data-f="${t}" ${x} hidden></label>`;
const trazos = (d, L) =>
  `<div class="g3">${L.map(([k, t]) => `<div class="fir"><span class="mu">${t}</span>${d[k] ? `<img src="${d[k]}" alt="${t}">` : ''}<button class="btn" data-a="trazo" data-k="${k}" data-t="${t}">${d[k] ? 'Rehacer' : 'Dibujar'}</button></div>`).join('')}</div>`;
const barra = pdf => {
  $('#bar').hidden = false;
  $('#bpdf').hidden = !pdf;
};
async function inicio() {
  cur = P = null;
  vista = '';
  const T = await todos(),
    L = T.filter(esPr).sort((a, b) => b.upd - a.upd);
  $('#v').innerHTML =
    `${db ? '' : '<p class="nota mal">Este navegador no permite guardar aquí. Los datos se pierden al cerrar la página: exporte antes de salir.</p>'}<div class="row sp"><h1>Proyectos</h1><button class="btn pri" data-a="nuevoP">Nuevo proyecto</button></div>
  ${
    L.map(p => {
      const h = T.filter(x => x.pid === p.id),
        q = h.filter(x => !x.inicio && !x.motivo).length;
      return `<button class="fila" data-a="abrirP" data-id="${p.id}"><b>${H(nomP(p))}</b><span class="mu">${H([p.titular, p.municipio].filter(Boolean).join(', '))}</span><span class="mu">${h.filter(x => x.inicio).length} hitos registrados${q ? `, ${q} por hacer` : ''}</span></button>`;
    }).join('') || '<p class="mu vac">Todavía no hay proyectos.</p>'
  }
  <section><h2>Este celular</h2>${CFG.resp.nombre ? '' : '<p class="nota mal">Escriba el responsable en Ajustes: sale en todos los formatos.</p>'}<p class="mu">${CFG.k ? `Calibrado el ${H(CFG.kFecha)}.` : 'Sin calibrar con la tarjeta gris 18 %. El PDF lo indicará en el color.'} Los datos viven solo aquí: exporte un respaldo al terminar cada jornada.</p><div class="row"><button class="btn" data-a="ajustes">Ajustes y calibración</button><button class="btn" data-a="respaldo">Exportar respaldo</button><label class="btn">Importar respaldo<input type="file" id="imp" accept=".json,application/json" hidden></label></div></section>`;
  $('#bar').hidden = true;
  window.scrollTo(0, 0);
}
const filaH = (h, n) => {
  const r = revisarH(h),
    e = h.motivo ? 'No se hizo' : !h.inicio ? 'Por hacer' : r.f.length ? `${r.f.length} pendientes` : 'Completo';
  return `<button class="fila h" data-a="abrirH" data-id="${h.id}"><b>${H(numH(h))}</b><span>${H(tipoH(h))}${h.objetivo ? `<br><span class="mu">${H(h.objetivo)}</span>` : ''}${n ? `<br><span class="mu">${n}</span>` : ''}</span><span class="est ${e === 'Completo' ? 'ok' : ''}">${e}</span></button>`;
};
function editorP() {
  const p = cur,
    y = window.scrollY,
    L = [...HS].sort(ordenH),
    f = hoy();
  p.dias[f] ??= { hora: '', clima: '', lluvia: '', acomp: '', notas: '' };
  const pend = L.filter(h => !h.inicio && !h.motivo),
    no = L.filter(h => !h.inicio && h.motivo),
    F = [...new Set(L.flatMap(h => historial(h).map(v => v.fecha)))].sort().reverse(),
    it = itemsRV(p),
    hechas = it.filter(r => p.rev[r[0]]).length;
  const datos = ['inmueble', 'municipio', 'titular'].every(k => p[k]);
  $('#v').innerHTML = `<h1>${H(nomP(p))}</h1><p class="mu">${H([p.tipo, p.municipio].filter(Boolean).join(', '))}</p>
  ${sec('datos', 'Datos del estudio', `${selo('Tipo de estudio', 'tipo', ESTUDIO)}${cam('Inmueble o dirección', 'inmueble', 'text', 'placeholder="Ej.: Manzana B, Lote 5, Urbanización El Ejemplo"')}<div class="g2">${cam('Municipio', 'municipio')}${cam('Departamento', 'depto')}</div>${cam('Titular o solicitante', 'titular')}${cam('Evento relacionado y fecha (si hay)', 'evento')}<div class="g2">${cam('Operador de campo', 'operador')}${cam('Topógrafo', 'topo')}</div><p class="mu">Responsable: ${H(p.resp?.nombre)}${p.resp?.mp ? ' (MP ' + H(p.resp.mp) + ')' : ''}.</p><button class="btn dan" data-a="borrarP">Borrar proyecto</button>`, datos ? 'Completos' : 'Faltan datos')}
  <section><div class="row sp"><h2>Plan de la visita</h2><button class="btn ${p.plan.listo ? '' : 'pri'}" data-a="plan">${p.plan.listo ? 'Ver o cambiar' : 'Planear'}</button></div>${pend.length ? pend.map(h => filaH(h)).join('') : `<p class="mu">${p.plan.listo ? 'No queda nada pendiente del plan.' : 'Defina antes de salir qué se va a hacer y qué se debe revisar.'}</p>`}</section>
  <section><div class="row sp"><h2>Visita de campo</h2><button class="btn pri" data-a="registrar">Registrar</button></div>
  ${sec('hoy', 'Hoy, ' + dia(f), `<div class="g2">${cam('Hora de llegada', `dias.${f}.hora`, 'time')}${cam('Acompañante', `dias.${f}.acomp`)}</div>${chips('Clima', `dias.${f}.clima`, ['Seco', 'Húmedo', 'Lluvia'])}${cam('Última lluvia fuerte', `dias.${f}.lluvia`)}${cam('Notas del día', `dias.${f}.notas`)}`, H(p.dias[f].clima || 'Sin datos del día'))}
  ${sec('rev', 'Revisión mínima', (p.entorno ? it.map(r => tri('rev', r, (p.revAnt[r[0]] || []).map(x => `<br><span class="mu">${dia(x.f)}: ${x.r}</span>`).join(''))).join('') : '<p class="nota">En el plan, elija si el lote es urbano o rural.</p>') + `<h3>Lo que cuentan el dueño o los vecinos</h3>${HI.map(r => tri('hist', r)).join('')}<div class="g2">${cam('Año de los llenos', 'anoLleno')}${cam('Quién informó', 'informo')}</div>${chk('Topografía amarrada', 'topoOk')}`, `${hechas} de ${it.length}`)}
  ${F.map(
    d =>
      `<h3 class="fe">${dia(d)}</h3>${L.map(h => {
        const v = historial(h).filter(v => v.fecha === d);
        return v.length
          ? filaH(
              h,
              v
                .map(x =>
                  x.tipo === 'Registro inicial'
                    ? h.origen === 'campo' && p.plan.listo
                      ? 'Imprevisto'
                      : ''
                    : `${x.tipo}: ${H(x.motivo)}`,
                )
                .filter(Boolean)
                .join('<br>'),
            )
          : '';
      }).join('')}`,
  ).join(
    '',
  )}${no.length ? `<h3 class="fe">No se hizo</h3>${no.map(h => filaH(h, H(h.motivo))).join('')}` : ''}</section>
  ${sec(
    'cierre',
    'Fotos generales y cierre',
    `<div class="row">${subir('predio', 'Foto del predio')}${subir('colindante', 'Foto de colindantes')}</div>${galeria(p)}<label class="fld"><span>Observaciones críticas y diagnóstico preliminar</span><textarea data-k="notas">${H(p.notas)}</textarea></label>${trazos(
      p,
      [
        ['croquis', 'Croquis (norte arriba)'],
        ['firmaP', 'Firma de la visita'],
      ],
    )}`,
    p.firmaP ? 'Firmada' : 'Sin firma',
  )}
  <section><h2>Entregar</h2><div class="row"><button class="btn" data-a="pdfV">PDF de la visita</button><button class="btn" data-a="pdfS">PDF de los sondeos</button><button class="btn" data-a="json">JSON para StrataLab</button></div><p class="mu">Los números S-1, G-1… son provisionales. El definitivo se asigna en StrataLab; el código fijo de cada hito no cambia.</p></section>`;
  barra(false);
  window.scrollTo(0, y);
}
function editorPlan() {
  const p = cur,
    y = window.scrollY,
    L = [...HS].filter(h => h.origen === 'plan').sort(ordenH),
    m = MINH[p.tipo],
    nS = L.filter(esS).length;
  $('#v').innerHTML = `<h1>Plan de la visita</h1><p class="mu">${H(nomP(p))}</p>
  <section><h2>Qué se va a registrar</h2>${m ? `<p class="nota ${nS >= m[0] ? 'bien' : ''}">${H(p.tipo.replace('Estudio de suelos de c', 'C'))}: mínimo ${m[0]} sondeos de ${m[1]} m, o hasta material firme donde la norma lo permite (NSR-10, Tabla H.3.2-1). Van ${nS}.</p>` : ''}
  ${L.map(h => `<div class="item"><div><b>${H(numH(h))}</b> ${H(tipoH(h))}<br><span class="mu">${H(h.objetivo || 'Sin objetivo')}${h.profPlan ? `, ${nz(h.profPlan, 1)} m` : ''}</span></div><div class="row">${h.inicio || h.motivo ? '<span class="mu">Ya registrado</span>' : `<button class="btn" data-a="planEd" data-id="${h.id}">Cambiar</button><button class="btn dan" data-a="planDel" data-id="${h.id}">Quitar</button>`}</div></div>`).join('') || '<p class="mu">Todavía no hay nada planeado.</p>'}<button class="btn pri" data-a="planAdd">Agregar al plan</button></section>
  <section><h2>Qué se debe revisar</h2>${chips('Entorno', 'entorno', ['Urbano', 'Rural'])}${
    p.entorno
      ? RV.filter(r => !r[3] || r[3] === p.entorno)
          .map(
            r =>
              `<label class="chk ln"><input type="checkbox" data-pr="${r[0]}" ${p.plan.rev[r[0]] !== false ? 'checked' : ''}> ${r[1]}</label>`,
          )
          .join('') +
        p.plan.extra
          .map(
            (e, i) =>
              `<div class="item"><span>${H(e.t)}</span><button class="btn dan" data-a="extraDel" data-i="${i}">Quitar</button></div>`,
          )
          .join('') +
        '<button class="btn" data-a="extraAdd">Agregar otra revisión</button>'
      : '<p class="mu">Elija el entorno para ver la lista sugerida.</p>'
  }</section>
  <button class="btn pri" data-a="planOk">Plan listo</button>`;
  barra(false);
  window.scrollTo(0, y);
}
function cabH(h) {
  const ro = soloLeer(h),
    V = historial(h);
  return (
    `<h1>${H(numH(h))} <span class="mu">${H(tipoH(h))}</span></h1><p class="mu">Código fijo: <b>${h.fijo}</b>${h.objetivo ? `. ${H(h.objetivo)}` : ''}</p>` +
    (!h.inicio
      ? `<div class="nota">${h.motivo ? `No se hizo: ${H(h.motivo)}` : 'Está planeado y sin registrar.'}<div class="row"><button class="btn pri" data-a="empezar">Empezar registro</button>${h.motivo ? '' : '<button class="btn" data-a="noHacer">No se va a hacer</button>'}</div></div>`
      : ro
        ? `<div class="nota">Último registro: ${dia(h.dia)}. Para cambiarlo, indique qué se actualiza; lo anterior se conserva.<div class="row"><button class="btn pri" data-a="actualizar">Actualizar hoy</button></div></div>`
        : '') +
    (V.length > 1
      ? sec(
          'hist',
          'Historial',
          V.map(
            v =>
              `<p><b>${dia(v.fecha)}</b> ${H(v.tipo)}${v.motivo ? ': ' + H(v.motivo) : ''}${v.cambios.length ? `<br><span class="mu">${v.cambios.map(H).join('<br>')}</span>` : ''}</p>`,
          ).join(''),
          `${V.length} registros`,
        )
      : '')
  );
}
const soloLeer = h => !h.inicio || h.dia !== hoy();
const ubic = (h, x = '') =>
  sec(
    'ubic',
    'Ubicación',
    `${bloqueGPS(h, '')}<div class="g2">${cam('Latitud (WGS84)', 'lat', 'num')}${cam('Longitud (WGS84)', 'lon', 'num')}</div>${x}`,
    H(h.lat && h.lon ? origenGPS(h, 1) : h.ref ? 'Con cinta' : 'Pendiente'),
  );
const pie = `<div class="row"><button class="btn dan" data-a="borrarH">Borrar este hito</button></div>`;
function editorPt() {
  const h = cur,
    y = window.scrollY,
    t = TP[h.t];
  $('#v').innerHTML =
    `${cabH(h)}<fieldset class="todo" ${soloLeer(h) ? 'disabled' : ''}>${ubic(h, cam('Medida con cinta desde un punto fijo', 'ref', 'text', 'placeholder="Ej.: 4,20 m al NE del poste 12"'))}
  ${sec(
    'med',
    'Datos',
    `${h.t === 'G' ? '<button class="btn" data-a="guia">Qué buscar según el daño</button>' : ''}${bloqueO(h)}${bloquePX(h)}<div class="cp">${t.c.map(campoP).join('')}</div><p class="nota" id="calc" ${calcP(h) ? '' : 'hidden'}>${calcP(h)}</p><label class="fld"><span>Relacionado con</span><select data-k="rel"><option value=""></option>${HS.filter(
      q => q.id !== h.id,
    )
      .sort(ordenH)
      .map(q => `<option value="${q.id}" ${h.rel === q.id ? 'selected' : ''}>${H(numH(q) + ' ' + tipoH(q))}</option>`)
      .join('')}</select></label>`,
    H(resumenP(h) || 'Pendiente'),
  )}
  ${sec('fot', 'Fotos', `<div class="row">${subir('punto', 'Agregar foto')}${btnNivel('punto')}</div>${galeria(h)}`, String(h.fotos.length))}
  ${sec('obs', 'Observaciones', `<label class="fld"><span>Observaciones</span><textarea data-k="obs">${H(h.obs)}</textarea></label>`, h.obs ? 'Escritas' : '')}</fieldset>${pie}`;
  barra(false);
  window.scrollTo(0, y);
}
