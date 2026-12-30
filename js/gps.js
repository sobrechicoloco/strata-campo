/* Coordenadas. NMEA: filtro por HDOP, satélites y saltos. Celular: 60 s, sin los primeros 10, sin saltos y con mediana. */
const Geo = (() => {
  const FIL = {
    inicio: 10,
    hdop: 1,
    sat: 15,
    sigmas: 3,
    piso: 0.5,
    minimo: 30,
    error: 5,
    errorDudoso: 10,
    movimiento: 15,
  };
  const med = a => {
    const b = [...a].sort((x, y) => x - y),
      n = b.length;
    return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN;
  };
  const suma = l => {
    let c = 0;
    for (let i = 0; i < l.length; i++) c ^= l.charCodeAt(i);
    return c;
  };
  const gm = (v, h, s) => {
    const m = /^(\d+)(\d\d\.\d+)$/.exec(v);
    if (!m) return NaN;
    const g = +m[1] + m[2] / 60;
    return h === s ? -g : g;
  };
  const enM = (P, o) =>
    P.map(p => ({
      ...p,
      x: (p.lon - o.lon) * 111320 * Math.cos((o.lat * Math.PI) / 180),
      y: (p.lat - o.lat) * 110574,
    }));
  /* saca lecturas a más de 3 desviaciones robustas; el piso evita descartar todo cuando el celular congela la posición */
  function sinSaltos(P) {
    if (P.length < 4) return P;
    const o = { lat: med(P.map(p => p.lat)), lon: med(P.map(p => p.lon)) },
      Q = enM(P, o),
      s = k => Math.max(FIL.piso, 1.4826 * med(Q.map(q => Math.abs(q[k])))),
      sx = s('x'),
      sy = s('y');
    return P.filter((p, i) => Math.abs(Q[i].x) <= FIL.sigmas * sx && Math.abs(Q[i].y) <= FIL.sigmas * sy);
  }
  function leer(t) {
    const E = [];
    let malas = 0,
      fecha = '',
      u = null,
      lin = [];
    for (const cr of String(t).split(/\r?\n/)) {
      const i = cr.indexOf('$');
      if (i < 0) continue;
      const m = /^\$([^*]+)\*([0-9A-Fa-f]{2})/.exec(cr.slice(i));
      if (!m) {
        malas++;
        continue;
      }
      if (suma(m[1]) !== parseInt(m[2], 16)) {
        malas++;
        continue;
      }
      const f = m[1].split(','),
        k = f[0].slice(-3);
      if (k === 'GGA') {
        lin.push(m[0]);
        const h = /^(\d\d)(\d\d)(\d\d(?:\.\d+)?)$/.exec(f[1]);
        if (!h) continue;
        u = {
          t: +h[1] * 3600 + +h[2] * 60 + +h[3],
          hora: `${h[1]}:${h[2]}:${h[3].slice(0, 2)}`,
          lat: gm(f[2], f[3], 'S'),
          lon: gm(f[4], f[5], 'W'),
          q: +f[6] || 0,
          sat: +f[7] || 0,
          hdop: f[8] === '' ? NaN : +f[8],
          gsa: 0,
        };
        E.push(u);
      } else if (k === 'GSA' && u) u.gsa += f.slice(3, 15).filter(Boolean).length;
      else if (k === 'RMC') {
        lin.push(m[0]);
        if (/^\d{6}$/.test(f[9])) fecha = `20${f[9].slice(4)}-${f[9].slice(2, 4)}-${f[9].slice(0, 2)}`;
      }
    }
    return { E, malas, fecha, lineas: lin };
  }
  function depurar(txt) {
    const { E, malas, fecha, lineas } = leer(txt);
    if (!E.length) return { error: 'El archivo no tiene posiciones NMEA (frases GGA).' };
    let t0 = null,
      ant = null;
    const V = [];
    for (const e of E) {
      const ok = e.q > 0 && e.q !== 6 && isFinite(e.lat) && isFinite(e.lon) && !(e.lat === 0 && e.lon === 0);
      if (!ok) {
        t0 = ant = null;
        continue;
      }
      let d = ant === null ? 0 : e.t - ant;
      if (d < -43200) d += 86400;
      if (ant === null || d > 5 || d < 0) t0 = 0;
      else t0 += d;
      ant = e.t;
      V.push({ ...e, seg: t0, n: Math.max(e.sat, e.gsa) });
    }
    if (!V.length) return { error: 'El celular no llegó a fijar posición en este archivo.' };
    const A = V.filter(e => e.seg >= FIL.inicio),
      B = A.filter(e => e.hdop <= FIL.hdop && e.n >= FIL.sat),
      C = sinSaltos(B),
      bien = C.length >= FIL.minimo,
      U = C.length >= 5 ? C : V.slice(-5);
    const lat = med(U.map(p => p.lat)),
      lon = med(U.map(p => p.lon)),
      R = enM(bien ? C : V, { lat, lon }).map(p => Math.hypot(p.x, p.y)),
      dosSitios = B.length - C.length > B.length * 0.25,
      mov = dosSitios ? Math.max(...enM(B, { lat, lon }).map(p => Math.hypot(p.x, p.y))) : Math.max(...R),
      rep = new Map();
    U.forEach(p => {
      const k = p.lat + ',' + p.lon;
      rep.set(k, (rep.get(k) || 0) + 1);
    });
    const avisos = [];
    if (!bien)
      avisos.push(
        C.length < 5
          ? `Ninguna o casi ninguna lectura pasó el filtro. Se usaron las últimas ${U.length}, solo como referencia.`
          : `Solo ${C.length} lecturas pasaron el filtro; se piden ${FIL.minimo}.`,
      );
    const quieto = mov <= FIL.movimiento && !dosSitios;
    if (!quieto)
      avisos.push(
        `Las lecturas se separan hasta ${Math.round(mov)} m. Parece que el celular se movió: grabe un archivo por punto.`,
      );
    const cong = Math.max(...rep.values()) / U.length;
    if (malas) avisos.push(`${malas} líneas dañadas o incompletas no se usaron.`);
    return {
      lat,
      lon,
      lineas,
      avisos,
      info: {
        fuente: 'nmea',
        calidad: bien && quieto ? 'aceptable' : 'dudosa',
        leidas: E.length,
        validas: V.length,
        usadas: U.length,
        sin_fix: E.length - V.length,
        arranque: V.length - A.length,
        baja_calidad: A.length - B.length,
        saltos: B.length - C.length,
        hdop: +med(U.map(p => p.hdop)).toFixed(2),
        satelites: Math.round(med(U.map(p => p.n))),
        repetidas_pct: Math.round(cong * 100),
        error_supuesto_m: Math.max(bien ? FIL.error : FIL.errorDudoso, quieto ? 0 : Math.round(mov)),
        fecha_utc: fecha,
        hora_utc: `${U[0].hora} a ${U[U.length - 1].hora}`,
      },
    };
  }
  function promediar(L) {
    const A = L.filter(p => p.seg >= FIL.inicio),
      B = A.length >= 5 ? A : L,
      C = sinSaltos(B),
      lat = med(C.map(p => p.lat)),
      lon = med(C.map(p => p.lon)),
      R = enM(C, { lat, lon }).map(p => Math.hypot(p.x, p.y)),
      e = Math.max(3, med(C.map(p => p.s)), med(R) * 1.4826);
    return {
      lat,
      lon,
      info: {
        fuente: 'celular',
        calidad: C.length >= 20 && e <= 10 ? 'aceptable' : 'dudosa',
        leidas: L.length,
        validas: L.length,
        usadas: C.length,
        arranque: L.length - B.length,
        saltos: B.length - C.length,
        error_supuesto_m: Math.ceil(e),
      },
    };
  }
  return { depurar, promediar, leer, sinSaltos, FIL };
})();
/* ---- texto para pantalla, PDF y JSON ---- */
function origenGPS(o, corto) {
  const g = o.gps;
  if (vacio(o.lat) || vacio(o.lon)) return '';
  if (!g || g.fuente === 'manual') return 'escritas a mano';
  const c = g.calidad === 'dudosa' ? ', DUDOSA' : '';
  if (g.fuente === 'nmea')
    return corto
      ? `NMEA depurado, ±${num(g.error_supuesto_m)} m${c}`
      : `NMEA depurado: ${num(g.usadas)} de ${num(g.validas)} lecturas, HDOP ${nz(g.hdop, 2)}, ${num(g.satelites)} satélites, error supuesto ±${num(g.error_supuesto_m)} m${c}`;
  return corto
    ? `GPS del celular, ±${num(g.error_supuesto_m)} m${c}`
    : `GPS del celular: ${num(g.usadas)} lecturas, error supuesto ±${num(g.error_supuesto_m)} m${c}`;
}
const gpsJSON = o => {
  const g = o.gps;
  if (vacio(o.lat) || vacio(o.lon)) return null;
  return g && g.fuente !== 'manual'
    ? { ...g, archivo: o.nmea?.archivo || null, sha256: o.nmea?.sha256 || null }
    : { fuente: 'manual' };
};
const bloqueGPS = (o, i) =>
  `<div class="row"><button class="btn" data-a="gps" ${i === '' ? '' : `data-i="${i}"`}>${gpsRun && gpsRun.o === o ? 'Terminar lectura' : 'Tomar GPS'}</button><label class="btn">Importar NMEA<input type="file" accept="text/plain,application/octet-stream,.txt,.nmea,.log" data-nmea="${i}" hidden></label></div><p class="mu" id="gps${i}" aria-live="polite">${H(origenGPS(o) ? 'Coordenadas: ' + origenGPS(o) + '.' : '')}</p>`;
const lugarGPS = o => (o === cur ? '' : '-1');
function ponerGPS(o, r, nmea) {
  o.lat = r.lat.toFixed(6);
  o.lon = r.lon.toFixed(6);
  o.prec = String(r.info.error_supuesto_m);
  o.gps = r.info;
  if (nmea) o.nmea = nmea;
  else delete o.nmea;
}
function mostrarGPS(o) {
  const i = lugarGPS(o);
  if (i === '-1') return;
  const b = i === '' ? '' : `puntos.${i}.`;
  for (const k of ['lat', 'lon']) {
    const e = $(`[data-k="${b + k}"]`);
    if (e) e.value = o[k];
  }
  const s = $('#gps' + i);
  if (s) s.textContent = 'Coordenadas: ' + origenGPS(o) + '.';
  const t = $(`[data-a=gps]${i === '' ? ':not([data-i])' : `[data-i="${i}"]`}`);
  if (t) t.textContent = gpsRun && gpsRun.o === o ? 'Terminar lectura' : 'Tomar GPS';
}
/* ---- GPS del celular ---- */
let gpsRun = null;
const GPS_S = 60;
function pararGPS() {
  if (!gpsRun) return;
  clearInterval(gpsRun.tk);
  navigator.geolocation.clearWatch(gpsRun.id);
  gpsRun = null;
}
function tomarGPS(o) {
  const di = t => {
    const s = $('#gps' + lugarGPS(o));
    if (s) s.textContent = t;
  };
  if (gpsRun) {
    if (gpsRun.o === o) gpsRun.fin();
    else aviso('Ya hay una lectura de GPS en curso. Espere a que termine.');
    return;
  }
  if (!navigator.geolocation) {
    di('Este navegador no permite GPS.');
    return;
  }
  const L = [],
    id0 = cur.id;
  let t0 = null;
  const ini = Date.now();
  const fin = () => {
    pararGPS();
    if (cur?.id !== id0) return;
    if (L.length < 3) {
      mostrarGPS2();
      di('No hubo lecturas suficientes. Salga a cielo abierto y repita, o importe un NMEA.');
      return;
    }
    ponerGPS(o, Geo.promediar(L));
    guardar();
    mostrarGPS(o);
  };
  const mostrarGPS2 = () => {
    const i = lugarGPS(o),
      t = $(`[data-a=gps]${i === '' ? ':not([data-i])' : `[data-i="${i}"]`}`);
    if (t) t.textContent = 'Tomar GPS';
  };
  gpsRun = { o, fin };
  gpsRun.id = navigator.geolocation.watchPosition(
    p => {
      if (t0 === null) t0 = Date.now();
      L.push({ lat: p.coords.latitude, lon: p.coords.longitude, s: p.coords.accuracy, seg: (Date.now() - t0) / 1000 });
    },
    e => {
      if (e.code === 1) {
        pararGPS();
        mostrarGPS2();
        di('Permiso de ubicación negado. Actívelo en el navegador, importe un NMEA o escriba las coordenadas.');
      }
    },
    { enableHighAccuracy: true, timeout: GPS_S * 1000, maximumAge: 0 },
  );
  gpsRun.tk = setInterval(() => {
    if (cur?.id !== id0 || lugarGPS(o) === '-1') {
      pararGPS();
      return;
    }
    const s = Math.round((Date.now() - ini) / 1000);
    if (s >= GPS_S) return fin();
    di(`Deje el celular quieto: ${s} de ${GPS_S} s, ${L.length} lecturas.`);
  }, 1000);
  mostrarGPS(o);
  di(`Deje el celular quieto: 0 de ${GPS_S} s.`);
}
/* ---- importar NMEA ---- */
async function leerNMEA(nombre, txt) {
  const r = Geo.depurar(txt);
  if (r.error) return r;
  let sha = null;
  try {
    sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)))]
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  } catch (e) {}
  r.nmea = { archivo: nombre, sha256: sha, lineas: r.lineas };
  return r;
}
const tablaNMEA = r => {
  const g = r.info,
    f = [
      ['Lecturas en el archivo', g.leidas],
      ['Sin posición fija', g.sin_fix],
      [`Primeros ${Geo.FIL.inicio} s descartados`, g.arranque],
      [`HDOP mayor de ${Geo.FIL.hdop} o menos de ${Geo.FIL.sat} satélites`, g.baja_calidad],
      ['Saltos descartados', g.saltos],
      ['Lecturas usadas', g.usadas],
    ];
  return `<p class="nota ${g.calidad === 'aceptable' ? 'bien' : 'mal'}">${g.calidad === 'aceptable' ? 'Lectura aceptable.' : 'Lectura <b>dudosa</b>.'} ${r.lat.toFixed(6)}, ${r.lon.toFixed(6)}. Error supuesto: ±${g.error_supuesto_m} m.</p>${r.avisos.map(a => `<p class="nota">${H(a)}</p>`).join('')}<table class="tn">${f.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><p class="mu">HDOP ${nz(g.hdop, 2)}, ${g.satelites} satélites, ${H(g.fecha_utc)} ${H(g.hora_utc)} UTC.${g.repetidas_pct >= 50 ? ` El ${g.repetidas_pct} % de las lecturas repite la misma posición: grabar más tiempo no baja el error.` : ''} La altura del GPS no se usa.</p>`;
};
const otroNombre = (f, o) => {
  const m = /^([A-Za-z]+)[ _-]?0*(\d+)\b/.exec(f);
  return !!m && `${m[1].toUpperCase()}-${m[2]}` !== numH(o).toUpperCase();
};
async function importarEn(o, file) {
  const r = await leerNMEA(file.name, await file.text());
  if (r.error) {
    await dialogo(`<h2>No se pudo importar</h2><p>${H(r.error)}</p>`);
    return;
  }
  if (
    !(await dialogo(
      `<h2>¿Importar NMEA?</h2><p>${H(file.name)} para <b>${H(numH(o))}</b></p>${otroNombre(file.name, o) ? `<p class="nota mal">El archivo se llama ${H(file.name)} y este hito es ${H(numH(o))}. Confirme que sea el correcto.</p>` : ''}${tablaNMEA(r)}${vacio(o.lat) ? '' : '<p>Reemplaza las coordenadas que ya tiene este punto.</p>'}`,
      [
        ['Cancelar', null],
        ['Importar', 1],
      ],
    ))
  )
    return;
  if (gpsRun?.o === o) pararGPS();
  ponerGPS(o, r, r.nmea);
  await guardar(true);
  mostrarGPS(o);
}
A.gps = () => tomarGPS(cur);
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.nmea === undefined || !t.files[0]) return;
  await importarEn(cur, t.files[0]);
  t.value = '';
});
