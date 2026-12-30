/* ---- navegación: el botón Atrás del celular también funciona ---- */
const cargarP = async id => {
  const T = await todos();
  P = T.find(d => d.id === id);
  HS = T.filter(d => d.pid === id);
  HS.forEach(porCapas);
  if (CFG.resp.nombre)
    [P, ...HS].forEach(d => {
      if (d?.resp && !d.resp.nombre) d.resp = { ...CFG.resp };
    });
};
async function verP(id, v = '', nuevoH) {
  pararGPS();
  await cargarP(id);
  if (!P) return inicio();
  cur = P;
  vista = v;
  if (nuevoH) history.pushState({ p: id, v }, '');
  editor();
  if (nuevoH) window.scrollTo(0, 0);
}
async function verH(id, push = true) {
  await cargarP((await todos()).find(d => d.id === id).pid);
  cur = HS.find(h => h.id === id);
  abiertos = new Set(cur.inicio && (cur.lat || cur.ref) ? [esS(cur) ? 'estr' : 'med'] : ['ubic']);
  if (push) history.pushState({ h: id }, '');
  editor();
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', async e => {
  if (OR0) cerrarO();
  if (MD) {
    cerrarMD();
    history.pushState(cur ? { h: cur.id } : null, '');
    return;
  }
  if (LC) {
    cerrarColor();
    history.pushState(cur ? { h: cur.id } : null, '');
    return;
  }
  if ($('#dlg').open) $('#dlg').close();
  pararGPS();
  if (cur) await guardar(true);
  const s = e.state;
  abiertos = new Set();
  if (s?.h) return verH(s.h, false);
  if (s?.p) return verP(s.p, s.v || '');
  inicio();
});
/* ---- acciones ---- */
const pedir = (t, l, v = '', x = '') =>
  dialogo(`<h2>${t}</h2>${x}<label class="fld"><span>${l}</span><textarea id="pd">${H(v)}</textarea></label>`, [
    ['Cancelar', null],
    ['Aceptar', () => $('#pd').value.trim() || (aviso('Escriba el dato.'), undefined)],
  ]);
const elegirTipo = (t, ex = '') =>
  dialogo(
    `<h2>${t}</h2>${ex}<div class="tipos">${[['S', 'Sondeo o apique'], ...Object.entries(TP).map(([k, x]) => [k, x.n])].map(([k, n]) => `<button class="fila" data-t="${k}"><b>${n}</b></button>`).join('')}</div>`,
    [['Cancelar', null]],
  );
async function crearH(t, o, mas = {}) {
  const h = t === 'S' ? nuevoS(P, o) : nuevoPt(P, o, t);
  Object.assign(h, mas);
  numerar(P, h);
  if (o === 'campo') iniciar(h);
  await poner(h);
  P.upd = Date.now();
  await poner(P);
  HS.push(h);
  return h;
}
const fichaPlan = (t, h) =>
  dialogo(
    `<h2>${t === 'S' ? 'Sondeo o apique' : TP[t].n}</h2><label class="fld"><span>Objetivo o sitio</span><input id="po" value="${H(h?.objetivo)}" placeholder="Ej.: corona del talud, parte trasera del lote"></label>${t === 'S' ? `<label class="fld"><span>Profundidad prevista (m)</span><input id="pp" type="number" inputmode="decimal" step="any" value="${H(h?.profPlan ?? MINH[P.tipo]?.[1] ?? '')}"></label>` : ''}${h ? '' : `<label class="fld"><span>Cantidad</span><input id="pn" type="number" inputmode="numeric" min="1" max="30" value="1"></label>`}`,
    [
      ['Cancelar', null],
      [
        'Guardar',
        () => ({
          objetivo: $('#po').value.trim(),
          profPlan: $('#pp')?.value || '',
          n: Math.min(30, Math.max(1, Math.round(+($('#pn')?.value || 1)))),
        }),
      ],
    ],
  );
Object.assign(A, {
  async nuevoP() {
    const p = nuevoP();
    await poner(p);
    abiertos = new Set(['datos']);
    await verP(p.id, '', true);
  },
  abrirP(b) {
    abiertos = new Set();
    return verP(b.dataset.id, '', true);
  },
  abrirH: async b => {
    await guardar(true);
    return verH(b.dataset.id);
  },
  volver: () => history.back(),
  async plan() {
    await guardar(true);
    vista = 'plan';
    history.pushState({ p: P.id, v: 'plan' }, '');
    editor();
    window.scrollTo(0, 0);
  },
  async planAdd() {
    const t = await elegirTipo('¿Qué se planea registrar?');
    if (!t) return;
    const r = await fichaPlan(t);
    if (!r) return;
    for (let i = 0; i < r.n; i++)
      await crearH(t, 'plan', { objetivo: r.objetivo, ...(t === 'S' ? { profPlan: r.profPlan } : {}) });
    editor();
  },
  async planEd(b) {
    const h = HS.find(h => h.id === b.dataset.id),
      r = await fichaPlan(letra(h), h);
    if (!r) return;
    h.objetivo = r.objetivo;
    if (esS(h)) h.profPlan = r.profPlan;
    await poner(h);
    editor();
  },
  async planDel(b) {
    const h = HS.find(h => h.id === b.dataset.id);
    if (
      await dialogo(`<h2>¿Quitar ${H(numH(h))} del plan?</h2>`, [
        ['Cancelar', null],
        ['Quitar', 1],
      ])
    ) {
      await quitar(h.id);
      HS = HS.filter(x => x !== h);
      editor();
    }
  },
  async extraAdd() {
    const t = await pedir('Otra revisión', 'Qué se debe revisar');
    if (t) {
      cur.plan.extra.push({ k: 'x' + uid(), t });
      guardar();
      editor();
    }
  },
  extraDel(b) {
    const e = cur.plan.extra.splice(b.dataset.i, 1)[0];
    delete cur.rev[e.k];
    guardar();
    editor();
  },
  async planOk() {
    cur.plan.listo = hoy();
    await guardar(true);
    history.back();
  },
  async registrar() {
    await guardar(true);
    const pe = HS.filter(h => !h.inicio && !h.motivo).sort(ordenH),
      t = await elegirTipo(
        '¿Qué va a registrar?',
        pe.length
          ? `<h3>Del plan</h3><div class="tipos">${pe.map(h => `<button class="fila" data-t="h:${h.id}"><b>${H(numH(h))} ${H(tipoH(h))}</b><span class="mu">${H(h.objetivo)}</span></button>`).join('')}</div><h3>Algo que no estaba planeado</h3>`
          : '',
      );
    if (!t) return;
    if (t.startsWith('h:')) {
      const h = HS.find(h => h.id === t.slice(2));
      iniciar(h);
      await poner(h);
      return verH(h.id);
    }
    const h = await crearH(t, 'campo');
    return verH(h.id);
  },
  empezar() {
    iniciar(cur);
    guardar(true);
    abiertos.add('ubic');
    editor();
  },
  async noHacer() {
    const m = await pedir('No se va a hacer', 'Motivo');
    if (m) {
      cur.motivo = m;
      await guardar(true);
      editor();
    }
  },
  async actualizar() {
    const r = await dialogo(
      `<h2>Actualizar ${H(numH(cur))}</h2><p>El registro del ${dia(cur.dia)} se conserva completo.</p><fieldset class="fld"><legend>Tipo de cambio</legend><div class="chips">${['Nueva medición', 'Corrección'].map((x, i) => `<label><input type="radio" name="tc" value="${x}" ${i ? '' : 'checked'}><span>${x}</span></label>`).join('')}</div></fieldset><label class="fld"><span>Qué se va a actualizar</span><textarea id="pd" placeholder="Ej.: lectura del nivel freático estabilizado"></textarea></label>`,
      [
        ['Cancelar', null],
        [
          'Actualizar',
          () =>
            $('#pd').value.trim()
              ? { m: $('#pd').value.trim(), t: $('[name=tc]:checked').value }
              : (aviso('Escriba qué se va a actualizar.'), undefined),
        ],
      ],
    );
    if (!r) return;
    cur.versiones.push({ fecha: hoy(), tipo: r.t, motivo: r.m, datos: congelar(cur) });
    cur.dia = hoy();
    await guardar(true);
    editor();
  },
  async borrarH() {
    if (
      !(await dialogo(
        `<h2>¿Borrar ${H(numH(cur))}?</h2><p>Se borran sus datos, fotos e historial. No se puede deshacer.</p>`,
        [
          ['Cancelar', null],
          ['Borrar', 1],
        ],
      ))
    )
      return;
    clearTimeout(tmr);
    pararGPS();
    const id = cur.id;
    await quitar(id);
    for (const h of HS)
      if (h.rel === id) {
        h.rel = '';
        await poner(h);
      }
    cur = null;
    history.back();
  },
  async borrarP() {
    if (
      !(await dialogo(
        `<h2>¿Borrar el proyecto?</h2><p>${H(nomP(cur))}: se borran ${HS.length} hitos con sus fotos. No se puede deshacer.</p>`,
        [
          ['Cancelar', null],
          ['Borrar', 1],
        ],
      ))
    )
      return;
    clearTimeout(tmr);
    for (const h of HS) await quitar(h.id);
    await quitar(cur.id);
    cur = null;
    history.back();
  },
  async ayudaH() {
    await dialogo(
      `<h2>Cómo saber la humedad</h2><p>Mírela en suelo recién sacado, en el centro de la muestra y antes de que se seque al sol.</p><dl><dt>Seca</dt><dd>Se siente seca al tacto y suelta polvo.</dd><dt>Húmeda</dt><dd>Se siente húmeda, pero no se ve agua.</dd><dt>Saturada</dt><dd>Se ve agua libre o brota al apretarla. Es usual bajo el nivel freático.</dd></dl><p class="nota">Con percusión y lavado no sirve el material que sale con el agua. Mírela en la cuchara o en el Shelby, quitando la parte de afuera.</p><h3>Si necesita el porcentaje</h3><p>El valor de referencia es el del horno en laboratorio. Guarde la muestra en doble bolsa cerrada, sin aire, a la sombra, y envíela pronto. En «Ensayos solicitados» marque «Peso unitario/w».</p><p>Con un equipo Speedy puede tener un valor en campo. En arcillas muy plásticas puede fallar, porque queda agua dentro de los terrones. Escriba aquí la humedad sobre peso seco: el equipo suele leerla sobre peso húmedo.</p><p>Para pasarla: w = 100 × lectura / (100 − lectura).</p>`,
    );
  },
  async guia() {
    await dialogo(
      `<h2>Qué buscar según el daño</h2><p class="nota mal">Aléjese y avise si una grieta crece, sale agua nueva o turbia al pie, o algo se está inclinando. No entre a zanjas sin entibar.</p><p>Revise en este orden: pie, costados, corona y vecinos. Es común encontrar dos mecanismos a la vez.</p><dl>${GUIA.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p class="mu">Es una ayuda para observar, no un diagnóstico. No ver una señal no descarta el mecanismo: la lluvia y el tiempo la pueden borrar.</p>`,
    );
  },
  async revisar() {
    if (!esPr(cur)) {
      const r = revisarH(cur);
      return dialogo(`<h2>Revisión de ${H(numH(cur))}</h2>${liR(r) || '<p>Todo completo.</p>'}`);
    }
    const r = revisarP();
    await dialogo(
      `<h2>Revisión del proyecto</h2>${liR(r)}${
        [...HS]
          .sort(ordenH)
          .map(h => [h, revisarH(h)])
          .filter(([, q]) => q.f.length || q.a.length)
          .map(([h, q]) => `<h3>${H(numH(h))}</h3><ul>${[...q.f, ...q.a].map(x => `<li>${H(x)}</li>`).join('')}</ul>`)
          .join('') || (r.f.length || r.a.length ? '' : '<p>Todo completo.</p>')
      }`,
    );
  },
  pdf: () => sacar([['Sondeo', cur]], revisarH(cur)),
  async pdfS() {
    const L = HS.filter(h => esS(h) && h.inicio).sort(ordenH);
    if (!L.length) return aviso('No hay sondeos registrados.');
    await sacar(
      L.map(h => ['Sondeo', h]),
      { f: L.flatMap(h => revisarH(h).f.map(x => `${numH(h)}: ${x}`)), a: [] },
    );
  },
  async pdfV() {
    await sacar([['Visita', null]], {
      f: [
        ...revisarP().f,
        ...HS.filter(h => esPt(h) || !h.inicio).flatMap(h => revisarH(h).f.map(x => `${numH(h)}: ${x}`)),
      ],
      a: [],
    });
  },
  async json() {
    await guardar(true);
    const f = [...revisarP().f, ...HS.flatMap(h => revisarH(h).f.map(x => `${numH(h)}: ${x}`))];
    if (
      f.length &&
      !(await dialogo(`<h2>Hay datos pendientes</h2>${liR({ f, a: [] })}<p>Irán vacíos en el archivo.</p>`, [
        ['Volver', null],
        ['Exportar así', 1],
      ]))
    )
      return;
    bj(nom('StrataLab', nomP(P)) + '.json', aJSON(P, HS));
  },
  async respaldo() {
    bj(nom('Respaldo_Strata_Campo', hoy()) + '.json', {
      respaldo: 'strata-campo',
      v: 2,
      app: VERSION,
      registros: await todos(),
    });
  },
});
async function sacar(L, r) {
  await guardar(true);
  if (
    r.f.length &&
    !(await dialogo(`<h2>Hay datos pendientes</h2>${liR(r)}`, [
      ['Volver', null],
      ['Generar así', 1],
    ]))
  )
    return;
  try {
    await cargarRecursos();
    for (const [t, h] of L) {
      const s = HS.filter(x => esS(x) && x.inicio)
        .sort(ordenH)
        .map(x => hidS(x));
      bajar(nom(t, h ? numH(h) : '', nomP(P)) + '.pdf', (h ? hacerPDF(hidS(h)) : visitaPDF(hidV(), s)).output('blob'));
      if (L.length > 1) await new Promise(o => setTimeout(o, 500));
    }
  } catch (e) {
    console.error(e);
    aviso('No se pudo generar el PDF. Exporte un respaldo y avise.');
  }
}
$('#dlg').addEventListener('click', e => {
  const b = e.target.closest('.tipos [data-t]');
  if (b) {
    $('#dlg').close();
    $('#dlg').dispatchEvent(new CustomEvent('elige', { detail: b.dataset.t }));
  }
});
document.addEventListener('change', e => {
  const k = e.target.dataset.pr;
  if (k && esPr(cur)) {
    if (e.target.checked) delete cur.plan.rev[k];
    else cur.plan.rev[k] = false;
    guardar();
  }
});
