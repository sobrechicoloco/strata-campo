/* El plan se hace en StrataLab. Aquí se recibe, se lee y se marca lo que se lleva. */
const HERR = {
  siempre: [
    'Celular cargado y batería externa',
    'Tarjeta blanca y gris para el color',
    'Cinta métrica',
    'Marcador, rótulos y bolsas',
    'Agua, gotero y navaja',
    'Guantes, casco y botas',
  ],
  Barreno: ['Barreno, extensores y llaves', 'Sonda para el nivel de agua'],
  Apique: ['Pala, barra y balde', 'Madera para entibar', 'Escalera'],
  muestras: [
    'Tubos Shelby revisados y con tapas',
    'Martillo: anotar peso y caída',
    'Parafina, plástico y aluminio',
    'Caja acolchada',
  ],
};
/* si el plan trae su lista manda esa; si no, una sugerida según los sondeos */
function herramientas(p, L) {
  const S = L.filter(h => esS(h) && !h.motivo),
    m = S.map(h => h.metodoPlan || ''),
    q = x => m.some(y => y.includes(x));
  const base = p.plan.herr?.length
    ? p.plan.herr
    : [
        ...HERR.siempre,
        ...(S.length && (q('Barreno') || !m.some(Boolean)) ? HERR.Barreno : []),
        ...(q('Apique') || (S.length && !m.some(Boolean)) ? HERR.Apique : []),
        ...(S.length ? HERR.muestras : []),
      ];
  return [...new Set([...base, ...(p.herrMas || [])])];
}
const btnPlan = (t = 'Recibir plan') =>
  `<label class="btn">${t}<input type="file" data-plan accept=".json,application/json" hidden></label>`;
const sitioT = h => (vacio(h.latPlan) || vacio(h.lonPlan) ? '' : `${h.latPlan}, ${h.lonPlan}`);
function seccionPlan(p, L) {
  const pend = L.filter(h => !h.inicio && !h.motivo),
    T = herramientas(p, L),
    ya = T.filter(t => p.cargado.includes(t)).length,
    n = [
      h => (h.fueraPlan ? 'Ya no está en el plan. Si no se va a hacer, ábralo y anote el motivo.' : ''),
      h => (h.profPlan ? `Hasta ${nz(h.profPlan, 1)} m` : ''),
      h => H(h.metodoPlan || ''),
      h => H(h.muestrasPlan || ''),
    ];
  return `<section><div class="row sp"><h2>A qué vamos</h2>${btnPlan(p.plan.listo ? 'Actualizar plan' : 'Recibir plan')}</div>${p.plan.para ? `<p>${H(p.plan.para)}</p>` : ''}${
    pend.length
      ? pend
          .map(h =>
            filaH(
              h,
              n
                .map(f => f(h))
                .filter(Boolean)
                .join('<br>'),
            ),
          )
          .join('')
      : `<p class="mu">${p.plan.listo ? 'No queda nada pendiente del plan.' : 'La visita se planea en StrataLab. También puede registrar sin plan.'}</p>`
  }
  ${sec('herr', 'Qué hay que llevar', `<p class="mu">${p.plan.herr?.length ? 'Lista del plan.' : 'Lista sugerida por la app.'} Marque lo que ya cargó.</p>${T.map(t => `<label class="chk ln"><input type="checkbox" data-herr="${H(t)}" ${p.cargado.includes(t) ? 'checked' : ''}> ${H(t)}</label>`).join('')}<button class="btn" data-a="herrAdd">Agregar algo más</button>`, `${ya} de ${T.length}`)}</section>`;
}
/* completa proyectos de versiones anteriores */
function proyectoAlDia(p) {
  p.plan = { ...nuevoP().plan, ...p.plan };
  const L = x => (Array.isArray(x) ? x : []);
  p.plan.extra = L(p.plan.extra);
  p.plan.herr = L(p.plan.herr).map(String);
  p.plan.para = String(p.plan.para || '');
  for (const k of ['cargado', 'herrMas']) p[k] = L(p[k]).map(String);
}
/* un archivo es un plan si trae un proyecto y nada registrado en campo */
function esPlan(o) {
  if (o?.respaldo !== 'strata-campo' || o.v !== 2 || !Array.isArray(o.registros)) return false;
  const R = o.registros.filter(valido),
    p = R.filter(esPr);
  return (
    p.length === 1 &&
    (R.length > 1 || !!p[0].plan?.para) &&
    R.every(d => esPr(d) || (d.pid === p[0].id && !d.inicio && !d.motivo && !(d.versiones || []).length)) &&
    !p[0].fotos?.length &&
    !p[0].firmaP &&
    !Object.keys(p[0].rev || {}).length
  );
}
const DATOS_P = {
  tipo: 'Tipo de estudio',
  inmueble: 'Inmueble',
  municipio: 'Municipio',
  depto: 'Departamento',
  titular: 'Titular',
  evento: 'Evento',
  entorno: 'Entorno',
  topo: 'Topógrafo',
};
const DEL_PLAN = ['objetivo', 'profPlan', 'metodoPlan', 'muestrasPlan', 'latPlan', 'lonPlan'];
const txt = (x, n = 300) => (typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, n) : '');
/* deja un hito planeado sin datos de campo: la ubicación del plan no es la medida */
function limpiarHito(h) {
  const s = sanear(h),
    n = esS(s) ? nuevoS(nuevoP(), 'plan') : nuevoPt(nuevoP(), 'plan', s.t);
  Object.assign(n, { id: s.id, pid: s.pid, fijo: s.fijo, upd: Date.now(), objetivo: txt(s.objetivo) });
  n.latPlan = txt(vacio(h.latPlan) ? h.lat : h.latPlan, 20);
  n.lonPlan = txt(vacio(h.lonPlan) ? h.lon : h.lonPlan, 20);
  if (esS(n)) {
    n.num = s.num;
    n.profPlan = num(s.profPlan) === null ? '' : String(+s.profPlan);
    n.metodoPlan =
      txt(h.metodoPlan) || (Array.isArray(h.metodo) ? h.metodo.map(x => txt(x)).join(', ') : txt(h.metodo));
    n.muestrasPlan = txt(h.muestrasPlan);
  } else n.cod = s.cod;
  return n;
}
/* compara el plan que llega con lo que hay. No escribe nada: devuelve qué guardar y qué contar */
function unirPlan(o, T) {
  const R = o.registros.filter(valido),
    q = R.find(esPr),
    nuevos = R.filter(d => !esPr(d)).map(limpiarHito),
    a = T.find(d => esPr(d) && d.id === limpId(q.id)),
    r = {
      p: null,
      guardar: [],
      nuevos: 0,
      cambiados: [],
      intactos: [],
      fuera: [],
      difiere: [],
      nuevo: !a,
      viejo: false,
    };
  const s = sanear(q),
    p = a ? structuredClone(a) : s,
    b = a || nuevoP();
  r.p = p;
  r.viejo = !!(a?.planUpd && +q.upd < a.planUpd);
  if (a)
    for (const k in DATOS_P) {
      if (!s[k] || s[k] === p[k]) continue;
      if (!p[k]) p[k] = s[k];
      else r.difiere.push(`${DATOS_P[k]}: el plan dice «${s[k]}» y aquí dice «${p[k]}»`);
    }
  p.plan = {
    rev: s.plan.rev || {},
    // una revisión agregada que ya tiene respuesta no se pierde
    extra: [...s.plan.extra, ...b.plan.extra.filter(e => p.rev[e.k] && !s.plan.extra.some(x => x.k === e.k))],
    listo: txt(s.plan.listo, 10) || b.plan.listo || hoy(),
    para: txt(s.plan.para, 2000),
    herr: (Array.isArray(s.plan.herr) ? s.plan.herr : []).map(x => txt(x, 120)).filter(Boolean),
  };
  p.planUpd = +q.upd || Date.now();
  p.upd = Date.now();
  const H0 = T.filter(d => d.pid === p.id),
    usados = new Set(H0.map(numH));
  for (const n of nuevos) {
    const h = H0.find(x => x.id === n.id);
    if (!h) {
      n.pid = p.id;
      const l = letra(n),
        c = numH(n);
      if (!/^[A-Z]-[1-9]\d*$/.test(c || '') || usados.has(c)) {
        let i = 1;
        while (usados.has(`${l}-${i}`) || nuevos.some(x => x !== n && numH(x) === `${l}-${i}`)) i++;
        if (esS(n)) n.num = `${l}-${i}`;
        else n.cod = `${l}-${i}`;
      }
      usados.add(numH(n));
      p.max ??= {};
      p.max[l] = Math.max(p.max[l] || 0, +numH(n).split('-')[1]);
      r.guardar.push(n);
      r.nuevos++;
    } else if (h.inicio || h.motivo) r.intactos.push(numH(h));
    else {
      const c = structuredClone(h);
      const cambia = h.fueraPlan || DEL_PLAN.some(k => (h[k] ?? '') !== (n[k] ?? ''));
      if (!cambia) continue;
      DEL_PLAN.forEach(k => {
        if (n[k] !== undefined) c[k] = n[k];
      });
      delete c.fueraPlan;
      c.upd = Date.now();
      r.guardar.push(c);
      r.cambiados.push(numH(h));
    }
  }
  H0.filter(h => h.origen === 'plan' && !h.inicio && !h.motivo && !nuevos.some(n => n.id === h.id)).forEach(h => {
    r.fuera.push(numH(h));
    if (!h.fueraPlan) r.guardar.push({ ...structuredClone(h), fueraPlan: true, upd: Date.now() });
  });
  r.guardar.unshift(p);
  return r;
}
async function recibirPlan(o) {
  if (cur) await guardar(true);
  const otro = P && P.id !== limpId(o.registros.find(esPr).id),
    r = unirPlan(o, await todos()),
    li = [
      r.nuevos && `Nuevos: ${r.nuevos}.`,
      r.cambiados.length && `Se actualizan: ${r.cambiados.join(', ')}.`,
      r.intactos.length && `No se tocan porque ya tienen registro o motivo: ${r.intactos.join(', ')}.`,
      r.fuera.length && `Ya no están en el plan: ${r.fuera.join(', ')}. No se borran; ábralos y anote el motivo.`,
      ...r.difiere.map(x => `${H(x)}. Se deja lo de aquí.`),
    ].filter(Boolean);
  if (
    await dialogo(
      `<h2>Plan de ${H(nomP(r.p))}</h2>${otro ? '<p class="nota mal">Este plan es de otro proyecto. No cambia el que tiene abierto.</p>' : ''}${r.viejo ? '<p class="nota mal">Este plan es más viejo que el último que recibió.</p>' : ''}${r.nuevo ? '<p>Se crea el proyecto en este celular.</p>' : ''}<ul>${li.map(x => `<li>${x}</li>`).join('') || '<li>No trae cambios en los sondeos.</li>'}</ul>`,
      [
        ['Cancelar', null],
        ['Recibir', 1],
      ],
    )
  ) {
    for (const d of r.guardar) await poner(d);
    aviso('Plan recibido.');
    const abierto = P?.id === r.p.id;
    abiertos = new Set();
    await verP(r.p.id, '', !abierto);
  }
}
document.addEventListener('change', async e => {
  const t = e.target;
  if ('herr' in t.dataset && esPr(cur)) {
    const s = new Set(cur.cargado);
    t.checked ? s.add(t.dataset.herr) : s.delete(t.dataset.herr);
    cur.cargado = [...s];
    guardar();
    const T = herramientas(cur, HS),
      n = $('[data-p=herr] summary .mu');
    if (n) n.textContent = `${T.filter(x => s.has(x)).length} de ${T.length}`;
  }
  if ('plan' in t.dataset && t.files?.[0]) {
    const f = t.files[0];
    let o = null;
    try {
      o = JSON.parse(await f.text());
    } catch (x) {
      console.warn(x);
    }
    t.value = '';
    if (!esPlan(o))
      return aviso(
        o?.respaldo === 'strata-campo'
          ? 'Ese archivo es un respaldo, no un plan. Impórtelo desde el inicio.'
          : 'Ese archivo no es un plan de StrataLab.',
      );
    await recibirPlan(o);
  }
});
Object.assign(A, {
  async herrAdd() {
    const t = await pedir('Qué más hay que llevar', 'Herramienta o material');
    if (!t) return;
    cur.herrMas = [...new Set([...cur.herrMas, t])];
    guardar();
    editor();
  },
});
