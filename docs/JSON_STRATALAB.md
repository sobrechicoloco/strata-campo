# Archivo para StrataLab

## JSON `strata-perforacion` 0.16
Cada muestra trae qué le pasó: `hincado`, `golpes_tubo`, `martillo_kg`, `caida_cm`, `avance_cm`, `recuperado_cm`, `lugar_toma`, `novedades` y `relato_toma`. Vacío es `null`; «No sé» es una respuesta. La app no califica la muestra. En las casas vecinas, `datos.sistema` dice de qué son. Cada hito trae `sitio_previsto` y `fuera_del_plan`.

Las fotos van dentro del archivo, así que no hace falta mandar el respaldo: `proyecto.fotos[]` (predio y colindantes), `puntos[].fotos[]` y `sondeos[].fotos[]` traen `id`, `data` (`data:image/jpeg;base64,...`) y `vista`, la foto con las medidas dibujadas, o `null`. En una casa vecina la app pide el permiso antes de la foto; con el permiso, la foto va siempre. Si no autorizó, `fotos` sale vacío y `fotos_sin_permiso` dice cuántas hay. En `visita.revision[]`, la clave `mineria` dice si hay minería cercana.

## Plan que recibe la app
Un JSON con `respaldo: "strata-campo"`, `v: 2` y `registros`: un proyecto y sus hitos sin empezar (sin `inicio`, `motivo` ni versiones).
- **Proyecto:** `id`, `clase: "proyecto"`, `upd` (milisegundos; distingue un plan viejo), `tipo`, `inmueble`, `municipio`, `depto`, `titular`, `entorno` y `plan: { listo, para, herr: [], rev: {}, extra: [] }`. `para` dice a qué se va. `herr` es la lista de qué llevar; si falta, la app sugiere una.
- **Sondeo:** `id`, `pid`, `clase: "sondeo"`, `origen: "plan"`, `num`, `estratos: []`, `objetivo`, `profPlan`, `metodoPlan`, `muestrasPlan`, `latPlan`, `lonPlan`.
- **Reglas:** se compara por `id`. Un hito empezado o con motivo no se toca. Lo que falta en el plan nuevo se marca, no se borra. En los datos del proyecto solo se llenan los vacíos; si algo difiere, se avisa y queda lo del celular. Las coordenadas del plan nunca se guardan como medidas.

La app solo describe e identifica a la vista y con la mano. Donde haya ensayo, manda el laboratorio. `extrano` y `extrano_motivo` los decide quien está en campo; `senales_app` son avisos automáticos con ensayos sugeridos, no pedidos. Los pedidos están en `muestras[].ensayos_solicitados`.

Desde la 0.14, `litologia` sale del SUCS (`Arcilla`, `Limo`, `Arena`, `Grava`, `Suelo orgánico`, `Turba`; o `Roca`, sin SUCS). `origen_geologico` va aparte (`Capa vegetal`, `Relleno antrópico`, `Ceniza volcánica`, `Suelo residual / saprolito`, `Depósito aluvial`, `Depósito coluvial`). `fabrica` es una lista y `fabrica_espesor_mm` es el espesor de las capas o lentes.

Un archivo por proyecto. Cada estrato trae `uuid`, `sucs_nombre`, `sucs_norma`, `sucs_metodo` (`paso a paso`, `directo` o `por similitud`), `similar_a`, `sucs_respuestas`, `visual` (porcentajes, granos y pruebas manuales) y `descripcion_completa`. Trae `medidas_en_foto`, `medidas_indirectas` (paralaje) y `dmax_mm` por estrato. Los hitos con rumbo o pendiente traen `orientacion`: valor, azimut magnético, declinación, lecturas y calidad. Todos los azimuts son geográficos. Cada estrato trae `perforacion`, `espesor`, `humedad_campo_pct` (sobre peso seco) y `humedad_campo_metodo`. `metodo` del sondeo es la lista de tipos usados en sus estratos (`Barreno`, `Percusión y lavado`, `Rotación`, `Apique`); el SPT es un ensayo y va en `spt[]`. Desde la 0.7, cada SPT trae `fin`, `interfase`, `estrato_siguiente`, `estrato_de_N` (`null` si N mezcla dos estratos) y sus `muestras`; cada muestra trae `cruza_interfase`. Desde la 0.6, cada estrato trae `moteado_presente` y `muestra_tomada` (`true`, `false` o `null` si no se respondió) y sus `muestras`; cada foto dice de qué `estrato` y `muestra` es.
- Cada hito trae `uuid`, `codigo_campo` (fijo), `numero_provisional`, `numero_definitivo` (siempre `null`: lo llena StrataLab), `origen` (planeado o imprevisto), `estado`, `motivo_no_realizado` y `registros[]` con fecha, tipo, motivo y cambios.
- Los valores del hito son los más recientes. Las versiones anteriores completas van en el respaldo.
- `sondeos[].estratos[]`: `techo` y `base` en m, litología, SUCS visual, humedad, consistencia, plasticidad, penetrómetro en kPa, `color` y `moteado`.
- `sondeos[].spt[]`: tres golpes, rechazo y `N_campo` sin corregir (vacío si hubo rechazo).
- `sondeos[].muestras[]`: profundidades, tipo, `rotulo`, ensayos solicitados y `laboratorio`, que llena StrataLab.
- `sondeos[].parametros_diseno[]`: siempre sale vacío. Lo define el ingeniero en StrataLab.
- `visita`: jornadas, revisión (con fecha y respuestas anteriores) e historia contada por el informante, que es testimonio.
- `puntos[]`: los hitos que no son sondeos; `relacionado_con` usa el código fijo.
- Grietas en terreno, vía o talud: `movimiento_aparente_mm` = raíz(abertura² + desnivel²) y `angulo_movimiento_grados` = arctan(desnivel / abertura). Es un mínimo, y solo vale si la abertura se midió en horizontal y en la dirección del movimiento.
- Un dato no registrado sale como `null`, nunca como cero.
