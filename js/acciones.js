/* ---- trazo ---- */
async function trazo(t, fondo) {
  let hay = false;
  const p = dialogo(
    `<h2>${t}</h2><canvas id="tz" width="900" height="${fondo ? 600 : 260}"></canvas><button class="btn" id="tzx">Limpiar</button>`,
    [
      ['Cancelar', null],
      ['Guardar', () => (hay ? $('#tz').toDataURL('image/png') : (aviso('El recuadro está vacío.'), undefined))],
    ],
  );
  const c = $('#tz'),
    x = c.getContext('2d');
  const lim = () => {
    x.clearRect(0, 0, c.width, c.height);
    hay = false;
  };
  x.lineWidth = 5;
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#111';
  $('#tzx').onclick = lim;
  const q = e => {
    const b = c.getBoundingClientRect();
    return [((e.clientX - b.left) * c.width) / b.width, ((e.clientY - b.top) * c.height) / b.height];
  };
  c.onpointerdown = e => {
    c.setPointerCapture(e.pointerId);
    x.beginPath();
    x.moveTo(...q(e));
    c.onpointermove = v => {
      x.lineTo(...q(v));
      x.stroke();
      hay = true;
    };
  };
  c.onpointerup = c.onpointercancel = () => (c.onpointermove = null);
  return p;
}
/* ---- exportar ---- */
const nom = (...s) =>
  s
    .filter(Boolean)
    .join('_')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w.-]+/g, '_');
function bajar(n, b) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = n;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const bj = (n, o) => bajar(n, new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }));
const liR = r =>
  `${r.f.length ? `<h3>Pendientes</h3><ul>${r.f.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}${r.a.length ? `<h3>Para revisar</h3><ul>${r.a.map(x => `<li>${H(x)}</li>`).join('')}</ul>` : ''}`;
async function ajustes() {
  const R = CFG.resp,
    f = (l, i, v, x = '') => `<label class="fld"><span>${l}</span><input id="${i}" value="${H(v)}" ${x}></label>`;
  const r = await dialogo(
    `<h2>Ajustes</h2><h3>Responsable (sondeos nuevos)</h3>${f('Nombre', 'aN', R.nombre)}${f('Profesión', 'aT', R.titulo)}${f('Matrícula profesional', 'aM', R.mp)}${f('Correo', 'aC', R.correo)}${f('Celular', 'aL', R.cel)}${f('Operador de campo', 'aO', CFG.operador)}
   <h3>Referencias de color</h3><div class="g2">${f('Reflectancia del fondo blanco (%)', 'aW', (CFG.Rw * 100).toFixed(0), 'type="number"')}${f('Reflectancia de la tarjeta gris (%)', 'aG', (CFG.Rg * 100).toFixed(0), 'type="number"')}</div><p class="mu">Si no conoce el valor del fondo, deje 90. ${CFG.k ? `Celular calibrado el ${H(CFG.kFecha)} (corrección ${nz(CFG.k, 3)}).` : 'Celular sin calibrar.'} Si cambia de celular, de fondo o de tarjeta, calibre otra vez.</p>`,
    [
      ['Cancelar', null],
      ['Guardar y calibrar', () => lee(1)],
      ['Guardar', () => lee(0)],
    ],
  );
  function lee(c) {
    const v = i => $('#' + i).value.trim(),
      w = +v('aW') / 100,
      g = +v('aG') / 100;
    if (!(w > 0.5 && w <= 1 && g > 0.05 && g < 0.5)) {
      aviso('Revise las reflectancias: blanco entre 50 y 100 %, gris entre 5 y 50 %.');
      return undefined;
    }
    return {
      c,
      resp: { nombre: v('aN'), titulo: v('aT'), mp: v('aM'), correo: v('aC'), cel: v('aL') },
      operador: v('aO'),
      Rw: w,
      Rg: g,
    };
  }
  if (!r) return;
  const cambio = r.Rw !== CFG.Rw || r.Rg !== CFG.Rg,
    { c, ...z } = r;
  CFG = { ...CFG, ...z, ...(cambio ? { k: null, kFecha: null } : {}) };
  await guardarCfg();
  if (c) abrirColor({ cal: true });
  else {
    if (cambio) aviso('Cambiaron las referencias: calibre el celular otra vez.');
    inicio();
  }
}
const A = {
  ajustes,
  addE() {
    const u = cur.estratos[cur.estratos.length - 1];
    if (u && u.a === '') {
      abiertos.add(u.id);
      editor();
      return aviso('Escriba primero hasta dónde llega el estrato anterior.');
    }
    const e = nuevoE();
    cur.estratos.forEach(x => abiertos.delete(x.id));
    abiertos.add(e.id);
    cur.estratos.push(e);
    guardar();
    editor();
  },
  addS(b) {
    cur.spt.push({ id: uid(), est: cur.estratos[b.dataset.i].id, prof: '', n1: '', n2: '', n3: '', rech: false });
    guardar();
    editor();
  },
  addM(b) {
    const e = cur.estratos[b.dataset.i];
    cur.mMax = Math.max(cur.mMax || 0, ...cur.muestras.map(m => +m.n.slice(2))) + 1;
    e.toma = 'Sí';
    cur.muestras.push({
      n: 'M-' + cur.mMax,
      est: e.id,
      de: '',
      a: '',
      tipo: '',
      ens: [],
      sobre: '',
      paraf: false,
      rot: false,
      ...nuevaToma(),
    });
    abiertos.add('m' + cur.mMax);
    guardar();
    editor();
  },
  async delE(b) {
    const q = cur.estratos[b.dataset.i],
      ms = cur.muestras.filter(m => m.est === q.id),
      ns = cur.spt.filter(s => s.est === q.id).length,
      nf = cur.fotos.filter(f => f.est === q.id).length;
    if (
      await dialogo(
        `<h2>¿Quitar el estrato ${+b.dataset.i + 1}?</h2><p>${ms.length || nf || ns ? `También se quitan ${[ms.length && 'sus muestras (' + ms.map(m => H(m.n)).join(', ') + ')', ns && `sus ${ns} SPT`, nf && `sus ${nf} fotos`].filter(Boolean).join(', ')}.` : 'No tiene ensayos, muestras ni fotos.'}</p>`,
        [
          ['Cancelar', null],
          ['Quitar', 1],
        ],
      )
    ) {
      const e = cur.estratos.splice(b.dataset.i, 1)[0];
      cur.muestras = cur.muestras.filter(m => m.est !== e.id);
      cur.spt = cur.spt.filter(s => s.est !== e.id);
      quedanFotos(f => f.est !== e.id);
      autoProf(cur);
      guardar();
      editor();
    }
  },
  async delS(b) {
    const s = cur.spt[b.dataset.i];
    if (
      s.prof !== '' &&
      !(await dialogo(
        `<h2>¿Quitar el SPT de ${nz(s.prof)} m?</h2><p>Si guardó la muestra de la cuchara, esa muestra se conserva.</p>`,
        [
          ['Cancelar', null],
          ['Quitar', 1],
        ],
      ))
    )
      return;
    cur.spt.splice(cur.spt.indexOf(s), 1);
    guardar();
    editor();
  },
  cuchara(b) {
    const s = cur.spt[b.dataset.i];
    if (s.prof === '') return aviso('Escriba primero dónde empieza el ensayo.');
    const j = cur.estratos.findIndex(e => e.id === s.est);
    A.addM({ dataset: { i: j } });
    Object.assign(cur.muestras[cur.muestras.length - 1], {
      spt: s.id,
      tipo: 'Cuchara partida',
      de: s.prof,
      a: finS(s) === null ? '' : String(+finS(s).toFixed(2)),
    });
    guardar();
    editor();
  },
  async delM(b) {
    if (
      await dialogo(
        `<h2>¿Quitar ${H(cur.muestras[b.dataset.i].n)}?</h2><p>También se quitan sus fotos. Las demás muestras conservan su número y su rótulo.</p>`,
        [
          ['Cancelar', null],
          ['Quitar', 1],
        ],
      )
    ) {
      const m = cur.muestras.splice(b.dataset.i, 1)[0],
        e = cur.estratos.find(e => e.id === m.est);
      if (e && !cur.muestras.some(x => x.est === e.id)) e.toma = '';
      quedanFotos(f => f.m !== m.n);
      guardar();
      editor();
    }
  },
  async delF(b) {
    const f = cur.fotos[b.dataset.i];
    if (
      f.tipo === 'color' &&
      !(await dialogo(
        '<h2>¿Quitar esta foto?</h2><p>Es el soporte de una lectura de color. Sin ella no se podrá volver a comprobar.</p>',
        [
          ['Cancelar', null],
          ['Quitar', 1],
        ],
      ))
    )
      return;
    quedanFotos(x => x !== f);
    guardar();
    editor();
  },
  foto(b) {
    abrirColor({ i: +b.dataset.i, k: b.dataset.k });
  },
  async carta(b) {
    const f = await carta();
    if (!f) return;
    const e = cur.estratos[b.dataset.i],
      k = b.dataset.k;
    quedanFotos(x => !(x.tipo === 'color' && x.est === e.id && x.k === k));
    const { lab, ...r } = f;
    e[k] = { ...r, lectura: null };
    guardar();
    editor();
  },
  sincolor(b) {
    const e = cur.estratos[b.dataset.i],
      k = b.dataset.k;
    e[k] = null;
    quedanFotos(x => !(x.tipo === 'color' && x.est === e.id && x.k === k));
    guardar();
    editor();
  },
  lcX() {
    const c = LC.cal;
    cerrarColor();
    if (c) inicio();
  },
  lcOtra() {
    LC.im = null;
    pintarLC();
  },
  lcRe() {
    LC.fotos = [];
    LC.im = null;
    pintarLC();
  },
  lcOk() {
    calcLC();
    const r = LC.res;
    if (!r.ok) return;
    if (LC.fotos.some(f => f.data === LC.data)) {
      aviso('Esa foto ya se usó. Tome otra.');
      return;
    }
    LC.fotos.push({
      id: uid(),
      data: LC.data,
      fecha: LC.ex.fecha,
      flash: LC.ex.flash,
      marcas: structuredClone(LC.m),
      lab: r.lab,
      k: r.k,
      curva: r.curva,
    });
    LC.im = null;
    pintarLC();
  },
  lcSi(b) {
    const f = LC.p[b.dataset.i];
    aplicar(f, lectura(f));
  },
  async lcCarta() {
    const f = await carta();
    if (f) aplicar(f, lectura(f));
  },
  async calOk() {
    CFG.k = LC.kk;
    CFG.kFecha = new Date().toLocaleDateString('es-CO');
    await guardarCfg();
    cerrarColor();
    aviso('Calibración guardada.');
    inicio();
  },
  async trazo(b) {
    const u = await trazo(b.dataset.t, b.dataset.k === 'croquis');
    if (u) {
      cur[b.dataset.k] = u;
      guardar();
      editor();
    }
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) A[b.dataset.a](b);
});
const verCalc = () => {
  const e = $('#calc'),
    x = calcP(cur);
  if (e) {
    e.textContent = x;
    e.hidden = !x;
  }
};
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'lrs') {
    LC.m.rs = +t.value;
    dibLC();
    return;
  }
  if (t.dataset.k && cur && t.matches('input,textarea,select')) {
    const ant = get(cur, t.dataset.k);
    set(cur, t.dataset.k, t.value);
    if (esS(cur)) alEscribir(t.dataset.k, ant);
    if (/^(lat|lon)$/.test(t.dataset.k)) {
      cur.prec = '';
      cur.gps = { fuente: 'manual' };
      delete cur.nmea;
      $('#gps').textContent = 'Coordenadas: escritas a mano.';
    }
    if (esPt(cur)) {
      verCalc();
      manualO(t.dataset.k);
      if (cur.par?.[t.dataset.k]) {
        delete cur.par[t.dataset.k];
        $('#pxT').textContent = textoPX(cur);
      }
    }
    guardar();
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'lg') {
    LC.m.G = t.checked ? [0.5, 0.12] : null;
    pintarLC();
    return;
  }
  if (t.dataset.c) {
    const k = t.dataset.c;
    if (k.startsWith('rev.')) sellarRev(k.slice(4), t.value);
    if (t.type === 'checkbox') {
      const s = new Set(get(cur, k) || []);
      t.checked ? s.add(t.value) : s.delete(t.value);
      set(cur, k, [...s]);
      const qn = /^muestras\.(\d+)\.novedades$/.exec(k);
      if (qn) return cambioMuestra(+qn[1], 'novedades', t.value);
    } else {
      set(cur, k, t.value);
      if (k === 'naf') {
        if (t.value === 'No detectado') cur.nafIni = cur.nafIniH = cur.nafEst = cur.nafEstH = '';
        editor();
      }
      if (k === 'entorno') editor();
      const qm = /^muestras\.(\d+)\.(tipo|hincado)$/.exec(k);
      if (qm) return cambioMuestra(+qm[1], qm[2], t.value);
      const q = /^estratos\.(\d+)\.(moteo|toma|raro)$/.exec(k);
      if (q) {
        await cambioCapa(+q[1], q[2]);
        return;
      }
    }
    guardar();
    if (esS(cur)) pintarCapas();
    return;
  }
  if (t.dataset.b) {
    set(cur, t.dataset.b, t.checked);
    guardar();
    if (esS(cur)) pintarCapas();
    return;
  }
  if ('lc' in t.dataset && t.files[0]) {
    fotoLC(t.files[0]);
    return;
  }
  if (t.dataset.f && t.files[0]) {
    try {
      const f = t.files[0],
        ex = await exif(f);
      cur.fotos.push({
        id: uid(),
        data: await reducir(f, 1600, 0.82),
        tipo: t.dataset.f,
        est: esPt(cur) ? cur.id : t.dataset.e || '',
        ...(t.dataset.m ? { m: t.dataset.m } : {}),
        cap: '',
        fecha: ex.fecha,
      });
      guardar(true);
      editor();
    } catch (x) {
      aviso('No se pudo abrir la foto. Use JPG o PNG.');
    }
    return;
  }
  if (t.id === 'imp' && t.files[0]) importarRespaldo(t.files[0]);
});
$('#lc').addEventListener('pointerdown', moverLC);
window.addEventListener('pagehide', () => {
  if (cur) guardar(true);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && cur) guardar(true);
});
