# Strata Campo

App de campo para estudios de suelos. Funciona sin señal. Genera los formatos SA-FC-SN-01 y SA-FC-GR-01 en PDF y un archivo para StrataLab.

## Publicar en GitHub Pages
1. Cree un repositorio **público** llamado `strata-campo`, vacío.
2. En «Add file > Upload files», arrastre **el contenido** de esta carpeta, no la carpeta. `index.html` debe quedar en la raíz.
3. En «Settings > Pages», elija «Deploy from a branch», rama `main`, carpeta `/ (root)`.
4. En uno o dos minutos la app queda en `https://SU-USUARIO.github.io/strata-campo/`.
5. Ábrala en el celular con Chrome y espere el aviso «Lista para usar sin señal». Después, en el menú, «Agregar a pantalla principal».
6. Entre a **Ajustes** y escriba el responsable. Se guarda solo en ese celular.

## Actualizar
1. Suba el archivo que cambió, en su misma carpeta.
2. **Suba también `js/version.js` con un número nuevo.** Sin eso, los celulares siguen usando la versión anterior.
3. En el celular, abra la app con señal. Cuando avise que hay una versión nueva, ciérrela y vuelva a abrirla.

## Qué no se debe subir
El repositorio es público. No suba respaldos, archivos de StrataLab, PDF de clientes ni datos personales. Los proyectos y las fotos viven solo en el celular: exporte un respaldo al terminar cada jornada.

## Cómo se organiza
- **Proyecto:** se identifica por tipo de estudio, inmueble, municipio y titular.
- **Plan:** se hace en StrataLab, en el computador. Aquí se recibe con «Recibir plan»: a qué se va, qué sondeos hacer y qué llevar. Nunca cambia lo ya registrado.
- **Visita de campo:** una por proyecto, separada por fechas. Lo que no estaba planeado queda como imprevisto. Lo que no se hace pide motivo.
- **Hito:** un sondeo, grieta, agua, movimiento, relieve, talud o elemento del entorno. Si se vuelve a él otro día, «Actualizar hoy» guarda completa la versión anterior y pide qué se cambia.
- **Sondeo por estratos:** cada estrato reúne descripción, color, moteado, fotos del suelo y si se tomó muestra. Las muestras y sus fotos se registran dentro de su estrato. La profundidad final se llena con la base del último.
- **SPT:** se registran dentro del estrato donde empiezan, los que hagan falta. `profundidad` es el inicio; los primeros 15 cm son de asiento y N cuenta los 30 siguientes. Si el tramo de N cruza a otro estrato, queda marcado como interfase.
- **Numeración:** `S-1`, `G-1` son provisionales. El código fijo de 4 caracteres no cambia y es el que se escribe en las muestras (`TZVW-M1`). El número definitivo se asigna en StrataLab.

## Dónde está cada cosa
| Archivo | Qué hace |
|---|---|
| `index.html` | Página y orden en que se cargan los archivos |
| `css/estilos.css` | Colores y tamaños |
| `img/logo.png` | Logo de la app y de los PDF |
| `datos/munsell.js` | Las 319 fichas de color |
| `sw.js` | Uso sin señal |
| `js/version.js` | **Número de versión** y lista de archivos sin señal |
| `js/configuracion.js` | Opciones de los formularios: litología, SUCS, tipos de muestra, ensayos |
| `js/recursos.js` | Carga el logo y las fuentes del PDF |
| `js/color.js` | Cálculo del color Munsell a partir de la foto |
| `js/pdf-sondeo.js` | PDF del sondeo SA-FC-SN-01 y columna estratigráfica |
| `js/stratalab.js` | Archivo JSON para StrataLab y revisión del sondeo |
| `js/base.js` | Guardado en el celular, avisos, diálogos y campos |
| `js/lectura-color.js` | Pantalla para leer el color y carta Munsell |
| `js/acciones.js` | Qué hace cada botón, dibujo a mano y Ajustes |
| `js/hitos.js` | **Tipos de hito y sus campos** (grieta, agua, talud…) y revisión mínima |
| `js/pdf-visita.js` | PDF de la visita SA-FC-GR-01 |
| `js/gps.js` | GPS del celular e importación NMEA |
| `js/proyecto.js` | Datos de proyecto, hitos, versiones e historial |
| `js/revision.js` | Qué falta y qué revisar; mínimos de la NSR-10 |
| `js/pantallas.js` | Pantallas de inicio, proyecto, plan e hito |
| `js/sondeo.js` | Estratos, muestras y SPT |
| `js/fabrica.js` | Litología amarrada al SUCS, origen y guía de fábrica |
| `js/extrano.js` | Avisa qué suelos conviene mandar al laboratorio y por qué |
| `js/muestras.js` | Qué pasó con cada muestra y aviso de colapso |
| `js/plan.js` | Recibe el plan de StrataLab y lista qué llevar |
| `js/sucs.js` | Clasificación visual INV E-102: paso a paso, nombre del suelo, descripción y suelos similares |
| `js/navegacion.js` | Botón Atrás, registrar y exportar |
| `js/respaldo.js` | Importar respaldos y convertir datos viejos |
| `js/declinacion.js` | Declinación magnética (WMM2025) |
| `js/orientacion.js` | Rumbo e inclinación con los sensores |
| `js/medir-foto.js` | Medir sobre la foto y paralaje |
| `js/camara-nivel.js` | Cámara con nivel |
| `js/inicio.js` | Arranque de la app |
| `docs/METODOS.md` | Cómo mide color, coordenadas, ángulos, fotos y paralaje |
| `docs/JSON_STRATALAB.md` | Contenido del archivo para StrataLab |

Para agregar un campo a un hito, edite `TP` en `js/hitos.js`: el formulario, el PDF y el JSON se actualizan solos. Si crea un archivo nuevo, agréguelo a `index.html` y a la lista de `js/version.js`.

Terceros: jsPDF (MIT, `js/lib/`), fuente derivada de Carlito (OFL, `fuentes/`), WMM2025 (NOAA/BGS, dominio público).
