# Archivo para StrataLab

## JSON `strata-perforacion` 0.14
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
- Un dato no registrado sale como `null`, nunca como cero. Las fotos van en el respaldo.
