/* ---- lectura de color ---- */
let LC = null;
const MK0 = () => ({
  W: [
    [0.12, 0.14],
    [0.88, 0.14],
    [0.88, 0.86],
    [0.12, 0.86],
  ],
  S: [0.5, 0.5],
  G: null,
  rs: 0.09,
});
function abrirColor(o) {
  LC = { fotos: [], m: MK0(), ...o };
  $('#lc').hidden = false;
  document.body.classList.add('fijo');
  pintarLC();
}
function cerrarColor() {
  LC = null;
  $('#lc').hidden = true;
  document.body.classList.remove('fijo');
}
const cfgC = () => ({ Rw: CFG.Rw, Rg: CFG.Rg, k: LC.cal ? null : CFG.k });
function pintarLC() {
  const L = LC,
    n = L.fotos.length,
    need = 3,
    cal = L.cal;
  const cab = `<div class="row sp"><h2>${cal ? 'Calibrar este celular' : (L.k === 'mot' ? 'Moteado' : 'Color') + ', estrato ' + (L.i + 1)}</h2><button class="btn" data-a="lcX">Cancelar</button></div>`;
  let h;
  if (L.im) {
    h = `<p>${cal ? 'Ponga los cuatro puntos <b>B</b> sobre el fondo blanco y <b>S</b> sobre la tarjeta gris.' : 'Ponga los puntos <b>B</b> sobre el fondo blanco, cerca de la muestra, y <b>S</b> sobre el suelo.' + (L.m.G ? ' <b>G</b> va sobre la tarjeta gris.' : '')}</p><div class="cv"><canvas id="lcv" aria-label="Foto con puntos de lectura"></canvas></div>
   <label class="fld"><span>Tamaño de la zona</span><input type="range" id="lrs" min="0.02" max="0.2" step="0.005" value="${L.m.rs}"></label>${cal ? '' : `<label class="chk"><input type="checkbox" id="lg" ${L.m.G ? 'checked' : ''}> La foto incluye la tarjeta gris</label>`}
   <div id="lres" aria-live="polite"></div><div class="row"><button class="btn" data-a="lcOtra">Descartar foto</button><button class="btn pri" data-a="lcOk" id="lok">${cal ? 'Usar esta foto' : 'Aceptar foto ' + (n + 1) + ' de ' + need}</button></div>`;
  } else if (n < need) {
    h = `<ol class="pasos"><li>${cal ? 'Ponga la tarjeta gris 18 % sobre el fondo blanco mate.' : 'Parta la muestra y use una cara fresca, sin material del lavado.'}</li><li>${cal ? 'Quédese a la sombra.' : 'Póngala sobre el fondo blanco mate, a la sombra.'}</li><li>Active el <b>flash</b> en la cámara. La app no puede encenderlo sola.</li><li>Tome la foto a unos 30 cm, con el celular un poco inclinado.</li></ol><p><b>Foto ${n + 1} de ${need}.</b> ${n ? 'Vuelva a encuadrar; no use la misma foto.' : ''}</p><div class="row"><label class="btn pri">Tomar foto<input type="file" accept="image/*" capture="environment" data-lc hidden></label><label class="btn">Desde galería<input type="file" accept="image/*" data-lc hidden></label></div>`;
  } else if (cal) {
    const ks = L.fotos.map(f => f.k),
      k = [...ks].sort((a, b) => a - b)[1],
      dif = Math.max(...ks) - Math.min(...ks),
      ok = dif <= 0.12;
    L.kk = k;
    h = `<p>Corrección medida: <b>${nz(k, 3)}</b> (1,000 es sin corrección). Diferencia entre fotos: ${nz(dif, 3)}.</p>${ok ? '' : '<p class="nota mal">Las tres fotos no coinciden. Repita la calibración.</p>'}<div class="row"><button class="btn ${ok ? '' : 'pri'}" data-a="lcRe">Repetir</button>${ok ? '<button class="btn pri" data-a="calOk">Guardar calibración</button>' : ''}</div>`;
  } else {
    const r = Color.resumen(L.fotos.map(f => f.lab)),
      p = Color.cercanas(r.lab);
    L.r = r;
    L.p = p;
    const M = {
      repetible: 'Las tres fotos coinciden.',
      dudosa: 'Las fotos difieren un poco. Conviene repetir.',
      repetir: 'Las fotos difieren demasiado. Repita la lectura.',
    };
    h = `<p class="nota ${r.estado === 'repetible' ? 'bien' : 'mal'}">${M[r.estado]} Diferencia máxima: ΔE ${nz(r.disp, 1)}.</p>${p[0].dE > 6 ? '<p class="nota mal">Ninguna ficha queda cerca de este color. Revise los puntos o compare con la carta.</p>' : ''}<div class="med"><i style="background:${Color.hex(...labLin(r.lab))}"></i><span>Color medido</span></div><p>Compare con la muestra y toque la ficha que confirma:</p><div class="props">${p.map((q, i) => `<button data-a="lcSi" data-i="${i}"><i style="background:${q.hex}"></i><b>${q.codigo}</b><span>${q.nombre}</span><small>ΔE ${nz(q.dE, 1)}</small></button>`).join('')}</div><div class="row"><button class="btn" data-a="lcRe">Repetir las fotos</button><button class="btn" data-a="lcCarta">Elegir otra de la carta</button></div>`;
  }
  $('#lc').innerHTML = `<div class="lcin">${cab}${h}</div>`;
  if (L.im) dibLC();
}
function labLin([L, a, b]) {
  const y = (L + 16) / 116,
    x = y + a / 500,
    z = y - b / 200,
    g = t => (t > 6 / 29 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29)),
    X = g(x) * 0.95047,
    Y = g(y),
    Z = g(z) * 1.08883;
  return [
    3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z,
    -0.969266 * X + 1.8760108 * Y + 0.041556 * Z,
    0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z,
  ];
}
function dibLC() {
  const c = $('#lcv'),
    L = LC;
  if (!c) return;
  c.width = L.im.width;
  c.height = L.im.height;
  const x = c.getContext('2d');
  x.putImageData(L.im, 0, 0);
  const w = c.width,
    h = c.height,
    u = w / 400;
  const p = (q, t, r, co) => {
    const X = q[0] * w,
      Y = q[1] * h;
    x.lineWidth = 3.5 * u;
    x.strokeStyle = '#fff';
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.stroke();
    x.lineWidth = 2 * u;
    x.strokeStyle = co;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.stroke();
    x.font = `700 ${13 * u}px sans-serif`;
    x.textAlign = 'center';
    x.lineWidth = 3 * u;
    x.strokeStyle = '#fff';
    x.strokeText(t, X, Y - r - 4 * u);
    x.fillStyle = co;
    x.fillText(t, X, Y - r - 4 * u);
  };
  L.m.W.forEach(q => p(q, 'B', Math.max(w * 0.018, 7 * u), '#1d4e89'));
  if (L.m.G) p(L.m.G, 'G', Math.max(w * 0.018, 7 * u), '#444');
  p(L.m.S, 'S', L.m.rs * w, '#b45309');
  clearTimeout(dibLC.t);
  dibLC.t = setTimeout(calcLC, 120);
}
function calcLC() {
  const L = LC;
  if (!L?.im || !$('#lres')) return;
  const m = structuredClone(L.m);
  if (L.cal) {
    m.G = m.S;
  }
  const r = (L.res = Color.analizar(L.im, m, cfgC()));
  if (L.ex.flash === false) r.av.unshift('La foto indica que el flash no se disparó.');
  $('#lres').innerHTML = [
    ...r.err.map(e => `<p class="nota mal">${e}</p>`),
    ...r.av.map(e => `<p class="nota">${e}</p>`),
    r.ok && !L.cal
      ? `<div class="med"><i style="background:${r.hex}"></i><span>Lectura: ${Color.cercanas(r.lab, 1)[0].codigo}</span></div>`
      : '',
  ].join('');
  $('#lok').disabled = !r.ok;
}
async function fotoLC(file) {
  try {
    const ex = await exif(file),
      data = await reducir(file, 1600, 0.92),
      i = await cargarImg(data),
      c = document.createElement('canvas');
    c.width = i.naturalWidth;
    c.height = i.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(i, 0, 0);
    if (!LC) return;
    LC.im = x.getImageData(0, 0, c.width, c.height);
    LC.data = data;
    LC.ex = ex;
    pintarLC();
  } catch (e) {
    aviso('No se pudo abrir la foto. Use JPG o PNG.');
  }
}
function moverLC(e) {
  const c = $('#lcv');
  if (!c || e.target !== c) return;
  const b = c.getBoundingClientRect(),
    P = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height],
    as = b.height / b.width,
    m = LC.m;
  const c0 = [...m.W.map((q, i) => [q, ['W', i]]), ...(m.G ? [[m.G, ['G']]] : []), [m.S, ['S']]]
    .map(([q, k]) => [Math.hypot(q[0] - P[0], (q[1] - P[1]) * as), k])
    .sort((a, b) => a[0] - b[0])[0];
  if (c0[0] > Math.max(0.1, m.rs)) return;
  e.preventDefault();
  c.setPointerCapture(e.pointerId);
  c.onpointermove = v => {
    const q = [
      Math.min(0.98, Math.max(0.02, (v.clientX - b.left) / b.width)),
      Math.min(0.98, Math.max(0.02, (v.clientY - b.top) / b.height)),
    ];
    if (c0[1][0] === 'W') m.W[c0[1][1]] = q;
    else m[c0[1][0]] = q;
    dibLC();
  };
  c.onpointerup = c.onpointercancel = () => {
    c.onpointermove = null;
  };
}
function aplicar(f, lectura) {
  const { i, k } = LC,
    e = cur.estratos[i];
  quedanFotos(x => !(x.tipo === 'color' && x.est === e.id && x.k === k));
  LC.fotos.forEach((x, j) =>
    cur.fotos.push({
      id: x.id,
      data: x.data,
      tipo: 'color',
      est: e.id,
      k,
      cap: `${k === 'mot' ? 'moteado' : 'color'}, lectura ${j + 1}`,
      fecha: x.fecha,
    }),
  );
  e[k] = { h: f.h, v: f.v, c: f.c, codigo: f.codigo, nombre: f.nombre, hex: f.hex, lectura };
  cerrarColor();
  guardar(true);
  editor();
}
const lectura = f => {
  const L = LC,
    q = Color.ficha(f.h, f.v, f.c);
  return {
    lab: L.r.lab,
    disp: L.r.disp,
    estado: L.r.estado,
    propuestas: L.p.map(({ codigo, dE }) => ({ codigo, dE })),
    dE: Color.de00(L.r.lab, q.lab),
    curva: [...new Set(L.fotos.map(f => f.curva))].length === 1 ? L.fotos[0].curva : 'mixta',
    Rw: CFG.Rw,
    fotos: L.fotos.map(({ data, ...r }) => r),
  };
};
/* ---- carta ---- */
function carta() {
  return new Promise(ok => {
    const hs = [...new Set(FICHAS.map(f => f[0]))];
    let h = '10YR';
    const d = $('#dlg');
    const p = () => {
      const F = FICHAS.filter(f => f[0] === h),
        vs = [...new Set(F.map(f => f[1]))].sort((a, b) => b - a),
        cs = [...new Set(F.map(f => f[2]))].sort((a, b) => a - b);
      d.innerHTML = `<div class="db"><h2>Carta de color</h2><p class="mu">En pantalla los colores son orientativos. Confirme contra la carta física.</p><label class="fld"><span>Página (hue)</span><select id="ch">${hs.map(x => `<option ${x === h ? 'selected' : ''}>${x}</option>`).join('')}</select></label><table class="carta"><tr><th></th>${cs.map(c => `<th>/${c}</th>`).join('')}</tr>${vs
        .map(
          v =>
            `<tr><th>${v}/</th>${cs
              .map(c => {
                const f = F.find(f => f[1] === v && f[2] === c);
                return `<td>${f ? `<button data-v="${v}" data-c="${c}" title="${H(f[3])}" aria-label="${h} ${v}/${c} ${H(f[3])}" style="background:${f[7]}"></button>` : ''}</td>`;
              })
              .join('')}</tr>`,
        )
        .join('')}</table></div><div class="row fin"><button class="btn" data-x>Cancelar</button></div>`;
    };
    p();
    d.onchange = e => {
      if (e.target.id === 'ch') {
        h = e.target.value;
        p();
      }
    };
    d.oncancel = () => {
      d.onchange = null;
      ok(null);
    };
    d.onclick = e => {
      if (e.target.closest('[data-x]')) {
        d.onchange = null;
        d.close();
        ok(null);
      }
      const b = e.target.closest('[data-v]');
      if (b) {
        d.onchange = null;
        d.close();
        ok(Color.ficha(h, b.dataset.v, b.dataset.c));
      }
    };
    if (!d.open) d.showModal();
  });
}
