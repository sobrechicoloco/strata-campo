/* Recorrido de campo: puntos que no son sondeos. Una sola visita, sin seguimiento.
   Para agregar un tipo de punto basta con añadirlo a TP; formulario, PDF y JSON salen de aquí.
   Campo: [clave (es la del JSON), etiqueta, 'num' | 'texto' | lista de opciones, true si admite varias] */
const RB = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
const TP = {
  G: {
    n: 'Grieta o fisura',
    pl: 'Grietas y fisuras',
    c: [
      [
        'elemento',
        'Dónde está',
        [
          'Terreno',
          'Vía o andén',
          'Talud',
          'Muro de contención',
          'Muro de edificación',
          'Placa o piso',
          'Viga o columna',
        ],
      ],
      [
        'posicion',
        'Posición',
        ['Corona', 'Cuerpo del talud', 'Pie', 'Costado', 'Contacto corte-lleno', 'Terreno plano', 'Edificación'],
      ],
      [
        'patron',
        'Forma',
        ['Recta', 'En arco', 'Escalonada', 'Diagonal', 'Horizontal', 'Vertical', 'Poligonal', 'Irregular'],
      ],
      ['rumbo_az', 'Rumbo (azimut geográfico, 0 a 360°)', 'num'],
      ['longitud_m', 'Longitud (m)', 'num'],
      ['abertura_mm', 'Abertura máxima (mm)', 'num'],
      ['salto_mm', 'Desnivel entre bordes (mm)', 'num'],
      ['lado_bajo', 'Lado que bajó', ['Sin desnivel', ...RB]],
      ['profundidad_cm', 'Profundidad con sonda (cm)', 'num'],
      ['distancia_corona_m', 'Distancia a la corona (m)', 'num'],
      ['paralela_corona', '¿Paralela a la corona?', ['Sí', 'No', 'No aplica']],
      [
        'bordes',
        'Bordes y relleno',
        ['Bordes frescos', 'Bordes redondeados', 'Con suelo', 'Con raíces', 'Húmeda', 'Con agua', 'Reparada'],
        true,
      ],
      ['antecedente', '¿Desde cuándo está?', ['Antes del evento', 'Después del evento', 'No se sabe']],
    ],
  },
  A: {
    n: 'Agua',
    pl: 'Agua',
    c: [
      [
        'tipo',
        'Tipo',
        [
          'Nacimiento o afloramiento',
          'Zona húmeda',
          'Cauce o quebrada',
          'Vaguada o drenaje seco',
          'Agua estancada',
          'Aljibe o pozo',
          'Pozo séptico o infiltración',
          'Fuga de red',
          'Descarga de aguas lluvias',
          'Cuneta o canal',
        ],
      ],
      ['permanencia', 'Permanencia', ['Permanente', 'Solo con lluvia', 'No se sabe']],
      ['aspecto', 'Aspecto', ['Clara', 'Turbia', 'Con sedimento', 'Con óxido', 'Olor a alcantarillado'], true],
      ['volumen_l', 'Aforo: volumen (L)', 'num'],
      ['tiempo_s', 'Aforo: tiempo (s)', 'num'],
      ['ancho_m', 'Ancho (m)', 'num'],
      ['nivel_m', 'Profundidad del agua (m)', 'num'],
      ['distancia_proyecto_m', 'Distancia al proyecto (m)', 'num'],
      ['vegetacion_humeda', 'Vegetación de zona húmeda', ['Sí', 'No']],
    ],
  },
  P: {
    n: 'Movimiento o erosión',
    pl: 'Movimientos en masa y erosión',
    c: [
      [
        'tipo',
        'Tipo',
        [
          'Deslizamiento',
          'Caída',
          'Flujo',
          'Reptación',
          'Hundimiento',
          'Erosión laminar',
          'Surcos',
          'Cárcava',
          'Socavación',
        ],
      ],
      ['actividad', 'Actividad', ['Activo', 'Inactivo', 'Estabilizado', 'No se sabe']],
      ['material', 'Material', ['Roca', 'Suelo residual', 'Ceniza volcánica', 'Lleno', 'Coluvión', 'Aluvial']],
      ['largo_m', 'Largo (m)', 'num'],
      ['ancho_m', 'Ancho (m)', 'num'],
      ['profundidad_m', 'Profundidad estimada (m)', 'num'],
      ['hacia_az', 'Azimut hacia donde se mueve (°)', 'num'],
      ['hacia', 'Se mueve hacia', RB],
      [
        'senales',
        'Señales',
        [
          'Escarpe',
          'Abombamiento al pie',
          'Árboles inclinados',
          'Postes inclinados',
          'Cercas corridas',
          'Terracetas',
          'Agua al pie',
        ],
        true,
      ],
      [
        'detonante',
        'Posible detonante',
        ['Lluvia', 'Sismo', 'Corte', 'Sobrecarga', 'Fuga', 'Socavación', 'Pérdida de cobertura', 'No se sabe'],
        true,
      ],
      ['expuestos', 'Qué o quién está expuesto', 'texto'],
    ],
  },
  T: {
    n: 'Relieve',
    pl: 'Relieve y cobertura',
    c: [
      [
        'forma',
        'Forma del terreno',
        [
          'Plano',
          'Ladera recta',
          'Ladera cóncava',
          'Ladera convexa',
          'Cima o filo',
          'Vaguada',
          'Terraza aluvial',
          'Llanura de inundación',
          'Abanico o cono',
          'Explanación',
        ],
      ],
      ['pendiente_grados', 'Pendiente (°)', 'num'],
      ['desnivel_m', 'Desnivel (m)', 'num'],
      ['hacia_az', 'Azimut hacia donde baja (°)', 'num'],
      ['hacia', 'Baja hacia', RB],
      [
        'cobertura',
        'Cobertura',
        ['Pastos', 'Cultivo', 'Café o plátano', 'Guadua', 'Bosque', 'Suelo descubierto', 'Construido', 'Pavimento'],
        true,
      ],
      ['rasgos', 'Rasgos', ['Terracetas', 'Hondonadas', 'Abombamientos', 'Bloques sueltos', 'Encharcamiento'], true],
      ['uso_anterior', 'Uso anterior del lote', 'texto'],
    ],
  },
  C: {
    n: 'Talud o corte',
    pl: 'Taludes y cortes',
    c: [
      ['tipo', 'Tipo', ['Talud natural', 'Corte', 'Terraplén o lleno', 'Excavación abierta', 'Afloramiento']],
      ['altura_m', 'Altura (m)', 'num'],
      ['inclinacion_grados', 'Inclinación (°)', 'num'],
      ['longitud_m', 'Longitud (m)', 'num'],
      ['hacia_az', 'Azimut hacia donde mira la cara (°)', 'num'],
      ['hacia', 'La cara mira hacia', RB],
      ['distancia_proyecto_m', 'Distancia al proyecto (m)', 'num'],
      ['proteccion', 'Protección', ['Ninguna', 'Vegetación', 'Muro', 'Concreto lanzado', 'Malla'], true],
      ['drenaje', 'Drenaje', ['Ninguno', 'Zanja de corona', 'Cuneta al pie', 'Filtros o lloraderos'], true],
      [
        'estado',
        'Estado',
        ['Sin daños visibles', 'Grietas en la corona', 'Desprendimientos', 'Erosión', 'Agua en la cara', 'Abombado'],
        true,
      ],
      ['perfil', 'Capas visibles y espesores, de arriba abajo', 'texto'],
    ],
  },
  E: {
    n: 'Entorno construido',
    pl: 'Entorno construido',
    c: [
      [
        'tipo',
        'Tipo',
        [
          'Casa vecina',
          'Edificio vecino',
          'Muro de contención',
          'Vía',
          'Alcantarillado',
          'Acueducto',
          'Red eléctrica o gas',
          'Lleno o escombro',
          'Excavación o sótano vecino',
          'Árbol grande',
        ],
      ],
      ['pisos', 'Pisos', 'num'],
      [
        'sistema',
        'Sistema (solo casa o edificio vecino)',
        [
          'Mampostería confinada',
          'Mampostería sin confinar',
          'Bahareque',
          'Pórticos de concreto',
          'Otro',
          'No se pudo ver',
        ],
      ],
      ['distancia_proyecto_m', 'Distancia al proyecto (m)', 'num'],
      [
        'estado',
        'Estado visible',
        ['Sin daños visibles', 'Daño leve', 'Daño moderado', 'Daño severo', 'No se pudo ver'],
      ],
      [
        'danos',
        'Daños',
        ['Fisuras', 'Asentamiento', 'Inclinación', 'Humedad', 'Abombamiento', 'Juntas abiertas'],
        true,
      ],
      ['espesor_lleno_m', 'Espesor del lleno (m)', 'num'],
      ['anio', 'Año o antigüedad', 'texto'],
      ['permiso', '¿El vecino autorizó el registro?', ['Sí', 'No', 'No aplica']],
    ],
  },
};
/* Revisión mínima: [clave, texto, tipo de punto que lo soporta, entorno]. «No» también es un dato. */
const RV = [
  ['agua', 'Afloramientos de agua o humedad', 'A'],
  ['cauce', 'Cauces, vaguadas o drenajes cercanos', 'A'],
  ['freato', 'Vegetación de zona húmeda (platanillo, guadua)'],
  ['lluvias', 'Aguas lluvias que descargan al talud o al lote'],
  ['cunetas', 'Cunetas rotas u obstruidas'],
  ['grietas', 'Grietas en terreno, vías o construcciones', 'G'],
  ['desliz', 'Deslizamientos menores', 'P'],
  ['abomb', 'Abombamiento al pie del talud', 'P'],
  ['inclin', 'Árboles, postes o cercas inclinados'],
  ['erosion', 'Erosión, surcos o cárcavas', 'P'],
  ['cortes', 'Cortes, taludes o terraplenes', 'C'],
  ['llenos', 'Llenos, escombros o tierra removida', 'E'],
  ['mineria', 'Minería cercana, activa o suspendida: socavones, canteras'],
  ['vecinos', 'Daños previos en construcciones vecinas', 'E', 'Urbano'],
  ['excav', 'Sótanos o excavaciones vecinas', 'E', 'Urbano'],
  ['alcant', 'Cajas de alcantarillado destapadas o dañadas', 'E', 'Urbano'],
  ['fuga', 'Fuga de acueducto o tubería rota', 'A', 'Urbano'],
  ['redes', 'Redes en los sitios de perforación (verificar antes de perforar)', 'E', 'Urbano'],
  ['septico', 'Pozo séptico o campo de infiltración', 'A', 'Rural'],
  ['aljibe', 'Aljibes, bocatomas o nacimientos en uso', 'A', 'Rural'],
  ['terrac', 'Terracetas o pisadas de ganado en ladera', 'P', 'Rural'],
  ['explan', 'Explanaciones anteriores', 'T', 'Rural'],
  ['acceso', 'Acceso difícil para el equipo de perforación', null, 'Rural'],
];
const HI = [
  ['hlleno', 'Hubo llenos'],
  ['hvagu', 'Se rellenó una vaguada o drenaje'],
  ['hinun', 'El lote se inunda o encharca'],
  ['hfis', 'Había fisuras antes del evento'],
  ['hcrec', 'Las fisuras crecieron con lluvias'],
];
const GUIA = [
  [
    'Deslizamiento plano',
    'Grieta larga y casi recta, paralela a la corona. El bloque baja casi entero. Material corrido o levantado al pie.',
  ],
  ['Deslizamiento rotacional', 'Grieta en arco con escalón. La corona se inclina hacia la ladera y el pie se abomba.'],
  [
    'Falla del suelo de apoyo',
    'Hundimiento y levantamiento del terreno más allá del pie. Postes o árboles inclinados.',
  ],
  ['Falla superficial del borde', 'Grietas cortas a 1 o 2 m del borde y desprendimientos en la cara.'],
  ['Movimiento del muro', 'Inclinación, abombamiento, juntas abiertas y grieta paralela detrás.'],
  ['Densificación por sismo', 'Hundimiento amplio y grietas irregulares, sin movimiento al pie.'],
  ['Diferencial corte-lleno', 'La grieta sigue el contacto y el lado del lleno queda más bajo.'],
  ['Consolidación', 'Hundimiento lento. Las tuberías pierden pendiente.'],
  ['Licuación', 'Conos o manchas de arena, objetos hundidos o cajas que flotaron.'],
  ['Colapso o lavado interno', 'Hoyos cerca de desagües y tubos rotos. Agua turbia al pie.'],
  ['Secado', 'Grietas finas en polígonos, poco profundas y sin desnivel.'],
];
const itemsRV = d => [
  ...RV.filter(r => (!r[3] || r[3] === d.entorno) && (d.plan?.rev?.[r[0]] !== false || d.rev?.[r[0]])),
  ...(d.plan?.extra || []).map(e => [e.k, e.t]),
];
const vacio = v => v === '' || v == null || (Array.isArray(v) && !v.length);
/* Movimiento mínimo aparente: abertura y desnivel como vector */
function vectorG(p) {
  const a = num(p.abertura_mm),
    h = num(p.salto_mm);
  if (
    p.t !== 'G' ||
    a === null ||
    h === null ||
    !(a > 0 || h > 0) ||
    !['Terreno', 'Vía o andén', 'Talud'].includes(p.elemento)
  )
    return null;
  return { d: Math.hypot(a, h), ang: (Math.atan2(h, a) * 180) / Math.PI };
}
const caudal = p => (p.t === 'A' && +p.volumen_l > 0 && +p.tiempo_s > 0 ? p.volumen_l / p.tiempo_s : null);
function calcP(p) {
  const v = vectorG(p),
    q = caudal(p);
  return v
    ? `Movimiento aparente mínimo: ${nz(v.d, 0)} mm, a ${nz(v.ang, 0)}° de la horizontal. Vale si midió la abertura en horizontal y en la dirección del movimiento.`
    : q
      ? `Caudal: ${nz(q, 3)} L/s`
      : '';
}
const resumenP = p =>
  [
    p.elemento || p.tipo || p.forma,
    p.t === 'G' && !vacio(p.abertura_mm) ? `${nz(p.abertura_mm, 1).replace(',0', '')} mm` : '',
  ]
    .filter(Boolean)
    .join(', ');
const it0 = d => Math.ceil((itemsRV(d).length + HI.length) / 2);
