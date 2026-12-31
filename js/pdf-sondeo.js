/* PDF: página 1 = formato SA-FC-SN-01 sin cambios; luego columna, lectura de color y fotos */
const G1 = [27, 67, 50],
  G2 = [45, 106, 79],
  GL = [240, 244, 241],
  CR = [255, 253, 240],
  LN = [148, 163, 184],
  TX = [31, 41, 55],
  MU = [74, 90, 82],
  OR = [180, 83, 9];
const nz = (v, d = 2) => (v === '' || v == null || isNaN(v) ? '' : (+v).toFixed(d).replace('.', ','));
const fch = s => (s ? s.split('-').reverse().join('/') : '');
function utilPDF(P) {
  for (const [f, s] of [
    ['Regular', 'normal'],
    ['Bold', 'bold'],
    ['Italic', 'italic'],
  ]) {
    P.addFileToVFS(`C${f}.ttf`, FUENTES[f]);
    P.addFont(`C${f}.ttf`, 'C', s);
  }
  const limpio = s =>
    String(s ?? '').replace(
      /[^\u0020-\u017F\u0394\u03B3\u03C6\u2013\u2014\u2018-\u201D\u2022\u2026\u2191\u2264\u2265\u2248\n]/g,
      ' ',
    );
  const F = (z, b) => {
    P.setFont('C', b === 1 ? 'bold' : b === 2 ? 'italic' : 'normal');
    P.setFontSize(z);
  };
  const T = (x, y, s, z = 7, b = 0, c = TX, al = 'left') => {
    F(z, b);
    P.setTextColor(...c);
    P.text(limpio(s), x, y, { align: al });
  };
  const W = (s, w, z, b = 0) => {
    F(z, b);
    return P.splitTextToSize(limpio(s), w);
  };
  const caja = (x, y, w, h, f, l = LN, g = 0.5) => {
    if (f) P.setFillColor(...f);
    if (l) {
      P.setDrawColor(...l);
      P.setLineWidth(g);
    }
    P.rect(x, y, w, h, f && l ? 'FD' : f ? 'F' : 'S');
  };
  const lin = (a, b, c, e, l = LN, g = 0.5) => {
    P.setDrawColor(...l);
    P.setLineWidth(g);
    P.line(a, b, c, e);
  };
  const corta = (s, w, z, b = 0) => {
    F(z, b);
    s = limpio(s);
    if (P.getTextWidth(s) <= w) return s;
    while (s && P.getTextWidth(s + '…') > w) s = s.slice(0, -1);
    return s + '…';
  };
  const X = on => (on ? '[X]' : '[  ]');
  const img = (u, x, y, w, h) => {
    const q = P.getImageProperties(u),
      k = Math.min(w / q.width, h / q.height);
    P.addImage(
      u,
      q.fileType,
      x + (w - q.width * k) / 2,
      y + (h - q.height * k) / 2,
      q.width * k,
      q.height * k,
      undefined,
      'FAST',
    );
  };
  return { limpio, F, T, W, caja, lin, corta, X, img };
}
function hacerPDF(d) {
  const { jsPDF } = window.jspdf,
    P = new jsPDF({ unit: 'pt', format: 'letter', compress: true });
  P.setProperties({ title: `Registro de sondeo ${d.num || ''}`, creator: `Strata Campo ${VERSION}` });
  const { limpio, F, T, W, caja, lin, corta, X, img } = utilPDF(P);
  const A = 28.2,
    B = 583.7,
    E = d.estratos,
    barra = (y, s) => {
      caja(A, y, B - A, 15, G1, null);
      T(32.3, y + 10.3, s, 8.5, 1, [255, 255, 255]);
    };
  const ord = [...E].sort((a, b) => +a.de - +b.de);
  const dentro = (e, p) => p >= +e.de && p < +e.a;
  const Ns = s => (s.rech ? 'R' : String((+s.n2 || 0) + (+s.n3 || 0)));
  /* ---- página 1 ---- */
  const filas = ord.map(e => {
    const desc = descVisual(e);
    const col = [
      e.color && `${e.color.codigo}, ${e.color.nombre.toLowerCase()}`,
      e.mot
        ? `moteado ${e.mot.codigo}${e.motPct ? ' (' + e.motPct + ' %)' : ''}`
        : e.moteo === 'Con moteado'
          ? 'con moteado'
          : e.moteo
            ? 'sin moteado'
            : '',
      humT(e),
    ]
      .filter(Boolean)
      .join('; ');
    const spt = (d.spt || [])
      .filter(s => s.prof !== '' && (s.est ? capaN(d, s) === e.id : dentro(e, +s.prof)))
      .map(s => Ns(s) + (cruceS(d, s) === 'N' ? ' (interfase)' : ''));
    const con = [e.consis, e.penetro && `qp ${nz(e.penetro, 2)} kg/cm²`, spt.length && `N = ${spt.join(', ')}`]
      .filter(Boolean)
      .join('; ');
    const mu =
      d.muestras
        .filter(m => m.est === e.id)
        .map(m => `${m.n} ${m.tipo === 'Shelby' ? 'S' : m.tipo === 'Bloque' ? 'Bq' : m.tipo ? 'B' : ''}`.trim())
        .join(', ') || (e.toma === 'No' ? 'Sin muestra' : '');
    const L = [
      [nz(e.de)],
      [nz(e.a)],
      W(e.sucs || '', 34, 7, 1),
      W([litoT(e), fabT(e)].filter(Boolean).join(' / '), 67, 6.3),
      W(col, 56, 6.3),
      W(con, 59, 6.3),
      W(desc, 203, 6.5),
      W(mu, 43, 6.5),
    ];
    return { L, n: Math.max(1, ...L.map(l => Math.ceil((l.length * 7.1 - 0.5) / 22.2))) };
  });
  const pag = [[]];
  let u = 0;
  for (const f of filas) {
    f.n = Math.min(11, f.n);
    if (u + f.n > 11) {
      pag.push([]);
      u = 0;
    }
    pag[pag.length - 1].push(f);
    u += f.n;
  }
  const np = Math.max(pag.length, Math.ceil(d.muestras.length / 4) || 1);
  while (pag.length < np) pag.push([]);
  const xs = [28.2, 60.9, 93.6, 131.8, 203.8, 264.7, 328.4, 536.6, 583.7],
    ms = [28.2, 79.2, 144.5, 252.3, 453, 521, 583.7];
  pag.forEach((fs, ip) => {
    if (ip) P.addPage();
    caja(A, 24.4, B - A, 36.6, GL, G1, 1);
    caja(A, 24.4, 142, 36.6, [255, 255, 255], G1, 1);
    P.addImage(LOGO, 'PNG', 34, 26, 130, 31.8, 'logo', 'FAST');
    T(173.1, 39.5, 'REGISTRO DE CAMPO DE SONDEO EXPLORATORIO / APIQUE (NSR-10 TÍTULO H)', 10.5, 1, G1);
    T(
      173.1,
      51.8,
      'Formato Maestro STRATA ANDINA — Compatible con StrataLab (WGS84, SedLog y Remisiones)  |  Cód. SA-FC-SN-01',
      7.6,
      0,
      MU,
    );
    if (np > 1) T(B - 3, 71, `Hoja ${ip + 1} de ${np} del formato`, 7, 0, MU, 'right');
    barra(78, '1. IDENTIFICACIÓN DEL PROYECTO, LOCALIZACIÓN (WGS84 DECIMAL) Y DATOS DEL SONDEO');
    const h = 15.5,
      y1 = 109.7,
      fd = (d.fecha || '').split('-'),
      me = x => X(metodos(d).includes(x)),
      b = (v, n) => v || '_'.repeat(n);
    caja(A, y1, 99.2, h * 5, GL, null);
    caja(320, y1, 102, h * 5, GL, null);
    caja(127.4, y1, 192.6, h * 3, CR, null);
    const l = [
        'Proyecto / Obra:',
        'Titular / Cliente:',
        'Municipio / Dirección:',
        'Método exploración:',
        'Nivel Freático (NAF):',
      ],
      r = [
        'Fecha perforación:',
        'Sondeo / Apique N°:',
        'Latitud / Longitud (Dec.):',
        'Prof. total / Cota Z:',
        'Terminación (H.3.2.5):',
      ];
    const lv = [
      d.proyecto,
      d.titular,
      d.municipio,
      `${me('Barreno')} Barreno ${me('Percusión y lavado')} P. y lav. ${me('Rotación')} Rot. ${me('Apique')} Apique | SPT: ${(d.spt || []).length || 'no'}`,
      `${X(d.naf === 'No detectado')} No detectado  |  Ini: ${b(nz(d.nafIni), 4)} m  Est: ${b(nz(d.nafEst), 4)} m`,
    ];
    const te = x => X(d.term === x);
    const rv = [
      fd.length === 3 ? `${fd[2]} / ${fd[1]} / ${fd[0]}` : '___ / ___ / 202___',
      `${b(d.num, 6)} prov., cód. ${d.fijo}  (de ${b(d.total, 4)})`,
      `Lat: ${b(d.lat, 10)}  Lon: ${b(d.lon, 10)}`,
      `Prof: ${b(nz(d.prof), 6)} m  |  Z: ${b(nz(d.cota, 1), 7)} msnm`,
      `${te('Profundidad de diseño')} Prof. diseño  ${te('Rechazo')} Rechazo  ${te('Derrumbe')} Derrumbe`,
    ];
    for (let i = 0; i < 5; i++) {
      const y = y1 + h * i + 10.3;
      T(30.6, y, l[i], 7.5, 1, G1);
      T(322.4, y, r[i], 7.5, 1, G1);
      T(130, y, corta(lv[i], 188, 7.5), 7.5);
      T(424.5, y, corta(rv[i], 157, 7.3), 7.3);
    }
    [A, 127.4, 320, 422, B].forEach(x => lin(x, y1, x, y1 + h * 5));
    lin(A, y1 + h * 5, B, y1 + h * 5, G1, 0.8);
    barra(205, '2. PERFIL ESTRATIGRÁFICO DE CAMPO (DESCRIPCIÓN CONTINUA PARA COLUMNA SEDLOG EN STRATALAB)');
    caja(A, 236.5, B - A, 20.5, G2, null);
    [
      ['De', '(m)'],
      ['A', '(m)'],
      ['SUCS', 'Visual'],
      ['Litología / Fábrica', '(Clasto / Matriz)'],
      ['Color y', 'Humedad'],
      ['Consist. / Compac.', '(Penetr. / N-SPT)'],
      ['Descripción Geotécnica de Campo', '(Tamaño grano, Dmax clastos, matriz, raíces, rellenos, olor)'],
      ['Muestra', '(S / B)'],
    ].forEach((t, i) => {
      const m = (xs[i] + xs[i + 1]) / 2;
      T(m, 245, t[0], 7, 1, [255, 255, 255], 'center');
      T(m, 253.5, t[1], 7, 1, [255, 255, 255], 'center');
    });
    let y = 257,
      k = 0;
    const fila = (f, n) => {
      const hh = 22.2 * n;
      caja(A, y, B - A, hh, k % 2 ? [250, 250, 250] : [255, 255, 255], null);
      if (f)
        f.L.forEach((t, i) => {
          const c = i < 3 || i === 7,
            mx = Math.floor((hh + 0.5) / 7.1),
            q = t.slice(0, mx);
          if (t.length > mx) q[mx - 1] = q[mx - 1].slice(0, -1) + '…';
          const y0 = y + (hh - q.length * 7.1) / 2 + 5.6;
          q.forEach((s, j) =>
            T(
              c ? (xs[i] + xs[i + 1]) / 2 : xs[i] + 2.5,
              y0 + j * 7.1,
              s,
              i < 2 ? 7 : i === 2 ? 7 : 6.4,
              i === 2 ? 1 : 0,
              TX,
              c ? 'center' : 'left',
            ),
          );
        });
      y += hh;
      lin(A, y, B, y);
      k++;
    };
    let us = 0;
    fs.forEach(f => {
      fila(f, f.n);
      us += f.n;
    });
    while (us < 11) {
      fila(null, 1);
      us++;
    }
    xs.forEach(x => lin(x, 236.5, x, y));
    lin(A, y, B, y, G1, 0.8);
    barra(519, '3. CONTROL DE MUESTRAS EXTRAÍDAS (INSUMO PARA REMISIÓN AL LABORATORIO EN STRATALAB)');
    caja(A, 550, B - A, 14.4, G1, null);
    [
      'Muestra N°',
      'Profundidad (m)',
      'Tipo de Muestra',
      'Ensayos Solicitados (Marcar X)',
      'Sobretamaños >3" (%)',
      'Sellado / Rótulo',
    ].forEach((t, i) => T((ms[i] + ms[i + 1]) / 2, 559.6, t, 6.8, 1, [255, 255, 255], 'center'));
    for (let i = 0; i < 4; i++) {
      const y = 564.4 + 15.9 * i,
        m = d.muestras[ip * 4 + i],
        e = x => X(m && (m.ens || []).includes(x));
      caja(A, y, 51, 15.9, GL, null);
      const tp = m && (m.tipo === 'Cuchara partida' ? 'Bolsa' : m.tipo);
      T(53.7, y + 10.3, m ? m.n : d.muestras.length ? '' : `M-${i + 1}`, 7, 1, G1, 'center');
      T(111.8, y + 10.3, m ? `${b(nz(m.de), 5)} a ${b(nz(m.a), 5)}` : '_____ a _____', 7, 0, TX, 'center');
      T(146.5, y + 10.3, `${X(tp === 'Shelby')} Shelby  ${X(tp === 'Bolsa')} Bolsa  ${X(tp === 'Bloque')} Bloque`, 7);
      T(
        254.5,
        y + 10.3,
        `${e('SUCS/T200')} SUCS/T200  ${e('Qu')} Qu  ${X(m && (m.ens || []).some(x => /^Corte/.test(x)))} Corte UU/CD  ${e('Peso unitario/w')} γ/w`,
        7,
      );
      T(487, y + 10.3, m ? nz(m.sobre, 0) : '', 7, 0, TX, 'center');
      T(524, y + 10.3, `${X(m && m.paraf)} Parafina  ${X(m && m.rot)} OK`, 7);
      lin(A, y + 15.9, B, y + 15.9);
    }
    ms.forEach(x => lin(x, 550, x, 628));
    lin(A, 628, B, 628, G1, 0.8);
    caja(A, 645.7, 345.6, 62.5, CR, null);
    caja(A, 708.2, 345.6, 30.2, GL, null);
    caja(373.8, 708.2, B - 373.8, 30.2, GL, null);
    T(30.8, 654.5, '4. OBSERVACIONES DE CAMPO, RECHAZO / DRENAJE Y CHECKLIST FOTOGRÁFICO:', 7.5, 1, G1);
    const ft = x => d.fotos.filter(f => f.tipo === x).length,
      nf = ft('sondeo') + ft('suelo') + ft('muestra') + ft('color');
    T(
      30.8,
      664.4,
      `${X(nf >= 2)} Mín. 2 fotos del sondeo/muestras   ${X(d.hayPredio || ft('predio'))} Foto predio/estado actual   ${X(d.hayCol || ft('colindante'))} Fotos colindantes   ${X(d.lat && d.lon)} Coords. WGS84 dec.`,
      7,
    );
    T(30.8, 674, 'Notas (fábrica clasto/matriz, rellenos, humedad, taludes o fallas observadas en terreno):', 7);
    let nt = W(d.notas || '', 338, 6.5);
    if (nt.length > 4) {
      nt = nt.slice(0, 4);
      nt[3] = nt[3].slice(0, -22) + '… (sigue en la hoja 2)';
    }
    nt.forEach((s, i) => T(30.8, 682 + i * 7.1, s, 6.5));
    T(376.7, 654.5, 'CROQUIS DE UBICACIÓN DEL SONDEO (Norte ↑):', 7.5, 1, G1);
    if (d.croquis) img(d.croquis, 377, 657, 203, 49);
    const R = d.resp || {};
    T(
      30.8,
      720.3,
      `Profesional Responsable: ${R.nombre || ''}${R.titulo ? ' — ' + R.titulo : ''}${R.mp ? ' (MP ' + R.mp + ')' : ''}`,
      7,
      0,
      G1,
    );
    T(30.8, 730.6, `STRATA ANDINA  |  ${R.correo || ''}  |  ${R.cel || ''}`, 6.6, 0, G1);
    T(262, 730.6, 'Firma: __________________', 7, 0, G1);
    if (d.firmaP) img(d.firmaP, 298, 710, 73, 20);
    T(376.7, 716.5, 'Operador / Auxiliar de Campo:', 7);
    T(376.7, 725.5, `Nombre: ${d.operador || '___________________________'}`, 7);
    T(376.7, 734.7, 'Firma: ____________________________', 7);
    if (d.firmaO) img(d.firmaO, 470, 710, 105, 26);
    [A, 373.8, B].forEach(x => lin(x, 645.7, x, 738.4));
    lin(A, 708.2, B, 708.2);
    lin(A, 738.4, B, 738.4, G1, 0.8);
  });
  /* ---- anexos ---- */
  const cab = t => {
    P.addPage();
    P.addImage(LOGO, 'PNG', A, 24, 150, 36.7, 'logo', 'FAST');
    T(B, 41, t, 13, 1, G1, 'right');
    T(
      B,
      54,
      `Sondeo ${d.num || ''} (provisional), código ${d.fijo}  |  Anexo al formato SA-FC-SN-01`,
      8,
      0,
      MU,
      'right',
    );
    lin(A, 66, B, 66, G1, 1);
    T(A, 79, 'Proyecto:', 8, 1);
    T(A + 42, 79, corta(d.proyecto || '', 215, 8), 8);
    T(290, 79, 'Localización:', 8, 1);
    T(338, 79, corta(d.municipio || '', 243, 8), 8);
  };
  const trama = (m, x, y, w, h) => {
    P.saveGraphicsState();
    P.rect(x, y, w, h, null);
    P.clip();
    P.discardPath();
    caja(x, y, w, h, [255, 255, 255], null);
    const K = [40, 40, 40];
    P.setDrawColor(...K);
    P.setFillColor(...K);
    P.setLineWidth(0.5);
    let r = 0;
    if (m === 'Relleno antrópico')
      for (let k = -h; k < w + h; k += 9) {
        P.line(x + k, y + h, x + k + h, y);
        P.line(x + k, y, x + k + h, y + h);
      }
    else if (m === 'Arcilla') for (let k = 4; k < h; k += 5) P.line(x, y + k, x + w, y + k);
    else if (m === 'Limo') for (let k = 3; k < w; k += 5) P.line(x + k, y, x + k, y + h);
    else if (m === 'Arena')
      for (let k = 4; k < h; k += 6, r++)
        for (let j = 3 + (r % 2) * 4; j < w; j += 8) P.circle(x + j, y + k, 0.55, 'F');
    else if (m === 'Grava')
      for (let k = 6; k < h + 5; k += 11, r++)
        for (let j = 5 + (r % 2) * 6; j < w + 5; j += 12) P.circle(x + j, y + k, 3.6, 'S');
    else if (m === 'Capa vegetal')
      for (let k = 9; k < h + 8; k += 11, r++)
        for (let j = 6 + (r % 2) * 6; j < w + 5; j += 12) {
          P.line(x + j, y + k, x + j, y + k - 6);
          P.line(x + j, y + k, x + j - 3, y + k - 4);
          P.line(x + j, y + k, x + j + 3, y + k - 4);
        }
    else if (m === 'Ceniza volcánica')
      for (let k = 6; k < h + 5; k += 9, r++)
        for (let j = 6 + (r % 2) * 6; j < w + 4; j += 12) {
          P.line(x + j - 2.5, y + k - 4, x + j, y + k);
          P.line(x + j, y + k, x + j + 2.5, y + k - 4);
        }
    else if (m === 'Suelo residual / saprolito')
      for (let k = 5; k < h + 8; k += 8, r++)
        for (let j = 2 + (r % 2) * 7; j < w; j += 14) {
          P.line(x + j, y + k, x + j + 6, y + k - 4);
          P.circle(x + j + 10, y + k - 2, 0.5, 'F');
        }
    else if (m === 'Suelo orgánico')
      for (let k = 2; k < h + 9; k += 8, r++) {
        P.line(x, y + k, x + w, y + k);
        for (let j = 4 + (r % 2) * 5; j < w; j += 10) P.circle(x + j, y + k + 4, 1.1, 'F');
      }
    else if (m === 'Depósito aluvial')
      for (let k = 5; k < h + 4; k += 9, r++)
        for (let j = 6 + (r % 2) * 5; j < w + 4; j += 12) P.ellipse(x + j, y + k, 3.6, 1.7, 'S');
    else if (m === 'Depósito coluvial')
      for (let k = 7; k < h + 6; k += 9, r++)
        for (let j = 5 + (r % 2) * 5; j < w + 4; j += 12)
          P.triangle(x + j - 3, y + k, x + j + 3, y + k - 1, x + j - 0.5, y + k - 5, 'S');
    else if (m === 'Turba')
      for (let k = 5; k < h + 4; k += 7, r++)
        for (let j = 1 + (r % 2) * 6; j < w; j += 12) {
          P.line(x + j, y + k, x + j + 7, y + k);
          P.line(x + j + 1.5, y + k + 2, x + j + 5.5, y + k + 2);
        }
    else if (m === 'Roca')
      for (let k = 0; k < h; k += 8, r++) {
        P.line(x, y + k, x + w, y + k);
        for (let j = (r % 2) * 8; j < w; j += 16) P.line(x + j, y + k, x + j, y + k + 8);
      }
    P.restoreGraphicsState();
    caja(x, y, w, h, null, TX, 0.6);
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const val = ord.filter(e => e.de !== '' && e.a !== '' && +e.a > +e.de);
  if (val.length) {
    const cx = [28.2, 62.2, 102.2, 156.2, 200.2, 218.2, 412.2, 450.2, 583.7],
      Y0 = 116,
      Y1 = 690,
      H = Y1 - Y0;
    const nec = val.map(e => {
      const t = W(
        [descVisual(e), e.consis && 'Consistencia o compacidad: ' + e.consis.toLowerCase() + '.']
          .filter(Boolean)
          .join(' '),
        186,
        8,
      );
      return {
        e,
        t,
        h: Math.max(t.length * 9.4 + 9, (e.color ? 22 : 0) + (e.mot ? 22 : e.moteo ? 11 : 0) + (humT(e) ? 11 : 0) + 9),
      };
    });
    const gr = [[]];
    let s = 0;
    nec.forEach(n => {
      n.h = Math.min(n.h, H);
      if (s + n.h > H) {
        gr.push([]);
        s = 0;
      }
      gr[gr.length - 1].push(n);
      s += n.h;
    });
    gr.forEach((g, ig) => {
      cab('COLUMNA ESTRATIGRÁFICA');
      const z0 = +g[0].e.de,
        z1 = Math.max(...g.map(n => +n.e.a)),
        S = H / (z1 - z0),
        Yz = z => Y0 + (z - z0) * S;
      caja(A, 88, B - A, 28, GL, TX, 0.6);
      [
        'Prof.\n(m)',
        'Perfil',
        'Muestra',
        'N-SPT',
        '',
        'Descripción del suelo',
        'SUCS\nvisual',
        'Color Munsell\ny humedad',
      ].forEach((t, i) => {
        const q = t.split('\n');
        q.forEach((v, j) => T((cx[i] + cx[i + 1]) / 2, 104.5 + (j - (q.length - 1) / 2) * 9.5, v, 8, 1, TX, 'center'));
      });
      caja(A, Y0, B - A, H, null, TX, 0.6);
      cx.slice(1, -1).forEach(x => lin(x, Y0, x, Y1, TX, 0.5));
      lin(cx[5], 88, cx[5], 116, GL, 1);
      const dz = z1 - z0 > 24 ? 5 : z1 - z0 > 12 ? 2 : z1 - z0 > 5 ? 1 : 0.5,
        cot = [...new Set([z0, ...g.map(n => +n.e.a)])];
      for (let z = Math.ceil(z0 / dz) * dz; z <= z1 + 1e-6; z += dz) {
        lin(cx[1] - 4, Yz(z), cx[1], Yz(z), TX, 0.5);
        if (cot.every(c => Math.abs(Yz(c) - Yz(z)) > 10)) T(cx[0] + 4, Yz(z) + 2.8, nz(z, 1), 7.5, 0, MU);
      }
      let uy = -99;
      cot.forEach(c => {
        let y = Yz(c) + 2.8;
        if (c === z0) y = Y0 + 8;
        if (c === z1) y = Y1 - 3;
        if (y - uy < 8) y = uy + 8;
        uy = y;
        T(cx[0] + 4, Math.min(y, Y1 - 2), nz(c), 8, 1);
      });
      // filas: altura natural si cabe el texto; si no, se amplían y una guía las une con su cota
      let hs = g.map(n => Math.max(n.h, (+n.e.a - +n.e.de) * S)),
        ex = hs.reduce((a, b) => a + b, 0) - H;
      if (ex > 0) {
        const so = hs.map((v, i) => v - g[i].h),
          t = so.reduce((a, b) => a + b, 0) || 1;
        hs = hs.map((v, i) => v - (so[i] * ex) / t);
      } else hs[hs.length - 1] -= ex;
      let y = Y0;
      g.forEach((n, i) => {
        const e = n.e,
          a = Yz(+e.de),
          b = Yz(+e.a);
        if (e.lito && e.origen) {
          trama(e.lito, cx[1], a, 28, b - a);
          trama(e.origen, cx[1] + 28, a, 12, b - a);
        } else trama(e.lito || e.origen, cx[1], a, 40, b - a);
        n.t.slice(0, Math.floor((hs[i] - 2) / 9.4)).forEach((v, j) => T(cx[5] + 4, y + 11 + j * 9.4, v, 8));
        T((cx[6] + cx[7]) / 2, y + 11, e.sucs || '', 8.5, 1, TX, 'center');
        let q = y + 5;
        const sw = (c, p) => {
          caja(cx[7] + 5, q, 26, 13, rgb(c.hex), TX, 0.5);
          T(cx[7] + 36, q + 6, p + c.codigo, 8, 1);
          T(cx[7] + 36, q + 14, corta(c.nombre, 93, 7), 7, 0, MU);
          q += 22;
        };
        if (e.color) sw(e.color, '');
        if (e.mot) sw(e.mot, 'Moteado ');
        else if (e.moteo) {
          T(cx[7] + 5, q + 5, e.moteo, 7.5);
          q += 11;
        }
        if (humT(e) && hs[i] >= q - y + 6) T(cx[7] + 5, q + 5, corta(`Humedad: ${humT(e)}`, 125, 7.5), 7.5);
        y += hs[i];
        if (i < g.length - 1) {
          lin(cx[1], b, cx[4], b, TX, 0.35);
          lin(cx[4], b, cx[5], y, TX, 0.6);
          lin(cx[5], y, B, y, TX, 0.6);
        }
      });
      let um = -99;
      d.muestras
        .filter(m => m.de !== '' && m.a !== '' && +m.a > z0 && +m.de < z1)
        .sort((a, b) => a.de - b.de)
        .forEach(m => {
          const a = Yz(Math.max(z0, +m.de)),
            b = Yz(Math.min(z1, +m.a)),
            inal = ['Shelby', 'Bloque'].includes(m.tipo);
          caja(cx[2] + 1, a, 5, Math.max(2, b - a), inal ? G1 : [255, 255, 255], G1, 0.7);
          let t = Math.min(Math.max((a + b) / 2 + 1, um + 18), Y1 - 10);
          um = t;
          T(cx[2] + 9, t, m.n, 8, 1);
          T(cx[2] + 9, t + 7.5, m.tipo === 'Cuchara partida' ? 'Cuchara' : m.tipo || '', 6.8);
        });
      um = -99;
      (d.spt || [])
        .filter(q => q.prof !== '' && +q.prof >= z0 && +q.prof <= z1)
        .sort((a, b) => a.prof - b.prof)
        .forEach(q => {
          const fz = finS(q);
          if (fz !== null) caja(cx[3] + 1, Yz(+q.prof), 3, Math.max(2, Yz(Math.min(z1, fz)) - Yz(+q.prof)), MU, null);
          const t = Math.min(
            Math.max(Yz(+q.prof) + (fz === null ? 3 : ((Math.min(z1, fz) - q.prof) / 2) * S), um + 18),
            Y1 - 10,
          );
          um = t;
          T((cx[3] + cx[4]) / 2, t, `N = ${Ns(q)}`, 8, 1, TX, 'center');
          T(
            (cx[3] + cx[4]) / 2,
            t + 7.5,
            [q.n1, q.n2, q.n3].map(v => (v === '' || v == null ? '-' : v)).join(' / '),
            6.8,
            0,
            TX,
            'center',
          );
        });
      const nv = d.nafEst !== '' && d.nafEst != null ? d.nafEst : d.nafIni;
      if (d.naf === 'Detectado' && nv !== '' && nv != null && +nv >= z0 && +nv <= z1) {
        const w = Yz(+nv),
          BL = [29, 78, 137];
        lin(cx[1], w, cx[2], w, BL, 1.1);
        P.setFillColor(255, 255, 255);
        P.triangle(cx[1] + 16, w - 7, cx[1] + 24, w - 7, cx[1] + 20, w, 'FD');
      }
      T(
        A,
        703,
        `Nivel freático: ${d.naf === 'Detectado' ? `inicial ${nz(d.nafIni) || '-'} m${d.nafIniH ? ' (' + d.nafIniH.replace('T', ' ') + ')' : ''}; estabilizado ${nz(d.nafEst) || '-'} m${d.nafEstH ? ' (' + d.nafEstH.replace('T', ' ') + ')' : ''}` : d.naf ? d.naf.toLowerCase() : 'sin registrar'}.  Fin del sondeo: ${nz(d.prof) || '-'} m${d.term ? ', ' + d.term.toLowerCase() : ''}.`,
        7.5,
      );
      T(
        A,
        713,
        'Barra llena: muestra inalterada. Barra vacía: muestra alterada. N de campo, sin corregir; barra gris: tramo del SPT. Escala vertical proporcional en el perfil. Franja derecha del perfil: origen.',
        7,
        2,
        MU,
      );
      const tp = tramosP(d);
      if (tp) T(A, 723, corta(`Perforación: ${tp}.`, B - A, 7.5), 7.5);
      if (g.some(n => n.e.sucs))
        T(
          A,
          733,
          `SUCS y nombre del suelo: clasificación visual y manual en campo, ${NORMA_VISUAL}. No provienen de laboratorio; donde haya ensayo, manda el laboratorio.`,
          7.5,
        );
      if (gr.length > 1) T(B, 713, `Tramo ${ig + 1} de ${gr.length}`, 7, 0, MU, 'right');
    });
  }
  let y = 0;
  const esp = h => {
    if (y + h > 712) {
      cab('LECTURA DE COLOR Y FOTOS');
      y = 100;
    }
  };
  const tit = s => {
    esp(40);
    T(A, y, s, 9.5, 1, G1);
    lin(A, y + 4, B, y + 4, OR, 0.7);
    y += 17;
  };
  cab('LECTURA DE COLOR Y FOTOS');
  y = 100;
  if (origenGPS(d)) {
    T(
      A,
      y - 7,
      `Coordenadas del sondeo: ${origenGPS(d)}${d.nmea?.archivo ? '. Archivo: ' + d.nmea.archivo : ''}.`,
      7.5,
    );
    y += 10;
  }
  tit('Lectura de color Munsell');
  const co = [
    [A, 'Estrato'],
    [88, 'Munsell'],
    [165, 'Origen'],
    [318, 'Propuesta de la app'],
    [425, 'ΔE'],
    [455, 'Entre fotos'],
    [513, 'Calibración'],
  ];
  caja(A, y - 9, B - A, 13, GL, null);
  co.forEach(([x, t]) => T(x + 2, y, t, 7.5, 1));
  y += 12;
  ord.forEach((e, i) =>
    [
      ['', e.color],
      [' (mot.)', e.mot],
    ].forEach(([s, c]) => {
      if (!c) return;
      esp(14);
      const l = c.lectura;
      T(co[0][0] + 2, y, `E${i + 1}${s}`, 7.5, 1);
      T(co[1][0] + 2, y, c.codigo, 7.5, 1);
      T(co[2][0] + 2, y, l ? `Foto (${l.fotos.length}), confirmado` : 'Comparación visual con carta', 7.5);
      if (l) {
        T(co[3][0] + 2, y, l.propuestas[0].codigo, 7.5);
        T(co[4][0] + 2, y, nz(l.dE, 1), 7.5);
        T(co[5][0] + 2, y, `${nz(l.disp, 1)} (${l.estado})`, 7.5);
        T(
          co[6][0] + 2,
          y,
          l.curva === 'sin calibrar' ? 'Sin calibrar' : l.curva === 'calibración' ? 'Celular' : 'Gris en foto',
          7.5,
        );
      }
      lin(A, y + 4, B, y + 4);
      y += 13;
    }),
  );
  y += 3;
  W(
    'Color estimado. Las lecturas por foto usan fondo blanco como referencia y se comparan con los datos de renotación Munsell; el responsable confirma la ficha. ΔE: diferencia entre lo medido y la ficha confirmada (CIEDE2000). «Entre fotos»: mayor diferencia entre las fotos de una misma lectura; tolerancia provisional. Los colores impresos son orientativos.',
    B - A,
    7,
    2,
  ).forEach(s => {
    esp(9);
    T(A, y, s, 7, 2, MU);
    y += 8.5;
  });
  y += 12;
  if (d.muestras.length) {
    tit('Rótulos de las muestras');
    W(d.muestras.map(m => `${m.n} = ${rotulo(d, m)}`).join('    '), B - A, 8.5, 1).forEach(s => {
      esp(11);
      T(A, y, s, 8.5, 1);
      y += 11;
    });
    W(
      'El número del sondeo es provisional y se define en StrataLab. El rótulo escrito en la muestra no cambia.',
      B - A,
      7,
      2,
    ).forEach(s => {
      esp(9);
      T(A, y, s, 7, 2, MU);
      y += 9;
    });
    y += 8;
  }
  if (d.historia) {
    tit('Historial del sondeo');
    W(d.historia + '.', B - A, 8).forEach(s => {
      esp(10);
      T(A, y, s, 8);
      y += 10;
    });
    y += 8;
  }
  // ensayos sin casilla en el formato, y qué pasó con cada muestra
  const sinCasilla = x => !['SUCS/T200', 'Qu', 'Corte', 'Peso unitario/w'].includes(x),
    ad = d.muestras
      .map(m => {
        const en = (m.ens || []).filter(sinCasilla);
        return [
          m.n,
          [
            m.tipo === 'Cuchara partida' ? 'Tomada con cuchara partida y empacada en bolsa.' : '',
            tomaT(m),
            en.length ? `Ensayos pedidos sin casilla: ${en.join(', ').toLowerCase()}.` : '',
          ]
            .filter(Boolean)
            .join(' '),
        ];
      })
      .filter(x => x[1]);
  if (ad.length) {
    tit('Muestras: datos que no caben en el formato');
    ad.forEach(([n, t]) => {
      W(`${n}: ${t}`, B - A, 8).forEach(s => {
        esp(10);
        T(A, y, s, 8);
        y += 10;
      });
      y += 2;
    });
    y += 8;
  }
  const cz = [
    ...(d.spt || [])
      .filter(s => cruceS(d, s))
      .map(s => {
        const g = nE(d, sigue(d, s.est).id);
        return `SPT de ${nz(s.prof)} a ${nz(finS(s))} m: ${cruceS(d, s) === 'N' ? `cruza de E${g - 1} a E${g}. N = ${Ns(s)} mezcla los dos suelos.` : `solo el asiento quedó en E${g - 1}. N = ${Ns(s)} corresponde a E${g}.`}`;
      }),
    ...d.muestras
      .filter(m => cruzaM(d, m))
      .map(m => {
        const g = nE(d, sigue(d, m.est).id);
        return `${m.n}, de ${nz(m.de)} a ${nz(m.a)} m: contiene suelo de E${g - 1} y E${g}.`;
      }),
  ];
  if (cz.length) {
    tit('Ensayos y muestras en interfases');
    cz.forEach(s => {
      esp(11);
      T(A, y, s, 8);
      y += 11;
    });
    y += 8;
  }
  if (d.notas && W(d.notas, 338, 6.5).length > 4) {
    tit('Notas completas');
    W(d.notas, B - A, 8).forEach(s => {
      esp(10);
      T(A, y, s, 8);
      y += 10;
    });
    y += 10;
  }
  if (d.fotos.length) {
    const pe = f => ord.findIndex(e => e.id === f.est),
      kt = ['sondeo', 'suelo', 'color', 'muestra'];
    d = { ...d, fotos: [...d.fotos].sort((a, b) => pe(a) - pe(b) || kt.indexOf(a.tipo) - kt.indexOf(b.tipo)) };
    tit('Registro fotográfico');
    const TP = {
        sondeo: 'Sondeo',
        suelo: 'Suelo',
        muestra: 'Muestra',
        color: 'Lectura de color',
        predio: 'Predio',
        colindante: 'Colindante',
      },
      w = (B - A - 16) / 3;
    for (let i = 0; i < d.fotos.length; i += 3) {
      esp(150);
      d.fotos.slice(i, i + 3).forEach((f, j) => {
        const x = A + j * (w + 8);
        caja(x, y, w, 118, [246, 248, 247], LN);
        img(f.vista || f.data, x + 1, y + 1, w - 2, 116);
        const ie = ord.findIndex(e => e.id === f.est);
        T(
          x,
          y + 127,
          corta(
            `${i + j + 1}. ${TP[f.tipo] || ''}${f.m ? ' ' + f.m : ''}${ie >= 0 ? ', estrato ' + (ie + 1) : ''}${f.med?.length ? ': ' + medT(f) : ''}${f.cap ? ': ' + f.cap : ''}`,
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
    lin(A, 750, B, 750, [200, 208, 203], 0.5);
    T(
      306,
      760,
      `STRATA ANDINA  |  Sondeo ${d.num || ''}  |  ${fch(d.fecha)}  |  Página ${i} de ${n}`,
      7.5,
      0,
      MU,
      'center',
    );
  }
  return P;
}
