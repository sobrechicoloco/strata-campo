/* Qué pasó con cada muestra. La app solo registra: la calidad de la muestra la califica StrataLab. */
const TOMA = {
  hincado: ['Empujado', 'A golpes', 'Las dos', 'No sé'],
  lugar_toma: ['Fondo del barreno', 'Fondo del apique', 'Pared del apique'],
  novedades: [
    'Nada raro',
    'Tubo abollado',
    'Suelo suelto en el fondo',
    'Se secó',
    'Se mojó',
    'Se cayó o vibró',
    'Se partió',
    'No se selló en el sitio',
  ],
};
const TOMA0 = {
  hincado: '',
  golpes_tubo: '',
  martillo_kg: '',
  caida_cm: '',
  avance_cm: '',
  recuperado_cm: '',
  lugar_toma: '',
  novedades: [],
  relato_toma: '',
};
const nuevaToma = () => structuredClone(TOMA0);
/* completa muestras de versiones anteriores y descarta valores que no existen */
function tomaAlDia(m) {
  for (const k in TOMA0) if (m[k] === undefined || m[k] === null) m[k] = structuredClone(TOMA0[k]);
  m.novedades = Array.isArray(m.novedades) ? m.novedades.filter(x => TOMA.novedades.includes(x)) : [];
  for (const k of ['hincado', 'lugar_toma']) if (!TOMA[k].includes(m[k])) m[k] = '';
}
const conGolpes = m => m.tipo === 'Shelby' && ['A golpes', 'Las dos'].includes(m.hincado);
/* ensayos ofrecidos, más los de registros viejos que ya no se ofrecen */
const ensDe = m => [...OP.ens, ...(m.ens || []).filter(x => !OP.ens.includes(x))];
/* recuperación en %, o null si falta un dato */
const recup = m =>
  m.tipo === 'Shelby' && +m.avance_cm > 0 && !vacio(m.recuperado_cm) ? (100 * m.recuperado_cm) / m.avance_cm : null;
function recupT(m) {
  const r = recup(m);
  if (r === null) return '';
  if (r > 100) return `Salió más de lo que entró (${nz(r, 0)} %). Revise las medidas.`;
  return r < 90
    ? `Salió el ${nz(r, 0)} % de lo que entró. Todavía puede repetir la muestra.`
    : `Salió el ${nz(r, 0)} % de lo que entró.`;
}
const recupMal = m => {
  const r = recup(m);
  return r !== null && (r < 90 || r > 100);
};
const tomaHTML = (m, i) => {
  const r = `muestras.${i}.`,
    she = m.tipo === 'Shelby',
    ina = she || m.tipo === 'Bloque';
  return `<h4>¿Qué pasó con la muestra?</h4>${she ? chips('¿Cómo entró el tubo?', r + 'hincado', TOMA.hincado) : ''}${conGolpes(m) ? `<div class="g3">${cam('Golpes', r + 'golpes_tubo', 'num')}${cam('Martillo (kg)', r + 'martillo_kg', 'num')}${cam('Caída (cm)', r + 'caida_cm', 'num')}</div>` : ''}${she ? `<div class="g2">${cam('Cuánto entró el tubo (cm)', r + 'avance_cm', 'num')}${cam('Cuánto suelo salió (cm)', r + 'recuperado_cm', 'num')}</div><p class="nota ${recupMal(m) ? 'mal' : 'bien'}" id="rq${i}" role="status" ${recupT(m) ? '' : 'hidden'}>${recupT(m)}</p>` : ''}${ina ? chips('¿Desde dónde se tomó?', r + 'lugar_toma', TOMA.lugar_toma) + chips('¿Qué le pasó?', r + 'novedades', TOMA.novedades, 1) : ''}<label class="fld"><span>Cuente qué pasó</span><textarea data-k="${r}relato_toma">${H(m.relato_toma)}</textarea></label>`;
};
/* mientras se escriben las medidas */
function pintarRecup() {
  cur.muestras.forEach((m, i) => {
    const p = $('#rq' + i);
    if (!p) return;
    p.textContent = recupT(m);
    p.hidden = !p.textContent;
    p.className = 'nota ' + (recupMal(m) ? 'mal' : 'bien');
  });
}
/* después de tocar un botón de la muestra */
function cambioMuestra(i, k, v) {
  const m = cur.muestras[i];
  if (k === 'novedades' && m.novedades.length > 1)
    m.novedades = v === 'Nada raro' ? ['Nada raro'] : m.novedades.filter(x => x !== 'Nada raro');
  // el martillo se recuerda de la última muestra golpeada
  if (conGolpes(m) && vacio(m.martillo_kg) && vacio(m.caida_cm)) {
    const u = [cur, ...HS.filter(h => esS(h) && h !== cur).sort((a, b) => b.upd - a.upd)]
      .flatMap(h => [...h.muestras].reverse())
      .find(x => x !== m && conGolpes(x) && !(vacio(x.martillo_kg) && vacio(x.caida_cm)));
    if (u) Object.assign(m, { martillo_kg: u.martillo_kg, caida_cm: u.caida_cm });
  }
  guardar();
  editor();
}
/* para el PDF; solo lo que aplica al tipo de muestra */
function tomaT(m) {
  const she = m.tipo === 'Shelby',
    ina = she || m.tipo === 'Bloque',
    t = [],
    r = recup(m);
  if (she && m.hincado)
    t.push(
      {
        Empujado: 'Tubo empujado',
        'A golpes': 'Tubo a golpes',
        'Las dos': 'Tubo empujado y a golpes',
        'No sé': 'No se sabe cómo entró el tubo',
      }[m.hincado],
    );
  if (conGolpes(m)) {
    const g = [
      vacio(m.golpes_tubo) ? '' : `${nz(m.golpes_tubo, 0)} golpes`,
      vacio(m.martillo_kg) ? '' : `martillo de ${nz(m.martillo_kg, 1)} kg`,
      vacio(m.caida_cm) ? '' : `caída de ${nz(m.caida_cm, 0)} cm`,
    ].filter(Boolean);
    if (g.length) t.push(g.join(', '));
  }
  if (r !== null) t.push(`entró ${nz(m.avance_cm, 0)} cm y salió ${nz(m.recuperado_cm, 0)} cm (${nz(r, 0)} %)`);
  if (ina && m.lugar_toma)
    t.push(`tomada desde ${{ F: 'el', P: 'la' }[m.lugar_toma[0]]} ${m.lugar_toma.toLowerCase()}`);
  if (ina && m.novedades?.length) t.push(m.novedades.join(', ').toLowerCase());
  if (m.relato_toma?.trim()) t.push(m.relato_toma.trim().replace(/\.$/, ''));
  return t.length ? t.map(mayus).join('. ') + '.' : '';
}
function tomaJSON(m) {
  const she = m.tipo === 'Shelby',
    ina = she || m.tipo === 'Bloque',
    g = conGolpes(m);
  return {
    hincado: (she && m.hincado) || null,
    golpes_tubo: g ? num(m.golpes_tubo) : null,
    martillo_kg: g ? num(m.martillo_kg) : null,
    caida_cm: g ? num(m.caida_cm) : null,
    avance_cm: she ? num(m.avance_cm) : null,
    recuperado_cm: she ? num(m.recuperado_cm) : null,
    lugar_toma: (ina && m.lugar_toma) || null,
    novedades: ina && m.novedades?.length ? m.novedades : null,
    relato_toma: m.relato_toma?.trim() || null,
  };
}
/* se recomienda, no impide cerrar ni exportar */
const COLAPSA = ['Ceniza volcánica', 'Suelo residual / saprolito'];
function avisoColapso(L) {
  const S = L.filter(h => esS(h) && h.inicio),
    o = COLAPSA.filter(x => S.some(h => h.estratos.some(e => e.origen === x)));
  return o.length && !S.some(h => h.muestras.some(m => (m.ens || []).includes('Colapso al mojarse')))
    ? `Hay ${o.map(x => ({ 'Ceniza volcánica': 'ceniza volcánica' })[x] || 'suelo residual').join(' y ')} y nadie pidió el ensayo de colapso. Se recomienda si la cimentación se apoya ahí.`
    : '';
}
