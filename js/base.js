const $ = (q, r = document) => r.querySelector(q),
  H = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* ---- almacenamiento ---- */
let db = null,
  mem = new Map(),
  cur = null,
  tmr = null;
const abrirDB = () =>
  new Promise(ok => {
    try {
      const r = indexedDB.open('strataCampo', 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('s', { keyPath: 'id' });
        r.result.createObjectStore('cfg');
      };
      r.onsuccess = () => {
        db = r.result;
        ok();
      };
      r.onerror = () => ok();
    } catch (e) {
      ok();
    }
  });
const tx = (st, m, f) =>
  new Promise((ok, ko) => {
    const t = db.transaction(st, m),
      r = f(t.objectStore(st));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => ko(t.error);
  });
const todos = async () => (db ? tx('s', 'readonly', s => s.getAll()) : [...mem.values()]);
const poner = async d => (db ? tx('s', 'readwrite', s => s.put(d)) : mem.set(d.id, structuredClone(d)));
const quitar = async id => (db ? tx('s', 'readwrite', s => s.delete(id)) : mem.delete(id));
let CFG = { resp: RESP0, operador: '', Rw: 0.9, Rg: 0.18, k: null, kFecha: null, kGris: null, firma: '' };
const guardarCfg = async () => {
  if (db) await tx('cfg', 'readwrite', s => s.put(CFG, 'cfg'));
};
async function guardar(ya) {
  clearTimeout(tmr);
  const f = async () => {
    if (!cur) return;
    cur.upd = Date.now();
    const c = cur;
    try {
      await poner(c);
      est('Guardado');
    } catch (e) {
      est('No se pudo guardar');
      aviso('No se pudo guardar. Libere espacio en el celular y exporte un respaldo.');
    }
  };
  if (ya) return f();
  est('Guardando…');
  tmr = setTimeout(f, 400);
}
const est = t => {
  const e = $('#est');
  if (e) e.textContent = t;
};
function aviso(t) {
  const e = $('#toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => e.classList.remove('on'), 3500);
}
function dialogo(html, bot = [['Cerrar', null]]) {
  return new Promise(ok => {
    const d = $('#dlg');
    d.innerHTML = `<div class="db">${html}</div><div class="row fin">${bot.map(([t], i) => `<button class="btn ${i === bot.length - 1 ? 'pri' : ''}" data-i="${i}">${t}</button>`).join('')}</div>`;
    d.oncancel = () => ok(null);
    d.addEventListener('elige', e => ok(e.detail), { once: true });
    d.onclick = e => {
      const b = e.target.closest('.fin [data-i]');
      if (b) {
        const v = bot[+b.dataset.i][1],
          r = typeof v === 'function' ? v() : v;
        if (r === undefined) return;
        d.close();
        ok(r);
      }
    };
    d.showModal();
  });
}
/* ---- campos ---- */
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o),
  set = (o, p, v) => {
    const k = p.split('.'),
      l = k.pop();
    k.reduce((a, q) => a[q], o)[l] = v;
  };
const cam = (l, k, t = 'text', x = '') =>
  `<label class="fld"><span>${l}</span><input data-k="${k}" type="${t === 'num' ? 'number' : t}" ${t === 'num' ? 'inputmode="decimal" step="any"' : ''} value="${H(get(cur, k))}" ${x}></label>`;
const selo = (l, k, o) => {
  const v = get(cur, k),
    op = a => a.map(x => `<option ${x === v ? 'selected' : ''}>${H(x)}</option>`).join('');
  return `<label class="fld"><span>${l}</span><select data-k="${k}"><option value=""></option>${
    Array.isArray(o)
      ? op(o)
      : Object.entries(o)
          .map(([g, a]) => `<optgroup label="${g}">${op(a)}</optgroup>`)
          .join('')
  }</select></label>`;
};
const chips = (l, k, o, multi) => {
  const v = get(cur, k);
  return `<fieldset class="fld"><legend>${l}</legend><div class="chips">${o.map(x => `<label><input type="${multi ? 'checkbox' : 'radio'}" name="${k}" data-c="${k}" value="${H(x)}" ${(multi ? (v || []).includes(x) : v === x) ? 'checked' : ''}><span>${H(x)}</span></label>`).join('')}</div></fieldset>`;
};
const chk = (l, k) =>
  `<label class="chk"><input type="checkbox" data-b="${k}" ${get(cur, k) ? 'checked' : ''}> ${l}</label>`;
/* ---- editor ---- */
const nuevoE = () => {
  const u = [...cur.estratos].sort((a, b) => a.a - b.a).pop();
  return {
    id: uid(),
    de: u ? u.a : '0',
    a: '',
    esp: '',
    perf: u?.perf || '',
    w: '',
    wm: '',
    dmax: '',
    lito: '',
    origen: '',
    fabrica: [],
    fabE: '',
    raro: '',
    raroPor: '',
    sucs: '',
    humedad: '',
    plast: '',
    consis: '',
    penetro: '',
    desc: '',
    v: nuevoV(),
    color: null,
    moteo: '',
    mot: null,
    motPct: '',
    toma: '',
  };
};
function colorHTML(i, k, t) {
  const c = cur.estratos[i][k];
  return `<div class="col">${c ? `<i style="background:${c.hex}"></i><div><b>${c.codigo}</b> ${H(c.nombre)}<br><span class="mu">${c.lectura ? `Por foto, estimado. ${c.lectura.estado === 'repetible' ? 'Fotos repetibles' : 'Fotos: ' + c.lectura.estado} (ΔE ${nz(c.lectura.disp, 1)})` : 'Comparación visual con carta'}</span></div>` : `<div class="mu">${t}: sin registrar</div>`}<div class="row"><button class="btn ${c ? '' : 'pri'}" data-a="foto" data-i="${i}" data-k="${k}">${c ? 'Repetir' : 'Leer con foto'}</button><button class="btn" data-a="carta" data-i="${i}" data-k="${k}">Elegir de la carta</button>${c ? `<button class="btn dan" data-a="sincolor" data-i="${i}" data-k="${k}">Quitar</button>` : ''}</div></div>`;
}
/* ---- fotos ---- */
const cargarImg = u =>
  new Promise((ok, ko) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ko(new Error('img'));
    i.src = u;
  });
async function reducir(file, mx, q) {
  const u = URL.createObjectURL(file);
  try {
    const i = await cargarImg(u),
      k = Math.min(1, mx / Math.max(i.naturalWidth, i.naturalHeight)),
      c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k);
    c.height = Math.round(i.naturalHeight * k);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  } finally {
    URL.revokeObjectURL(u);
  }
}
async function exif(file) {
  const o = { fecha: '', flash: null };
  try {
    const b = new DataView(await file.slice(0, 262144).arrayBuffer());
    if (b.getUint16(0) !== 0xffd8) return o;
    let p = 2;
    while (p + 4 < b.byteLength) {
      const m = b.getUint16(p),
        L = b.getUint16(p + 2);
      if (m === 0xffe1 && b.getUint32(p + 4) === 0x45786966) {
        const t = p + 10,
          le = b.getUint16(t) === 0x4949,
          u16 = x => b.getUint16(t + x, le),
          u32 = x => b.getUint32(t + x, le);
        const ifd = x => {
            const f = {};
            for (let i = 0, n = u16(x); i < n; i++) {
              const e = x + 2 + i * 12;
              f[u16(e)] = e;
            }
            return f;
          },
          f0 = ifd(u32(4));
        if (f0[0x8769] !== undefined) {
          const fe = ifd(u32(f0[0x8769] + 8));
          if (fe[0x9209] !== undefined) o.flash = !!(u16(fe[0x9209] + 8) & 1);
          if (fe[0x9003] !== undefined) {
            const s = u32(fe[0x9003] + 8);
            let r = '';
            for (let i = 0; i < 16; i++) r += String.fromCharCode(b.getUint8(t + s + i));
            if (/^\d{4}:\d\d:\d\d \d\d:\d\d$/.test(r) && r[0] !== '0')
              o.fecha = `${r.slice(8, 10)}/${r.slice(5, 7)}/${r.slice(0, 4)} ${r.slice(11)}`;
          }
        }
        return o;
      }
      if ((m & 0xff00) !== 0xff00 || m === 0xffda) break;
      p += 2 + L;
    }
  } catch (e) {}
  return o;
}
