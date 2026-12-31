/* ---- sondeo por capas: cada estrato reúne su descripción, color, muestras y fotos ---- */
const capaDe = (d, z) =>
  vacio(z) ? null : d.estratos.find(e => e.de !== '' && e.a !== '' && +z >= +e.de && +z < +e.a) || null;
/* registros hechos antes de 0.5: la muestra se une a su capa por la profundidad */
function porCapas(h) {
  if (!esS(h)) return h;
  for (const d of [h, ...(h.versiones || []).map(v => v.datos)]) {
    if (!Array.isArray(d.estratos)) continue;
    if ((d.metodo || []).includes('SPT')) {
      d.metodo = d.metodo.filter(x => x !== 'SPT');
      if (!(d.spt || []).length)
        d.notas = [d.notas, 'Se había marcado SPT, sin ensayos registrados.'].filter(Boolean).join(' ');
    }
    (d.muestras || []).forEach(m => {
      if (!m.est || !d.estratos.some(e => e.id === m.est)) m.est = capaDe(d, m.de)?.id || '';
    });
    (d.spt || []).forEach((q, i) => {
      q.id ||= 'q' + i;
      if (!q.est || !d.estratos.some(e => e.id === q.est)) q.est = capaDe(d, q.prof)?.id || '';
    });
    const uno = (d.metodo || []).length === 1 ? d.metodo[0] : '';
    (d.muestras || []).forEach(tomaAlDia);
    d.estratos.forEach((e, i) => {
      const n = alDiaE(e, i, d === h);
      if (n) d.notas = [d.notas, n].filter(Boolean).join(' ');
      e.perf ||= uno;
      e.esp ??= '';
      e.w ??= '';
      e.dmax ??= '';
      e.v ??= nuevoV();
      e.wm ||= '';
      e.moteo ||= e.mot ? 'Con moteado' : '';
      e.toma ||= '';
      if ((d.muestras || []).some(m => m.est === e.id)) e.toma = 'Sí';
    });
  }
  return h;
}
/* SPT: s.prof es el inicio. Los primeros 15 cm son de asiento; N cuenta los 30 siguientes */
const finS = s => (s.rech || vacio(s.prof) ? null : +s.prof + 0.45),
  enOrden = d => d.estratos.filter(e => e.de !== '' && e.a !== '').sort((a, b) => a.de - b.de);
const sigue = (d, id) => {
  const o = enOrden(d),
    i = o.findIndex(e => e.id === id);
  return i < 0 ? null : o[i + 1] || null;
};
/* '' no cruza; 'asiento': solo el asiento quedó en el estrato de arriba; 'N': los golpes que cuentan mezclan dos estratos */
function cruceS(d, s) {
  const e = d.estratos.find(e => e.id === s.est),
    f = finS(s);
  if (!e || f === null || e.a === '' || +s.prof >= +e.a || f <= +e.a + 1e-6 || !sigue(d, s.est)) return '';
  return +s.prof + 0.15 >= +e.a - 1e-6 ? 'asiento' : 'N';
}
const capaN = (d, s) => (cruceS(d, s) === 'asiento' ? sigue(d, s.est).id : s.est);
const cruzaM = (d, m) => {
  const e = d.estratos.find(e => e.id === m.est);
  return !!e && !vacio(m.a) && e.a !== '' && +m.a > +e.a + 0.001 && !!sigue(d, m.est);
};
const Nde = s => (s.rech ? 'R' : vacio(s.n2) || vacio(s.n3) ? '' : String(+s.n2 + +s.n3));
const nE = (d, id) => enOrden(d).findIndex(e => e.id === id) + 1;
function textoS(d, s) {
  if (vacio(s.prof)) return '';
  const f = finS(s),
    n = Nde(s),
    c = cruceS(d, s),
    g = sigue(d, s.est);
  return `${f === null ? `Desde ${nz(s.prof)} m, con rechazo` : `De ${nz(s.prof)} a ${nz(f)} m`}${n && n !== 'R' ? `. N = ${n}` : ''}.${c === 'N' ? ` Cruza la interfase con el estrato ${nE(d, g.id)}: N mezcla los dos suelos.` : c ? ` Solo el asiento quedó en este estrato: N corresponde al estrato ${nE(d, g.id)}.` : ''}`;
}
const fondo = d => {
  const v = d.estratos.filter(e => e.a !== '').map(e => +e.a);
  return v.length ? String(Math.max(...v)) : '';
};
function autoProf(d) {
  if (d.profAuto === false || (d.prof !== '' && !d.profAuto)) return;
  d.prof = fondo(d);
  d.profAuto = true;
  const q = document.querySelector('[data-k="prof"]');
  if (q) q.value = d.prof;
}
/* tipo de perforación: va en cada estrato; el sondeo muestra la suma */
const metodos = d => {
  const L = OP.metodo.filter(x => d.estratos.some(e => e.perf === x));
  return L.length ? L : d.metodo || [];
};
const tramosP = d => {
  const o = [];
  enOrden(d).forEach(e => {
    if (!e.perf) return;
    const u = o[o.length - 1];
    if (u && u.p === e.perf && Math.abs(u.a - e.de) < 0.001) u.a = +e.a;
    else o.push({ p: e.perf, de: +e.de, a: +e.a });
  });
  return o.map(t => `${t.p.toLowerCase()} de ${nz(t.de)} a ${nz(t.a)} m`).join('; ');
};
const humT = e => [(e.humedad || '').toLowerCase(), !vacio(e.w) && `w = ${nz(e.w, 1)} %`].filter(Boolean).join(', ');
/* e.esp solo se llena si se escribió el espesor; entonces manda sobre «A» */
const red = x => String(+x.toFixed(3)),
  espesor = e => (e.esp !== '' ? e.esp : e.de === '' || e.a === '' ? '' : red(e.a - e.de));
const enPant = (k, v) => {
  const q = document.querySelector(`[data-k="${k}"]`);
  if (q && q !== document.activeElement) q.value = v;
};
/* la base de una capa arrastra el inicio de la siguiente si estaban unidas */
function mover(i, ant) {
  const E = cur.estratos,
    e = E[i],
    s = E[i + 1];
  enPant(`estratos.${i}.a`, e.a);
  enPant(`estratos.${i}.esp`, espesor(e));
  if (!s || s.de !== ant || e.a === ant) return;
  const x = s.a;
  s.de = e.a;
  enPant(`estratos.${i + 1}.de`, s.de);
  if (s.esp !== '') s.a = s.de === '' ? '' : red(+s.de + +s.esp);
  mover(i + 1, x);
}
function alEscribir(k, ant) {
  const d = cur,
    q = /^estratos\.(\d+)\.(de|a|esp)$/.exec(k);
  if (k === 'prof') d.profAuto = d.prof === '';
  if (q) {
    const i = +q[1],
      e = d.estratos[i],
      x = q[2] === 'a' ? ant : e.a;
    if (q[2] === 'a') e.esp = '';
    else if (q[2] === 'esp' || e.esp !== '') e.a = e.de === '' || e.esp === '' ? '' : red(+e.de + +e.esp);
    mover(i, x);
    autoProf(d);
  }
  pintarRecup();
  pintarCapas();
}
async function cambioCapa(i, c) {
  const e = cur.estratos[i],
    ms = cur.muestras.filter(m => m.est === e.id);
  if (c === 'toma') {
    if (e.toma === 'No' && ms.length) {
      e.toma = 'Sí';
      aviso(`Quite primero ${ms.map(m => m.n).join(', ')}.`);
    } else if (e.toma === 'Sí' && !ms.length) {
      A.addM({ dataset: { i } });
      return;
    }
  }
  // lo que la app ya notó queda escrito, para completarlo o corregirlo
  if (c === 'raro' && e.raro === 'Sí' && !e.raroPor) e.raroPor = mayus(motivos(e));
  if (c === 'moteo' && e.moteo === 'Sin moteado' && e.mot) {
    if (
      await dialogo('<h2>¿Sin moteado?</h2><p>Se quita el color de moteado que ya registró, con sus fotos.</p>', [
        ['Cancelar', null],
        ['Quitar', 1],
      ])
    ) {
      e.mot = null;
      e.motPct = '';
      quedanFotos(x => !(x.tipo === 'color' && x.est === e.id && x.k === 'mot'));
    } else e.moteo = 'Con moteado';
  }
  guardar();
  editor();
}
const resumenC = (d, e) => {
  const ms = d.muestras.filter(m => m.est === e.id),
    nf = d.fotos.filter(f => f.est === e.id).length,
    sp = d.spt.filter(s => s.est === e.id);
  return `<i style="${e.color ? 'background:' + e.color.hex : ''}"></i><span><b>${e.de === '' ? '?' : nz(e.de)} a ${e.a === '' ? '?' : nz(e.a)} m</b>${e.de !== '' && e.a !== '' ? ` (${nz(espesor(e))} m)` : ''} ${H([litoT(e) || 'Sin litología', e.sucs].filter(Boolean).join(', '))}<br><span class="mu">${H([e.color ? e.color.codigo : 'color pendiente', e.moteo === 'Sin moteado' ? 'sin moteado' : e.moteo ? 'moteado ' + (e.mot?.codigo || 'pendiente') : '', humT(e)].filter(Boolean).join(', '))}</span><br><span class="mu">${H([e.perf || 'Perforación pendiente', sp.length ? 'SPT: ' + sp.map(s => (Nde(s) ? (s.rech ? 'rechazo' : 'N = ' + Nde(s)) : 'pendiente')).join(', ') : '', ms.length ? ms.map(m => [m.n, m.tipo].filter(Boolean).join(' ')).join(', ') : e.toma === 'No' ? 'Sin muestra' : 'Muestra pendiente', nf === 1 ? '1 foto' : nf + ' fotos'].filter(Boolean).join('; '))}</span></span>`;
};
const totalC = d => {
  const f = fondo(d),
    n = (k, a, b) => `${k} ${k === 1 ? a : b}`;
  return d.estratos.length
    ? `${f === '' ? 'Sin profundidad' : nz(f) + ' m descritos'}, ${n(d.estratos.length, 'estrato', 'estratos')}, ${n(d.muestras.length, 'muestra', 'muestras')}, ${d.spt.length} SPT`
    : '';
};
function pintarCapas() {
  cur.estratos.forEach(e => {
    const q = $('#rc' + e.id);
    if (q) q.innerHTML = resumenC(cur, e);
    const n = $('#sn' + e.id);
    if (n) n.innerHTML = senalesHTML(cur, e);
  });
  cur.spt.forEach(s => {
    const q = $('#sq' + s.id);
    if (q) {
      q.textContent = textoS(cur, s);
      q.hidden = !q.textContent;
    }
  });
  const t = $('#rct');
  if (t) t.textContent = totalC(cur);
}
const muestraHTML = (d, m, i) =>
  `<div class="mst"><div class="row sp"><b>Muestra ${H(m.n)}</b><button class="btn dan" data-a="delM" data-i="${i}">Quitar</button></div><p class="nota bien">Escriba en la muestra: <b>${rotulo(d, m)}</b></p>${m.est ? '' : `<label class="fld"><span>¿De qué estrato es?</span><select data-k="muestras.${i}.est"><option value=""></option>${d.estratos.map((e, j) => `<option value="${e.id}">Estrato ${j + 1}</option>`).join('')}</select></label>`}<div class="g3">${cam('De (m)', `muestras.${i}.de`, 'num')}${cam('A (m)', `muestras.${i}.a`, 'num')}${cam('Sobretamaños >3" (%)', `muestras.${i}.sobre`, 'num')}</div>${chips('Tipo de muestra', `muestras.${i}.tipo`, OP.tipo)}${chips('Ensayos solicitados', `muestras.${i}.ens`, ensDe(m), 1)}${tomaHTML(m, i)}<div class="row">${chk('Parafinada', `muestras.${i}.paraf`)}${chk('Rotulada', `muestras.${i}.rot`)}${m.est ? subir('muestra', 'Foto de la muestra', `data-e="${m.est}" data-m="${H(m.n)}"`) + btnNivel('muestra', `data-e="${m.est}" data-m="${H(m.n)}"`) : ''}</div>${galeria(d, null, f => f.m === m.n)}</div>`;
const sptHTML = (d, s, i) =>
  `<div class="mst"><div class="row sp"><b>Ensayo SPT</b><button class="btn dan" data-a="delS" data-i="${i}">Quitar</button></div>${s.est ? '' : `<label class="fld"><span>¿En qué estrato empieza?</span><select data-k="spt.${i}.est"><option value=""></option>${d.estratos.map((e, j) => `<option value="${e.id}">Estrato ${j + 1}</option>`).join('')}</select></label>`}<div class="g4">${cam('Inicio (m)', `spt.${i}.prof`, 'num')}${cam('0-15 cm', `spt.${i}.n1`, 'num')}${cam('15-30 cm', `spt.${i}.n2`, 'num')}${cam('30-45 cm', `spt.${i}.n3`, 'num')}</div><p class="nota" id="sq${s.id}" ${textoS(d, s) ? '' : 'hidden'}>${H(textoS(d, s))}</p><div class="row">${chk('Rechazo', `spt.${i}.rech`)}${
    !s.est
      ? ''
      : d.muestras.some(m => m.spt === s.id)
        ? `<span class="mu">Muestra de la cuchara: ${H(
            d.muestras
              .filter(m => m.spt === s.id)
              .map(m => m.n)
              .join(', '),
          )}</span>`
        : `<button class="btn" data-a="cuchara" data-i="${i}">Guardar muestra de la cuchara</button>`
  }</div></div>`;
const capaHTML = (d, e, i) => {
  const r = `estratos.${i}.`,
    ms = d.muestras.map((m, j) => [m, j]).filter(([m]) => m.est === e.id);
  return `<details class="card" data-p="${e.id}" ${abiertos.has(e.id) ? 'open' : ''}><summary class="capa"><b class="ne">${i + 1}</b><span class="rc" id="rc${e.id}">${resumenC(d, e)}</span></summary>
   ${chips('Tipo de perforación en este estrato', r + 'perf', OP.metodo)}<div class="g3">${cam('De (m)', r + 'de', 'num')}${cam('A (m)', r + 'a', 'num')}<label class="fld"><span>o espesor (m)</span><input data-k="${r}esp" type="number" inputmode="decimal" step="any" value="${H(espesor(e))}"></label></div>
   ${campoSUCS(e, i)}${campoLito(e, r)}${campoFab(e, i)}${selo('Consistencia o compacidad', r + 'consis', OP.consis)}<button class="btn" data-a="ayudaC">Cómo saber la consistencia</button>
   ${chips('Humedad a la vista y al tacto', r + 'humedad', OP.humedad)}<button class="btn" data-a="ayudaH">Cómo saber la humedad</button><div class="sep">${chips('Plasticidad', r + 'plast', OP.plast)}</div>${descCompleta(e, r)}${opcionales(e, r)}
   <label class="fld"><span>Descripción (tamaño de grano, matriz, raíces, rellenos, olor)</span><textarea data-k="${r}desc">${H(e.desc)}</textarea></label>
   <h3>Color</h3>${colorHTML(i, 'color', 'Color del suelo')}${galeria(d, null, f => f.est === e.id && f.tipo === 'color' && f.k !== 'mot')}${chips('Moteado', r + 'moteo', ['Sin moteado', 'Con moteado'])}${e.moteo === 'Con moteado' ? colorHTML(i, 'mot', 'Color del moteado') + galeria(d, null, f => f.est === e.id && f.tipo === 'color' && f.k === 'mot') + cam('Moteado (% del área)', r + 'motPct', 'num') : ''}
   <h3>Fotos del suelo</h3><div class="row">${subir('suelo', 'Agregar foto del suelo', `data-e="${e.id}"`)}${btnNivel('suelo', `data-e="${e.id}"`)}</div>${galeria(d, null, f => f.est === e.id && !f.m && f.tipo !== 'color')}
   <h3>Ensayos SPT</h3>${d.spt
     .map((s, j) => [s, j])
     .filter(([s]) => s.est === e.id)
     .map(([s, j]) => sptHTML(d, s, j))
     .join('')}<button class="btn" data-a="addS" data-i="${i}">Agregar SPT</button>
   ${campoRaro(d, e, r)}
   <h3>Muestras</h3>${chips('¿Se toma muestra de este estrato?', r + 'toma', ['Sí', 'No'])}${ms.map(([m, j]) => muestraHTML(d, m, j)).join('')}${ms.length ? `<button class="btn" data-a="addM" data-i="${i}">Agregar otra muestra</button>` : ''}
   <div class="row fine"><button class="btn dan" data-a="delE" data-i="${i}">Quitar estrato</button></div></details>`;
};
function editorS() {
  const d = cur,
    y = window.scrollY,
    su = d.muestras.map((m, j) => [m, j]).filter(([m]) => !m.est),
    ss = d.spt.map((x, j) => [x, j]).filter(([x]) => !x.est),
    gen = f => !f.m && !d.estratos.some(e => e.id === f.est);
  $('#v').innerHTML =
    `${cabH(d)}<fieldset class="todo" ${soloLeer(d) ? 'disabled' : ''}>${ubic(d, cam('Cota Z (msnm), de topografía', 'cota', 'num'))}
  ${sec('perf', 'Fecha y operador', `${cam('Fecha', 'fecha', 'date')}${cam('Operador o auxiliar de campo', 'operador')}`, dia(d.fecha) || 'Pendiente')}
  ${sec('estr', 'Estratos', `<p class="mu" id="rct">${totalC(d)}</p>${d.estratos.map((e, i) => capaHTML(d, e, i)).join('')}${su.length ? `<h3>Muestras sin estrato</h3>${su.map(([m, j]) => muestraHTML(d, m, j)).join('')}` : ''}${ss.length ? `<h3>SPT sin estrato</h3>${ss.map(([x, j]) => sptHTML(d, x, j)).join('')}` : ''}<button class="btn pri" data-a="addE">Agregar estrato</button>`, String(d.estratos.length))}
  ${sec('fin', 'Agua y final del sondeo', `${chips('Nivel freático', 'naf', OP.naf)}${d.naf === 'Detectado' ? `<div class="g2">${cam('Inicial (m)', 'nafIni', 'num')}${cam('Fecha y hora', 'nafIniH', 'datetime-local')}${cam('Estabilizado (m)', 'nafEst', 'num')}${cam('Fecha y hora', 'nafEstH', 'datetime-local')}</div>` : ''}${cam('Profundidad final (m); se llena con el último estrato', 'prof', 'num')}${chips('Terminación', 'term', OP.term)}`, d.term ? H(d.term) : 'Pendiente')}
  ${sec(
    'fot',
    'Fotos generales, notas y firmas',
    `<div class="row">${subir('sondeo', 'Foto del sondeo')}</div>${galeria(d, (f, i) => `<select data-k="fotos.${i}.est" aria-label="Estrato"><option value="">Sin estrato</option>${d.estratos.map((e, j) => `<option value="${e.id}">Estrato ${j + 1}</option>`).join('')}</select>`, gen)}<label class="fld"><span>Notas de campo</span><textarea data-k="notas">${H(d.notas)}</textarea></label>${trazos(
      d,
      [
        ['croquis', 'Croquis (norte arriba)'],
        ['firmaP', 'Firma del responsable'],
        ['firmaO', 'Firma del operador'],
      ],
    )}`,
    String(d.fotos.filter(gen).length),
  )}</fieldset>${pie}`;
  barra(true);
  window.scrollTo(0, y);
}
document.addEventListener('change', e => {
  if (/^(fotos|muestras|spt)\.\d+\.est$/.test(e.target.dataset.k || '') && esS(cur)) {
    const q = e.target.dataset.k.split('.');
    if (q[0] === 'muestras') {
      const s = cur.estratos.find(x => x.id === e.target.value);
      if (s) s.toma = 'Sí';
    }
    guardar();
    editor();
  }
});
const rotulo = (h, m) => `${h.fijo}-${m.n.replace('-', '')}`;
const editor = () => (esPr(cur) ? editorP() : esS(cur) ? editorS() : editorPt());
