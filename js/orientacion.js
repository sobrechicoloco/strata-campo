/* ---- orientación con los sensores del celular ---- */
const RD = Math.PI / 180,
  mod = (x, n) => ((x % n) + n) % n,
  dAng = (a, b, p = 360) => {
    const d = mod(a - b, p);
    return Math.min(d, p - d);
  };
const uni = v => {
    const n = Math.hypot(...v) || 1;
    return v.map(x => x / n);
  },
  azDe = v => mod(Math.atan2(v[0], v[1]) / RD, 360);
/* ejes del celular en el terreno (este, norte, arriba): y = borde superior, z = sale de la pantalla */
function ejes(a, b, g) {
  a *= RD;
  b *= RD;
  g *= RD;
  const A = Math.sin(a),
    a1 = Math.cos(a),
    B = Math.sin(b),
    b1 = Math.cos(b),
    G = Math.sin(g),
    g1 = Math.cos(g);
  return { y: [-b1 * A, a1 * b1, B], z: [a1 * G + A * B * g1, A * G - a1 * B * g1, b1 * g1] };
}
const MODO = {
  rumbo: {
    t: 'Rumbo de la grieta',
    az: 'rumbo_az',
    eje: 'y',
    per: 180,
    p: [
      'Ponga el celular acostado, con el borde largo sobre la línea de la grieta.',
      'Toque «Leer» y suéltelo 4 segundos.',
      'Para cada lectura, muévase un paso a lo largo de la grieta.',
    ],
  },
  flecha: {
    t: 'Hacia dónde se mueve',
    az: 'hacia_az',
    eje: 'y',
    per: 360,
    p: [
      'Ponga el celular acostado y apunte el borde de arriba hacia donde baja el material.',
      'Toque «Leer» y no lo mueva 4 segundos.',
      'Para cada lectura, muévase un paso y vuelva a apuntar.',
    ],
  },
  plano: {
    t: 'Inclinación y dirección de la cara',
    az: 'hacia_az',
    inc: 1,
    eje: 'z',
    per: 360,
    p: [
      'Apoye la espalda del celular en la cara, con la pantalla hacia afuera. Si es irregular, ponga antes una tabla o libreta rígida.',
      'Toque «Leer» y no lo mueva 4 segundos.',
      'Para cada lectura, cambie un poco de sitio.',
    ],
  },
  visual: {
    t: 'Inclinación mirando de lado',
    inc: 1,
    eje: 'y',
    p: [
      'Párese de lado al talud, a distancia segura.',
      'Ponga el celular de canto y alinee su borde largo con la pendiente.',
      'Toque «Leer» y sosténgalo quieto 4 segundos.',
    ],
  },
};
const BOT = { G: ['rumbo'], P: ['flecha'], T: ['plano', 'visual'], C: ['plano', 'visual'] },
  NB = {
    rumbo: 'Medir rumbo con el celular',
    flecha: 'Medir dirección con el celular',
    plano: 'Apoyar en la cara',
    visual: 'Mirar de lado',
  };
const campoInc = h => (h.t === 'T' ? 'pendiente_grados' : h.t === 'C' ? 'inclinacion_grados' : ''),
  campoAz = h => (h.t === 'G' ? 'rumbo_az' : 'hacia_az');
const TOLO = { az: 5, inc: 2, quieto: 1.5 },
  ruta = az => RB[Math.round(mod(az, 360) / 45) % 8];
/* para la declinación basta un punto cercano: sirve otro hito del proyecto */
const sitioO = h => {
  const o = [h, ...HS].find(x => x.lat && x.lon);
  return o ? { lat: +o.lat, lon: +o.lon } : null;
};
const declH = h => {
  const s = sitioO(h);
  return s ? declina(s.lat, s.lon) : null;
};
const sg = x => (x < 0 ? '-' : '+') + nz(Math.abs(x), 1);
let OR0 = null;
const verO = v => {
  const M = MODO[OR0.m],
    e = v[M.eje],
    o = {};
  if (M.az) o.azm = azDe(e);
  if (M.inc)
    o.inc =
      M.eje === 'z'
        ? Math.acos(Math.max(-1, Math.min(1, e[2]))) / RD
        : Math.abs(Math.asin(Math.max(-1, Math.min(1, e[2]))) / RD);
  if (M.eje === 'y' && M.az) o.alza = Math.abs(Math.asin(e[2]) / RD);
  return o;
};
const txO = o =>
  [
    o.azm !== undefined && !(o.inc < 5) ? `azimut ${Math.round(mod(o.azm + (OR0.D || 0), 360)) % 360}°` : '',
    o.inc !== undefined ? `inclinación ${nz(o.inc, 1)}°` : '',
  ]
    .filter(Boolean)
    .join(', ');
function combinar(m, L, D) {
  const M = MODO[m],
    r = {};
  const dif = (k, p) => {
    let d = 0;
    L.forEach((a, i) =>
      L.slice(i + 1).forEach(b => {
        d = Math.max(d, p ? dAng(a[k], b[k], p) : Math.abs(a[k] - b[k]));
      }),
    );
    return d;
  };
  if (M.inc) {
    r.inc = { v: L.reduce((s, l) => s + l.inc, 0) / L.length, dif: dif('inc') };
  }
  if (M.az && !(r.inc && r.inc.v < 5)) {
    const f = 360 / M.per,
      x = L.reduce((s, l) => s + Math.sin(l.azm * f * RD), 0),
      y = L.reduce((s, l) => s + Math.cos(l.azm * f * RD), 0);
    let a = mod(Math.atan2(x, y) / RD, 360) / f;
    if (M.per === 180 && dAng(a, L[0].azm) > 90) a += 180;
    r.az = { mag: a, v: mod(a + D, 360), dif: dif('azm', M.per) };
  }
  return r;
}
function pintarO() {
  const e = $('#oriL');
  if (!e || !OR0) return;
  const n = OR0.L.length,
    M = MODO[OR0.m];
  let h = OR0.L.map((l, i) => `<li>Lectura ${i + 1}: ${txO(l)}</li>`).join('');
  h = h ? `<ul>${h}</ul>` : '';
  if (n >= 3) {
    const r = combinar(OR0.m, OR0.L, OR0.D || 0),
      mal = r.az?.dif > TOLO.az || r.inc?.dif > TOLO.inc;
    h += `<p class="nota ${mal ? 'mal' : 'bien'}"><b>${[r.az && `Azimut ${Math.round(r.az.v) % 360}°`, r.inc && `inclinación ${Math.round(r.inc.v)}°`].filter(Boolean).join(', ')}.</b> Diferencia entre lecturas: ${[r.az && nz(r.az.dif, 1) + '° en azimut', r.inc && nz(r.inc.dif, 1) + '° en inclinación'].filter(Boolean).join(' y ')}.${mal ? ` Es mucha. ${r.az?.dif > TOLO.az ? 'Aléjese de carros, rejas, varillas y postes' : 'Apoye o alinee mejor el celular'}, y repita. Si la usa así, quedará como dudosa.` : ''}${r.inc && !r.az && M.az ? ' Está casi plano: no se guarda dirección.' : ''}</p><button class="btn" data-a="oriOtra">Empezar de nuevo</button>`;
  } else h += `<p class="mu">Faltan ${3 - n} de 3 lecturas.</p>`;
  e.innerHTML = h;
  const b = $('#oriB');
  b.hidden = n >= 3;
}
function llegaO(e) {
  if (!OR0 || (e.alpha === null && e.beta === null)) return;
  const abs = e.type === 'deviceorientationabsolute' || e.absolute === true;
  if (MODO[OR0.m].az && (!abs || e.alpha === null)) return;
  if (OR0.abs && !abs) return;
  if (abs) OR0.abs = true;
  const v = ejes(e.alpha || 0, e.beta || 0, e.gamma || 0);
  OR0.ult = Date.now();
  if (OR0.S) OR0.S.push(v[MODO[OR0.m].eje]);
  const q = $('#oriV');
  if (q && !OR0.S && Date.now() - (OR0.pint || 0) > 120) {
    OR0.pint = Date.now();
    const t = txO(verO(v));
    q.textContent = t ? t[0].toUpperCase() + t.slice(1) : '';
  }
}
const EVO = ['deviceorientationabsolute', 'deviceorientation'];
function cerrarO() {
  EVO.forEach(n => window.removeEventListener(n, llegaO));
  if (OR0) clearTimeout(OR0.w);
  OR0 = null;
}
/* un segundo para que se quiete después de tocar, tres para promediar */
async function leerO() {
  const o = OR0;
  if (!o || o.S || o.espera) return;
  if (!o.ult) return aviso('El celular todavía no entrega datos.');
  const b = $('#oriB'),
    q = $('#oriV'),
    esp = ms => new Promise(r => setTimeout(r, ms));
  b.disabled = true;
  o.espera = true;
  q.textContent = 'Quieto…';
  await esp(1000);
  if (OR0 !== o) return;
  o.S = [];
  await esp(3000);
  if (OR0 !== o) return;
  const S = o.S;
  o.S = null;
  o.espera = false;
  b.disabled = false;
  if (S.length < 8) {
    aviso('Llegaron muy pocos datos. Repita.');
    return;
  }
  const m = uni([0, 1, 2].map(i => S.reduce((s, v) => s + v[i], 0))),
    mv = Math.sqrt(
      S.reduce((s, v) => s + (Math.acos(Math.min(1, v[0] * m[0] + v[1] * m[1] + v[2] * m[2])) / RD) ** 2, 0) / S.length,
    );
  if (mv > TOLO.quieto) {
    aviso('El celular se movió. Repita la lectura.');
    return;
  }
  const r = verO({ [MODO[o.m].eje]: m });
  if (r.alza > 35) {
    aviso('Póngalo más acostado para leer el rumbo.');
    return;
  }
  try {
    navigator.vibrate?.(120);
  } catch {}
  o.L.push({
    ...(r.azm !== undefined ? { azm: +r.azm.toFixed(2) } : {}),
    ...(r.inc !== undefined ? { inc: +r.inc.toFixed(2) } : {}),
    mov: +mv.toFixed(2),
  });
  pintarO();
}
function textoO(h) {
  const o = h.ori || {},
    t = [],
    D = declH(h),
    una = (x, n) =>
      x.manual
        ? ''
        : `${n} con el celular, ${x.n} lecturas, diferencia ${nz(x.dif, 1)}°${x.D !== undefined ? `, declinación ${sg(x.D)}° aplicada` : ''}${x.dudosa ? '. Dudosa' : ''}.`;
  if (o.az && !vacio(h[campoAz(h)])) t.push(una(o.az, h.t === 'G' ? 'Rumbo' : 'Azimut'));
  if (o.inc && !vacio(h[campoInc(h)])) t.push(una(o.inc, 'Inclinación'));
  if ((!o.az || o.az.manual) && !vacio(h[campoAz(h)]) && D !== null)
    t.push(
      `Azimut escrito a mano. Si lo leyó con brújula sin corregir, súmele ${sg(D)}° para llevarlo al norte geográfico.`,
    );
  return t.filter(Boolean).join(' ');
}
const oriPDF = h => {
  const o = h.ori || {},
    f = (x, n) =>
      x && !x.manual
        ? `${n} con sensores del celular (${x.n} lecturas, diferencia ${nz(x.dif, 1)}°${x.D !== undefined ? `, declinación ${sg(x.D)}°, WMM2025` : ''}${x.dudosa ? ', dudosa' : ''})`
        : '';
  return [f(o.az, 'azimut'), f(o.inc, 'inclinación')].filter(Boolean).join('; ');
};
const oriJSON = h => {
  const o = h.ori || {},
    f = x =>
      !x
        ? null
        : x.manual
          ? { fuente: 'manual' }
          : {
              fuente: 'sensores del celular',
              modo: x.modo,
              valor: x.v,
              ...(x.D !== undefined ? { azimut_magnetico: x.mag, declinacion: x.D, modelo: 'WMM2025' } : {}),
              diferencia_max: x.dif,
              calidad: x.dudosa ? 'dudosa' : 'aceptable',
              lecturas: x.L,
              fecha: x.fecha,
            };
  return BOT[h.t] ? { norte: 'geográfico', azimut: f(o.az), inclinacion: f(o.inc) } : null;
};
const bloqueO = h =>
  BOT[h.t]
    ? `<div class="ori"><span class="mu">${h.t === 'T' || h.t === 'C' ? 'Inclinación y dirección con el celular:' : ''}</span><div class="row">${BOT[h.t].map(m => `<button class="btn" data-a="medirO" data-m="${m}">${NB[m]}</button>`).join('')}</div><p class="mu" id="oriT">${H(textoO(h))}</p></div>`
    : '';
function manualO(k) {
  if (!esPt(cur)) return;
  const c = k === campoAz(cur) ? 'az' : k === campoInc(cur) ? 'inc' : '';
  if (!c) return;
  cur.ori = { ...cur.ori, [c]: { manual: true } };
  if (k === 'hacia_az' && !vacio(cur.hacia_az)) {
    cur.hacia = ruta(+cur.hacia_az);
    const s = document.querySelector('[data-k="hacia"]');
    if (s) s.value = cur.hacia;
  }
  const q = $('#oriT');
  if (q) q.textContent = textoO(cur);
}
function limpiarO(o) {
  const n = x => (Number.isFinite(+x) ? +x : 0),
    f = x =>
      !x || typeof x !== 'object'
        ? undefined
        : x.manual
          ? { manual: true }
          : {
              modo: MODO[x.modo] ? x.modo : '',
              v: n(x.v),
              dif: n(x.dif),
              n: n(x.n),
              ...(x.D !== undefined ? { D: n(x.D), mag: n(x.mag) } : {}),
              dudosa: !!x.dudosa,
              L: (Array.isArray(x.L) ? x.L : []).map(l =>
                Object.fromEntries(['azm', 'inc', 'mov'].filter(k => l?.[k] !== undefined).map(k => [k, n(l[k])])),
              ),
              fecha: String(x.fecha || '').slice(0, 20),
            };
  const r = {};
  ['az', 'inc'].forEach(k => {
    const v = f(o?.[k]);
    if (v) r[k] = v;
  });
  return r;
}
Object.assign(A, {
  async medirO(b) {
    const m = b.dataset.m,
      M = MODO[m],
      h = cur,
      D = M.az ? declH(h) : null;
    if (!window.isSecureContext || !('DeviceOrientationEvent' in window))
      return aviso('El navegador no da acceso a los sensores aquí. Abra la app desde su dirección https.');
    if (M.az && D === null)
      return aviso('Tome primero la ubicación de este hito: se usa para corregir el norte magnético.');
    try {
      if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== 'granted')
        return aviso('No se dio permiso para usar los sensores.');
    } catch {
      return aviso('No se pudo pedir permiso para los sensores.');
    }
    cerrarO();
    OR0 = { m, D, L: [] };
    EVO.forEach(n => window.addEventListener(n, llegaO));
    OR0.w = setTimeout(() => {
      if (OR0 && !OR0.ult) {
        const q = $('#oriV');
        if (q)
          q.textContent = M.az
            ? 'Este celular o navegador no entrega la brújula. Mida a mano.'
            : 'Este celular o navegador no entrega la inclinación. Mida a mano.';
      }
    }, 3000);
    const pr = dialogo(
      `<h2>${M.t}</h2><ol class="pasos">${M.p.map(x => `<li>${x}</li>`).join('')}</ol>${M.az ? `<p class="mu">Antes, mueva el celular en forma de ocho y quítele fundas con imán. Aléjese de metales. Declinación aquí: ${sg(D)}°, ya se aplica.</p>` : ''}<p class="oriV" id="oriV" aria-live="polite">Esperando el sensor…</p><button class="btn pri" id="oriB" data-a="oriLeer">Leer</button><div id="oriL"></div>`,
      [
        ['Cancelar', null],
        ['Usar', () => (OR0?.L.length >= 3 ? OR0.L : (aviso('Haga las 3 lecturas.'), undefined))],
      ],
    );
    pintarO();
    const L = await pr;
    cerrarO();
    if (!L) return;
    const r = combinar(m, L, D || 0),
      bs = { modo: m, n: L.length, L, fecha: hoy() };
    h.ori = { ...h.ori };
    if (r.inc) {
      h[campoInc(h)] = String(Math.round(r.inc.v));
      h.ori.inc = { ...bs, v: +r.inc.v.toFixed(1), dif: +r.inc.dif.toFixed(1), dudosa: r.inc.dif > TOLO.inc };
    }
    if (r.az) {
      h[M.az] = String(Math.round(r.az.v) % 360);
      h.ori.az = {
        ...bs,
        v: +r.az.v.toFixed(1),
        mag: +r.az.mag.toFixed(1),
        D: +D.toFixed(2),
        dif: +r.az.dif.toFixed(1),
        dudosa: r.az.dif > TOLO.az,
      };
      if (M.az === 'hacia_az') h.hacia = ruta(r.az.v);
    } else if (M.az && h.t !== 'G') {
      h.hacia_az = '';
      h.hacia = '';
      delete h.ori.az;
    }
    await guardar(true);
    editor();
  },
  oriLeer: () => leerO(),
  oriOtra() {
    OR0.L = [];
    pintarO();
  },
});
