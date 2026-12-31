/* ---- respaldos y datos de versiones anteriores ---- */
const okImg = u => (/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(u || '') ? u : ''),
  limpId = x => String(x ?? '').replace(/[^\w]/g, '');
function sanear(d) {
  d = structuredClone(d);
  const F = a =>
    (Array.isArray(a) ? a : [])
      .filter(f => okImg(f?.data) && OP.foto[f.tipo])
      .map(f => {
        const o = { ...f, id: limpId(f.id), est: limpId(f.est) };
        if (f.med) o.med = limpiarMed(f.med);
        if (f.vista) o.vista = okImg(f.vista);
        if (f.niv) o.niv = limpiarNiv(f.niv);
        return o;
      });
  d.id = limpId(d.id);
  if (d.pid) d.pid = limpId(d.pid);
  ['croquis', 'firmaP', 'firmaO'].forEach(k => {
    if (d[k]) d[k] = okImg(d[k]);
  });
  d.fotos = F(d.fotos);
  if (esPr(d)) {
    const n = nuevoP();
    for (const k in n) if (d[k] === undefined) d[k] = n[k];
    proyectoAlDia(d);
    d.plan.extra = d.plan.extra.map(e => ({ k: limpId(e.k), t: String(e.t) }));
    return d;
  }
  const n = esS(d) ? nuevoS(nuevoP(), 'campo') : nuevoPt(nuevoP(), 'campo', d.t);
  for (const k in n) if (d[k] === undefined) d[k] = n[k];
  d.fotosArch = F(d.fotosArch);
  if (esS(d)) {
    [...d.fotos, ...d.fotosArch].forEach(f => {
      if (f.m && !/^M-\d+$/.test(f.m)) delete f.m;
    });
    d.muestras.forEach(m => {
      m.est = limpId(m.est);
      if (m.spt) m.spt = limpId(m.spt);
    });
    d.spt = Array.isArray(d.spt) ? d.spt : [];
    d.spt.forEach((q, i) => {
      q.id = limpId(q.id) || 'q' + i;
      q.est = limpId(q.est);
    });
  }
  if (!/^[2-9A-Z]{4}$/.test(d.fijo)) d.fijo = codigo();
  if (esPt(d)) {
    d.rel = limpId(d.rel);
    if (d.ori) d.ori = limpiarO(d.ori);
    if (d.par) d.par = limpiarPar(d.par, d.t);
    if (!/^[A-Z]-\d+$/.test(d.cod)) d.cod = d.t + '-0';
    TP[d.t].c.forEach(([k, , , m]) => {
      if (m && !Array.isArray(d[k])) d[k] = [];
    });
  } else {
    d.estratos.forEach(e => {
      e.id = limpId(e.id);
      if (e.sucs && !validoSUCS(e.sucs)) e.sucs = '';
      e.v = limpiarV(e.v);
      if (e.sim) e.sim = { h: limpId(e.sim.h), e: limpId(e.sim.e), t: String(e.sim.t || '') };
      if (e.sucsR) e.sucsR = limpiarSUCS(e.sucsR);
      for (const k of ['color', 'mot']) {
        const c = e[k];
        if (c) {
          const f = Color.ficha(c.h, c.v, c.c);
          if (!f) e[k] = null;
          else Object.assign(c, { codigo: f.codigo, nombre: f.nombre, hex: f.hex });
        }
      }
    });
    d.muestras.forEach((m, i) => {
      if (!/^M-\d+$/.test(m.n)) m.n = 'M-' + (i + 1);
    });
  }
  d.versiones = (Array.isArray(d.versiones) ? d.versiones : []).filter(v => v?.datos && Array.isArray(v.datos.fotos));
  if (esS(d)) porCapas(d);
  return d;
}
const valido = d =>
  d && /^\w+$/.test(d.id || '') && (esPr(d) || (d.pid && (esS(d) ? Array.isArray(d.estratos) : esPt(d) && TP[d.t])));
/* 0.3 y anteriores: sondeos sueltos y recorridos con sus puntos, unidos por el nombre del proyecto */
function convertir(V, ya = []) {
  const G = new Map(),
    out = [];
  for (const d of V) {
    const k = (d.proyecto || '').trim();
    G.has(k) || G.set(k, []);
    G.get(k).push(d);
  }
  for (const [k, L] of G) {
    let p = ya.find(x => esPr(x) && x.inmueble === k && k);
    const a = L.find(x => x.titular) || L[0];
    if (!p) {
      p = nuevoP({ tipo: 'Otro', inmueble: k, municipio: a.municipio || '', depto: '', titular: a.titular || '' });
      p.plan.listo = '';
    }
    out.push(p);
    const nH = [],
      usar = (h, n) => {
        const l = letra(h);
        const libre = !nH.some(x => numH(x) === n) && /^[A-Z]-\d+$/.test(n);
        if (libre) {
          if (esS(h)) h.num = n;
          else h.cod = n;
          p.max[l] = Math.max(p.max[l] || 0, +n.split('-')[1]);
        } else {
          const m = HS;
          HS = nH;
          numerar(p, h);
          HS = m;
        }
        nH.push(h);
      };
    for (const d of L.sort(
      (a, b) =>
        (a.clase === 'visita') - (b.clase === 'visita') ||
        String(a.num).localeCompare(String(b.num), 'es', { numeric: true }),
    )) {
      const f = /^\d{4}-\d\d-\d\d$/.test(d.fecha) ? d.fecha : hoy();
      if (d.clase !== 'visita') {
        const { proyecto, titular, municipio, total, ...r } = d,
          h = { ...nuevoS(p, 'campo'), ...r, clase: 'sondeo', pid: p.id, inicio: f, dia: f };
        h.fotos = (d.fotos || []).filter(x => !['predio', 'colindante'].includes(x.tipo));
        p.fotos.push(...(d.fotos || []).filter(x => ['predio', 'colindante'].includes(x.tipo)));
        h.mMax = Math.max(0, ...(h.muestras || []).map(m => +String(m.n).slice(2) || 0));
        usar(h, d.num || '');
      } else {
        p.dias[f] = {
          hora: d.hora || '',
          clima: d.clima || '',
          lluvia: d.lluvia || '',
          acomp: d.acomp || '',
          notas: '',
        };
        ['entorno', 'evento', 'topo', 'anoLleno', 'informo', 'notas', 'croquis', 'firmaP'].forEach(c => {
          if (d[c] && !p[c]) p[c] = d[c];
        });
        if (d.topoOk) p.topoOk = true;
        Object.entries(d.rev || {}).forEach(([c, v]) => {
          p.rev[c] = v;
          p.revF[c] = f;
        });
        Object.assign(p.hist, d.hist);
        p.fotos.push(...(d.fotos || []).filter(x => ['predio', 'colindante'].includes(x.tipo)));
        for (const q of d.puntos || []) {
          if (!TP[q.t]) continue;
          const h = {
            ...nuevoPt(p, 'campo', q.t),
            ...q,
            clase: 'punto',
            pid: p.id,
            inicio: f,
            dia: f,
            rel: String(q.rel || '').replace('s:', ''),
          };
          h.fotos = (d.fotos || []).filter(x => x.est === q.id);
          usar(h, q.cod);
        }
      }
    }
    out.push(...nH);
  }
  return out;
}
async function actualizarDatos() {
  const T = await todos(),
    V = T.filter(d => !esPr(d) && !d.pid);
  if (!V.length) return;
  if (db) await tx('cfg', 'readwrite', s => s.put(V, 'antes_v04'));
  for (const d of convertir(V, T)) await poner(d);
  for (const d of V) if (d.clase === 'visita') await quitar(d.id);
  aviso('Sus registros anteriores ya están organizados por proyecto.');
}
async function importarRespaldo(file) {
  try {
    const o = JSON.parse(await file.text());
    if (o.respaldo !== 'strata-campo') throw 0;
    if (esPlan(o)) return recibirPlan(o);
    const T = await todos();
    let L =
      o.v === 2
        ? o.registros
        : convertir(
            (o.sondeos || []).filter(
              d => d && /^\w+$/.test(d.id || '') && Array.isArray(d.clase === 'visita' ? d.puntos : d.estratos),
            ),
            T,
          );
    if (!Array.isArray(L)) throw 0;
    const ya = new Map(T.map(d => [d.id, d]));
    let n = 0,
      v = 0;
    for (const d of L) {
      if (!valido(d)) continue;
      const a = ya.get(d.id);
      if (a && a !== d && a.upd >= d.upd) {
        v++;
        continue;
      }
      // lo registrado en campo nunca se cambia por un hito sin empezar
      if (a?.inicio && !d.inicio) {
        v++;
        continue;
      }
      await poner(sanear(d));
      n++;
    }
    aviso(`Importados: ${n}. Ya estaban al día: ${v}.`);
    inicio();
  } catch (x) {
    console.error(x);
    aviso('Ese archivo no es un respaldo de esta app.');
  }
}
