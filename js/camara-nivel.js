/* ==== Cámara con nivel: fotos paralelas al suelo, a una pared o a una cara inclinada ==== */
const NV = {
  suelo: { t: 'Suelo', a: 'Celular acostado, mirando hacia abajo.' },
  pared: {
    t: 'Pared vertical',
    a: 'Celular de pie, de frente a la pared. El nivel no detecta si queda girado hacia un lado: párese bien de frente.',
  },
  cara: {
    t: 'Cara inclinada',
    a: 'Primero apoye la espalda del celular en la cara y toque «Copiar inclinación». Después aléjelo sin girarlo y busque el centro.',
  },
};
const NVOK = 2; // grados
/* desviación en grados: x derecha y arriba en la pantalla; e = ángulo entre la cámara y la dirección buscada */
function desvio(modo, E, z0, giro = 0) {
  const { y, z } = E,
    x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]],
    pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    lim = v => Math.max(-1, Math.min(1, v)),
    c = Math.cos(giro * RD),
    s = Math.sin(giro * RD),
    pan = (a, b) => [a * c - b * s, a * s + b * c];
  if (modo === 'pared') {
    const [ux, uy] = pan(x[2], y[2]),
      p = Math.asin(lim(z[2])) / RD;
    return { e: Math.abs(p), dx: 0, dy: p, rol: Math.atan2(ux, uy) / RD };
  }
  const t = modo === 'suelo' ? [0, 0, 1] : z0,
    e = Math.acos(lim(pt(z, t))) / RD,
    [a, b] = pan(pt(x, t), pt(y, t)),
    n = Math.hypot(a, b) || 1;
  return { e, dx: (a / n) * e, dy: (b / n) * e };
}
const btnNivel = (t, x = '') => `<button class="btn" data-a="camN" data-t="${t}" ${x}>Foto con nivel</button>`;
const senNV = e => {
  const o = MD;
  if (!o || e.beta === null) return;
  const abs = e.type === 'deviceorientationabsolute';
  if (abs && o.rel) return;
  if (!abs) o.rel = true;
  o.ult = Date.now();
  o.E = ejes(e.alpha || 0, e.beta, e.gamma || 0);
  if (o.S) o.S.push(o.E.z);
  if (o.modo === 'cara' && !o.z0) return;
  const d = (o.d = desvio(o.modo, o.E, o.z0, screen.orientation?.angle || 0));
  if (d.e <= NVOK) o.bien ??= Date.now();
  else o.bien = null;
  if (o.arm && o.bien && Date.now() - o.bien > 400) {
    A.nvYa();
    return;
  }
  if (Date.now() - (o.pt || 0) > 40) {
    o.pt = Date.now();
    pintaBurbuja();
  }
};
function pintaBurbuja() {
  const o = MD,
    b = $('#nvB');
  if (!b || !o?.d) return;
  const d = o.d,
    k = Math.min(1, 20 / Math.max(d.e, 0.01)),
    R = 5.5;
  b.style.transform = `translate(calc(-50% + ${(d.dx * k * R).toFixed(1)}px),calc(-50% + ${(-d.dy * k * R).toFixed(1)}px))`;
  const ok = d.e <= NVOK;
  $('#nvA').className = 'nvA' + (ok ? ' ok' : '');
  const h = $('#nvH');
  h.hidden = d.rol === undefined;
  if (d.rol !== undefined) h.style.transform = `translate(-50%,-50%) rotate(${(-d.rol).toFixed(1)}deg)`;
  $('#nvV').textContent = `${ok ? 'Paralela' : 'Inclinada'} ${nz(d.e, 1)}°`;
}
function pintarNV() {
  const o = MD,
    c = o.modo === 'cara' && !o.z0;
  $('#nvM').innerHTML = Object.entries(NV)
    .map(([k, v]) => `<button class="btn ${k === o.modo ? 'pri' : ''}" data-a="nvModo" data-m="${k}">${v.t}</button>`)
    .join('');
  $('#nvP').textContent = NV[o.modo].a;
  $('#nvA').hidden = c;
  $('#nvH').hidden = true;
  $('#nvV').textContent = o.ult ? '' : 'Esperando el sensor…';
  const b = $('#nvT');
  b.textContent = c ? 'Copiar inclinación' : o.arm ? 'Tomar así' : 'Tomar';
  $('#nvR').hidden = !(o.modo === 'cara' && o.z0);
}
Object.assign(A, {
  async camN(b) {
    if (!window.isSecureContext || !('DeviceOrientationEvent' in window) || !navigator.mediaDevices?.getUserMedia)
      return aviso(
        'El navegador no da acceso a la cámara o a los sensores aquí. Abra la app desde su dirección https.',
      );
    try {
      if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted')
        throw 0;
    } catch {
      return aviso('No se dio permiso para usar los sensores.');
    }
    let st;
    try {
      st = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } },
        audio: false,
      });
    } catch {
      return aviso('No se pudo abrir la cámara. Revise el permiso.');
    }
    const luz = !!st.getVideoTracks()[0].getCapabilities?.().torch,
      o = {
        tipo: 'nivel',
        st,
        sen: senNV,
        modo: esPt(cur) && cur.t === 'C' ? 'pared' : 'suelo',
        f: {
          tipo: b.dataset.t,
          est: esPt(cur) ? cur.id : b.dataset.e || '',
          ...(b.dataset.m ? { m: b.dataset.m } : {}),
        },
      };
    abrirMD(o);
    $('#lc').innerHTML =
      `<div class="px"><video id="pxC" autoplay playsinline muted></video><i class="nvH" id="nvH" hidden></i><div class="nvA" id="nvA"><i class="nvB" id="nvB"></i></div><div class="pxs"><div class="row" id="nvM"></div><p id="nvP"></p><p class="nvV" id="nvV" aria-live="off"></p><div class="row"><button class="btn" data-a="pxFin">Cancelar</button>${luz ? '<button class="btn" data-a="nvLuz">Luz</button>' : ''}<button class="btn" id="nvR" data-a="nvOtra" hidden>Copiar otra vez</button><button class="btn pri" id="nvT" data-a="nvTomar">Tomar</button></div></div></div>`;
    $('#pxC').srcObject = st;
    EVO.forEach(n => window.addEventListener(n, senNV));
    pintarNV();
    setTimeout(() => {
      if (MD === o && !o.ult) $('#nvV').textContent = 'Este celular no entrega el nivel. Puede tomar la foto sin él.';
    }, 3000);
  },
  nvModo(b) {
    Object.assign(MD, { modo: b.dataset.m, arm: false, bien: null, d: null });
    pintarNV();
  },
  nvOtra() {
    Object.assign(MD, { z0: null, arm: false, d: null });
    pintarNV();
  },
  async nvLuz() {
    const o = MD;
    o.luz = !o.luz;
    try {
      await o.st.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: o.luz }] });
    } catch {
      aviso('No se pudo encender la luz.');
    }
  },
  /* tras tocar «Tomar», dispara sola cuando queda paralela; un segundo toque la toma como esté */
  async nvTomar() {
    const o = MD;
    if (o.modo === 'cara' && !o.z0) {
      if (!o.ult || o.S) return;
      $('#nvV').textContent = 'Quieto…';
      await espera(700);
      if (MD !== o) return;
      o.S = [];
      await espera(1200);
      if (MD !== o) return;
      const S = o.S;
      o.S = null;
      if (S.length < 5) return aviso('Llegaron muy pocos datos. Repita.');
      o.z0 = uni([0, 1, 2].map(i => S.reduce((s, v) => s + v[i], 0)));
      try {
        navigator.vibrate?.(120);
      } catch {}
      pintarNV();
      return;
    }
    if (o.arm || !o.ult) return A.nvYa();
    o.arm = true;
    o.bien = null;
    pintarNV();
  },
  async nvYa() {
    const o = MD,
      v = $('#pxC');
    if (!o || o.hecha) return;
    if (!v?.videoWidth) return aviso('La cámara todavía no está lista.');
    o.hecha = true;
    const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight)),
      c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    const n = new Date(),
      z = x => String(x).padStart(2, '0');
    try {
      navigator.vibrate?.(120);
    } catch {}
    cur.fotos.push({
      id: uid(),
      data: c.toDataURL('image/jpeg', 0.88),
      ...o.f,
      cap: '',
      fecha: `${z(n.getDate())}/${z(n.getMonth() + 1)}/${n.getFullYear()} ${z(n.getHours())}:${z(n.getMinutes())}`,
      ...(o.d ? { niv: { modo: o.modo, e: +o.d.e.toFixed(1) } } : {}),
    });
    cerrarMD();
    await guardar(true);
    editor();
  },
});
const nivT = f =>
  f.niv ? `${f.niv.e <= NVOK ? 'Paralela' : 'Inclinada'} ${nz(f.niv.e, 1)}° (${NV[f.niv.modo].t.toLowerCase()})` : '';
const limpiarNiv = n => (n && NV[n.modo] ? { modo: n.modo, e: numF(n.e) } : undefined);
