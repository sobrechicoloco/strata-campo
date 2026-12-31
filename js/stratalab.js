/* Intercambio con StrataLab. Al cambiar el esquema, suba ESQUEMA y actualice README.md */
const ESQUEMA = '0.16';
const num = v => (v === '' || v == null || isNaN(v) ? null : +v);
/* la imagen va dentro del archivo; vista es la misma foto con las medidas dibujadas */
const imagen = f => ({ data: f.data, vista: f.vista || null });
/* las fotos de un vecino que no autorizó no salen ni en este archivo ni en el PDF */
const sinPermiso = h => h.t === 'E' && h.permiso === 'No';
function aJSON(p, L) {
  const KG = 98.0665,
    lista = L.filter(esS).sort(ordenH),
    pts = L.filter(esPt).sort(ordenH);
  const comun = h => ({
    codigo_campo: h.fijo,
    numero_provisional: numH(h),
    numero_definitivo: null,
    origen: h.origen === 'plan' ? 'planeado' : 'imprevisto',
    objetivo: h.objetivo || null,
    sitio_previsto: sitioT(h) ? { lat: num(h.latPlan), lon: num(h.lonPlan) } : null,
    fuera_del_plan: !!h.fueraPlan,
    estado: h.inicio ? 'registrado' : h.motivo ? 'no realizado' : 'pendiente',
    motivo_no_realizado: h.motivo || null,
    registros: historial(h).map(v => ({ fecha: v.fecha, tipo: v.tipo, motivo: v.motivo || null, cambios: v.cambios })),
  });
  const col = c =>
    c
      ? {
          munsell: c.codigo,
          hue: c.h,
          value: c.v,
          chroma: c.c,
          nombre: c.nombre,
          estado: 'estimado',
          origen: c.lectura ? 'foto' : 'visual',
          lectura: c.lectura
            ? {
                lab_d65: c.lectura.lab.map(x => +x.toFixed(2)),
                propuestas: c.lectura.propuestas.map(q => ({ munsell: q.codigo, dE00: +q.dE.toFixed(2) })),
                dE00_ficha: +c.lectura.dE.toFixed(2),
                dE00_entre_fotos: +c.lectura.disp.toFixed(2),
                repetibilidad: c.lectura.estado,
                calibracion: c.lectura.curva,
                reflectancia_blanco: c.lectura.Rw,
                fotos: c.lectura.fotos.map(f => ({
                  id: f.id,
                  flash: f.flash,
                  puntos: f.marcas,
                  exponente: +f.k.toFixed(4),
                  lab_d65: f.lab.map(x => +x.toFixed(2)),
                })),
              }
            : null,
        }
      : null;
  return {
    esquema: 'strata-perforacion',
    version: ESQUEMA,
    app: VERSION,
    exportado: new Date().toISOString(),
    alcance: `Descripción e identificación visual y manual en campo, ${NORMA_VISUAL}. Donde haya ensayo, manda el laboratorio.`,
    unidades: {
      longitud: 'm',
      esfuerzo: 'kPa',
      peso_unitario: 'kN/m3',
      contenido: '%',
      coordenadas: 'WGS84 grados decimales',
    },
    proyecto: {
      uuid: p.id,
      tipo_estudio: p.tipo || null,
      inmueble: p.inmueble || null,
      municipio: p.municipio || null,
      departamento: p.depto || null,
      titular: p.titular || null,
      evento: p.evento || null,
      entorno: p.entorno || null,
      responsable: p.resp || null,
      fotos: p.fotos.map(f => ({ id: f.id, tipo: f.tipo, cap: f.cap || null, fecha: f.fecha || null, ...imagen(f) })),
    },
    visita: {
      plan_listo: p.plan.listo || null,
      herramientas_cargadas: p.cargado || [],
      jornadas: hidV(p, L).jornadas.map(j => ({
        fecha: j.fecha,
        hora_llegada: j.hora || null,
        clima: j.clima || null,
        ultima_lluvia: j.lluvia || null,
        acompanante: j.acomp || null,
        notas: j.notas || null,
      })),
      topografo: p.topo || null,
      topografia_amarrada: !!p.topoOk,
      observaciones: p.notas || null,
      revision: itemsRV(p).map(r => ({
        clave: r[0],
        texto: r[1],
        resultado: p.rev[r[0]] || null,
        fecha: p.revF[r[0]] || null,
        anteriores: (p.revAnt[r[0]] || []).map(x => ({ fecha: x.f, resultado: x.r })),
      })),
      historia: {
        informante: p.informo || null,
        anio_llenos: p.anoLleno || null,
        respuestas: HI.map(r => ({ clave: r[0], texto: r[1], resultado: p.hist[r[0]] || null })),
      },
    },
    puntos: pts.map(h => {
      const v = vectorG(h),
        q = caudal(h),
        r = L.find(x => x.id === h.rel);
      return {
        ...comun(h),
        uuid: h.id,
        tipo: TP[h.t].n,
        lat: num(h.lat),
        lon: num(h.lon),
        precision_gps_m: num(h.prec),
        ubicacion: gpsJSON(h),
        medida_con_cinta: h.ref || null,
        orientacion: oriJSON(h),
        medidas_indirectas: parJSON(h),
        medidas_en_foto: h.fotos.flatMap(f => medJSON(f).map(m => ({ foto: f.id, ...m }))),
        relacionado_con: r ? r.fijo : null,
        datos: {
          ...Object.fromEntries(
            TP[h.t].c.map(([k, , o, m]) => [k, o === 'num' ? num(h[k]) : m ? h[k] || [] : h[k] || null]),
          ),
          ...(h.t === 'G'
            ? {
                movimiento_aparente_mm: v ? +v.d.toFixed(1) : null,
                angulo_movimiento_grados: v ? +v.ang.toFixed(1) : null,
              }
            : {}),
          ...(h.t === 'A' ? { caudal_l_s: q === null ? null : +q.toFixed(4) } : {}),
        },
        observaciones: h.obs || null,
        fotos: sinPermiso(h) ? [] : h.fotos.map(f => ({ id: f.id, cap: f.cap || null, ...imagen(f) })),
        fotos_sin_permiso: sinPermiso(h) ? h.fotos.length : 0,
      };
    }),
    sondeos: lista.map(d => {
      const E = [...d.estratos].sort((a, b) => a.de - b.de),
        S = d.fijo,
        ide = e => `${S}/E${E.indexOf(e) + 1}`,
        en = z => {
          const e = E.find(e => z !== null && z >= +e.de && z < +e.a);
          return e ? ide(e) : null;
        };
      return {
        ...comun(d),
        uuid: d.id,
        profundidad_prevista: num(d.profPlan),
        fecha: d.fecha || null,
        metodo: metodos(d),
        lat: num(d.lat),
        lon: num(d.lon),
        precision_gps_m: num(d.prec),
        ubicacion: gpsJSON(d),
        cota_msnm: num(d.cota),
        profundidad_final: num(d.prof),
        terminacion: d.term || null,
        nivel_freatico: {
          estado: d.naf || 'Sin registrar',
          inicial: num(d.nafIni),
          inicial_hora: d.nafIniH || null,
          estabilizado: num(d.nafEst),
          estabilizado_hora: d.nafEstH || null,
        },
        responsable: d.resp || null,
        operador: d.operador || null,
        notas: d.notas || null,
        estratos: E.map(e => ({
          id: ide(e),
          uuid: e.id,
          techo: num(e.de),
          base: num(e.a),
          espesor: num(espesor(e)),
          perforacion: e.perf || null,
          litologia: e.lito || null,
          origen_geologico: e.origen || null,
          fabrica: e.fabrica || [],
          fabrica_espesor_mm: num(e.fabE),
          sucs_visual: e.sucs || null,
          sucs_nombre: nombreSUCS(e) || null,
          sucs_norma: e.sucs ? NORMA_VISUAL + ' (visual y manual)' : null,
          sucs_metodo: e.sucs ? (e.sim ? 'por similitud' : e.sucsR ? 'paso a paso' : 'directo') : null,
          similar_a: e.sim ? { sondeo: e.sim.h, uuid_estrato: e.sim.e } : null,
          sucs_respuestas: e.sucsR || null,
          humedad: e.humedad || null,
          humedad_campo_pct: num(e.w),
          humedad_campo_metodo: (e.w !== '' && e.wm) || null,
          consistencia_compacidad: e.consis || null,
          plasticidad: e.plast || null,
          penetrometro_kPa: num(e.penetro) === null ? null : +(e.penetro * KG).toFixed(1),
          dmax_mm: num(e.dmax),
          visual: visualJSON(e.v),
          descripcion: e.desc || null,
          descripcion_completa: descVisual(e) || null,
          color: col(e.color),
          moteado_presente: e.moteo ? e.moteo === 'Con moteado' : null,
          moteado: e.mot ? { ...col(e.mot), porcentaje: num(e.motPct) } : null,
          extrano: e.raro ? e.raro === 'Sí' : null,
          extrano_motivo: (e.raro === 'Sí' && e.raroPor) || null,
          senales_app: senales(e).map(s => ({ motivo: s.t, ensayos_sugeridos: s.ens })),
          muestra_tomada: e.toma ? e.toma === 'Sí' : null,
          muestras: d.muestras.filter(m => m.est === e.id).map(m => `${S}/${m.n}`),
        })),
        spt: (d.spt || []).map((q, i) => ({
          id: `${S}/SPT${i + 1}`,
          estrato: E.some(e => e.id === q.est) ? ide(E.find(e => e.id === q.est)) : en(num(q.prof)),
          profundidad: num(q.prof),
          fin: finS(q) === null ? null : +finS(q).toFixed(2),
          interfase: cruceS(d, q) === 'N' ? 'N mezcla dos estratos' : cruceS(d, q) ? 'solo el asiento' : null,
          estrato_siguiente: cruceS(d, q) ? ide(sigue(d, q.est)) : null,
          estrato_de_N:
            cruceS(d, q) === 'N' || !E.some(e => e.id === q.est) ? null : ide(E.find(e => e.id === capaN(d, q))),
          muestras: d.muestras.filter(m => m.spt === q.id).map(m => `${S}/${m.n}`),
          golpes: [num(q.n1), num(q.n2), num(q.n3)],
          rechazo: !!q.rech,
          N_campo: q.rech || num(q.n2) === null || num(q.n3) === null ? null : +q.n2 + +q.n3,
        })),
        muestras: d.muestras.map(m => ({
          id: `${S}/${m.n}`,
          rotulo: rotulo(d, m),
          estrato: E.some(e => e.id === m.est) ? ide(E.find(e => e.id === m.est)) : en(num(m.de)),
          techo: num(m.de),
          base: num(m.a),
          cruza_interfase: cruzaM(d, m),
          estrato_siguiente: cruzaM(d, m) ? ide(sigue(d, m.est)) : null,
          tipo: m.tipo || null,
          ensayos_solicitados: m.ens || [],
          sobretamano_pct: num(m.sobre),
          parafinada: !!m.paraf,
          rotulada: !!m.rot,
          ...tomaJSON(m),
          laboratorio: null,
        })),
        fotos: d.fotos.map(f => ({
          id: f.id,
          camara: f.niv ? { paralela_a: f.niv.modo, desvio_grados: f.niv.e } : null,
          medidas: medJSON(f),
          tipo: f.tipo,
          estrato: f.est && E.some(e => e.id === f.est) ? ide(E.find(e => e.id === f.est)) : null,
          muestra: f.m ? `${S}/${f.m}` : null,
          descripcion: f.cap || null,
          fecha: f.fecha || null,
          ...imagen(f),
        })),
        parametros_diseno: [],
      };
    }),
  };
}
function revisar(d) {
  const f = [],
    a = [],
    E = [...d.estratos].filter(e => e.de !== '' && e.a !== '').sort((x, y) => x.de - y.de),
    n2 = v => (+v).toFixed(2).replace('.', ',');
  [
    ['proyecto', 'el proyecto'],
    ['titular', 'el titular'],
    ['municipio', 'el municipio'],
    ['fecha', 'la fecha'],
    ['num', 'el número del sondeo'],
    ['lat', 'la latitud'],
    ['lon', 'la longitud'],
    ['prof', 'la profundidad final en metros'],
    ['term', 'el motivo de terminación'],
    ['naf', 'el nivel freático (detectado o no)'],
  ].forEach(([k, t]) => {
    if (d[k] === '' || d[k] == null) f.push('Falta ' + t + '.');
  });

  if (d.naf === 'Detectado') {
    if (!d.nafIni && !d.nafEst) f.push('Falta la profundidad del nivel freático.');
    if ((d.nafIni && !d.nafIniH) || (d.nafEst && !d.nafEstH))
      a.push('El nivel freático no tiene fecha y hora de lectura.');
  }
  if (d.gps?.calidad === 'dudosa') a.push('La ubicación es dudosa. Repita la lectura o use topografía.');
  if (!d.estratos.length) f.push('No hay estratos.');
  d.estratos.forEach((e, i) => {
    const t = `Estrato ${i + 1}: `;
    if (e.de === '' || e.a === '') f.push(t + 'faltan profundidades.');
    else if (+e.a <= +e.de) f.push(t + 'la base debe ser más profunda que el techo.');
    if (!e.perf)
      f.push(
        t +
          'falta el tipo de perforación.' +
          ((d.metodo || []).length > 1 ? ` Antes marcó: ${d.metodo.join(', ')}.` : ''),
      );
    if (!vacio(e.w) && !e.wm) a.push(t + 'tiene humedad medida, pero no dice con qué.');
    if (+e.w < 0) f.push(t + 'la humedad medida no puede ser negativa.');
    if (!e.lito && !SIN_LITO.includes(e.origen)) f.push(t + 'falta la litología. Sale al clasificar el suelo.');
    if (!e.humedad) f.push(t + 'falta la humedad; sin ella el color no es comparable.');
    if (!e.color) a.push(t + 'no tiene color Munsell.');
    if (!e.moteo) a.push(t + 'no dice si tiene moteado.');
    if (e.moteo === 'Con moteado' && !e.mot) a.push(t + 'falta el color del moteado.');
    if (!e.toma) a.push(t + 'no dice si se tomó muestra.');
    if (!d.fotos.some(f => f.est === e.id)) a.push(t + 'no tiene fotos.');
    if (!e.sucs && e.lito !== 'Roca' && !SIN_LITO.includes(e.origen)) a.push(t + 'falta la clasificación visual.');
    if (e.sucs && e.lito !== litoDe(e.sucs))
      f.push(
        t +
          `la litología dice ${e.lito.toLowerCase() || 'nada'}, y el SUCS es ${e.sucs}. Quite el símbolo o clasifique otra vez.`,
      );
    [...revisarVisual(e), ...revisarFab(e), ...revisarRaro(d, e)].forEach(x => a.push(t + x));
    if (e.sucs === 'CH' && ['No plástica', 'Baja', 'Media'].includes(e.plast))
      a.push(t + `dice CH (plasticidad alta), pero la plasticidad descrita es ${e.plast.toLowerCase()}.`);
    if (e.sucs === 'CL' && e.plast === 'Alta') a.push(t + 'dice CL, pero la plasticidad descrita es alta.');
    for (const c of [e.color, e.mot])
      if (c && c.lectura && c.lectura.estado !== 'repetible')
        a.push(t + `las fotos de ${c.codigo} difieren entre sí (${c.lectura.estado}).`);
  });
  if (E.length && +E[0].de > 0) f.push(`La descripción empieza en ${n2(E[0].de)} m y no en la superficie.`);
  E.forEach((e, i) => {
    if (!i) return;
    const b = +E[i - 1].a,
      g = +e.de - b;
    if (g > 0.001) f.push(`Hay un vacío entre ${n2(b)} y ${n2(e.de)} m.`);
    if (g < -0.001) f.push(`Hay un traslapo entre ${n2(e.de)} y ${n2(b)} m.`);
  });
  if (E.length && d.prof && Math.abs(Math.max(...E.map(e => +e.a)) - d.prof) > 0.001)
    f.push('El último estrato no llega a la profundidad final, o la supera.');
  d.muestras.forEach(m => {
    const s = d.estratos.find(e => e.id === m.est);
    if (!s) f.push(`${m.n}: falta decir de qué estrato es.`);
    else if (m.de !== '' && s.de !== '' && s.a !== '' && (+m.de < +s.de || +m.de >= +s.a))
      f.push(
        `${m.n}: empieza en ${n2(m.de)} m, fuera del estrato ${d.estratos.indexOf(s) + 1} (${n2(s.de)} a ${n2(s.a)} m).`,
      );
    else if (m.a !== '' && s.a !== '' && +m.a > +s.a + 0.001)
      a.push(`${m.n}: cruza la interfase y tiene dos suelos. Indique al laboratorio qué parte ensayar.`);
    if (m.de === '' || m.a === '') f.push(`${m.n}: faltan profundidades.`);
    else {
      if (+m.a <= +m.de) f.push(`${m.n}: la profundidad final debe ser mayor que la inicial.`);
      if (d.prof && +m.a > +d.prof + 0.6) a.push(`${m.n}: queda por debajo del final del sondeo.`);
    }
    if (recupMal(m)) a.push(`${m.n}: ${recupT(m).charAt(0).toLowerCase() + recupT(m).slice(1)}`);
    if (!m.tipo) f.push(`${m.n}: falta el tipo de muestra.`);
    else if (alterada(m)) {
      const q = (m.ens || []).filter(x => INALT.includes(x));
      if (q.length)
        a.push(`${m.n}: es alterada y pide ${q.join(', ')}. Para medir el suelo natural hace falta Shelby o bloque.`);
    }
    if (['Shelby', 'Bloque'].includes(m.tipo) && !m.paraf) a.push(`${m.n}: inalterada sin parafina marcada.`);
  });
  d.estratos.forEach((e, i) => {
    if (e.perf === 'Percusión y lavado' && e.color && !d.muestras.some(m => m.est === e.id))
      a.push(
        `Estrato ${i + 1}: el color se registró con lavado y sin muestra recuperada. El agua lava los finos y puede cambiar el color.`,
      );
  });
  (d.spt || []).forEach((q, i) => {
    const s = d.estratos.find(e => e.id === q.est);
    if (q.prof === '') f.push(`SPT ${i + 1}: falta dónde empieza.`);
    else if (!s) f.push(`SPT de ${n2(q.prof)} m: falta decir de qué estrato es.`);
    else if (s.de !== '' && s.a !== '' && (+q.prof < +s.de || +q.prof >= +s.a))
      f.push(
        `SPT de ${n2(q.prof)} m: empieza fuera del estrato ${d.estratos.indexOf(s) + 1} (${n2(s.de)} a ${n2(s.a)} m).`,
      );
    else if (cruceS(d, q) === 'N')
      a.push(`SPT de ${n2(q.prof)} m: cruza la interfase. N mezcla dos suelos; no lo asigne a uno solo.`);
    if (!q.rech && [q.n1, q.n2, q.n3].some(v => v === '' || v == null))
      f.push(`SPT ${i + 1}: faltan golpes o marcar rechazo.`);
  });
  d.estratos.forEach((e, i) => {
    if (e.perf === 'Apique' && (d.spt || []).some(q => q.est === e.id))
      a.push(`Estrato ${i + 1}: es un apique y tiene ensayos SPT. Revise el tipo de perforación.`);
  });
  if (!d.firmaP) a.push('Falta la firma del profesional responsable.');
  return { f, a };
}
/* porcentajes, granos, finos y olor de la descripción visual */
function visualJSON(v = {}) {
  const t = x => (vacio(x) ? null : x);
  return {
    grava_pct: num(v.g),
    arena_pct: num(v.a),
    finos_pct: num(v.f),
    tamanos_grava: v.tg || [],
    tamanos_arena: v.ta || [],
    angulosidad: v.ang || [],
    forma: t(v.forma),
    dureza: t(v.dur),
    mayores_75mm: v.gui || [],
    resistencia_seca: t(v.seco),
    dilatancia: t(v.agua),
    tenacidad: t(v.ten),
    olor: t(v.olor),
    cementacion: t(v.cem),
    reaccion_hcl: t(v.hcl),
  };
}
