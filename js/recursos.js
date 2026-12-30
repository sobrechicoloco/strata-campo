/* Logo y fuentes de los PDF. Se leen de img/ y fuentes/; para cambiar el logo, reemplace img/logo.png */
let LOGO = '',
  FUENTES = null;
const aTexto = b =>
  new Promise((ok, ko) => {
    const l = new FileReader();
    l.onload = () => ok(l.result);
    l.onerror = () => ko(l.error);
    l.readAsDataURL(b);
  });
async function cargarRecursos() {
  if (LOGO && FUENTES) return;
  const leer = async u => {
    const r = await fetch(u);
    if (!r.ok) throw new Error('Falta ' + u);
    return aTexto(await r.blob());
  };
  const [l, ...f] = await Promise.all(
    ['img/logo.png', ...['Regular', 'Bold', 'Italic'].map(n => `fuentes/StrataTexto-${n}.ttf`)].map(leer),
  );
  LOGO = 'data:image/png;base64,' + l.split(',')[1];
  FUENTES = Object.fromEntries(['Regular', 'Bold', 'Italic'].map((n, i) => [n, f[i].split(',')[1]]));
}
