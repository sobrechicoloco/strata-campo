/* Proyecto -> visita de campo (una, por fechas) -> hitos. Cada hito es un registro aparte con sus fotos. */
const esS = d => d?.clase === 'sondeo',
  esPt = d => d?.clase === 'punto',
  esPr = d => d?.clase === 'proyecto';
const hoy = () => {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
const dia = f =>
  f
    ? new Date(f + 'T12:00')
        .toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
        .replace(/ de /g, ' ')
        .replace(/\./g, '')
    : '';
const codigo = () => {
  const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ',
    r = crypto.getRandomValues(new Uint8Array(4));
  return [...r].map(x => A[x % 32]).join('');
};
const ESTUDIO = [
  'Estudio de suelos de categoría baja',
  'Estudio de suelos de categoría media',
  'Estudio de suelos de categoría alta',
  'Estudio de suelos de categoría especial',
  'Evaluación de ladera o terreno',
  'Otro',
];
/* NSR-10, Tabla H.3.2-1: mínimo por unidad de construcción */
const MINH = {
  'Estudio de suelos de categoría baja': [3, 6],
  'Estudio de suelos de categoría media': [4, 15],
  'Estudio de suelos de categoría alta': [4, 25],
  'Estudio de suelos de categoría especial': [5, 30],
};
let P = null,
  HS = [],
  vista = '',
  abiertos = new Set();
const letra = h => (esS(h) ? 'S' : h.t),
  numH = h => (esS(h) ? h.num || 'S-?' : h.cod),
  nomP = p => p.inmueble || p.titular || 'Proyecto sin nombre',
  tipoH = h => (esS(h) ? 'Sondeo o apique' : TP[h.t].n);
const nuevoP = (b = {}) => ({
  id: uid(),
  clase: 'proyecto',
  v: 2,
  upd: Date.now(),
  tipo: ESTUDIO[0],
  inmueble: '',
  municipio: '',
  depto: 'Caldas',
  titular: '',
  evento: '',
  entorno: '',
  plan: { rev: {}, extra: [], listo: '', para: '', herr: [] },
  cargado: [],
  herrMas: [],
  rev: {},
  revF: {},
  revAnt: {},
  hist: {},
  anoLleno: '',
  informo: '',
  topo: '',
  topoOk: false,
  dias: {},
  max: {},
  notas: '',
  croquis: '',
  firmaP: '',
  fotos: [],
  resp: { ...CFG.resp },
  operador: CFG.operador,
  ...b,
});
const baseH = (p, o) => ({
  id: uid(),
  pid: p.id,
  upd: Date.now(),
  fijo: codigo(),
  origen: o,
  objetivo: '',
  inicio: '',
  dia: '',
  motivo: '',
  versiones: [],
  fotosArch: [],
  fotos: [],
  lat: '',
  lon: '',
  prec: '',
});
const nuevoS = (p, o) => ({
  ...baseH(p, o),
  clase: 'sondeo',
  num: '',
  profPlan: '',
  metodoPlan: '',
  muestrasPlan: '',
  fecha: '',
  metodo: [],
  prof: '',
  cota: '',
  naf: '',
  nafIni: '',
  nafIniH: '',
  nafEst: '',
  nafEstH: '',
  term: '',
  estratos: [],
  muestras: [],
  spt: [],
  notas: '',
  croquis: '',
  resp: { ...p.resp },
  operador: p.operador,
  firmaP: '',
  firmaO: '',
});
const nuevoPt = (p, o, t) => {
  const h = { ...baseH(p, o), clase: 'punto', t, cod: '', ref: '', rel: '', obs: '' };
  TP[t].c.forEach(([k, , , m]) => (h[k] = m ? [] : ''));
  return h;
};
function numerar(p, h) {
  const l = letra(h);
  p.max[l] =
    Math.max(
      p.max[l] || 0,
      ...HS.filter(x => x.pid === p.id && letra(x) === l).map(x => +(/(\d+)$/.exec(numH(x)) || [0, 0])[1]),
    ) + 1;
  if (esS(h)) h.num = 'S-' + p.max[l];
  else h.cod = l + '-' + p.max[l];
}
const iniciar = h => {
  h.inicio = h.dia = hoy();
  h.motivo = '';
  if (esS(h) && !h.fecha) h.fecha = h.dia;
};
const ordenH = (a, b) =>
  esS(b) - esS(a) || letra(a).localeCompare(letra(b)) || numH(a).localeCompare(numH(b), 'es', { numeric: true });
/* ---- fotos y versiones ---- */
function quedanFotos(ok) {
  const fuera = cur.fotos.filter(f => !ok(f));
  cur.fotos = cur.fotos.filter(ok);
  const v = new Set((cur.versiones || []).flatMap(x => x.datos.fotos));
  fuera.forEach(f => {
    if (v.has(f.id)) cur.fotosArch.push(f);
  });
}
const congelar = h => {
  const { versiones, fotosArch, fotos, ...d } = h;
  return structuredClone({ ...d, fotos: fotos.map(f => f.id) });
};
const ETQ = {
  lat: 'Latitud',
  lon: 'Longitud',
  cota: 'Cota',
  prof: 'Profundidad final (m)',
  term: 'Terminación',
  metodo: 'Tipo de perforación',
  naf: 'Nivel freático',
  nafIni: 'Nivel freático inicial (m)',
  nafIniH: 'Hora del nivel inicial',
  nafEst: 'Nivel freático estabilizado (m)',
  nafEstH: 'Hora del nivel estabilizado',
  notas: 'Notas',
  operador: 'Operador',
  objetivo: 'Objetivo',
  ref: 'Medida con cinta',
  obs: 'Observaciones',
  rel: 'Relación',
};
const LST = { estratos: 'Estratos', muestras: 'Muestras', spt: 'Ensayos SPT', fotos: 'Fotos' };
function cambios(a, b) {
  const E = { ...ETQ, ...(a.t ? Object.fromEntries(TP[a.t].c.map(c => [c[0], c[1].replace(/[¿?]/g, '')])) : {}) },
    t = v => (vacio(v) ? 'sin dato' : Array.isArray(v) ? v.join(', ') : String(v).replace('T', ' ')),
    o = [];
  for (const k in E)
    if (k !== 'rel' && JSON.stringify(a[k] ?? '') !== JSON.stringify(b[k] ?? ''))
      o.push(k === 'obs' || k === 'notas' ? `${E[k]}: modificadas` : `${E[k]}: ${t(a[k])} → ${t(b[k])}`);
  for (const k in LST) {
    if (!a[k] && !b[k]) continue;
    const x = a[k] || [],
      y = b[k] || [];
    if (JSON.stringify(x) !== JSON.stringify(y))
      o.push(x.length !== y.length ? `${LST[k]}: ${x.length} → ${y.length}` : `${LST[k]}: modificados`);
  }
  return o;
}
/* registro por registro, del primero al último */
function historial(h) {
  if (!h.inicio) return [];
  const V = h.versiones,
    n = [...V.map(v => v.datos), congelar(h)];
  return [
    { fecha: h.inicio, tipo: 'Registro inicial', motivo: '', cambios: [] },
    ...V.map((v, i) => ({ fecha: v.fecha, tipo: v.tipo, motivo: v.motivo, cambios: cambios(n[i], n[i + 1]) })),
  ];
}
const paraPDF = c => {
  const m = /^(.*?): (.*) → (.*)$/.exec(c);
  return m ? `${m[1]}: de ${m[2]} a ${m[3]}` : c;
};
const textoHist = h =>
  historial(h)
    .slice(1)
    .map(
      v =>
        `${dia(v.fecha)}, ${v.tipo.toLowerCase()}: ${v.motivo}${v.cambios.length ? ' (' + v.cambios.map(paraPDF).join('; ') + ')' : ''}`,
    )
    .join('. ');
/* ---- lo que piden el PDF y la revisión ---- */
const lugarP = p => [p.inmueble, p.municipio, p.depto].filter(Boolean).join(', ');
const hidS = (h, p = P, L = HS) => ({
  ...h,
  proyecto: p.tipo,
  titular: p.titular,
  municipio: lugarP(p),
  total: String(L.filter(x => esS(x) && x.pid === p.id && !x.motivo).length),
  hayPredio: p.fotos.some(f => f.tipo === 'predio'),
  hayCol: p.fotos.some(f => f.tipo === 'colindante'),
  croquis: h.croquis || p.croquis,
  historia: textoHist(h),
});
function hidV(p = P, L = HS) {
  const pts = L.filter(h => esPt(h) && h.inicio).sort(ordenH),
    F = [
      ...new Set([
        ...Object.keys(p.dias).filter(f => Object.values(p.dias[f]).some(Boolean)),
        ...L.flatMap(h => historial(h).map(v => v.fecha)),
      ]),
    ].sort();
  return {
    ...p,
    proyecto: nomP(p),
    municipio: [p.municipio, p.depto].filter(Boolean).join(', '),
    fechas: F.length ? (F.length > 1 ? `${fch(F[0])} a ${fch(F[F.length - 1])}` : fch(F[0])) : '',
    hora: p.dias[F[0]]?.hora || '',
    climas: F.map(f => p.dias[f]?.clima).filter(Boolean),
    acomp: [...new Set(F.map(f => p.dias[f]?.acomp).filter(Boolean))].join(', '),
    puntos: pts.map(h => ({ ...h, fotos: sinPermiso(h) ? [] : h.fotos, historial: textoHist(h) })),
    fotos: [...p.fotos, ...pts.flatMap(h => (sinPermiso(h) ? [] : h.fotos).map(f => ({ ...f, est: h.id })))],
    jornadas: F.map(f => ({
      fecha: f,
      ...p.dias[f],
      hitos: L.filter(h => h.inicio)
        .sort(ordenH)
        .flatMap(h =>
          historial(h)
            .filter(v => v.fecha === f)
            .map(
              (v, i) =>
                numH(h) +
                (v.tipo === 'Registro inicial'
                  ? h.origen === 'campo' && p.plan.listo
                    ? ' (imprevisto)'
                    : ''
                  : ` (${v.tipo.toLowerCase()})`),
            ),
        ),
    })),
    nohechos: L.filter(h => !h.inicio)
      .sort(ordenH)
      .map(h => `${numH(h)} ${tipoH(h)}${h.objetivo ? ', ' + h.objetivo : ''}: ${h.motivo || 'pendiente'}`),
  };
}
