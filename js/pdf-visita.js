/* ---- PDF del recorrido (carta horizontal) ---- */
function visitaPDF(d, sond) {
  const { jsPDF } = window.jspdf,
    P = new jsPDF({ unit: 'pt', format: 'letter', orientation: 'landscape', compress: true }),
    { T, W, caja, lin, corta, X, img } = utilPDF(P),
    A0 = 26,
    B = 766,
    WH = [255, 255, 255];
  P.setProperties({ title: `Recorrido de campo ${d.proyecto}`, creator: `Strata Campo ${VERSION}` });
  const cab = (t, s) => {
    caja(A0, 23, B - A0, 36, GL, G1, 1);
    caja(A0, 23, 142, 36, WH, G1, 1);
    P.addImage(LOGO, 'PNG', 32, 25, 130, 31.8, 'logo', 'FAST');
    T(171, 37.5, corta(t, 590, 11, 1), 11, 1, G1);
    T(171, 50, corta(s, 590, 8), 8, 0, MU);
  };
  const sub = [d.evento && 'Evento: ' + d.evento, d.proyecto, d.municipio].filter(Boolean).join(' — ');
  let y = 0;
  const tabla = (cx, hd, f = G1) => {
    caja(A0, y, cx[cx.length - 1] - A0, 20, f, null);
    hd.forEach((t, i) =>
      t
        .split('\n')
        .forEach((s, j, q) =>
          T((cx[i] + cx[i + 1]) / 2, y + 12.5 + (j - (q.length - 1) / 2) * 8.5, s, 7, 1, WH, 'center'),
        ),
    );
    y += 20;
  };
  const G = d.puntos.filter(p => p.t === 'G'),
    bar = s => {
      caja(A0, y, B - A0, 15, G1, null);
      T(A0 + 4, y + 10.5, s, 8.5, 1, WH);
      y += 15;
    };
  /* Formato SA-FC-GR-01 */
  const npg = G.length ? Math.max(Math.ceil(G.length / 10), Math.ceil(sond.length / 8) || 1) : 0;
  for (let ip = 0; ip < npg; ip++) {
    if (ip) P.addPage();
    cab(
      'FICHA DE CAMPO — INVENTARIO DE GRIETAS, INSPECCIÓN DE TALUD/REDES Y CONTROL DE SONDEOS',
      sub + '  |  Cód. SA-FC-GR-01' + (npg > 1 ? `  |  Hoja ${ip + 1} de ${npg}` : ''),
    );
    const cx = [26, 94, 219, 284, 403, 470, 582, 652, 766];
    [
      [
        ['Fecha:', d.fechas],
        ['Hora llegada:', d.hora],
        [
          'Clima / Lluvia prev.:',
          ['Seco', 'Húmedo', 'Lluvia'].map(c => `${X((d.climas || []).includes(c))} ${c}`).join('  '),
        ],
        ['Responsable:', `${d.resp?.nombre || ''}${d.resp?.mp ? ' (MP ' + d.resp.mp + ')' : ''}`],
      ],
      [
        ['Proyecto / Sector:', d.proyecto],
        ['Topógrafo:', d.topo],
        ['Sistema Coords.:', 'WGS84 Decimal (Lat / Lon)'],
        ['Acompañante obra:', d.acomp],
      ],
    ].forEach((r, j) => {
      const yy = 77 + j * 15;
      r.forEach(([a, b], i) => {
        caja(cx[i * 2], yy, cx[i * 2 + 1] - cx[i * 2], 15, GL, LN);
        caja(cx[i * 2 + 1], yy, cx[i * 2 + 2] - cx[i * 2 + 1], 15, WH, LN);
        T(cx[i * 2] + 2, yy + 10, a, 7.3, 1, G1);
        {
          const z = a === 'Responsable:' ? 6 : 7;
          T(cx[i * 2 + 1] + 2, yy + 10, corta(b || '', cx[i * 2 + 2] - cx[i * 2 + 1] - 4, z), z);
        }
      });
    });
    y = 120;
    bar('1. INVENTARIO GEORREFERENCIADO DE GRIETAS (MEDIDO CON REGLA, BRÚJULA Y GPS DECIMAL)');
    y += 5;
    const gx = [26, 54, 134, 202, 273, 313, 350, 392, 437, 474, 540, 766];
    tabla(
      gx,
      [
        'ID',
        'Mz / Elemento\n(Terr/Vía/Muro/Viv)',
        'Latitud Decimal\n(WGS84)',
        'Longitud Decimal\n(WGS84)',
        'Rumbo\n(° Az)',
        'Long.\n(m)',
        'Abertura\n(mm)',
        'Salto Vert.\n(mm)',
        'Prof.\n(cm)',
        'Testigo / t0\n(mm)',
        'Foto N° / Patrón y Observaciones',
      ],
      G2,
    );
    for (let i = 0; i < 10; i++) {
      const p = G[ip * 10 + i];
      caja(A0, y, B - A0, 17.6, i % 2 ? [250, 250, 250] : WH, null);
      caja(A0, y, 28, 17.6, GL, null);
      T(40, y + 11.5, p ? p.cod : '', 7, 1, G1, 'center');
      if (p) {
        const f = d.fotos.map((x, j) => (x.est === p.id ? j + 1 : 0)).filter(Boolean),
          o = [
            f.length ? 'F' + f.join(', ') : '',
            p.patron,
            p.posicion,
            +p.salto_mm > 0 && p.lado_bajo ? 'bajó ' + p.lado_bajo : '',
            p.antecedente && p.antecedente !== 'No se sabe' ? p.antecedente.toLowerCase() : '',
            p.obs,
          ]
            .filter(Boolean)
            .join('; ');
        T(56, y + 11.5, corta(p.elemento, 76, 6.8), 6.8);
        [
          p.lat,
          p.lon,
          nz(p.rumbo_az, 0),
          nz(p.longitud_m, 2),
          nz(p.abertura_mm, 1),
          nz(p.salto_mm, 1),
          nz(p.profundidad_cm, 0),
          'No aplica',
        ].forEach((v, j) => T((gx[j + 2] + gx[j + 3]) / 2, y + 11.5, v || '', 6.8, 0, j === 7 ? MU : TX, 'center'));
        let q = W(o, 222, 6.4);
        if (q.length > 2) q = [q[0], corta(q[1], 180, 6.4).replace(/…$/, '') + '… (ver ficha)'];
        q.forEach((s, j) => T(542, y + (q.length > 1 ? 7.4 : 11.5) + j * 7.2, s, 6.4));
      }
      y += 17.6;
      lin(A0, y, B, y);
    }
    gx.forEach(x => lin(x, 140, x, y));
    const y2 = y + 18;
    T(A0, y2, `2. CONTROL DE LAS PERFORACIONES${sond.length ? ' (' + sond.length + ')' : ''}`, 8.5, 1, G1);
    y = y2 + 6;
    const sx = [26, 54, 190, 258, 326, 366, 408, 444, 476];
    tabla(sx, [
      'ID',
      'Zona / Objetivo',
      'Latitud (Dec.)',
      'Longitud (Dec.)',
      'Prof.(m)',
      'Esp. Lleno',
      'NAF (m)',
      'Shelby/\nBolsa',
    ]);
    const ys = y - 20;
    for (let i = 0; i < 8; i++) {
      const s = sond[ip * 8 + i];
      caja(A0, y, 28, 13.6, GL, null);
      if (s) {
        const ll = s.estratos
            .filter(e => e.origen === 'Relleno antrópico')
            .reduce((a, e) => a + (+e.a - +e.de || 0), 0),
          ps = d.puntos
            .filter(p => p.rel === 's:' + s.id)
            .map(p => p.cod)
            .join(', ');
        [
          s.num,
          [s.objetivo, ps && 'junto a ' + ps].filter(Boolean).join('; '),
          s.lat,
          s.lon,
          nz(s.prof),
          s.estratos.length ? nz(ll) : '',
          s.naf === 'No detectado' ? 'ND' : nz(s.nafEst || s.nafIni),
          `${s.muestras.filter(m => m.tipo === 'Shelby').length} / ${s.muestras.filter(m => ['Bolsa', 'Cuchara partida'].includes(m.tipo)).length}`,
        ].forEach((v, j) =>
          T(
            j === 1 ? sx[1] + 2 : (sx[j] + sx[j + 1]) / 2,
            y + 9.6,
            corta(v || '', sx[j + 1] - sx[j] - 3, 6.8),
            6.8,
            j ? 0 : 1,
            j ? TX : G1,
            j === 1 ? 'left' : 'center',
          ),
        );
      }
      y += 13.6;
      lin(A0, y, 476, y);
    }
    sx.forEach(x => lin(x, ys, x, y));
    const r = k => X(d.rev[k] === 'Sí'),
      h = k => X(d.hist[k] === 'Sí');
    let z = y2;
    const R = (s, b) => {
      T(490, z, s, b ? 7.5 : 7, b ? 1 : 0, b ? G1 : TX);
      z += 11;
    };
    T(488, z, '3. INSPECCIÓN DE TALUD, REDES HÚMEDAS E HISTORIA', 8.5, 1, G1);
    caja(488, z + 6, 278, 164, null, LN);
    z += 17;
    R('Pata del talud / Evidencias cinemáticas:', 1);
    R(
      `${r('abomb')} Abombamiento (heaving)  ${r('desliz')} Deslizamientos menores  ${r('inclin')} Árboles/postes inclinados`,
    );
    R(`${r('agua')} Afloramientos de agua / humedad  ${r('freato')} Vegetación freatofítica (platanillo/guadua)`);
    R('Redes húmedas y drenaje:', 1);
    R(`${r('alcant')} Cajas alcantarillado destapadas  ${r('fuga')} Fuga acueducto / tubería fracturada`);
    R(`${r('lluvias')} Aguas lluvias descargan al talud  ${r('cunetas')} Cunetas rotas o obstruidas`);
    R('Historia constructiva (entrevista urbanizador / vecinos):', 1);
    R(
      `${h('hlleno')} Llenos antrópicos (año: ${d.anoLleno || '____'})  ${h('hvagu')} Vaguada / drenaje antiguo rellenado`,
    );
    R(`${h('hfis')} Fisuras antes del evento  ${h('hcrec')} Crecieron con lluvias  ${X(d.topoOk)} Topografía amarrada`);
    R('Observaciones críticas / Diagnóstico preliminar de campo:', 1);
    let n = W(d.notas, 268, 6.6);
    if (n.length > 3) {
      n = n.slice(0, 3);
      n[2] = corta(n[2], 205, 6.6).replace(/…$/, '') + '… (completo en Levantamiento)';
    }
    n.forEach(s => {
      T(490, z - 1, s, 6.6);
      z += 7.4;
    });
    T(490, y2 + 164, `Firma Campo: _________________________  ${d.resp?.mp ? 'MP ' + d.resp.mp : ''}`, 7);
    if (d.firmaP) img(d.firmaP, 540, y2 + 145, 95, 20);
  }
  /* Levantamiento de campo */
  let prim = !npg;
  const pagina = () => {
      if (!prim) P.addPage();
      prim = false;
      cab('LEVANTAMIENTO DE CAMPO', sub + `  |  Visita: ${d.fechas}`);
      y = 76;
    },
    esp = h => {
      if (y + h > 572) pagina();
    };
  const tit = (s, h = 60) => {
    esp(h);
    T(A0, y + 8, s, 10, 1, G1);
    lin(A0, y + 12, B, y + 12, OR, 0.7);
    y += 20;
  };
  pagina();
  T(
    A0,
    y + 4,
    [
      `Entorno: ${d.entorno || 'sin registrar'}`,
      `Fechas: ${d.fechas}`,
      `Responsable: ${d.resp?.nombre || ''}${d.resp?.mp ? ' (MP ' + d.resp.mp + ')' : ''}`,
    ].join('   |   '),
    8,
  );
  y += 12;
  if (d.jornadas.length) {
    tit('Jornadas de campo');
    d.jornadas.forEach(j => {
      const q = W(
        `${fch(j.fecha)}: ${[j.hora && 'llegada ' + j.hora, j.clima && 'clima ' + j.clima.toLowerCase(), j.lluvia && 'última lluvia fuerte: ' + j.lluvia, j.acomp && 'acompañante: ' + j.acomp].filter(Boolean).join('; ') || 'sin datos del día'}. Se registró: ${j.hitos.join(', ') || 'nada'}.${j.notas ? ' ' + j.notas : ''}`,
        B - A0,
        8,
      );
      q.forEach(s => {
        esp(11);
        T(A0, y + 4, s, 8);
        y += 10.5;
      });
    });
    y += 8;
  }
  if (d.nohechos.length) {
    tit('Planeado sin registrar');
    d.nohechos.forEach(s => {
      esp(11);
      T(A0, y + 4, s, 8);
      y += 10.5;
    });
    y += 8;
  }
  esp(it0(d) * 12.4 + 30);
  tit('Revisión mínima planeada');
  const it = itemsRV(d)
      .map(r => [r[1], d.rev[r[0]]])
      .concat(HI.map(r => ['Según informante: ' + r[1].toLowerCase(), d.hist[r[0]]])),
    mt = Math.ceil(it.length / 2),
    y0 = y;
  it.forEach(([t, v], i) => {
    const c = i < mt ? 0 : 1,
      x = A0 + c * 375,
      yy = y0 + (i - c * mt) * 12.4;
    T(x, yy + 7, corta(t, 280, 8), 8);
    T(
      x + 290,
      yy + 7,
      v || (t.startsWith('Según') ? 'Sin preguntar' : 'No revisado'),
      8,
      v === 'Sí' ? 1 : 0,
      v === 'Sí' ? OR : v ? TX : MU,
    );
    lin(x, yy + 10, x + 365, yy + 10, LN, 0.3);
  });
  y = y0 + mt * 12.4 + 10;
  if (d.informo || d.anoLleno) {
    T(
      A0,
      y + 4,
      [d.informo && 'Informó: ' + d.informo, d.anoLleno && 'Año de los llenos: ' + d.anoLleno]
        .filter(Boolean)
        .join('   |   '),
      8,
    );
    y += 12;
  }
  if (d.notas) {
    tit('Observaciones críticas y diagnóstico preliminar');
    W(d.notas, B - A0, 8.5).forEach(s => {
      esp(11);
      T(A0, y + 4, s, 8.5);
      y += 11;
    });
    y += 8;
  }
  /* esquema de ubicación */
  const M = [
    ...d.puntos
      .filter(p => p.lat && p.lon)
      .map(p => ({
        c: p.cod,
        t: p.t,
        lat: +p.lat,
        lon: +p.lon,
        r: p.rumbo_az,
        l: +p.longitud_m || 0,
        e: +p.prec || 0,
      })),
    ...sond.filter(s => s.lat && s.lon).map(s => ({ c: s.num, t: 'S', lat: +s.lat, lon: +s.lon, e: +s.prec || 0 })),
  ];
  if (M.length > 1) {
    const la = M.reduce((a, p) => a + p.lat, 0) / M.length,
      lo = M.reduce((a, p) => a + p.lon, 0) / M.length;
    M.forEach(p => {
      p.x = (p.lon - lo) * 111320 * Math.cos((la * Math.PI) / 180);
      p.y = (p.lat - la) * 110574;
    });
    const x0 = Math.min(...M.map(p => p.x)),
      x1 = Math.max(...M.map(p => p.x)),
      w0 = Math.min(...M.map(p => p.y)),
      w1 = Math.max(...M.map(p => p.y));
    if (y + 330 > 572) pagina();
    tit('Esquema de ubicación');
    const bw = B - A0,
      bh = Math.min(400, 558 - y),
      k = Math.min((bw - 120) / Math.max(x1 - x0, 4), (bh - 80) / Math.max(w1 - w0, 4)),
      cx = A0 + bw / 2,
      cy = y + bh / 2,
      mx = (x0 + x1) / 2,
      my = (w0 + w1) / 2;
    caja(A0, y, bw, bh, [250, 251, 250], LN);
    const CO = {
        G: [179, 38, 30],
        A: [29, 78, 137],
        P: [180, 83, 9],
        T: [110, 110, 110],
        C: [120, 72, 20],
        E: [90, 60, 130],
        S: G1,
      },
      us = [];
    M.forEach(p => {
      const X0 = cx + (p.x - mx) * k,
        Y0 = cy - (p.y - my) * k,
        c = CO[p.t];
      if (p.t === 'G' && !vacio(p.r) && p.l) {
        const a = (p.r * Math.PI) / 180,
          q = Math.min(60, Math.max(6, (p.l * k) / 2));
        lin(X0 - Math.sin(a) * q, Y0 + Math.cos(a) * q, X0 + Math.sin(a) * q, Y0 - Math.cos(a) * q, c, 1.3);
      }
      P.setFillColor(...c);
      P.setDrawColor(...c);
      if (p.t === 'S') P.rect(X0 - 3.5, Y0 - 3.5, 7, 7, 'F');
      else P.circle(X0, Y0, 3, 'F');
      let tx = X0 + 6,
        ty = Y0 - 5;
      while (us.some(u => Math.abs(u[0] - tx) < 24 && Math.abs(u[1] - ty) < 9)) ty += 9;
      us.push([tx, ty]);
      T(tx, ty, p.c, 8.5, 1, c);
    });
    const es = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter(v => v * k <= 160).pop() || 1;
    lin(A0 + 14, y + bh - 14, A0 + 14 + es * k, y + bh - 14, TX, 1.4);
    T(A0 + 14, y + bh - 19, `${es} m`, 8, 1);
    lin(B - 20, y + 38, B - 20, y + 16, TX, 1.2);
    P.setFillColor(...TX);
    P.triangle(B - 23.5, y + 20, B - 16.5, y + 20, B - 20, y + 12, 'F');
    T(B - 20, y + 48, 'N', 9, 1, TX, 'center');
    const me = Math.max(...M.map(p => p.e));
    y += bh + 10;
    T(
      A0,
      y,
      `Cuadrado: sondeo. Círculo: punto de campo. Trazo: rumbo de la grieta.${me ? ` Error supuesto del GPS: hasta ${me} m, así que las distancias cortas son aproximadas.` : ''}`,
      7.5,
      2,
      MU,
    );
    y += 12;
  }
  if (d.croquis) {
    if (y + 230 > 572) pagina();
    tit('Croquis de campo');
    caja(A0, y, 330, 205, WH, LN);
    img(d.croquis, A0 + 3, y + 3, 324, 199);
    y += 215;
  }
  /* fichas por tipo */
  const nom = new Map([...d.puntos.map(p => [p.id, p.cod]), ...sond.map(s => ['s:' + s.id, s.num])]);
  Object.entries(TP).forEach(([t, tp]) => {
    const L = d.puntos.filter(p => p.t === t);
    if (!L.length) return;
    tit(tp.pl, 70);
    L.forEach(p => {
      const f = d.fotos.map((x, j) => (x.est === p.id ? j + 1 : 0)).filter(Boolean),
        q = [
          [
            'Ubicación',
            [p.lat && p.lon ? `${p.lat}, ${p.lon}${origenGPS(p, 1) ? ' (' + origenGPS(p, 1) + ')' : ''}` : '', p.ref]
              .filter(Boolean)
              .join('; ') || 'Sin registrar',
          ],
          ...tp.c
            .filter(c => !vacio(p[c[0]]))
            .map(([k, l, o, m]) => [
              l.replace(/[¿?]/g, ''),
              o === 'num' ? String(p[k]).replace('.', ',') : m ? p[k].join(', ') : p[k],
            ]),
        ];
      const v = vectorG(p),
        c = caudal(p);
      if (v) q.push(['Movimiento aparente mínimo', `${nz(v.d, 0)} mm a ${nz(v.ang, 0)}° de la horizontal`]);
      if (c !== null) q.push(['Caudal', nz(c, 3) + ' L/s']);
      if (oriPDF(p)) q.push(['Medición', oriPDF(p)]);
      if (textoPX(p)) q.push(['Medida indirecta', textoPX(p, 1)]);
      if (p.rel && nom.get(p.rel)) q.push(['Relacionado con', nom.get(p.rel)]);
      if (f.length) q.push(['Fotos', f.join(', ')]);
      if (p.obs) q.push(['Observaciones', p.obs]);
      if (p.historial) q.push(['Historial', p.historial]);
      const ls = W(q.map(([a, b]) => `${a}: ${b}`).join('  •  '), B - A0 - 44, 8),
        h = ls.length * 10.2 + 8;
      esp(h);
      caja(A0, y, 36, h, GL, LN);
      T(A0 + 18, y + 12, p.cod, 9, 1, G1, 'center');
      if (h > 26) T(A0 + 18, y + 21, p.fijo, 6.5, 0, MU, 'center');
      caja(A0 + 36, y, B - A0 - 36, h, null, LN);
      ls.forEach((s, i) => T(A0 + 41, y + 11 + i * 10.2, s, 8));
      y += h;
    });
    y += 10;
  });
  if (d.fotos.length) {
    tit('Registro fotográfico', 190);
    const w = (B - A0 - 24) / 4;
    for (let i = 0; i < d.fotos.length; i += 4) {
      esp(150);
      d.fotos.slice(i, i + 4).forEach((f, j) => {
        const x = A0 + j * (w + 8);
        caja(x, y, w, 118, [246, 248, 247], LN);
        img(f.vista || f.data, x + 1, y + 1, w - 2, 116);
        T(
          x,
          y + 127,
          corta(
            `${i + j + 1}. ${nom.get(f.est) || OP.foto[f.tipo] || ''}${f.med?.length ? ': ' + medT(f) : ''}${f.cap ? ': ' + f.cap : ''}`,
            w,
            7.3,
          ),
          7.3,
        );
        if (f.fecha) T(x, y + 135.5, f.fecha, 6.8, 0, MU);
      });
      y += 146;
    }
  }
  const n = P.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    P.setPage(i);
    T(396, 596, `STRATA ANDINA  |  ${corta(d.proyecto, 300, 7.5)}  |  Página ${i} de ${n}`, 7.5, 0, MU, 'center');
  }
  return P;
}
function campoP([k, l, o, multi]) {
  return o === 'num'
    ? cam(l, k, 'num')
    : o === 'texto'
      ? cam(l, k)
      : multi
        ? chips(l, k, o, 1)
        : o.length <= 3
          ? chips(l, k, o)
          : selo(l, k, o);
}
