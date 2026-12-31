/* ¿Está extraño? Avisa qué suelos conviene ensayar. La app propone el motivo; quien está en campo decide.
   Donde haya ensayo, manda el laboratorio: aquí solo hay clasificación visual y manual. */
function senales(e) {
  const S = [],
    v = e.v || {},
    s = e.sucs || '',
    p = pctV(e),
    pon = (t, ...ens) => S.push({ t, ens });
  if (e.lito === 'Roca' || e.origen === 'Capa vegetal') return S; // la capa vegetal se retira
  if (e.sucsR?.base === 'F' && e.sucsR.org !== 'si' && !e.sim) {
    const q = pasoSUCS(e.sucsR, e.origen);
    if (q.parcial) pon('las pruebas manuales no cuadran entre sí', 'SUCS/T200', 'Límites de Atterberg');
    else if (q.n === 1) pon('se identificó con una sola prueba manual', 'SUCS/T200', 'Límites de Atterberg');
    else if (q.s?.length > 1 && !s.includes('/'))
      pon(`las pruebas cuadran con ${q.s.join(' y ')}`, 'SUCS/T200', 'Límites de Atterberg');
  }
  if (s.includes('/') && s !== 'OL/OH') pon(`quedó en símbolo fronterizo, ${s}`, 'SUCS/T200', 'Límites de Atterberg');
  if (p && p.f >= 45 && p.f <= 55) pon('está cerca del límite entre suelo fino y grueso', 'SUCS/T200');
  if (/^O|^PT/.test(s))
    pon('es orgánico: suele ser muy compresible', 'Materia orgánica', 'Límites de Atterberg', 'Peso unitario/w');
  else if (v.olor === 'Orgánico')
    pon('huele a orgánico, pero el símbolo no lo es', 'Materia orgánica', 'Límites de Atterberg');
  if (v.olor === 'Inusual') pon('tiene un olor inusual: puede estar contaminado. Evite tocarlo sin guantes');
  if ((e.fabrica || []).includes('Con planos lisos'))
    pon(
      'tiene planos lisos: puede ser expansivo o haberse movido antes',
      'Límites de Atterberg',
      'Expansión',
      'Corte drenado y saturado',
    );
  else if (s === 'CH') pon('es arcilla de alta plasticidad: puede ser expansiva', 'Límites de Atterberg', 'Expansión');
  if (['Muy blanda', 'Blanda'].includes(e.consis))
    pon(`es ${e.consis.toLowerCase()}: puede tener poca resistencia y asentarse`, 'Peso unitario/w', 'Qu');
  if (
    /^(S[WPM]|ML)/.test(s) &&
    e.humedad === 'Saturada' &&
    ['Muy suelta', 'Suelta', 'Muy blanda', 'Blanda'].includes(e.consis)
  )
    pon('está saturado y flojo: revise si puede licuarse en un sismo', 'SUCS/T200', 'Peso unitario/w');
  if (e.origen === 'Ceniza volcánica')
    pon(
      'es ceniza volcánica: al secarse cambia. Mande la muestra sellada y pida no secarla antes',
      'Límites de Atterberg',
      'Peso unitario/w',
      'Colapso al mojarse',
    );
  return S;
}
const ensayosS = e => OP.ens.filter(x => senales(e).some(s => s.ens.includes(x)));
const motivos = e =>
  senales(e)
    .map(s => s.t.split(/[.:]/)[0])
    .join('; ');
/* ensayos que normalmente piden muestra inalterada */
const INALT = [
    'Peso unitario/w',
    'Qu',
    'Corte',
    'Corte drenado y saturado',
    'Consolidación',
    'Colapso al mojarse',
    'Expansión',
  ],
  inalterada = m => ['Shelby', 'Bloque'].includes(m.tipo),
  alterada = m => ['Bolsa', 'Cuchara partida'].includes(m.tipo),
  sirve = (m, x) => !INALT.includes(x) || !alterada(m);
/* qué ensayos sugeridos faltan, en qué muestra caben y cuáles no caben en ninguna */
function porPedir(d, e) {
  const ms = d.muestras.filter(m => m.est === e.id),
    faltan = ensayosS(e).filter(x => !ms.some(m => (m.ens || []).includes(x) && sirve(m, x))),
    m = ms.find(inalterada) || ms.find(m => !alterada(m)) || ms[0];
  return { ms, m, caben: m ? faltan.filter(x => sirve(m, x)) : [], no: m ? faltan.filter(x => !sirve(m, x)) : faltan };
}
/* recuadro que se actualiza mientras se llena el estrato */
function senalesHTML(d, e) {
  const S = senales(e);
  if (!S.length) return '';
  const { ms, m, caben, no } = porPedir(d, e),
    en = ensayosS(e),
    ina = no.filter(x => INALT.includes(x));
  return `<div class="nota"><b>Conviene mandarlo al laboratorio</b><ul>${S.map(s => `<li>${mayus(s.t)}.</li>`).join('')}</ul>${en.length ? `<p>Ensayos que ayudan: ${en.join(', ')}.</p>` : ''}${ms.length ? '' : '<p>No tiene muestra.</p>'}${ina.length ? `<p>Para ${ina.join(', ')} tome Shelby o bloque: ${ms.length ? 'la muestra que tiene es alterada' : 'piden muestra inalterada'}.</p>` : ''}${caben.length ? `<button class="btn" data-a="pedirE" data-i="${d.estratos.indexOf(e)}">Pedir en ${H(m.n)}: ${caben.join(', ')}</button>` : ''}</div>`;
}
const campoRaro = (d, e, r) =>
  `<h3>¿Va al laboratorio?</h3><div id="sn${e.id}">${senalesHTML(d, e)}</div>${chips('¿Le ve algo extraño?', r + 'raro', ['No', 'Sí'])}${e.raro === 'Sí' ? `<label class="fld"><span>Qué le parece extraño. Sale en el PDF</span><textarea data-k="${r}raroPor">${H(e.raroPor)}</textarea></label>` : ''}`;
/* avisos de la revisión */
function revisarRaro(d, e) {
  const a = [],
    S = senales(e),
    ms = d.muestras.filter(m => m.est === e.id);
  if (e.raro === 'Sí' && !(e.raroPor || '').trim()) a.push('dice que está extraño, pero no por qué.');
  if (S.length && !ms.length) a.push(`conviene ensayarlo y no tiene muestra: ${motivos(e)}.`);
  else if (e.raro === 'Sí' && !ms.length) a.push('está marcado como extraño y no tiene muestra.');
  else if ((S.length || e.raro === 'Sí') && !ms.some(m => m.ens?.length))
    a.push('conviene ensayarlo, pero su muestra no tiene ensayos pedidos.');
  return a;
}
Object.assign(A, {
  pedirE(b) {
    const { m, caben } = porPedir(cur, cur.estratos[b.dataset.i]);
    if (!m) return;
    m.ens = ensDe(m).filter(x => (m.ens || []).includes(x) || caben.includes(x));
    guardar();
    editor();
  },
});
