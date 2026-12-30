/* ==== Medir sobre la foto ==== */
const TJ = [85.6, 53.98]; // tarjeta ISO/IEC 7810 ID-1: cédula, tarjeta bancaria
const PXE = 1.5; // error supuesto al marcar, en píxeles de una foto de 1600
const ordenar4 = p => {
  const cx = p.reduce((s, q) => s + q[0], 0) / 4,
    cy = p.reduce((s, q) => s + q[1], 0) / 4,
    o = [...p].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)),
    l = i => Math.hypot(o[i][0] - o[(i + 1) % 4][0], o[i][1] - o[(i + 1) % 4][1]);
  return l(0) + l(2) >= l(1) + l(3) ? o : [o[1], o[2], o[3], o[0]];
};
function resolver(M) {
  const n = M.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
    if (Math.abs(M[p][i]) < 1e-12) return null;
    [M[i], M[p]] = [M[p], M[i]];
    for (let j = 0; j < n; j++)
      if (j !== i) {
        const k = M[j][i] / M[i][i];
        for (let c = i; c <= n; c++) M[j][c] -= k * M[i][c];
      }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/* 4 esquinas de la tarjeta -> plano en mm; corrige la inclinación de la foto */
function plano4(o) {
  const D = [[0, 0], [TJ[0], 0], TJ, [0, TJ[1]]],
    M = [];
  o.forEach(([x, y], i) => {
    const [u, v] = D[i];
    M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  });
  const h = resolver(M);
  return (
    h &&
    (([x, y]) => {
      const w = h[6] * x + h[7] * y + 1;
      return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
    })
  );
}
const largo = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/* o: puntos de referencia ya ordenados */
function mmDe(ref, o, lon, s) {
  if (ref === 'tarjeta') {
    const f = plano4(o);
    return f ? largo(f(s[0]), f(s[1])) : NaN;
  }
  return (largo(s[0], s[1]) * lon) / largo(o[0], o[1]);
}
function medirSeg(ref, pts, lon, segs, W, niv) {
  const o = ref === 'tarjeta' ? ordenar4(pts) : pts,
    e = (PXE * W) / 1600,
    vs = segs.map(s => mmDe(ref, o, lon, s)),
    v = vs.reduce((a, b) => a + b, 0) / vs.length,
    s0 = segs[0];
  let q = 0;
  const mov = (L, f) =>
    L.forEach((p, i) =>
      [0, 1].forEach(k => {
        const M = L.map(r => [...r]);
        M[i][k] += e;
        q += (f(M) - vs[0]) ** 2;
      }),
    );
  mov(o, M => mmDe(ref, M, lon, s0));
  mov(s0, M => mmDe(ref, o, lon, M));
  const inc = Math.hypot(
      2 * Math.sqrt(q),
      ref === 'regla' ? (niv && niv.modo !== 'pared' && niv.e <= 3 ? 0.05 : 0.15) * v : 0,
    ) /* la regla no corrige la inclinación: se supone 15 %, o 5 % si la foto se tomó a nivel */,
    dif = Math.max(...vs) - Math.min(...vs),
    px = (Math.min(...segs.map(s => largo(s[0], s[1]))) * 1600) / W;
  return { v, dif, inc, px, dud: dif > Math.max(0.5, 0.1 * v) || inc > 0.25 * v || px < 8 };
}
/* giro de la tarjeta: mismo sentido en las 4 esquinas y lados opuestos parecidos */
function revTarjeta(p) {
  const o = ordenar4(p),
    z = o.map((a, i) => {
      const b = o[(i + 1) % 4],
        c = o[(i + 2) % 4];
      return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    });
  if (!(z.every(x => x > 0) || z.every(x => x < 0))) return 'Las 4 esquinas no forman una tarjeta. Revíselas.';
  const l = i => largo(o[i], o[(i + 1) % 4]),
    r = (a, b) => Math.max(a / b, b / a);
  return r(l(0), l(2)) > 1.35 || r(l(1), l(3)) > 1.35 ? 'La foto está muy inclinada. Tómela más de frente.' : '';
}
const QUE = (d, f) =>
  esS(d)
    ? ['Tamaño máximo (Dmax)', 'Espesor', 'Otra']
    : d.t === 'G'
      ? ['Abertura', 'Desnivel', 'Otra']
      : d.t === 'C'
        ? ['Espesor de capa', 'Tamaño de bloque', 'Otra']
        : ['Largo', 'Otra'];
const TQ = [
  'Tamaño máximo (Dmax)',
  'Espesor',
  'Otra',
  'Abertura',
  'Desnivel',
  'Espesor de capa',
  'Tamaño de bloque',
  'Largo',
];
const medT = f =>
  (f.med || []).map(m => `${m.que} ${nz(m.v, 1)} ± ${nz(m.inc, 1)} mm${m.dud ? ' (dudosa)' : ''}`).join('; ');
let MD = null;
function abrirMD(o) {
  MD = o;
  $('#lc').hidden = false;
  document.body.classList.add('fijo');
}
function cerrarMD() {
  if (MD?.st) MD.st.getTracks().forEach(t => t.stop());
  if (MD?.sen) EVO.forEach(n => window.removeEventListener(n, MD.sen));
  MD = null;
  $('#lc').hidden = true;
  $('#lc').innerHTML = '';
  document.body.classList.remove('fijo');
}
const needMF = () => (MD.fase === 'ref' ? (MD.ref === 'tarjeta' ? 4 : 2) : 2),
  setMF = () => (MD.fase === 'ref' ? MD.pts : MD.rep[MD.r]);
function pintarMF() {
  const m = MD,
    s = setMF(),
    ok = s.length === needMF();
  let h = '';
  if (m.fase === 'ref')
    h = `<div class="chips">${[
      ['tarjeta', 'Tarjeta'],
      ['regla', 'Regla o cinta'],
    ]
      .map(([k, t]) => `<button class="btn ${m.ref === k ? 'pri' : ''}" data-a="mfRef" data-r="${k}">${t}</button>`)
      .join(
        '',
      )}</div><p>${m.ref === 'tarjeta' ? 'Marque las <b>4 esquinas</b> de la tarjeta, donde se cruzarían los bordes. Corrige la foto si quedó inclinada.' : 'Marque <b>dos puntos</b> de la regla y escriba cuánto hay entre ellos. No corrige la inclinación: la foto debe ser de frente.'}</p>${m.ref === 'regla' ? `<label class="fld"><span>Distancia entre los dos puntos (mm)</span><input id="mfL" type="number" inputmode="decimal" step="any" value="${m.lon || ''}"></label>` : ''}<button class="btn pri" data-a="mfSig" ${ok ? '' : 'disabled'}>Referencia lista</button>`;
  else if (!m.res)
    h = `<label class="fld"><span>Qué va a medir</span><select id="mfQ">${QUE(cur, m.f)
      .map(q => `<option ${q === m.que ? 'selected' : ''}>${q}</option>`)
      .join(
        '',
      )}</select></label><p>${m.r ? '<b>Segunda vez.</b> Marque otra vez los mismos dos bordes, sin ver la primera.' : 'Marque los <b>dos bordes</b> de lo que va a medir, en línea perpendicular.'} Arrastre despacio para afinar.</p><button class="btn pri" data-a="mfSig" ${ok ? '' : 'disabled'}>${m.r ? 'Calcular' : 'Siguiente'}</button>`;
  else {
    const r = m.res;
    h = `<p class="nota ${r.dud ? 'mal' : 'bien'}"><b>${H(m.que)}: ${nz(r.v, 1)} ± ${nz(r.inc, 1)} mm.</b> Diferencia entre las dos marcaciones: ${nz(r.dif, 1)} mm.${r.dud ? ` ${r.px < 8 ? 'Se ve muy pequeña en la foto: tome otra más cerca.' : 'Repita con cuidado o tome una foto más cerca.'} Si la guarda así, quedará como dudosa.` : ''}</p><div class="row"><button class="btn" data-a="mfOtra">Repetir</button><button class="btn pri" data-a="mfGuardar">Guardar medida</button></div>`;
  }
  if (m.med.length)
    h += `<ul>${m.med.map((q, i) => `<li>${H(medT({ med: [q] }))} <button class="btn dan" data-a="mfQuitar" data-i="${i}">Quitar</button></li>`).join('')}</ul>`;
  $('#lc').innerHTML =
    `<div class="lcin"><div class="row sp"><h2>Medir sobre la foto</h2><button class="btn" data-a="mfFin">${m.camb ? 'Terminar' : 'Cerrar'}</button></div><div class="cv mfc"><canvas id="mfc"></canvas><canvas id="mfl" width="240" height="240" hidden></canvas></div><div class="row nud"><button class="btn ${m.ac ? 'pri' : ''}" data-a="mfZoom">${m.v.z > 1 ? 'Ver toda' : m.ac ? 'Toque dónde acercar' : 'Acercar'}</button></div><div class="row nud" ${m.act ? '' : 'hidden'}>${[
      ['←', -1, 0],
      ['↑', 0, -1],
      ['↓', 0, 1],
      ['→', 1, 0],
    ]
      .map(
        ([t, x, y]) =>
          `<button class="btn" data-a="mfMov" data-x="${x}" data-y="${y}" aria-label="Mover ${t}">${t}</button>`,
      )
      .join(
        '',
      )}${s.length > 1 ? '<button class="btn" data-a="mfCambia">Otro punto</button>' : ''}<button class="btn" data-a="mfBorrar">Borrar puntos</button></div>${h}</div>`;
  const c = $('#mfc');
  c.width = m.im.naturalWidth;
  c.height = m.im.naturalHeight;
  c.onpointerdown = bajaMF;
  c.onpointermove = mueveMF;
  c.onpointerup = c.onpointercancel = () => {
    if (MD?.arr) {
      MD.arr = false;
      pintarMF();
    }
  };
  dibMF();
}
function trazoMF(x, W, m, ref, pts, segs, tx) {
  const g = (W / 1600) * 3,
    cr = (p, c) => {
      x.strokeStyle = '#fff';
      x.lineWidth = g * 2;
      for (let i = 0; i < 2; i++) {
        x.beginPath();
        x.moveTo(p[0] - g * 6, p[1]);
        x.lineTo(p[0] + g * 6, p[1]);
        x.moveTo(p[0], p[1] - g * 6);
        x.lineTo(p[0], p[1] + g * 6);
        x.stroke();
        x.strokeStyle = c;
        x.lineWidth = g * 0.7;
      }
    },
    li = (L, c, z) => {
      x.strokeStyle = c;
      x.lineWidth = g;
      x.beginPath();
      L.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
      if (z) x.closePath();
      x.stroke();
    };
  if (pts.length > 1) li(pts.length === 4 ? ordenar4(pts) : pts, '#1d4e89', pts.length === 4);
  pts.forEach(p => cr(p, '#1d4e89'));
  segs.forEach((s, i) => {
    if (s.length > 1) li(s, '#c2410c');
    s.forEach(p => cr(p, '#c2410c'));
    if (tx?.[i] && s.length > 1) {
      x.font = `600 ${g * 13}px sans-serif`;
      const w = x.measureText(tx[i]).width,
        px = Math.min(Math.max((s[0][0] + s[1][0]) / 2 + g * 8, 4), W - w - g * 6),
        py = Math.max((s[0][1] + s[1][1]) / 2 - g * 8, g * 16);
      x.fillStyle = 'rgba(255,255,255,.88)';
      x.fillRect(px - g * 2, py - g * 12, w + g * 4, g * 16);
      x.fillStyle = '#8a2c06';
      x.fillText(tx[i], px, py);
    }
  });
}
function dibMF() {
  const c = $('#mfc'),
    m = MD;
  if (!c) return;
  const x = c.getContext('2d'),
    v = m.v;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.setTransform(v.z, 0, 0, v.z, -v.x * v.z, -v.y * v.z);
  x.drawImage(m.im, 0, 0);
  trazoMF(x, c.width / v.z, m, m.ref, m.pts, m.fase === 'med' ? (m.res ? m.rep : [m.rep[m.r]]) : []);
  const l = $('#mfl');
  l.hidden = !m.act;
  if (m.act) {
    const y = l.getContext('2d'),
      k = ((c.width / 1600) * 30) / (m.v.z > 1 ? 2 : 1),
      [a, b] = m.act;
    y.imageSmoothingEnabled = false;
    y.fillStyle = '#fff';
    y.fillRect(0, 0, 240, 240);
    y.drawImage(m.im, a - k, b - k, 2 * k, 2 * k, 0, 0, 240, 240);
    y.strokeStyle = '#c2410c';
    y.lineWidth = 2;
    y.beginPath();
    y.moveTo(120, 0);
    y.lineTo(120, 240);
    y.moveTo(0, 120);
    y.lineTo(240, 120);
    y.stroke();
    const r = c.getBoundingClientRect();
    l.style[a / c.width < 0.5 ? 'right' : 'left'] = '4px';
    l.style[a / c.width < 0.5 ? 'left' : 'right'] = 'auto';
  }
}
const posMF = e => {
  const c = $('#mfc'),
    r = c.getBoundingClientRect(),
    v = MD.v;
  return [
    v.x + (1 / v.z) * Math.min(c.width, Math.max(0, ((e.clientX - r.left) * c.width) / r.width)),
    v.y + (1 / v.z) * Math.min(c.height, Math.max(0, ((e.clientY - r.top) * c.height) / r.height)),
  ];
};
/* mientras falten puntos, cada toque pone uno; con todos puestos, el toque toma el más cercano */
function bajaMF(e) {
  const m = MD;
  if (m.res) return;
  e.preventDefault();
  const c = $('#mfc'),
    p = posMF(e),
    s = setMF();
  if (m.ac) {
    m.ac = false;
    const z = 4;
    m.v = {
      z,
      x: Math.min(c.width * (1 - 1 / z), Math.max(0, p[0] - c.width / z / 2)),
      y: Math.min(c.height * (1 - 1 / z), Math.max(0, p[1] - c.height / z / 2)),
    };
    pintarMF();
    return;
  }
  if (s.length < needMF()) {
    s.push(p);
    m.act = p;
  } else m.act = s.map(a => [largo(a, p), a]).sort((a, b) => a[0] - b[0])[0][1];
  m.arr = true;
  m.ult = p;
  try {
    c.setPointerCapture(e.pointerId);
  } catch {}
  dibMF();
}
function mueveMF(e) {
  const m = MD;
  if (!m?.arr) return;
  const p = posMF(e),
    c = $('#mfc'),
    dx = p[0] - m.ult[0],
    dy = p[1] - m.ult[1],
    g = (Math.hypot(dx, dy) * m.v.z * c.getBoundingClientRect().width) / c.width > 5 ? 1 : 0.25;
  /* despacio, el punto avanza un cuarto de lo que se mueve el dedo */ m.ult = p;
  m.act[0] = Math.min(c.width, Math.max(0, m.act[0] + dx * g));
  m.act[1] = Math.min(c.height, Math.max(0, m.act[1] + dy * g));
  dibMF();
}
async function vistaMF(m) {
  if (!m.med.length) return '';
  const c = document.createElement('canvas');
  c.width = m.im.naturalWidth;
  c.height = m.im.naturalHeight;
  const x = c.getContext('2d');
  x.drawImage(m.im, 0, 0);
  m.med.forEach(q => trazoMF(x, c.width, m, q.ref, q.pts, [q.seg[0]], [`${q.que}: ${nz(q.v, 1)} mm`]));
  return c.toDataURL('image/jpeg', 0.82);
}
/* lleva la medida mayor al campo; si ya había otro valor, pregunta */
async function llevar(o, k, v, t) {
  const n = String(+v.toFixed(1));
  if (vacio(o[k])) {
    o[k] = n;
    return;
  }
  if (+o[k] === +n) return;
  if (
    await dialogo(`<h2>¿Cambiar ${t}?</h2><p>Ahora dice ${nz(o[k], 1)} mm. En la foto midió ${nz(v, 1)} mm.</p>`, [
      ['Dejar como está', null],
      ['Usar la de la foto', 1],
    ])
  )
    o[k] = n;
}
/* ==== Paralaje: alturas y distancias que no se alcanzan con cinta ==== */
const SGA = { altura: 0.7, dist: 1 }; // error angular supuesto de cada puntería, en grados
/* punto 2 atrás del punto 1, a B metros sobre el terreno; e: ángulo desde 2 hacia 1 */
function alturaPx({ B, a1, a2, e = 0 }) {
  const t1 = Math.tan(a1 * RD),
    t2 = Math.tan(a2 * RD),
    x = (B * (Math.cos(e * RD) * t1 - Math.sin(e * RD))) / (t1 - t2);
  return { h: x * t2 - B * Math.sin(e * RD), D: x - B * Math.cos(e * RD) };
}
const distPx = ({ B, A1, A2 }) => ({ D: (B * Math.sin(A2 * RD)) / Math.sin((A1 + A2) * RD) });
function errPx(f, q, k, ks, sg) {
  const v = f(q)[k];
  return 2 * Math.sqrt(ks.reduce((s, n) => s + (f({ ...q, [n]: q[n] + sg[n] })[k] - v) ** 2, 0));
}
const media = L => L.reduce((a, b) => a + b, 0) / L.length;
function calcPX(o) {
  const g = k => o.L.filter(l => l.k === k).map(l => l.v),
    sg = {},
    q = { B: o.B };
  if (o.m === 'altura') {
    for (const k of ['a1', 'a2', 'e']) {
      const l = g(k);
      if (!l.length) continue;
      q[k] = media(l);
      sg[k] = Math.max(SGA.altura, Math.abs(l[0] - l[l.length - 1]) / 2);
    }
    if (!(q.a1 > q.a2 + 1) || q.a1 <= 0)
      return {
        mal: 'Los ángulos no cuadran: desde el punto 1, el más cercano, la corona debe verse más alta que desde el 2. Revise los puntos.',
      };
    const r = alturaPx(q),
      i = errPx(alturaPx, q, 'h', Object.keys(sg), sg);
    return { v: r.h + o.hc, inc: i, D: r.D, q };
  }
  for (const n of [1, 2]) {
    const a = g('o' + n),
      b = g('e' + n),
      d = a.map((x, i) => dAng(x, b[i]));
    q['A' + n] = media(d);
    sg['A' + n] = Math.max(SGA.dist * Math.SQRT2, Math.abs(d[0] - d[1]) / 2);
  }
  const w = 180 - q.A1 - q.A2;
  if (w < 4) return { mal: 'El objetivo está muy lejos para esta base. Use una base más larga.' };
  return { v: distPx(q).D, inc: errPx(distPx, q, 'D', ['A1', 'A2'], sg), w, q };
}
const PXT = { altura: 'Altura por paralaje', dist: 'Distancia por paralaje' };
const BPX = {
  C: [
    ['altura', [['altura_m', 'Altura']]],
    ['dist', [['distancia_proyecto_m', 'Distancia al proyecto']]],
  ],
  T: [['altura', [['desnivel_m', 'Desnivel']]]],
  A: [
    [
      'dist',
      [
        ['ancho_m', 'Ancho'],
        ['distancia_proyecto_m', 'Distancia al proyecto'],
      ],
    ],
  ],
  E: [['dist', [['distancia_proyecto_m', 'Distancia al proyecto']]]],
};
const textoPX = (h, pdf) =>
  Object.entries(h.par || {})
    .filter(([k]) => !vacio(h[k]))
    .map(
      ([k, p]) =>
        `${
          pdf
            ? TP[h.t].c
                .find(c => c[0] === k)[1]
                .replace(' (m)', '')
                .toLowerCase()
            : TP[h.t].c.find(c => c[0] === k)[1].replace(' (m)', '')
        } por paralaje: ${nz(p.v, 1)} ± ${nz(p.inc, 1)} m, base ${nz(p.B, 1)} m${p.dud ? ', dudosa' : ''}`,
    )
    .join('; ');
const bloquePX = h =>
  BPX[h.t]
    ? `<div class="ori"><span class="mu">Si no se alcanza con cinta:</span><div class="row">${BPX[h.t].map(([m], i) => `<button class="btn" data-a="medirPX" data-i="${i}">${PXT[m]}</button>`).join('')}</div><p class="mu" id="pxT">${H(textoPX(h))}</p></div>`
    : '';
function pasosPX(o) {
  const v = (k, t) => ({ k, t }),
    d = nz(o.B, 1);
  if (o.m === 'altura')
    return [
      ...[1, 2].map(() => v('a1', '<b>Punto 1, el más cercano.</b> Apunte la cruz a la corona.')),
      ...[1, 2].map(() =>
        v('a2', `<b>Punto 2.</b> Retroceda ${d} m en línea recta. Apunte la cruz al mismo punto de la corona.`),
      ),
      ...(o.niv
        ? []
        : [1, 2].map(() =>
            v(
              'e',
              '<b>Desde el punto 2,</b> apunte a donde estaba el celular en el punto 1, a la misma altura del suelo.',
            ),
          )),
    ];
  const a = v('o1', '<b>Punto 1.</b> Apunte la cruz al objetivo.'),
    b = v('e1', `<b>Sin moverse del punto 1,</b> gire y apunte al punto 2, a ${d} m.`),
    c = v('o2', '<b>Vaya al punto 2.</b> Apunte la cruz al mismo objetivo.'),
    e = v('e2', '<b>Sin moverse del punto 2,</b> gire y apunte al punto 1.');
  return [a, b, a, b, c, e, c, e];
}
function pintarPX() {
  const o = MD,
    n = o.L.length,
    p = o.P[n];
  if (!p) return;
  $('#pxP').innerHTML = `<span class="mu">Paso ${n + 1} de ${o.P.length}</span><br>${p.t}`;
  $('#pxA').hidden = !n;
}
/* eje de la cámara trasera = -z del celular */
const senPX = e => {
  const o = MD;
  if (!o || e.beta === null) return;
  const abs = e.type === 'deviceorientationabsolute';
  if (o.m === 'dist' && e.alpha === null) return;
  if (abs && o.rel) return;
  if (!abs) o.rel = true;
  const z = ejes(e.alpha || 0, e.beta, e.gamma || 0).z.map(x => -x);
  o.ult = Date.now();
  if (o.S) o.S.push(z);
  else if (Date.now() - (o.pt || 0) > 120) {
    o.pt = Date.now();
    const q = $('#pxV');
    if (q) q.textContent = o.m === 'altura' ? `Ángulo ${nz(Math.asin(z[2]) / RD, 1)}°` : 'Sensor listo';
  }
};
const espera = ms => new Promise(r => setTimeout(r, ms));
Object.assign(A, {
  async medirF(b) {
    const f = cur.fotos[b.dataset.i],
      im = new Image();
    im.src = f.data;
    try {
      await im.decode();
    } catch {
      return aviso('No se pudo abrir la foto.');
    }
    abrirMD({
      tipo: 'foto',
      f,
      im,
      ref: 'tarjeta',
      lon: '',
      pts: [],
      fase: 'ref',
      que: QUE(cur, f)[0],
      rep: [[], []],
      r: 0,
      v: { z: 1, x: 0, y: 0 },
      med: structuredClone(f.med || []),
    });
    pintarMF();
  },
  mfRef(b) {
    MD.ref = b.dataset.r;
    MD.pts = [];
    MD.act = null;
    pintarMF();
  },
  mfMov(b) {
    if (!MD.act) return;
    const k = MD.im.naturalWidth / 1600 / (MD.v.z > 1 ? 2 : 1);
    MD.act[0] += b.dataset.x * k;
    MD.act[1] += b.dataset.y * k;
    dibMF();
  },
  mfZoom() {
    const m = MD;
    if (m.v.z > 1) m.v = { z: 1, x: 0, y: 0 };
    else {
      m.ac = !m.ac;
    }
    pintarMF();
  },
  mfCambia() {
    const s = setMF(),
      i = s.indexOf(MD.act);
    MD.act = s[(i + 1) % s.length];
    dibMF();
  },
  mfBorrar() {
    if (MD.res) return;
    setMF().length = 0;
    MD.act = null;
    pintarMF();
  },
  mfSig() {
    const m = MD;
    if (setMF().length < needMF()) return;
    if (m.fase === 'ref') {
      if (m.ref === 'regla') {
        const v = +$('#mfL').value;
        if (!(v > 0)) return aviso('Escriba la distancia en mm.');
        m.lon = v;
      } else {
        const x = revTarjeta(m.pts);
        if (x) return aviso(x);
      }
      m.fase = 'med';
    } else {
      m.que = $('#mfQ').value;
      if (!m.r) m.r = 1;
      else {
        const r = medirSeg(m.ref, m.pts, m.lon, m.rep, m.im.naturalWidth, m.f.niv);
        if (!Number.isFinite(r.v)) return aviso('No se pudo calcular. Revise la referencia.');
        m.res = r;
      }
    }
    m.act = null;
    pintarMF();
  },
  mfOtra() {
    Object.assign(MD, { rep: [[], []], r: 0, res: null, act: null });
    pintarMF();
  },
  mfGuardar() {
    const m = MD,
      r = m.res,
      c = x => +x.toFixed(2);
    m.med.push({
      que: m.que,
      v: c(r.v),
      dif: c(r.dif),
      inc: c(r.inc),
      dud: r.dud,
      ref: m.ref,
      ...(m.ref === 'regla' ? { lon: m.lon } : {}),
      pts: m.pts.map(p => p.map(x => Math.round(x * 10) / 10)),
      seg: m.rep.map(s => s.map(p => p.map(x => Math.round(x * 10) / 10))),
    });
    m.camb = true;
    A.mfOtra();
  },
  mfQuitar(b) {
    MD.med.splice(b.dataset.i, 1);
    MD.camb = true;
    pintarMF();
  },
  async mfFin() {
    const m = MD,
      f = m.f;
    if (!m.camb) return cerrarMD();
    f.med = m.med;
    f.vista = await vistaMF(m);
    if (!f.med.length) {
      delete f.med;
      delete f.vista;
    }
    cerrarMD();
    const mx = q =>
      Math.max(
        0,
        ...cur.fotos
          .flatMap(x => x.med || [])
          .filter(x => x.que === q)
          .map(x => x.v),
      );
    if (esPt(cur) && cur.t === 'G') {
      const a = mx('Abertura'),
        s = mx('Desnivel');
      if (a) await llevar(cur, 'abertura_mm', a, 'la abertura máxima');
      if (s) await llevar(cur, 'salto_mm', s, 'el desnivel');
    }
    if (esS(cur)) {
      const e = cur.estratos.find(e => e.id === f.est);
      if (e) {
        const d = Math.max(
          0,
          ...cur.fotos
            .filter(x => x.est === e.id)
            .flatMap(x => x.med || [])
            .filter(x => x.que === 'Tamaño máximo (Dmax)')
            .map(x => x.v),
        );
        if (d) await llevar(e, 'dmax', d, 'el Dmax');
      }
    }
    await guardar(true);
    editor();
  },
  async medirPX(b) {
    const h = cur,
      [m, D] = BPX[h.t][b.dataset.i];
    if (!window.isSecureContext || !('DeviceOrientationEvent' in window) || !navigator.mediaDevices?.getUserMedia)
      return aviso(
        'El navegador no da acceso a la cámara o a los sensores aquí. Abra la app desde su dirección https.',
      );
    const r = await dialogo(
      `<h2>${PXT[m]}</h2><p>${m === 'altura' ? 'Mide la altura desde dos puntos en línea con el talud. Usa la inclinación, no la brújula.' : 'Mide desde dos puntos hasta un objetivo que se vea desde ambos. Usa el giro del celular, no la brújula. El resultado es la distancia desde el punto 1.'}</p>${D.length > 1 ? `<label class="fld"><span>Qué mide</span><select id="pxK">${D.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>` : ''}<label class="fld"><span>Base: distancia entre los dos puntos, con cinta (m)</span><input id="pxB" type="number" inputmode="decimal" step="any"></label>${m === 'altura' ? '<label class="fld"><span>Altura del celular en el punto 1 sobre el pie del talud (m)</span><input id="pxH" type="number" inputmode="decimal" step="any" value="1.5"></label><label class="chk"><input type="checkbox" id="pxN"> El terreno entre los dos puntos está a nivel</label>' : ''}<p class="nota">${m === 'altura' ? 'Para un talud de unos 10 m: ponga el punto 1 a 6 o 10 m de la corona, en horizontal, y una base de 10 a 15 m. Así el error queda cerca de ± 1 m.' : 'Entre más larga la base, mejor: al menos la mitad de la distancia al objetivo.'} Escoja puntos seguros y no camine mirando la pantalla.</p>`,
      [
        ['Cancelar', null],
        [
          'Empezar',
          () => {
            const B = +$('#pxB').value,
              hc = m === 'altura' ? $('#pxH').value : '0';
            return B > 0 && hc !== ''
              ? { B, hc: +hc, niv: !!$('#pxN')?.checked, k: $('#pxK')?.value || D[0][0] }
              : (aviso('Escriba la base y la altura del celular.'), undefined);
          },
        ],
      ],
    );
    if (!r) return;
    try {
      if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted')
        throw 0;
    } catch {
      return aviso('No se dio permiso para usar los sensores.');
    }
    let st;
    try {
      st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    } catch {
      return aviso('No se pudo abrir la cámara. Revise el permiso.');
    }
    const o = { tipo: 'px', m, ...r, L: [], st, sen: senPX };
    o.P = pasosPX(o);
    abrirMD(o);
    $('#lc').innerHTML =
      `<div class="px"><video id="pxC" autoplay playsinline muted></video><i class="cz"></i><div class="pxs"><p id="pxP"></p><p class="mu" id="pxV">Esperando el sensor…</p><div class="row"><button class="btn" data-a="pxFin">Cancelar</button><button class="btn" id="pxA" data-a="pxAtras" hidden>Repetir anterior</button><button class="btn pri" id="pxB1" data-a="pxLeer">Leer</button></div></div></div>`;
    $('#pxC').srcObject = st;
    EVO.forEach(n => window.addEventListener(n, senPX));
    pintarPX();
    setTimeout(() => {
      if (MD === o && !o.ult) {
        const q = $('#pxV');
        if (q) q.textContent = 'Este celular no entrega los datos del sensor.';
      }
    }, 3000);
  },
  pxFin() {
    cerrarMD();
  },
  pxAtras() {
    if (MD.S || MD.esp) return;
    MD.L.pop();
    pintarPX();
  },
  async pxLeer() {
    const o = MD;
    if (!o || o.S || o.esp) return;
    if (!o.ult) return aviso('El celular todavía no entrega datos.');
    o.esp = true;
    const b = $('#pxB1');
    b.disabled = true;
    $('#pxV').textContent = 'Sostenga la cruz en el punto…';
    await espera(1000);
    if (MD !== o) return;
    o.S = [];
    await espera(2000);
    if (MD !== o) return;
    const S = o.S;
    o.S = null;
    o.esp = false;
    b.disabled = false;
    if (S.length < 6) return aviso('Llegaron muy pocos datos. Repita.');
    const c = uni([0, 1, 2].map(i => S.reduce((s, v) => s + v[i], 0))),
      mv = Math.sqrt(
        S.reduce((s, v) => s + (Math.acos(Math.min(1, v[0] * c[0] + v[1] * c[1] + v[2] * c[2])) / RD) ** 2, 0) /
          S.length,
      );
    if (mv > TOLO.quieto) return aviso('Se movió mucho. Apoye los codos y repita.');
    o.L.push({ k: o.P[o.L.length].k, v: +(o.m === 'altura' ? Math.asin(c[2]) / RD : azDe(c)).toFixed(2) });
    try {
      navigator.vibrate?.(120);
    } catch {}
    if (o.L.length < o.P.length) return pintarPX();
    const x = calcPX(o),
      h = cur;
    cerrarMD();
    if (x.mal) {
      await dialogo(`<h2>No se pudo calcular</h2><p>${x.mal}</p>`);
      return;
    }
    const dud = x.inc > 0.2 * x.v,
      et = TP[h.t].c.find(c => c[0] === o.k)[1].replace(' (m)', '');
    if (
      !(await dialogo(
        `<h2>${et}: ${nz(x.v, 1)} m</h2><p class="nota ${dud ? 'mal' : 'bien'}">Error probable: ± ${nz(x.inc, 1)} m.${dud ? ' Es mucho. Use una base más larga o mida con cinta. Si la usa así, quedará como dudosa.' : ''}</p>${x.D ? `<p class="mu">Distancia horizontal a la corona desde el punto 1: ${nz(x.D, 1)} m.</p>` : ''}`,
        [
          ['Descartar', null],
          ['Usar', 1],
        ],
      ))
    )
      return;
    h[o.k] = String(+x.v.toFixed(1));
    h.par = {
      ...h.par,
      [o.k]: {
        m: o.m,
        v: +x.v.toFixed(2),
        inc: +x.inc.toFixed(2),
        B: o.B,
        hc: o.hc,
        niv: o.niv,
        dud,
        L: o.L,
        fecha: hoy(),
      },
    };
    await guardar(true);
    editor();
  },
});
const numF = x => (Number.isFinite(+x) ? +x : 0),
  ptF = p => (Array.isArray(p) ? p : []).filter(Array.isArray).map(q => [numF(q[0]), numF(q[1])]);
const limpiarMed = L =>
  (Array.isArray(L) ? L : []).map(m => ({
    que: TQ.includes(m.que) ? m.que : 'Otra',
    v: numF(m.v),
    dif: numF(m.dif),
    inc: numF(m.inc),
    dud: !!m.dud,
    ref: m.ref === 'regla' ? 'regla' : 'tarjeta',
    ...(m.ref === 'regla' ? { lon: numF(m.lon) } : {}),
    pts: ptF(m.pts),
    seg: (Array.isArray(m.seg) ? m.seg : []).map(ptF),
  }));
const limpiarPar = (o, t) =>
  Object.fromEntries(
    Object.entries(o || {})
      .filter(([k]) => TP[t].c.some(c => c[0] === k))
      .map(([k, p]) => [
        k,
        {
          m: p.m === 'dist' ? 'dist' : 'altura',
          v: numF(p.v),
          inc: numF(p.inc),
          B: numF(p.B),
          hc: numF(p.hc),
          niv: !!p.niv,
          dud: !!p.dud,
          L: (Array.isArray(p.L) ? p.L : []).map(l => ({ k: limpId(l.k), v: numF(l.v) })),
          fecha: String(p.fecha || '').slice(0, 10),
        },
      ]),
  );
const medJSON = f =>
  (f.med || []).map(m => ({
    que: m.que,
    valor_mm: m.v,
    error_mm: m.inc,
    diferencia_mm: m.dif,
    calidad: m.dud ? 'dudosa' : 'aceptable',
    referencia: m.ref === 'tarjeta' ? 'tarjeta ID-1 (85,60 x 53,98 mm)' : `regla, ${m.lon} mm`,
  }));
const parJSON = h =>
  Object.entries(h.par || {}).map(([k, p]) => ({
    campo: k,
    metodo: 'paralaje ' + (p.m === 'altura' ? 'vertical' : 'horizontal'),
    valor_m: p.v,
    error_m: p.inc,
    base_m: p.B,
    ...(p.m === 'altura' ? { altura_celular_m: p.hc } : {}),
    calidad: p.dud ? 'dudosa' : 'aceptable',
    lecturas: p.L,
    fecha: p.fecha,
  }));
