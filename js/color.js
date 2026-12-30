/* Color: foto -> reflectancia -> Lab (D65) -> ficha Munsell. Sin dependencias; todo es determinista. */
const Color = (() => {
  const LUT = new Float64Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  const med = a => {
    const b = [...a].sort((x, y) => x - y),
      n = b.length;
    return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN;
  };
  const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  function lab(r, g, b) {
    const X = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047,
      Y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b,
      Z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
    const f = t => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
    return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
  }
  function hex(r, g, b) {
    const e = c => {
      c = Math.max(0, Math.min(1, c));
      c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
      return Math.round(c * 255)
        .toString(16)
        .padStart(2, '0');
    };
    return '#' + e(r) + e(g) + e(b);
  }
  function de00([L1, a1, b1], [L2, a2, b2]) {
    const R = Math.PI / 180,
      C = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2,
      G = 0.5 * (1 - Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)));
    const A1 = a1 * (1 + G),
      A2 = a2 * (1 + G),
      c1 = Math.hypot(A1, b1),
      c2 = Math.hypot(A2, b2);
    const h = (b, a) => {
        if (!a && !b) return 0;
        const t = Math.atan2(b, a) / R;
        return t < 0 ? t + 360 : t;
      },
      h1 = h(b1, A1),
      h2 = h(b2, A2);
    let dh = 0;
    if (c1 * c2) {
      dh = h2 - h1;
      if (dh > 180) dh -= 360;
      else if (dh < -180) dh += 360;
    }
    const dL = L2 - L1,
      dC = c2 - c1,
      dH = 2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * R),
      L = (L1 + L2) / 2,
      c = (c1 + c2) / 2;
    let H = h1 + h2;
    if (c1 * c2) {
      if (Math.abs(h1 - h2) <= 180) H /= 2;
      else H = H < 360 ? (H + 360) / 2 : (H - 360) / 2;
    }
    const T =
      1 -
      0.17 * Math.cos((H - 30) * R) +
      0.24 * Math.cos(2 * H * R) +
      0.32 * Math.cos((3 * H + 6) * R) -
      0.2 * Math.cos((4 * H - 63) * R);
    const SL = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2),
      SC = 1 + 0.045 * c,
      SH = 1 + 0.015 * c * T;
    const RT = -2 * Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((H - 275) / 25) ** 2)) * R);
    return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
  }
  function solve(A, b) {
    const n = b.length;
    A = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      [A[i], A[p]] = [A[p], A[i]];
      if (Math.abs(A[i][i]) < 1e-12) return null;
      for (let j = 0; j < n; j++)
        if (j !== i) {
          const f = A[j][i] / A[i][i];
          for (let k = i; k <= n; k++) A[j][k] -= f * A[i][k];
        }
    }
    return A.map((r, i) => r[n] / r[i]);
  }
  function lsq(X, y) {
    const n = X[0].length,
      A = Array.from({ length: n }, () => Array(n).fill(0)),
      b = Array(n).fill(0);
    X.forEach((x, i) => {
      for (let p = 0; p < n; p++) {
        b[p] += x[p] * y[i];
        for (let q = 0; q < n; q++) A[p][q] += x[p] * x[q];
      }
    });
    return solve(A, b);
  }
  function disco(im, cx, cy, r) {
    const o = [],
      w = im.width,
      h = im.height,
      R2 = r * r;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= R2) {
          const i = (y * w + x) * 4;
          o.push([im.data[i], im.data[i + 1], im.data[i + 2], x, y]);
        }
    return o;
  }
  const chan = (P, k) => med(P.map(p => LUT[p[k]]));
  const TOL = { bien: 2, limite: 4 }; // provisionales: se ajustan con muestras reales
  /* m: {W:[[x,y]x4],S:[x,y],G:[x,y]|null,rs} en fracción de la imagen (radio sobre el ancho). cfg:{Rw,Rg,k} */
  function analizar(im, m, cfg) {
    const w = im.width,
      h = im.height,
      err = [],
      av = [],
      pw = p => [p[0] * w, p[1] * h],
      rw = w * 0.018,
      rs = m.rs * w,
      S = pw(m.S);
    const bl = m.W.map(p => {
      const q = pw(p),
        P = disco(im, q[0], q[1], rw);
      return {
        q,
        c: [0, 1, 2].map(k => chan(P, k)),
        sat: P.filter(p => Math.max(p[0], p[1], p[2]) >= 252).length / P.length,
        cod: med(P.map(p => p[1])),
      };
    });
    if (bl.some(b => b.sat > 0.02))
      err.push('El fondo blanco está quemado. Baje la exposición o aleje un poco el celular.');
    if (bl.some(b => b.cod < 110))
      err.push('Un punto «blanco» está muy oscuro. Muévalo sobre el fondo blanco o ilumine mejor.');
    const Y = bl.map(b => lum(...b.c)),
      bal = bl.map(b => [b.c[0] / b.c[1], b.c[2] / b.c[1]]);
    if (Math.max(...Y) / Math.min(...Y) > 1.8) av.push('La luz es muy desigual sobre el fondo blanco.');
    if ([0, 1].some(k => Math.max(...bal.map(b => b[k])) / Math.min(...bal.map(b => b[k])) > 1.12))
      err.push('Los cuatro puntos blancos no tienen el mismo tono. Revise que estén todos sobre el fondo.');
    // Blanco en cada punto: plano con los 4 puntos y luego superficie curva con el resto del fondo visible
    const nx = x => x / w - 0.5,
      ny = y => (y - h / 2) / w,
      base = (x, y) => [1, nx(x), ny(y)],
      curv = (x, y) => [1, nx(x), ny(y), nx(x) ** 2 + ny(y) ** 2];
    let F = [0, 1, 2].map(k =>
        lsq(
          bl.map(b => base(...b.q)),
          bl.map(b => b.c[k]),
        ),
      ),
      fn = base;
    if (F.some(f => !f)) return { ok: false, err: ['Separe los cuatro puntos blancos alrededor de la muestra.'], av };
    const ev = (f, v) => f.reduce((s, a, i) => s + a * v[i], 0);
    let nf = 0;
    const pts = [];
    const st = w / 36;
    for (let y = st / 2; y < h; y += st)
      for (let x = st / 2; x < w; x += st) {
        if (Math.hypot(x - S[0], y - S[1]) < rs * 1.15) continue;
        const P = disco(im, x, y, 3);
        if (P.some(p => Math.max(p[0], p[1], p[2]) >= 252)) continue;
        pts.push({ x, y, c: [0, 1, 2].map(k => chan(P, k)) });
      }
    for (let it = 0, t = 0.22; it < 4; it++, t = Math.max(0.04, t * 0.5)) {
      const s = pts.filter(p => {
        const r = [0, 1, 2].map(k => p.c[k] / ev(F[k], fn(p.x, p.y)));
        return r.every(v => Math.abs(v - 1) < t) && Math.max(...r) / Math.min(...r) < 1.05;
      });
      if (s.length < 40) break;
      const N = [0, 1, 2].map(k =>
        lsq(
          s.map(p => curv(p.x, p.y)),
          s.map(p => p.c[k]),
        ),
      );
      if (N.some(f => !f)) break;
      // la superficie no puede alejarse de los cuatro puntos marcados
      if (bl.some(b => [0, 1, 2].some(k => Math.abs(ev(N[k], curv(...b.q)) / b.c[k] - 1) > 0.08))) break;
      F = N;
      fn = curv;
      nf = s.length;
    }
    const zona = (c, r) => {
      const P = disco(im, c[0], c[1], r),
        R = [];
      let brillo = 0;
      for (const p of P) {
        if (Math.max(p[0], p[1], p[2]) >= 250) {
          brillo++;
          continue;
        }
        const v = fn(p[3], p[4]);
        R.push([0, 1, 2].map(k => LUT[p[k]] / ev(F[k], v)));
      }
      R.sort((a, b) => lum(...a) - lum(...b));
      const n = R.length,
        c0 = R.slice(Math.floor(n * 0.25), Math.max(1, Math.ceil(n * 0.75)));
      return {
        c: [0, 1, 2].map(k => med(c0.map(q => q[k]))),
        q: n ? [lum(...R[Math.floor(n * 0.25)]), lum(...R[Math.min(n - 1, Math.floor(n * 0.75))])] : [1, 1],
        brillo: brillo / P.length,
      };
    };
    const s = zona(S, rs);
    if (s.brillo > 0.25) err.push('La muestra tiene demasiado brillo. Incline un poco el celular.');
    if (!s.c.every(v => v > 0)) return { ok: false, err: [...err, 'No se pudo leer la muestra.'], av };
    if (s.q[1] / s.q[0] > 3)
      av.push('La zona tiene partes muy claras y muy oscuras. Reduzca el círculo o elija una cara más pareja.');
    let k = cfg.k || 1,
      curva = cfg.k ? 'calibración' : 'sin calibrar',
      g = null;
    if (m.G) {
      const z = zona(pw(m.G), rw);
      const y = lum(...z.c),
        kk = Math.log(cfg.Rg / cfg.Rw) / Math.log(y);
      const l = lab(...z.c.map(v => v * cfg.Rw));
      if (!(kk > 0.5 && kk < 2)) err.push('El punto gris no corresponde a la tarjeta gris. Revise su posición.');
      else {
        k = kk;
        curva = 'gris en la foto';
      }
      if (Math.hypot(l[1], l[2]) > 4)
        av.push('El gris no se ve neutro frente al blanco. Revise que ambos estén limpios.');
      g = { y, k: kk, cromaticidad: Math.hypot(l[1], l[2]) };
    }
    const R = s.c.map(v => cfg.Rw * Math.pow(v, k)),
      L = lab(...R);
    if (Math.max(...R) > 1) err.push('La muestra resulta más clara que el blanco. Revise los puntos.');
    return {
      ok: !err.length,
      err,
      av,
      lab: L,
      hex: hex(...R),
      k,
      curva,
      gris: g,
      fondo: nf,
      blancos: bl.map(b => Math.round(b.cod)),
    };
  }
  const cod = (h, v, c) => (h === 'N' ? `N ${v}/` : `${h} ${v}/${c}`);
  function cercanas(L, n = 3) {
    return FICHAS.map(f => ({
      h: f[0],
      v: f[1],
      c: f[2],
      nombre: f[3],
      hex: f[7],
      codigo: cod(f[0], f[1], f[2]),
      dE: de00(L, [f[4], f[5], f[6]]),
    }))
      .sort((a, b) => a.dE - b.dE)
      .slice(0, n);
  }
  function ficha(h, v, c) {
    const f = FICHAS.find(f => f[0] === h && f[1] === +v && f[2] === +c);
    return (
      f && {
        h: f[0],
        v: f[1],
        c: f[2],
        nombre: f[3],
        hex: f[7],
        codigo: cod(f[0], f[1], f[2]),
        lab: [f[4], f[5], f[6]],
      }
    );
  }
  function resumen(labs) {
    const m = [0, 1, 2].map(k => med(labs.map(l => l[k])));
    let d = 0;
    for (let i = 0; i < labs.length; i++)
      for (let j = i + 1; j < labs.length; j++) d = Math.max(d, de00(labs[i], labs[j]));
    return {
      lab: m,
      disp: d,
      estado: labs.length < 3 ? 'incompleta' : d <= TOL.bien ? 'repetible' : d <= TOL.limite ? 'dudosa' : 'repetir',
    };
  }
  return { analizar, cercanas, ficha, resumen, de00, lab, hex, TOL, cod };
})();
