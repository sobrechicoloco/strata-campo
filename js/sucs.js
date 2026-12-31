/* Descripción e identificación visual y manual de suelos, según INV E-102-13 (basada en ASTM D2488) */
const NORMA_VISUAL = 'INV E-102-13';
/* nombres de grupo de las figuras 102-1 y 102-2 */
const SUCS = {
  GW: 'grava bien gradada',
  GP: 'grava pobremente gradada',
  GM: 'grava limosa',
  GC: 'grava arcillosa',
  'GW-GM': 'grava bien gradada con limo',
  'GW-GC': 'grava bien gradada con arcilla',
  'GP-GM': 'grava pobremente gradada con limo',
  'GP-GC': 'grava pobremente gradada con arcilla',
  SW: 'arena bien gradada',
  SP: 'arena pobremente gradada',
  SM: 'arena limosa',
  SC: 'arena arcillosa',
  'SW-SM': 'arena bien gradada con limo',
  'SW-SC': 'arena bien gradada con arcilla',
  'SP-SM': 'arena pobremente gradada con limo',
  'SP-SC': 'arena pobremente gradada con arcilla',
  'SC-SM': 'arena limo-arcillosa',
  ML: 'limo',
  CL: 'arcilla magra',
  'CL-ML': 'arcilla limosa',
  MH: 'limo elástico',
  CH: 'arcilla grasa',
  'OL/OH': 'suelo orgánico',
  OL: 'suelo orgánico de baja plasticidad',
  OH: 'suelo orgánico de alta plasticidad',
  PT: 'turba',
};
/* anexo C: solo cuando de verdad no se puede decidir */
const FRONTERIZOS = ['CL/CH', 'ML/MH', 'CL/ML', 'ML/CL', 'CH/MH', 'CL/MH', 'SC/SM', 'GM/SM', 'SC/CL', 'SM/ML'];
const NOMF = { 'CL/CH': 'arcilla magra a grasa', 'ML/CL': 'limo arcilloso', 'CL/ML': 'arcilla limosa' };
const validoSUCS = s => !!SUCS[s] || (/^[A-Z]{2}\/[A-Z]{2}$/.test(s) && s.split('/').every(x => SUCS[x]));
const baseSUCS = s => SUCS[s] || NOMF[s] || SUCS[(s || '').split('/')[0]] || '';
const esFino = s => /^[MCO]/.test(s || '');
/* preguntas: [clave, texto, ayuda, opciones [valor, título, cómo se reconoce], cómo estimarlo] */
const ESTIMAR =
  'Frasco: agite suelo y agua en un frasco transparente y déjelo quieto. La arena se asienta en 20 a 30 segundos; el fino queda encima. Lavado: tome un cubito de unos 25 mm, pártalo en dos y lave una mitad hasta que el agua salga clara. Lo que queda, comparado con la otra mitad, es la arena.';
const PSUCS = {
  base: [
    '¿Qué es lo que más hay?',
    'Si el material fino llega a la mitad, escoja limo o arcilla. Si no, mire si hay más grava o más arena.',
    [
      ['F', 'Limo o arcilla', 'Los granos no se ven. Mancha, se siente como talco o se pega'],
      ['S', 'Arena', 'Granos que se ven o raspan, de menos de 5 mm'],
      ['G', 'Grava', 'Piedras de más de 5 mm'],
      ['PT', 'Turba', 'Restos de plantas, café oscura a negra, esponjosa, con olor orgánico'],
    ],
    ESTIMAR,
  ],
  finos: [
    '¿Cuánto material fino tiene?',
    'Humedézcalo y frótelo entre los dedos.',
    [
      ['no', 'Casi nada: hasta 5 %', 'La mano queda limpia'],
      ['algo', 'Un poco: cerca del 10 %', 'Ensucia los dedos'],
      ['si', 'Bastante: 15 % o más', 'Mancha la mano o mantiene unidos los granos'],
    ],
    ESTIMAR,
  ],
  grad: [
    '¿Cómo son los tamaños de los granos?',
    '',
    [
      ['W', 'Bien gradada', 'Hay de todos los tamaños, y bastantes intermedios'],
      ['P', 'Mal gradada', 'Casi todos del mismo tamaño, o faltan los intermedios'],
    ],
  ],
  tipoF: [
    '¿Cómo es el material fino?',
    'Separe el fino, humedézcalo e intente hacer rollitos de 3 mm.',
    [
      ['M', 'Limoso', 'No deja hacer rollitos, o quedan débiles. Seco, se vuelve polvo fácil'],
      ['C', 'Arcilloso', 'Deja hacer rollitos. Seco, cuesta romperlo'],
    ],
  ],
  org: [
    '¿Es orgánico?',
    'Mire el color y huélalo recién sacado.',
    [
      ['no', 'No', ''],
      ['si', 'Sí', 'Café oscuro a negro, huele a vegetación podrida. A veces se aclara al secarse'],
    ],
  ],
  grueso: [
    '¿Tiene también arena o grava?',
    'Sume las dos.',
    [
      ['no', 'Casi nada: menos de 15 %', ''],
      ['con', 'Un poco: 15 a 25 %', ''],
      ['mas', 'Bastante: 30 % o más', ''],
    ],
    ESTIMAR,
  ],
  cual: [
    '¿De cuál hay más?',
    '',
    [
      ['S', 'Arena', 'O cantidades iguales'],
      ['G', 'Grava', ''],
    ],
  ],
  otro: [
    '',
    '',
    [
      ['no', 'Menos de 15 %', ''],
      ['si', '15 % o más', ''],
    ],
    ESTIMAR,
  ],
  plast: [
    'Haga rollitos de 3 mm',
    'Amase el suelo húmedo, sin arena, y ruédelo en la palma. Vuélvalo a juntar y repita hasta que se desmorone a 3 mm.',
    [
      ['no', 'No se pueden hacer', 'Con ninguna humedad. Es no plástico'],
      ['baja', 'Se hacen con dificultad', 'Al secarse un poco no se dejan volver a juntar'],
      ['media', 'Se hacen fácil', 'Cuando se desmoronan, ya no se pueden volver a enrollar'],
      ['alta', 'Toma tiempo que se desmoronen', 'Y se pueden volver a enrollar varias veces'],
      ['', 'No la hice', ''],
    ],
  ],
  ten: [
    '¿Cuánta fuerza pidieron los rollitos?',
    'Justo antes de desmoronarse.',
    [
      ['baja', 'Poca', 'Los rollitos y terrones son débiles y blandos'],
      ['media', 'Mediana', 'Tienen resistencia media'],
      ['alta', 'Bastante', 'Son muy firmes'],
      ['', 'No la hice', ''],
    ],
  ],
  agua: [
    'Sacuda una bolita en la palma',
    'De unos 12 mm, blanda pero no pegajosa. Aplástela y golpee la mano contra la otra. Mire si sale brillo de agua y si se va al apretarla.',
    [
      ['nada', 'No cambia', ''],
      ['lenta', 'El agua sale despacio', 'Y al apretar no se va, o se va despacio'],
      ['rapida', 'El agua sale rápido', 'Y se va rápido al apretar'],
      ['', 'No la hice', ''],
    ],
  ],
  seco: [
    'Rompa una bolita seca',
    'De unos 12 mm, seca al aire o al sol. Sirve un terrón natural seco, sin arena gruesa.',
    [
      ['nula', 'Se desmorona con solo tocarla', ''],
      ['baja', 'Se vuelve polvo con poca presión', ''],
      ['media', 'Se rompe con bastante presión de los dedos', ''],
      ['alta', 'Solo se rompe con el pulgar contra algo duro', ''],
      ['muy', 'No se rompe ni así', ''],
      ['', 'No tengo una seca', ''],
    ],
  ],
  seda: [
    '¿Se seca rápido en la mano?',
    'Las pruebas cuadran con limo y con arcilla. Déjelo secar en la mano y tóquelo.',
    [
      ['M', 'Sí, y seco se siente muy suave', 'Como talco'],
      ['C', 'No, se demora y se pega', ''],
      ['', 'No se distingue', ''],
    ],
  ],
};
/* tabla 102-12 y numeral 13.7 */
const FINOS = {
  ML: { plast: ['no', 'baja'], ten: ['baja'], agua: ['lenta', 'rapida'], seco: ['nula', 'baja'] },
  CL: { plast: ['media'], ten: ['media'], agua: ['nada', 'lenta'], seco: ['media', 'alta'] },
  MH: { plast: ['baja', 'media'], ten: ['baja', 'media'], agua: ['nada', 'lenta'], seco: ['baja', 'media'] },
  CH: { plast: ['alta'], ten: ['alta'], agua: ['nada'], seco: ['alta', 'muy'] },
};
const PRUEBAS = ['plast', 'ten', 'agua', 'seco'];
/* r: respuestas. Devuelve la siguiente pregunta {p} o el resultado {s:[símbolos posibles, el primero es el propuesto]} */
function pasoSUCS(r, origen = '') {
  if (r.base === undefined) return { p: 'base' };
  if (r.base === 'PT') return { s: ['PT'] };
  if (r.base === 'F') {
    for (const p of ['org', 'grueso']) if (r[p] === undefined) return { p };
    if (r.grueso !== 'no' && r.cual === undefined) return { p: 'cual' };
    if (r.grueso === 'mas' && r.otro === undefined) return { p: 'otro' };
    if (r.org === 'si') return { s: ['OL/OH'] };
    for (const p of PRUEBAS) {
      if (p === 'ten' && r.plast === 'no') continue; // sin rollitos no hay tenacidad que medir
      if (r[p] === undefined) return { p };
    }
    const h = PRUEBAS.filter(k => r[k]);
    if (!h.length) return { s: [], n: 0 };
    const pt = Object.entries(FINOS).map(([k, f]) => [k, h.filter(x => f[x].includes(r[x])).length]),
      mx = Math.max(...pt.map(x => x[1]));
    let s = pt.filter(x => x[1] === mx).map(x => x[0]);
    if (s.some(x => x[0] === 'M') && s.some(x => x[0] === 'C')) {
      if (r.seda === undefined) return { p: 'seda' };
      if (r.seda) s = s.filter(x => x[0] === r.seda);
    }
    // criterio propio, no de la norma: la ceniza volcánica suele comportarse como limo elástico
    if (origen === 'Ceniza volcánica') s.sort((a, b) => (b === 'MH') - (a === 'MH'));
    return { s, n: h.length, de: r.plast === 'no' ? 3 : 4, parcial: mx < h.length };
  }
  if (r.finos === undefined) return { p: 'finos' };
  if (r.finos !== 'si' && r.grad === undefined) return { p: 'grad' };
  if (r.finos !== 'no' && r.tipoF === undefined) return { p: 'tipoF' };
  if (r.otro === undefined) return { p: 'otro' };
  return {
    s: [
      r.finos === 'no'
        ? r.base + r.grad
        : r.finos === 'si'
          ? r.base + r.tipoF
          : `${r.base}${r.grad}-${r.base}${r.tipoF}`,
    ],
  };
}
const preguntaOtro = r => {
  const x = r.base === 'F' ? (r.cual === 'S' ? 'grava' : 'arena') : r.base === 'S' ? 'grava' : 'arena';
  return `¿Cuánta ${x} tiene?`;
};
/* porcentajes estimados: valen si los tres están y suman 100 */
const pctV = e => {
  const v = e.v || {},
    L = [v.g, v.a, v.f];
  return L.every(x => !vacio(x)) && L.reduce((s, x) => s + +x, 0) === 100 ? { g: +v.g, a: +v.a, f: +v.f } : null;
};
/* nombre completo del grupo, con «arenosa», «con grava», «con guijarros» (figuras 102-1 y 102-2, numerales 13.8 y 14.5 a 14.7) */
function nombreSUCS(e) {
  const s = e.sucs;
  if (!s) return '';
  let n = baseSUCS(s),
    c = [];
  const p = pctV(e),
    r = e.sucsR || {},
    fem = /^(arcilla|arena|grava|turba)/.test(n);
  if (esFino(s)) {
    let nivel, mas, otro;
    if (p) {
      const t = p.g + p.a;
      nivel = t < 15 ? 'no' : t < 30 ? 'con' : 'mas';
      mas = p.a >= p.g ? 'S' : 'G';
      otro = (mas === 'S' ? p.g : p.a) >= 15;
    } else {
      nivel = r.grueso || 'no';
      mas = r.cual;
      otro = r.otro === 'si';
    }
    if (nivel === 'con') c.push(mas === 'G' ? 'grava' : 'arena');
    if (nivel === 'mas') {
      n += mas === 'G' ? (fem ? ' gravosa' : ' gravoso') : fem ? ' arenosa' : ' arenoso';
      if (otro) c.push(mas === 'G' ? 'arena' : 'grava');
    }
  } else if (/^[GS]/.test(s)) {
    const g = s[0] === 'G';
    if (p ? (g ? p.a : p.g) >= 15 : r.otro === 'si') c.push(g ? 'arena' : 'grava');
  }
  const m = e.v?.gui || [];
  if (m.length > 1) c.push('cantos rodados y guijarros');
  else if (m.length) c.push(/^Guij/.test(m[0]) ? 'guijarros' : 'cantos rodados');
  if (!c.length) return n;
  const u = c.pop(),
    doble = / con (limo|arcilla)$/.test(n);
  return n + (doble ? (c.length ? ', ' : '') : ' con ') + c.join(', ') + (c.length || doble ? ' y ' : '') + u;
}
const LITO_BASE = { Grava: 'G', Arena: 'S', Limo: 'F', Arcilla: 'F', 'Suelo orgánico': 'F', Turba: 'PT' };
const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
/* ---- descripción completa: lista de la tabla 102-13 ---- */
const OPV = {
  seco: ['Nula', 'Baja', 'Media', 'Alta', 'Muy alta'],
  agua: ['Nula', 'Lenta', 'Rápida'],
  ten: ['Baja', 'Media', 'Alta'],
  tg: ['Fina (5 a 19 mm)', 'Gruesa (19 a 75 mm)'],
  ta: ['Fina', 'Media', 'Gruesa'],
  ang: ['Angulosa', 'Subangulosa', 'Subredondeada', 'Redondeada'],
  forma: ['Plana', 'Alargada', 'Plana y alargada'],
  dur: ['Dura, resiste el martillo', 'Se parte con varios golpes', 'Se desmorona con un golpe'],
  gui: ['Guijarros (75 a 300 mm)', 'Cantos rodados (más de 300 mm)'],
  hcl: ['Nula', 'Débil', 'Fuerte'],
  cem: ['Débil', 'Moderada', 'Fuerte'],
  olor: ['Sin olor', 'Orgánico', 'Inusual'],
};
const MULTI = ['tg', 'ta', 'ang', 'gui'];
const nuevoV = () => ({
  g: '',
  a: '',
  f: '',
  ...Object.fromEntries(Object.keys(OPV).map(k => [k, MULTI.includes(k) ? [] : ''])),
});
const limpiarV = v => {
  const o = nuevoV();
  for (const k in OPV)
    o[k] = MULTI.includes(k)
      ? Array.isArray(v?.[k])
        ? v[k].filter(x => OPV[k].includes(x))
        : []
      : OPV[k].includes(v?.[k])
        ? v[k]
        : '';
  for (const k of ['g', 'a', 'f']) o[k] = vacio(v?.[k]) || !Number.isFinite(+v[k]) ? '' : String(+v[k]);
  return o;
};
const llenosV = v => Object.values(v || {}).filter(x => !vacio(x)).length;
/* masa mínima de muestra según el tamaño máximo (numeral 8.3) */
const masaMin = d =>
  vacio(d) || !(+d > 0)
    ? ''
    : +d <= 4.75
      ? '100 g'
      : +d <= 9.5
        ? '200 g'
        : +d <= 19
          ? '1 kg'
          : +d <= 37.5
            ? '8 kg'
            : +d <= 75
              ? '60 kg'
              : '';
/* texto de la descripción para el PDF y el JSON */
function descVisual(e) {
  const v = e.v || {},
    t = [],
    p = pctV(e),
    min = x => x.toLowerCase();
  if (e.sucs || e.lito) t.push(e.sucs ? `${mayus(nombreSUCS(e))}, ${e.sucs}` : e.lito);
  if (e.origen) t.push(t.length ? `Origen: ${min(e.origen)}` : e.origen);
  if (e.fabrica?.length) t.push(`Fábrica: ${min(fabT(e))}`);
  if (p)
    t.push(
      'Cerca de ' +
        [
          [p.g, 'grava'],
          [p.a, 'arena'],
          [p.f, 'finos'],
        ]
          .filter(x => x[0])
          .map(x => `${x[0]} % de ${x[1]}`)
          .join(', '),
    );
  const gr = [
    v.tg?.length && 'grava ' + v.tg.map(x => min(x.split(' (')[0])).join(' y '),
    v.ta?.length && 'arena ' + v.ta.map(min).join(' y '),
    v.ang?.length && 'partículas ' + v.ang.map(x => min(x) + 's').join(' a '),
    v.forma && 'de forma ' + min(v.forma),
    v.dur && min(v.dur),
  ].filter(Boolean);
  if (gr.length) t.push(mayus(gr.join(', ')));
  if (!vacio(e.dmax)) t.push(`Dmax ${nz(e.dmax, 0)} mm`);
  const fi = [
    e.plast && `plasticidad ${min(e.plast)}`,
    v.seco && `resistencia seca ${min(v.seco)}`,
    v.agua && `dilatancia ${min(v.agua)}`,
    v.ten && `tenacidad ${min(v.ten)}`,
  ].filter(Boolean);
  if (fi.length) t.push(mayus(fi.join(', ')));
  if (v.cem) t.push(`Cementación ${min(v.cem)}`);
  if (v.hcl) t.push(`Reacción al HCl ${min(v.hcl)}`);
  if (v.olor && v.olor !== 'Sin olor') t.push(`Olor ${min(v.olor)}`);
  if (e.desc) t.push(e.desc.trim().replace(/\.$/, ''));
  if (e.sim) t.push(`Similar a ${e.sim.t}`);
  if (e.raro === 'Sí') t.push(`Extraño en campo${e.raroPor?.trim() ? ': ' + e.raroPor.trim().replace(/\.$/, '') : ''}`);
  return t.map(x => x + '.').join(' ');
}
/* revisión: qué no cuadra entre símbolo, porcentajes y pruebas */
function revisarVisual(e) {
  const a = [],
    v = e.v || {},
    s = e.sucs,
    L = [v.g, v.a, v.f],
    p = pctV(e);
  if (L.some(x => !vacio(x)) && !p) a.push('los porcentajes de grava, arena y finos deben estar los tres y sumar 100.');
  if (p && s && s !== 'PT') {
    if (p.f >= 50 && !esFino(s)) a.push(`tiene ${p.f} % de finos: sería un suelo fino, no ${s}.`);
    else if (p.f < 50 && esFino(s)) a.push(`tiene ${p.f} % de finos: sería arena o grava, no ${s}.`);
    else if (p.f < 50) {
      const b = p.g > p.a ? 'G' : 'S',
        doble = s.includes('-') && s !== 'SC-SM',
        limpia = /^[GS][WP]$/.test(s);
      if (s[0] !== b) a.push(`hay más ${b === 'G' ? 'grava que arena' : 'arena que grava'}, y el símbolo es ${s}.`);
      if (p.f <= 5 && !limpia) a.push(`con ${p.f} % de finos el símbolo debe ser ${b}W o ${b}P.`);
      if (p.f > 5 && p.f < 15 && !doble) a.push(`con ${p.f} % de finos corresponde símbolo doble, como ${b}P-${b}M.`);
      if (p.f >= 15 && (limpia || doble)) a.push(`con ${p.f} % de finos corresponde ${b}M o ${b}C.`);
    }
    if (p.f >= 45 && p.f <= 55 && !s.includes('/')) a.push('está cerca del 50 % de finos. Confirme la estimación.');
  }
  const fina = OP.consis['Suelo fino'].includes(e.consis);
  if (s && s !== 'PT' && e.consis && !s.includes('/') && fina !== esFino(s))
    a.push(`«${e.consis}» es para suelo ${fina ? 'fino' : 'granular'}, y el símbolo es ${s}.`);
  if (s === 'ML' && ['Media', 'Alta'].includes(e.plast))
    a.push(`dice ML, pero la plasticidad descrita es ${e.plast.toLowerCase()}.`);
  if (e.color && e.humedad === 'Seca')
    a.push('el color se tomó en suelo seco. La norma pide describirlo húmedo; el PDF deja constancia.');
  return a;
}
/* suelos del proyecto sin ninguna muestra: la norma permite agrupar los parecidos y ensayar pocos (4.5 y 4.6) */
function gruposSinMuestra(L) {
  const G = {};
  L.filter(h => esS(h) && h.inicio).forEach(h =>
    h.estratos.forEach((e, i) => {
      if (!e.sucs) return;
      const k = e.origen ? `${e.sucs} de ${e.origen.toLowerCase()}` : e.sucs,
        g = (G[k] ??= { L: [], m: false });
      g.L.push(`${numH(h)} estrato ${i + 1}`);
      if (h.muestras.some(m => m.est === e.id)) g.m = true;
    }),
  );
  return Object.entries(G)
    .filter(([, g]) => !g.m)
    .map(([k, g]) => `${k} no tiene ninguna muestra en el proyecto (${g.L.join(', ')}).`);
}
/* ---- pantalla ---- */
const filaSUCS = (v, t, a) =>
  `<button class="fila" data-t="${v}"><b>${t}</b>${a ? `<span class="mu">${a}</span>` : ''}</button>`;
const campoSUCS = (e, i) =>
  e.lito === 'Roca' && !e.sucs
    ? '<p class="mu">La roca no lleva símbolo SUCS. Si se deshace con la mano, clasifíquela como suelo residual.</p>'
    : `<div class="fld sucs"><span>Clasificación visual (SUCS)</span>${e.sucs ? `<p><b>${H(e.sucs)}</b>, ${H(nombreSUCS(e))}${e.sim ? `<br><span class="mu">Similar a ${H(e.sim.t)}</span>` : ''}</p>` : ''}<div class="row"><button class="btn" data-a="sucs" data-i="${i}">${e.sucs ? 'Identificar otra vez' : 'Identificar paso a paso'}</button><button class="btn" data-a="sucsLista" data-i="${i}">Ya sé el símbolo</button><button class="btn" data-a="sucsIgual" data-i="${i}">Igual a otro estrato</button></div></div>`;
/* mediciones que no son obligatorias */
const opcionales = (e, r) => {
  const n = [e.w, e.penetro, e.dmax].filter(v => !vacio(v)).length,
    k = masaMin(e.dmax);
  return `<details class="opc" data-p="op${e.id}" ${abiertos.has('op' + e.id) ? 'open' : ''}><summary>Mediciones opcionales${n ? ` (${n})` : ''}</summary><p class="mu">Llénelas solo si las midió.</p><div class="g2">${cam('Penetrómetro de bolsillo, qp (kg/cm²)', r + 'penetro', 'num')}${cam('Tamaño máximo, Dmax (mm)', r + 'dmax', 'num')}${cam('Humedad medida en campo, w (%)', r + 'w', 'num')}${selo('Cómo midió la humedad', r + 'wm', OP.wm)}</div>${k ? `<p class="mu">Para este Dmax, la norma pide mirar al menos ${k} de suelo.</p>` : ''}</details>`;
};
const descCompleta = (e, r) => {
  const n = llenosV(e.v),
    x = r + 'v.',
    c = (l, k) => chips(l, x + k, OPV[k], MULTI.includes(k));
  return `<details class="opc" data-p="dv${e.id}" ${abiertos.has('dv' + e.id) ? 'open' : ''}><summary>Descripción completa, opcional${n ? ` (${n})` : ''}</summary><p class="mu">Lista de la norma ${NORMA_VISUAL}. Llénela si la muestra no va al laboratorio.</p>
   <h3>Cantidades estimadas (%)</h3><div class="g3">${cam('Grava', x + 'g', 'num')}${cam('Arena', x + 'a', 'num')}${cam('Finos', x + 'f', 'num')}</div><p class="mu">De 5 en 5, y que sumen 100. Con ellas se arma el nombre completo.</p>
   <h3>Granos</h3>${c('Grava', 'tg')}${c('Arena', 'ta')}${c('Bordes', 'ang')}${c('Forma, solo si aplica', 'forma')}${c('Dureza', 'dur')}${c('Más grandes de 75 mm', 'gui')}
   <h3>Finos</h3>${c('Resistencia seca', 'seco')}${c('Dilatancia', 'agua')}${c('Tenacidad', 'ten')}
   <h3>Otros</h3>${c('Olor', 'olor')}${c('Cementación, en suelo grueso intacto', 'cem')}${c('Reacción con ácido (HCl diluido)', 'hcl')}</details>`;
};
const sucsAR = {
  plast: { no: 'No plástica', baja: 'Baja', media: 'Media', alta: 'Alta' },
  seco: { nula: 'Nula', baja: 'Baja', media: 'Media', alta: 'Alta', muy: 'Muy alta' },
  agua: { nada: 'Nula', lenta: 'Lenta', rapida: 'Rápida' },
  ten: { baja: 'Baja', media: 'Media', alta: 'Alta' },
};
const limpiarSUCS = r =>
  Object.fromEntries(
    Object.keys(PSUCS)
      .filter(k => PSUCS[k][2].some(o => o[0] === r?.[k]))
      .map(k => [k, r[k]]),
  );

Object.assign(A, {
  async sucs(b) {
    const e = cur.estratos[b.dataset.i],
      r = {},
      pila = [];
    // si ya hay símbolo se empieza de cero; si no, se parte de la litología escogida
    if (!e.sucs && LITO_BASE[e.lito]) {
      r.base = LITO_BASE[e.lito];
      pila.push('base');
      if (e.lito === 'Suelo orgánico') {
        r.org = 'si';
        pila.push('org');
      }
    }
    for (;;) {
      const q = pasoSUCS(r, e.origen),
        atras = pila.length
          ? [
              ['Cancelar', null],
              ['Atrás', 'atras'],
            ]
          : [['Cancelar', null]];
      let v;
      if (q.p) {
        const [t, a, o, est] = PSUCS[q.p];
        v = await dialogo(
          `<h2>${t || preguntaOtro(r)}</h2>${a ? `<p>${a}</p>` : ''}${est ? `<details><summary>Cómo estimarlo</summary><p class="mu">${est}</p></details>` : ''}<div class="tipos">${o.map(([k, n, d]) => filaSUCS('r:' + k, n, d)).join('')}</div>`,
          atras,
        );
      } else if (!q.s.length)
        v = await dialogo(
          '<h2>Falta información</h2><p>Haga al menos una prueba para distinguir limo de arcilla.</p>',
          atras,
        );
      else {
        const [m, ...o] = q.s,
          fr = q.s.length === 2 ? `${m}/${o[0]}` : '',
          muestra = { ...e, sucs: m, sucsR: r };
        v = await dialogo(
          `<h2>${m}: ${nombreSUCS(muestra)}</h2>${q.parcial ? '<p class="nota mal">Alguna prueba no cuadra con las demás. Repítala o deje el más probable.</p>' : ''}${q.n < q.de ? `<p class="nota">Hizo ${q.n} de ${q.de} pruebas. Con las que faltan queda más segura.</p>` : ''}${o.length ? `<p>Las pruebas cuadran igual con:</p><div class="tipos">${o.map(s => filaSUCS('s:' + s, s, SUCS[s])).join('')}${fr ? filaSUCS('s:' + fr, fr, 'Símbolo fronterizo. Úselo solo si no puede decidir') : ''}</div>` : ''}<p class="mu">Clasificación visual y manual, ${NORMA_VISUAL}. El PDF lo aclara, como pide la norma.</p>`,
          [...atras, [`Usar ${m}`, 's:' + m]],
        );
      }
      if (v === null || v === undefined) return;
      if (v === 'atras') delete r[pila.pop()];
      else if (v.startsWith('r:')) {
        r[q.p] = v.slice(2);
        pila.push(q.p);
      } else {
        ponerSUCS(e, v.slice(2));
        e.sucsR = { ...r };
        delete e.sim;
        // las pruebas quedan anotadas en la descripción
        if (r.plast) e.plast = sucsAR.plast[r.plast];
        for (const k of ['seco', 'agua', 'ten']) if (r[k]) e.v[k] = sucsAR[k][r[k]];
        if (r.org === 'si') e.v.olor = 'Orgánico';
        guardar();
        return editor();
      }
    }
  },
  async sucsLista(b) {
    const e = cur.estratos[b.dataset.i],
      gr = { Gravas: /^G/, Arenas: /^S/, 'Limos y arcillas': /^[MC]/, Orgánicos: /^[OP]/ };
    const v = await dialogo(
      `<h2>Clasificación visual</h2>${Object.entries(gr)
        .map(
          ([t, x]) =>
            `<h3>${t}</h3><div class="tipos">${OP.sucs
              .filter(s => x.test(s))
              .map(s => filaSUCS(s, s, SUCS[s]))
              .join('')}</div>`,
        )
        .join(
          '',
        )}<h3>Fronterizos</h3><p class="mu">Solo si de verdad no se puede decidir.</p><div class="tipos">${FRONTERIZOS.map(s => filaSUCS(s, s, baseSUCS(s))).join('')}</div>`,
      e.sucs
        ? [
            ['Quitar', 'quitar'],
            ['Cerrar', null],
          ]
        : [['Cerrar', null]],
    );
    if (!v) return;
    ponerSUCS(e, v === 'quitar' ? '' : v);
    delete e.sucsR;
    delete e.sim;
    guardar();
    editor();
  },
  async sucsIgual(b) {
    const e = cur.estratos[b.dataset.i],
      L = HS.map(h => (h.id === cur.id ? cur : h))
        .filter(h => esS(h) && h.inicio)
        .sort(ordenH)
        .flatMap(h => h.estratos.map((x, i) => ({ h, x, i })))
        .filter(o => o.x.id !== e.id && o.x.sucs && !o.x.sim);
    if (!L.length) return aviso('Todavía no hay otro estrato clasificado en este proyecto.');
    const v = await dialogo(
      `<h2>¿A cuál se parece?</h2><p>Compárelos: mismo color, textura y comportamiento al amasarlos. Se copian la clasificación y la descripción; no se copian profundidad, color, humedad ni consistencia.</p><div class="tipos">${L.map((o, k) => filaSUCS('i:' + k, `${H(numH(o.h))}, estrato ${o.i + 1}: ${H(o.x.sucs)}`, H([nombreSUCS(o.x), o.x.color?.codigo, o.h.muestras.some(m => m.est === o.x.id) ? 'con muestra' : 'sin muestra'].filter(Boolean).join('; ')))).join('')}</div>`,
      [['Cancelar', null]],
    );
    if (!v) return;
    const o = L[+v.slice(2)];
    if (
      (e.sucs || e.desc || e.fabrica.length || llenosV(e.v)) &&
      !(await dialogo(
        '<h2>¿Reemplazar lo que ya escribió?</h2><p>Se cambian la clasificación y la descripción de este estrato.</p>',
        [
          ['Cancelar', null],
          ['Reemplazar', 1],
        ],
      ))
    )
      return;
    for (const k of ['origen', 'plast', 'desc', 'fabE']) e[k] = o.x[k];
    ponerSUCS(e, o.x.sucs);
    e.fabrica = [...o.x.fabrica];
    e.v = structuredClone(o.x.v || nuevoV());
    if (o.x.sucsR) e.sucsR = { ...o.x.sucsR };
    else delete e.sucsR;
    e.sim = { h: o.h.fijo, e: o.x.id, t: `${numH(o.h)} (${o.h.fijo}), estrato ${o.i + 1}` };
    guardar();
    editor();
  },
  async ayudaC() {
    await dialogo(
      `<h2>Consistencia de un suelo fino</h2><p>Con el pulgar, en suelo intacto y sin mucha grava:</p><dl><dt>Muy blanda</dt><dd>El pulgar entra más de 25 mm.</dd><dt>Blanda</dt><dd>Entra cerca de 25 mm.</dd><dt>Firme</dt><dd>Deja una marca de unos 6 mm.</dd><dt>Dura</dt><dd>El pulgar no marca, pero la uña sí entra.</dd><dt>Muy dura</dt><dd>La uña no hace mella.</dd></dl><p class="mu">${NORMA_VISUAL}, tabla 102-5. En arenas y gravas la compacidad se estima con el SPT.</p>`,
    );
  },
});
