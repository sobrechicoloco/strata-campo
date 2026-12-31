# Cómo mide la app

## Lectura de color
1. Fondo blanco mate alrededor de la muestra, a la sombra, con flash, a unos 30 cm.
2. Los cuatro puntos B calculan la luz blanca en cada zona de la foto; el resto del fondo visible afina ese cálculo.
3. Dentro del círculo S se descarta el 25 % más oscuro y el 25 % más claro, y se toma la mediana.
4. El gris 18 % corrige la curva de brillo del celular (calibración o gris en la foto).
5. El color pasa a CIELAB (D65) y se compara con 319 fichas mediante CIEDE2000.

Fichas: renotación Munsell (biblioteca `colour-science`), interpolada donde no hay dato directo y adaptada de iluminante C a D65. La selección de fichas y sus nombres en español deben cotejarse con la carta de la empresa.

Tolerancia entre fotos (provisional): hasta 2, repetible; de 2 a 4, dudosa; más de 4, repetir. Se cambia en `TOL`, en `js/color.js`.

## Clasificación visual (INV E-102-13)
- Las preguntas, los nombres y los límites salen de las figuras 102-1 y 102-2 y de las tablas 102-8 a 102-12.
- Suelo fino: 50 % o más de finos. Se comparan plasticidad, tenacidad, dilatancia y resistencia seca con la tabla 102-12. Si cuadran con limo y con arcilla, pregunta si se seca rápido y queda suave (13.7.4).
- Suelo grueso: hasta 5 % de finos, símbolo simple; cerca de 10 %, doble; 15 % o más, `M` o `C`.
- El nombre lleva «con arena», «arenosa», «con guijarros», según las cantidades. Si se escriben los porcentajes, mandan sobre las respuestas.
- «Igual a otro estrato» aplica los numerales 4.5 y 4.6: describir uno completo y relacionar los parecidos. La revisión del proyecto avisa qué suelo no tiene ninguna muestra.
- El PDF aclara que la clasificación es visual, como exige el numeral 15.2.
- Criterio propio, no de la norma: en ceniza volcánica, si las pruebas empatan, propone primero `MH`.

## Litología y origen
- Con SUCS, la litología no se escribe: sale de la primera letra del símbolo (G grava, S arena, M limo, C arcilla, O suelo orgánico, Pt turba). En un fronterizo manda el primer símbolo.
- El origen (relleno, capa vegetal, ceniza, residual, aluvial, coluvial) va aparte: un relleno puede ser GM y una ceniza MH.
- En registros anteriores que no coincidían, manda el SUCS y el cambio queda escrito en las notas del sondeo.

## Fábrica
- Estratificada (6 mm o más), laminada (menos de 6 mm), con lentes, fisurada, con planos lisos, en bloques y homogénea: tabla 102-7 de la INV E-102-13. Solo se describe en suelo intacto (9.9).
- Criterio propio, no de la norma: matriz-soportada, clasto-soportada, heterogénea, con estructura heredada y no observable.

## Suelos extraños
- La app avisa que conviene ensayar un suelo si las pruebas manuales no cuadran o empatan, si es fronterizo, orgánico, CH, ceniza, blando, con planos lisos, con olor inusual, o flojo y saturado. Son criterios propios, no de la norma, y no reemplazan el plan de ensayos del responsable.
- Peso unitario, Qu, corte y expansión se sugieren solo en Shelby o bloque; si se piden en muestra alterada, la revisión avisa.
- Donde haya ensayo, manda el laboratorio.

## Muestras
- Recuperación = suelo que salió / lo que entró el tubo. Avisa con menos de 90 % o más de 100 %.
- El ensayo de colapso se recomienda si hay ceniza o suelo residual y nadie lo pidió. No bloquea.

## Azimut e inclinación con el celular
- Grietas: rumbo. Movimientos: dirección. Relieve y taludes: inclinación y dirección apoyando el celular en la cara, o solo inclinación mirando de lado.
- Son 3 lecturas de 3 segundos. Si el celular se mueve más de 1,5°, la lectura se descarta. Si las lecturas difieren más de 5° en azimut o 2° en inclinación, el dato queda como dudoso. Son tolerancias provisionales.
- La brújula da el norte magnético. La app aplica la declinación del modelo WMM2025 (válido hasta 2030) según las coordenadas del hito.
- Hace falta abrir la app desde su dirección https; con el archivo suelto el navegador puede bloquear los sensores.
- Compárelo con una brújula en el mismo sitio antes de confiar en él. Los metales, los imanes y las líneas eléctricas dañan el azimut, no la inclinación.

## Medir sobre la foto
- Ponga una tarjeta de 85,6 x 53,98 mm (tamaño cédula) en el mismo plano de lo que va a medir. Use una en blanco o volteada: una cédula deja datos personales en la foto.
- «Foto con nivel» muestra una burbuja y dispara cuando la cámara queda paralela (2° o menos) al suelo, a una pared o a una cara cuya inclinación se copia apoyando el celular. En una pared no detecta el giro hacia los lados.
- Marque las 4 esquinas y después, dos veces, los bordes que quiere medir. Con las 4 esquinas la app corrige la inclinación de la foto. Con regla o cinta no la corrige y suma un 15 % supuesto al error, o 5 % si la foto se tomó con nivel.
- La foto original se conserva; la copia con la medida dibujada es la que sale en el PDF.
- El error (±) supone 1,5 píxeles al marcar. No incluye que la tarjeta esté en otro plano.

## Paralaje
- Para un talud de unos 10 m: punto 1 a 6 o 10 m de la corona en horizontal y base de 10 a 15 m. Error calculado: cerca de ± 1 m.
- Altura de un talud: dos punterías a la corona desde dos puntos en línea, separados por una base medida con cinta. Usa la inclinación.
- Distancia a un punto inaccesible: ángulos entre el objetivo y el otro punto, desde ambos extremos de la base. Usa el giro del celular, no la brújula.
- El error (±) supone 0,7° por puntería en altura y 1° en distancia. Son supuestos: compárelo con una altura y una distancia conocidas.

## Coordenadas
Tres orígenes, que quedan escritos en el PDF y el JSON (`ubicacion.fuente`): `nmea`, `celular` o `manual`.

**NMEA (recomendado para sondeos y grietas).** Grabe 60 a 90 s por punto con NMEA Tools, un archivo por punto y con el nombre del punto (`S-1`, `G-3`). Guárdelo en el celular. En la app, abra el hito, entre a Ubicación y toque «Importar NMEA»: se abre el explorador de archivos. Si el nombre del archivo no coincide con el hito, la app avisa.
1. Se descartan líneas con suma de control incorrecta y lecturas sin posición fija.
2. Se quitan los primeros 10 s después de cada enganche.
3. Se exige HDOP de 1 o menos y 15 satélites o más.
4. Se sacan los saltos a más de 3 desviaciones robustas (piso de 0,5 m) y se toma la mediana.
5. Con menos de 30 lecturas útiles, o si el celular se movió, el punto queda `dudosa`.

**GPS del celular.** Lee 60 s, quita los primeros 10 y los saltos, y toma la mediana. El navegador no entrega HDOP ni satélites.

`error_supuesto_m` es un supuesto (5 m; 10 m o más si es dudosa), no una medición. La altura del GPS no se usa. El respaldo conserva las frases GGA y RMC para poder repetir la limpieza.
