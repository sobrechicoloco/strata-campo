/* Litología amarrada al SUCS, y guía de fábrica según la tabla 102-7 de la INV E-102-13 */
/* ---- litología: con SUCS no se escribe, sale del símbolo ---- */
const litoDe = s =>
  ({ G: 'Grava', S: 'Arena', M: 'Limo', C: 'Arcilla', O: 'Suelo orgánico', P: 'Turba' })[(s || '')[0]] || '';
/* única forma de cambiar el símbolo de un estrato */
function ponerSUCS(e, s) {
  e.sucs = s;
  if (s) e.lito = litoDe(s);
}
const SIN_LITO = ['Capa vegetal', 'Relleno antrópico']; // pueden quedar solo con el origen
const litoT = e => [e.lito, e.lito && e.origen ? e.origen.toLowerCase() : e.origen].filter(Boolean).join(', ');
const campoLito = (e, r) =>
  `${
    e.sucs
      ? `<div class="fld"><span>Litología</span><p><b>${H(e.lito)}</b><br><span class="mu">Sale del símbolo ${H(e.sucs)}. Para cambiarla, cambie o quite el símbolo.</span></p></div>`
      : selo('Litología', r + 'lito', OP.lito)
  }${selo('Origen, si lo reconoce', r + 'origen', OP.origen)}`;
/* datos de versiones anteriores: separa el origen y deja la fábrica como lista. Devuelve una nota si corrigió la litología */
function alDiaE(e, i, corrige) {
  if (e.origen === undefined) {
    const o = OP.origen.includes(e.lito);
    e.origen = o ? e.lito : '';
    if (o) e.lito = '';
  }
  if (!OP.origen.includes(e.origen)) e.origen = '';
  if (!Array.isArray(e.fabrica)) e.fabrica = e.fabrica ? [e.fabrica] : [];
  e.fabrica = e.fabrica.filter(x => FAB[x]);
  e.fabE ??= '';
  e.raro ??= '';
  e.raroPor ??= '';
  const n = litoDe(e.sucs),
    a = e.lito;
  if (!corrige || !n || a === n || a === 'Roca') return '';
  e.lito = n;
  return a ? `Estrato ${i + 1}: la litología decía ${a.toLowerCase()}; se ajustó al símbolo ${e.sucs}.` : '';
}
/* ---- fábrica ---- */
const FAB = {
  Homogénea: 'Un solo color y apariencia uniforme',
  Estratificada: 'Capas alternadas de color o material, de 6 mm o más',
  Laminada: 'Capas alternadas de color o material, de menos de 6 mm',
  'Con lentes': 'Bolsas pequeñas de otro suelo dentro de la masa',
  Fisurada: 'Rompe por planos definidos, con poca resistencia',
  'Con planos lisos': 'Planos de fractura lisos o brillantes, a veces con estrías',
  'En bloques': 'Rompe en terrones angulosos, difíciles de volver a partir',
  'Con estructura heredada': 'Conserva diaclasas, vetas o bandas de la roca original',
  'Matriz-soportada': 'Las piedras no se tocan, flotan en el material fino',
  'Clasto-soportada': 'Las piedras se tocan y forman un esqueleto',
  Heterogénea: 'Mezcla sin orden de colores o materiales',
  'No observable': 'La muestra salió alterada',
};
const GRUPOS_FAB = {
  'De la norma': ['Homogénea', 'Estratificada', 'Laminada', 'Con lentes', 'Fisurada', 'Con planos lisos', 'En bloques'],
  'Con piedras': ['Matriz-soportada', 'Clasto-soportada'],
  Otras: ['Con estructura heredada', 'Heterogénea', 'No observable'],
};
const CON_CAPAS = ['Estratificada', 'Laminada', 'Con lentes'],
  CON_PLANOS = ['Fisurada', 'Con planos lisos', 'En bloques'];
const fabT = e =>
  (e.fabrica || [])
    .map(
      (x, i) => (i ? x.toLowerCase() : x) + (CON_CAPAS.includes(x) && !vacio(e.fabE) ? ` (${nz(e.fabE, 0)} mm)` : ''),
    )
    .join(', ');
/* combinaciones imposibles */
function chocaFab(L) {
  const h = x => L.includes(x);
  if (h('No observable') && L.length > 1)
    return '«No observable» va sola: si la muestra salió alterada, no se describe.';
  if (h('Homogénea') && ['Heterogénea', 'Con estructura heredada', ...CON_CAPAS].some(h))
    return 'Si es homogénea, no puede tener capas, lentes ni mezcla de materiales.';
  if (h('Estratificada') && h('Laminada')) return 'Escoja estratificada o laminada, según el espesor de las capas.';
  if (h('Matriz-soportada') && h('Clasto-soportada')) return 'Las piedras se tocan o no se tocan: escoja una.';
  return '';
}
/* qué no cuadra entre la fábrica, su espesor y el SUCS */
function revisarFab(e) {
  const L = e.fabrica || [],
    a = [],
    c = chocaFab(L),
    m = +e.fabE,
    hay = !vacio(e.fabE);
  if (!L.length && e.lito !== 'Roca') a.push('falta la fábrica.');
  if (c) a.push(c.charAt(0).toLowerCase() + c.slice(1));
  if (L.some(x => CON_CAPAS.includes(x)) && !hay)
    a.push('falta el espesor de las capas o lentes. La norma pide anotarlo.');
  if (hay && !(m > 0)) a.push('el espesor de las capas debe ser mayor que cero.');
  else if (hay && L.includes('Laminada') && m >= 6)
    a.push('dice laminada, pero las capas son de 6 mm o más: sería estratificada.');
  else if (hay && L.includes('Estratificada') && m < 6)
    a.push('dice estratificada, pero las capas son de menos de 6 mm: sería laminada.');
  if (L.includes('Clasto-soportada') && esFino(e.sucs))
    a.push(
      `dice que las piedras se tocan, pero ${e.sucs} tiene la mitad o más de finos. Revise la fábrica o la clasificación.`,
    );
  if (limpio(e) && L.some(x => CON_PLANOS.includes(x)))
    a.push(`la fábrica es de suelo cohesivo, pero el SUCS es ${e.sucs}, con pocos finos.`);
  return a;
}
const limpio = e => /^[GS][WP]/.test(e.sucs || ''),
  conPiedras = e =>
    !e.sucs ||
    /^G/.test(e.sucs) ||
    /grav|guijarro|canto/.test(nombreSUCS(e)) ||
    !!e.v?.tg?.length ||
    [...SIN_LITO, 'Depósito aluvial', 'Depósito coluvial'].includes(e.origen);
/* preguntas: [texto, ayuda, opciones [valor, título, cómo se reconoce], cómo hacerlo] */
const PFAB = {
  intacta: [
    '¿La muestra conserva su forma natural?',
    'La fábrica solo se puede ver en suelo intacto.',
    [
      ['si', 'Sí, está intacta', 'Pared del apique, bloque, tubo Shelby o cuchara partida recién abierta'],
      ['no', 'No, salió revuelta', 'Barreno, lavado o bolsa'],
    ],
    'Quite la parte de afuera, que se embarra al sacarla. Ábrala en dos con los dedos, a lo largo; el cuchillo tapa las capas y las fisuras.',
  ],
  capas: [
    '¿Se ven capas?',
    'Busque cambios de color o de material en la cara recién abierta.',
    [
      ['no', 'No', ''],
      ['est', 'Sí, capas de 6 mm o más', 'Más gruesas que un lápiz acostado'],
      ['lam', 'Sí, láminas de menos de 6 mm', 'Más delgadas que un lápiz'],
      ['len', 'Son bolsas o lentes', 'Pedazos pequeños de otro suelo dentro de la masa, como arena entre arcilla'],
    ],
    'Si no está seguro, déjela secar un poco. La arena y el limo se aclaran antes que la arcilla, y las capas aparecen.',
  ],
  planos: [
    '¿Por dónde se rompe?',
    'Ábrala despacio y mire si ya traía planos por donde separarse.',
    [
      ['no', 'Por cualquier parte', 'No trae planos'],
      ['fis', 'Por planos marcados', 'Se separa con poca fuerza'],
      ['lis', 'Por planos lisos o brillantes', 'A veces con estrías, como pulidos'],
      ['blo', 'En terrones angulosos', 'Pequeños y difíciles de volver a partir'],
    ],
  ],
  roca: [
    '¿Se reconoce la roca original?',
    'Aunque ya se deshaga con la mano.',
    [
      ['no', 'No', ''],
      ['si', 'Sí', 'Conserva diaclasas, vetas o bandas de la roca'],
    ],
  ],
  piedras: [
    '¿Las piedras se tocan entre sí?',
    'Mire la cara recién abierta, antes de moverlas.',
    [
      ['cla', 'Sí', 'Forman un esqueleto y el fino solo rellena los huecos'],
      ['mat', 'No', 'Flotan en el material fino'],
      ['no', 'No tiene piedras', ''],
    ],
  ],
  igual: [
    '¿Es igual en todo el estrato?',
    'El mismo color y el mismo aspecto.',
    [
      ['si', 'Sí', ''],
      ['no', 'No, está mezclado', 'Colores o materiales revueltos, sin orden'],
    ],
  ],
};
/* r: respuestas. Devuelve la siguiente pregunta {p} o la fábrica {f:[...]} */
function pasoFab(r, e) {
  if (!r.intacta) return { p: 'intacta' };
  if (r.intacta === 'no') return { f: ['No observable'] };
  if (!r.capas) return { p: 'capas' };
  if (!limpio(e) && e.sucs !== 'PT' && !r.planos) return { p: 'planos' };
  if (e.origen === 'Suelo residual / saprolito' && !r.roca) return { p: 'roca' };
  if (conPiedras(e) && !r.piedras) return { p: 'piedras' };
  if (r.capas === 'no' && r.roca !== 'si' && !r.igual) return { p: 'igual' };
  return {
    f: [
      { est: 'Estratificada', lam: 'Laminada', len: 'Con lentes' }[r.capas],
      r.capas === 'no' && r.roca !== 'si' && (r.igual === 'si' ? 'Homogénea' : 'Heterogénea'),
      r.roca === 'si' && 'Con estructura heredada',
      { fis: 'Fisurada', lis: 'Con planos lisos', blo: 'En bloques' }[r.planos],
      { cla: 'Clasto-soportada', mat: 'Matriz-soportada' }[r.piedras],
    ].filter(Boolean),
  };
}
const campoFab = (e, i) =>
  e.lito === 'Roca' && !e.fabrica.length
    ? ''
    : `<div class="fld sucs"><span>Fábrica</span>${e.fabrica.length ? `<p><b>${H(fabT(e))}</b></p>` : ''}<div class="row"><button class="btn" data-a="fab" data-i="${i}">${e.fabrica.length ? 'Reconocer otra vez' : 'Reconocer paso a paso'}</button><button class="btn" data-a="fabLista" data-i="${i}">Ya sé cuál es</button></div>${e.fabrica.some(x => CON_CAPAS.includes(x)) ? cam('Espesor de las capas o lentes (mm)', `estratos.${i}.fabE`, 'num') : ''}</div>`;
const notaFab = (L, e) =>
  [
    L.includes('Con planos lisos') &&
      'Los planos lisos pueden indicar un movimiento anterior o un suelo expansivo. Tome foto y avise al responsable.',
    L.some(x => ['Fisurada', 'Con planos lisos', 'Con estructura heredada'].includes(x)) &&
      'Una muestra pequeña puede dar más resistencia que el terreno, porque no incluye los planos.',
    L.includes('Clasto-soportada') &&
      esFino(e.sucs) &&
      `${e.sucs} tiene la mitad o más de finos. Si las piedras de verdad se tocan, revise la clasificación.`,
  ].filter(Boolean);
function usarFab(e, L) {
  e.fabrica = L;
  if (!L.some(x => CON_CAPAS.includes(x))) e.fabE = '';
  guardar();
  editor();
}
Object.assign(A, {
  async fab(b) {
    const e = cur.estratos[b.dataset.i],
      r = {},
      pila = [];
    for (;;) {
      const q = pasoFab(r, e),
        atras = [['Cancelar', null], ...(pila.length ? [['Atrás', 'atras']] : [])];
      let v;
      if (q.p) {
        const [t, a, o, como] = PFAB[q.p];
        v = await dialogo(
          `<h2>${t}</h2><p>${a}</p>${como ? `<details><summary>Cómo hacerlo</summary><p class="mu">${como}</p></details>` : ''}<div class="tipos">${o.map(([k, n, d]) => filaSUCS(k, n, d)).join('')}</div>`,
          atras,
        );
      } else
        v = await dialogo(
          `<h2>${fabT({ fabrica: q.f })}</h2><dl>${q.f.map(x => `<dt>${x}</dt><dd>${FAB[x]}.</dd>`).join('')}</dl>${q.f.some(x => CON_CAPAS.includes(x)) ? '<p>Mida el espesor y anótelo en el estrato.</p>' : ''}${notaFab(
            q.f,
            e,
          )
            .map(x => `<p class="nota">${x}</p>`)
            .join('')}`,
          [...atras, ['Usar', 'usar']],
        );
      if (v === null || v === undefined) return;
      if (v === 'atras') delete r[pila.pop()];
      else if (v === 'usar') return usarFab(e, q.f);
      else {
        r[q.p] = v;
        pila.push(q.p);
      }
    }
  },
  async fabLista(b) {
    const e = cur.estratos[b.dataset.i],
      sel = () => [...document.querySelectorAll('#dlg [name=fab]:checked')].map(x => x.value);
    const v = await dialogo(
      `<h2>Fábrica</h2><p>Puede marcar varias, si no se contradicen.</p>${Object.entries(GRUPOS_FAB)
        .map(
          ([g, L]) =>
            `<h3>${g}</h3>${L.map(x => `<label class="chk op"><input type="checkbox" name="fab" value="${x}" ${e.fabrica.includes(x) ? 'checked' : ''}><span><b>${x}</b><br><span class="mu">${FAB[x]}</span></span></label>`).join('')}`,
        )
        .join('')}<p class="nota mal" id="fabno" role="alert" hidden></p>`,
      [
        ['Cancelar', null],
        [
          'Usar',
          () => {
            const c = chocaFab(sel()),
              n = $('#fabno');
            n.hidden = !c;
            n.textContent = c;
            if (c) n.scrollIntoView({ block: 'nearest' });
            return c ? undefined : sel();
          },
        ],
      ],
    );
    if (v) usarFab(e, v);
  },
});
/* al escoger roca u otro material cambian los campos que siguen */
document.addEventListener('change', x => {
  if (/^estratos\.\d+\.(lito|origen)$/.test(x.target.dataset.k || '')) {
    guardar();
    editor();
  }
});
