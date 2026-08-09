/* hazlo ya!! — generador de prácticas de tatuaje a partir de una imagen de referencia.
   Todo ocurre en el navegador: la imagen nunca sale de tu equipo. */

const PHRASES = [
  'La aguja no perdona la duda: respira, apoya la mano y traza.',
  'Cien líneas malas hoy son la línea limpia de mañana.',
  'No practicas para dibujar bonito, practicas para no temblar.',
  'La piel sintética es barata; la confianza que te da, no.',
  'Tu mejor trazo todavía no existe. Ve por él.',
  'Lento es suave, suave es parejo, parejo es rápido.',
  'El talento se cansa; la rutina no.',
  'Nadie ve tus hojas de práctica, todos ven tu tatuaje.',
  'Una línea a la vez, un día a la vez, una máquina a la vez.',
  'El miedo al error deja cicatrices peores que el error.',
  'Si la mano tiembla, baja la velocidad, no la ambición.',
  'Hoy no busques un dibujo terminado: busca un músculo entrenado.',
  'El sombreado perfecto es paciencia disfrazada de técnica.',
  'Deja de mirar la referencia con envidia y empieza a copiarla con método.',
  'La constancia es el único estilo que nunca pasa de moda.',
  'Llena la hoja. La hoja vacía no enseña nada.',
  'Duele el brazo, no el orgullo: sigue.',
  'Hazlo mal, hazlo otra vez, hazlo bien. En ese orden.',
];

const STORAGE_KEY = 'hazlo-ya:session';
const THUMB_MAX = 320;

const els = {
  phrase: document.getElementById('phrase'),
  phraseBtn: document.getElementById('phraseBtn'),
  dropzone: document.getElementById('dropzone'),
  fileInput: document.getElementById('fileInput'),
  preview: document.getElementById('preview'),
  previewImg: document.getElementById('previewImg'),
  traits: document.getElementById('traits'),
  level: document.getElementById('level'),
  minutes: document.getElementById('minutes'),
  generateBtn: document.getElementById('generateBtn'),
  results: document.getElementById('results'),
  drills: document.getElementById('drills'),
  skin: document.getElementById('skin'),
  routine: document.getElementById('routine'),
  progressBar: document.getElementById('progressBar'),
  progressText: document.getElementById('progressText'),
};

let lastPhrase = '';
let analysis = null;
let thumb = null;
let session = null;

function newPhrase() {
  let phrase = lastPhrase;
  while (phrase === lastPhrase) phrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
  lastPhrase = phrase;
  els.phrase.textContent = phrase;
}

/* ---------------- Análisis de la imagen ---------------- */

function analyzeImage(img) {
  const size = 200;
  const ratio = img.naturalWidth / img.naturalHeight;
  const w = ratio >= 1 ? size : Math.max(1, Math.round(size * ratio));
  const h = ratio >= 1 ? Math.max(1, Math.round(size / ratio)) : size;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const gray = new Float32Array(w * h);
  let sum = 0;
  let saturationSum = 0;
  let dark = 0;
  let light = 0;

  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    gray[i] = lum;
    sum += lum;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    saturationSum += max === 0 ? 0 : (max - min) / max;
    if (lum < 0.2) dark++;
    if (lum > 0.85) light++;
  }

  const pixels = w * h;
  const brightness = sum / pixels;
  let variance = 0;
  for (let i = 0; i < pixels; i++) variance += (gray[i] - brightness) ** 2;
  const contrast = Math.sqrt(variance / pixels);

  // Densidad de bordes (Sobel simplificado) = cuánto detalle de línea tiene la referencia.
  let edges = 0;
  let strongEdges = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = gray[i - 1] - gray[i + 1];
      const gy = gray[i - w] - gray[i + w];
      const mag = Math.hypot(gx, gy);
      if (mag > 0.12) edges++;
      if (mag > 0.35) strongEdges++;
    }
  }

  return {
    ratio,
    brightness,
    contrast,
    saturation: saturationSum / pixels,
    darkRatio: dark / pixels,
    lightRatio: light / pixels,
    edgeDensity: edges / pixels,
    strongEdgeRatio: strongEdges / Math.max(1, edges),
    orientation: ratio > 1.25 ? 'horizontal' : ratio < 0.8 ? 'vertical' : 'cuadrada',
  };
}

function describeTraits(a) {
  const traits = [];
  traits.push(a.edgeDensity > 0.22 ? 'muy detallada' : a.edgeDensity > 0.11 ? 'detalle medio' : 'formas simples');
  traits.push(a.contrast > 0.26 ? 'alto contraste' : a.contrast > 0.15 ? 'contraste medio' : 'contraste bajo');
  traits.push(a.brightness < 0.35 ? 'predominio de negros' : a.brightness > 0.68 ? 'predominio de claros' : 'medios tonos');
  traits.push(a.saturation > 0.35 ? 'a color' : 'blanco y negro / desaturada');
  if (a.darkRatio > 0.28) traits.push('masas sólidas de negro');
  if (a.strongEdgeRatio > 0.28) traits.push('bordes duros');
  else if (a.edgeDensity > 0.05) traits.push('transiciones suaves');
  traits.push(`composición ${a.orientation}`);
  return traits;
}

/* ---------------- Catálogo de prácticas ---------------- */

const DRILL_CATALOG = [
  {
    id: 'lineas-largas',
    focus: 'linea',
    title: 'Líneas largas de un solo tirón',
    tool: 'Pluma (fineliner 0.5)',
    when: (a) => a.edgeDensity <= 0.22,
    why: 'Tu referencia se sostiene con pocas líneas: cada una tiene que salir limpia y sin retoques.',
    steps: [
      'Traza 40 líneas rectas de borde a borde de la hoja moviendo el hombro, no los dedos.',
      'Repite 20 líneas curvas siguiendo el contorno principal de la referencia.',
      'Sin levantar la pluma y sin repasar: si sale chueca, la dejas y haces la siguiente.',
    ],
    goal: 'Grosor parejo y sin “latidos” en el 80 % de las líneas.',
  },
  {
    id: 'contorno-ciego',
    focus: 'linea',
    title: 'Contorno ciego y contorno limpio',
    tool: 'Lápiz HB + pluma 0.3',
    when: () => true,
    why: 'Obliga al ojo a leer la forma real de la referencia antes de que la mano invente.',
    steps: [
      '5 min: dibuja el contorno de la referencia mirando SOLO la imagen (contorno ciego).',
      'Luego repite el contorno mirando el papel, en lápiz muy suave.',
      'Entinta encima con pluma decidiendo qué líneas sobran: máximo 15 líneas finales.',
    ],
    goal: 'Un contorno legible con la mitad de líneas que el primer intento.',
  },
  {
    id: 'peso-de-linea',
    focus: 'linea',
    title: 'Peso de línea y line weight',
    tool: 'Plumas 0.3 / 0.5 / 0.8',
    when: (a) => a.strongEdgeRatio > 0.2 || a.contrast > 0.22,
    why: 'La referencia tiene bordes marcados: el grosor de línea es lo que dará profundidad al tatuaje.',
    steps: [
      'Copia la silueta 3 veces en pequeño (10 cm).',
      'Versión A todo 0.3, versión B todo 0.8, versión C mezclando: gruesa en sombra/base, fina en luz/detalle.',
      'Compara cuál se lee mejor a un metro de distancia.',
    ],
    goal: 'Saber justificar cada cambio de grosor sin “adornar”.',
  },
  {
    id: 'whip-shading',
    focus: 'sombra',
    title: 'Whip shading en papel',
    tool: 'Pluma 0.3',
    when: (a) => a.contrast <= 0.28,
    why: 'Los degradados suaves de la referencia se resuelven con látigo, no con relleno.',
    steps: [
      'Dibuja 6 rectángulos de 3 × 8 cm.',
      'Llénalos con trazos de látigo: entra con presión y sal levantando, siempre en la misma dirección.',
      'Cada rectángulo va de negro sólido a blanco en 5 pasos, sin escalones visibles.',
    ],
    goal: 'Degradado continuo, sin bandas ni puntos aislados.',
  },
  {
    id: 'escala-valores',
    focus: 'sombra',
    title: 'Escala de valores de 5 pasos',
    tool: 'Lápices 2H, HB, 2B, 6B',
    when: () => true,
    why: 'Antes de sombrear hay que decidir cuántos grises tiene la pieza; con 5 basta para un tatuaje.',
    steps: [
      'Haz una tira con 5 casillas: blanco, gris claro, medio, oscuro, negro.',
      'Reduce la referencia a esos 5 valores en una miniatura de 8 cm.',
      'Tapa la miniatura con el pulgar a medio metro: la figura debe seguir leyéndose.',
    ],
    goal: 'Un mapa de valores que puedas usar como guía al tatuar.',
  },
  {
    id: 'negros-solidos',
    focus: 'sombra',
    title: 'Negros sólidos y bordes de black work',
    tool: 'Pluma de punta ancha / marcador',
    when: (a) => a.darkRatio > 0.2 || a.brightness < 0.4,
    why: 'La referencia carga masas negras: el reto es rellenar parejo y cerrar el borde limpio.',
    steps: [
      'Traza primero el contorno de la mancha con pluma fina.',
      'Rellena en pasadas paralelas superpuestas al 50 %, siempre en la misma dirección.',
      'Repite tres manchas de formas distintas (una con esquina aguda).',
    ],
    goal: 'Negro sin claros internos y borde sin sobrepasar el contorno.',
  },
  {
    id: 'stippling',
    focus: 'sombra',
    title: 'Puntillismo (dotwork) controlado',
    tool: 'Pluma 0.2',
    when: (a) => a.edgeDensity > 0.15 || a.saturation < 0.3,
    why: 'Textura y detalle fino se traducen mejor a puntos que a rayas cuando la pieza es cerrada.',
    steps: [
      'Tres círculos de 5 cm: sombra de suave a densa cambiando SOLO la separación entre puntos.',
      'Punto perpendicular al papel, tamaño constante, sin arrastrar.',
      '10 minutos por círculo con temporizador.',
    ],
    goal: 'Densidad progresiva sin puntos de distinto tamaño.',
  },
  {
    id: 'formas-basicas',
    focus: 'forma',
    title: 'Círculos, óvalos y elipses',
    tool: 'Lápiz HB',
    when: (a) => a.edgeDensity <= 0.18,
    why: 'Toda forma orgánica de la referencia se construye con óvalos antes que con contornos.',
    steps: [
      'Llena una hoja con círculos de 2, 5 y 10 cm hechos de un solo movimiento.',
      'Repite en elipses inclinadas 45°.',
      'Encima de los mejores, construye la silueta de la referencia con esas formas.',
    ],
    goal: 'Formas cerradas y simétricas sin repasar el trazo.',
  },
  {
    id: 'descomposicion',
    focus: 'forma',
    title: 'Descomposición en 3 capas',
    tool: 'Lápiz 2H + pluma',
    when: (a) => a.edgeDensity > 0.18,
    why: 'La referencia tiene mucho detalle: separar capas evita que el tatuaje se vuelva una mancha.',
    steps: [
      'Capa 1 (lápiz 2H): siluetas y masas grandes, sin detalle.',
      'Capa 2 (lápiz HB): líneas estructurales y divisiones internas.',
      'Capa 3 (pluma): solo el detalle que sobreviva a los 3 mm de separación real en piel.',
    ],
    goal: 'Un boceto listo para stencil, con detalle que no se cierre con el tiempo.',
  },
  {
    id: 'composicion-flujo',
    focus: 'forma',
    title: 'Encaje y flujo sobre el cuerpo',
    tool: 'Lápiz HB',
    when: () => true,
    why: 'La orientación de la referencia decide en qué parte del cuerpo funciona sin deformarse.',
    steps: [
      'Dibuja 3 plantillas de zona (antebrazo, hombro, pantorrilla).',
      'Encaja la referencia en cada una, adaptando la proporción al eje del músculo.',
      'Marca con flecha la dirección de lectura de la pieza en cada zona.',
    ],
    goal: 'Elegir la zona que menos deforma la composición y saber por qué.',
  },
];

function pickDrills(a) {
  const chosen = [];
  for (const focus of ['linea', 'sombra', 'forma']) {
    const pool = DRILL_CATALOG.filter((d) => d.focus === focus && d.when(a));
    const fallback = DRILL_CATALOG.filter((d) => d.focus === focus);
    const list = pool.length ? pool : fallback;
    chosen.push(list[Math.floor(Math.random() * list.length)]);
  }
  return chosen;
}

/* ---------------- Práctica en piel sintética ---------------- */

function buildSkinPractice(a, level) {
  const detailed = a.edgeDensity > 0.18;
  const heavyBlack = a.darkRatio > 0.2 || a.brightness < 0.4;
  const softShading = a.contrast <= 0.22;

  const title = heavyBlack
    ? 'Delineado + relleno de negro sólido'
    : softShading
      ? 'Delineado + sombra suave en degradado'
      : detailed
        ? 'Delineado fino con detalle interno'
        : 'Delineado limpio de contorno';

  const liner = level === 'principiante' ? '3RL' : detailed ? '1RL / 3RL' : '3RL / 5RL';
  const shader = heavyBlack ? '9RM o 11M1 (magnum)' : softShading ? '7RM suave' : '5RS';
  const voltage = level === 'principiante' ? '7.0 – 7.5 V' : '7.5 – 8.5 V';
  const stroke = softShading ? '3.5 mm (soft)' : heavyBlack ? '4.0 mm' : '3.5 mm';
  const depth = '1.0 – 1.5 mm de salida de aguja (apenas la punta fuera del cartucho)';

  return {
    title,
    intro: `Pasa el dibujo de la referencia a stencil (12 – 15 cm) y móntalo en la piel sintética. Trabaja con la máquina Pen a ${voltage}, stroke de ${stroke} y ${depth}.`,
    setup: [
      ['Cartucho de línea', liner],
      ['Cartucho de sombra', shader],
      ['Voltaje', voltage],
      ['Ángulo', '75° – 90° respecto a la piel'],
      ['Velocidad de mano', softShading ? 'Lenta y constante' : 'Media, sin pausas'],
      ['Tensión', 'Piel estirada con la mano libre en todo momento'],
    ],
    steps: [
      'Calienta 5 min: líneas rectas, curvas y espirales sobre un retazo suelto de piel sintética.',
      'Delinea el contorno principal del stencil en tramos cortos, encimando el arranque con el final del tramo anterior.',
      detailed
        ? 'Añade el detalle interno solo donde no se cierre: mínimo 3 mm de separación entre líneas.'
        : 'Refuerza el peso de línea: engrosa la zona baja del diseño y deja fina la zona de luz.',
      heavyBlack
        ? 'Rellena los negros con magnum en movimiento circular y pasadas superpuestas al 50 %, sin insistir en el mismo punto.'
        : softShading
          ? 'Sombrea con látigo (whip) entrando desde la línea y saliendo hacia la luz; 3 pasadas suaves antes que 1 fuerte.'
          : 'Aplica una sombra corta bajo cada línea de contorno para dar volumen.',
      'Limpia y revisa a contraluz: busca líneas dobles, salidas de línea y zonas “rasguñadas”.',
      'Foto del resultado y anota qué corregirás en la siguiente pasada.',
    ],
    check: [
      'Línea de grosor constante y sin escalones en las uniones.',
      'Nada de piel levantada: si la sintética se despeluza, bajaste demasiado la aguja.',
      heavyBlack ? 'Negro parejo, sin claros ni bordes mordidos.' : 'Degradado sin bandas y sin puntos sueltos.',
    ],
  };
}

/* ---------------- Rutina ---------------- */

function buildRoutine(a, level, minutes) {
  const share = (fraction) => Math.max(5, Math.round((minutes * fraction) / 5) * 5);
  const blocks = [
    ['Calentamiento', share(0.12), 'Óvalos, espirales y líneas rectas moviendo el hombro. Sin borrar nada.'],
    ['Líneas', share(0.2), 'Rectas largas, curvas y transiciones. Velocidad constante, respiración pausada.'],
    ['Formas', share(0.15), 'Encaje de la referencia con formas básicas y proporciones medidas.'],
    ['Sombras', share(0.23), a.contrast > 0.26 ? 'Contrastes duros: negro sólido contra blanco limpio.' : 'Degradados largos de 5 valores, sin escalones.'],
    ['Piel sintética', share(0.2), 'La práctica con máquina Pen del bloque anterior, completa y sin prisa.'],
    ['Revisión', share(0.1), 'Foto, comparación con la referencia y una sola nota: qué corriges mañana.'],
  ];
  if (level === 'principiante') {
    blocks[1][1] += 5;
    blocks[4][1] = Math.max(5, blocks[4][1] - 5);
  }
  if (level === 'avanzado') {
    blocks[0][1] = Math.max(5, blocks[0][1] - 5);
    blocks[4][1] += 5;
  }
  return blocks.map(([title, mins, detail]) => ({ title, mins, detail }));
}

/* ---------------- Render ---------------- */

function renderDrills(drills) {
  els.drills.innerHTML = '';
  drills.forEach((drill, index) => {
    const card = document.createElement('article');
    card.className = 'drill';
    card.innerHTML = `
      <span class="tool">Práctica ${index + 1} · ${drill.tool}</span>
      <h3></h3>
      <p class="why"></p>
      <ul></ul>
      <p class="goal"></p>`;
    card.querySelector('h3').textContent = drill.title;
    card.querySelector('.why').textContent = drill.why;
    const list = card.querySelector('ul');
    drill.steps.forEach((step) => {
      const li = document.createElement('li');
      li.textContent = step;
      list.appendChild(li);
    });
    card.querySelector('.goal').textContent = `Meta: ${drill.goal}`;
    els.drills.appendChild(card);
  });
}

function renderSkin(skin) {
  els.skin.innerHTML = '<h3></h3><p class="intro"></p><ul class="setup"></ul><ol></ol><p class="muted check"></p>';
  els.skin.querySelector('h3').textContent = skin.title;
  els.skin.querySelector('.intro').textContent = skin.intro;
  const setup = els.skin.querySelector('.setup');
  skin.setup.forEach(([label, value]) => {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = label;
    li.appendChild(b);
    li.appendChild(document.createTextNode(value));
    setup.appendChild(li);
  });
  const steps = els.skin.querySelector('ol');
  skin.steps.forEach((step) => {
    const li = document.createElement('li');
    li.textContent = step;
    steps.appendChild(li);
  });
  els.skin.querySelector('.check').textContent = `Autoevaluación: ${skin.check.join(' · ')}`;
}

function renderRoutine(blocks, saved = []) {
  els.routine.innerHTML = '';
  blocks.forEach((block, index) => {
    const li = document.createElement('li');
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = Boolean(saved[index]);
    const text = document.createElement('span');
    text.innerHTML = '<span class="block-title"></span><span class="block-detail"></span>';
    text.querySelector('.block-title').textContent = block.title;
    text.querySelector('.block-detail').textContent = block.detail;
    const time = document.createElement('span');
    time.className = 'block-time';
    time.textContent = `${block.mins} min`;
    label.append(input, time, text);
    li.appendChild(label);
    li.classList.toggle('done', input.checked);
    input.addEventListener('change', () => {
      li.classList.toggle('done', input.checked);
      saveSession();
      updateProgress();
      if (input.checked) newPhrase();
    });
    els.routine.appendChild(li);
  });
  updateProgress();
}

function routineInputs() {
  return Array.from(els.routine.querySelectorAll('input[type="checkbox"]'));
}

/* La sesión (referencia analizada, ajustes, prácticas elegidas y avance) se guarda
   completa para poder restaurar la pantalla tal cual tras recargar la página. */
function saveSession() {
  if (!session) return;
  session.checks = routineInputs().map((input) => input.checked);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function restoreSession() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch (error) {
    saved = null;
  }
  if (!saved || !saved.analysis || !Array.isArray(saved.drillIds)) return;

  const drills = saved.drillIds.map((id) => DRILL_CATALOG.find((drill) => drill.id === id)).filter(Boolean);
  if (drills.length !== 3) return;

  session = saved;
  analysis = saved.analysis;
  els.level.value = saved.level;
  els.minutes.value = String(saved.minutes);
  if (saved.thumb) {
    els.previewImg.src = saved.thumb;
    showTraits(analysis);
    els.generateBtn.disabled = false;
  }
  renderDrills(drills);
  renderSkin(buildSkinPractice(analysis, saved.level));
  renderRoutine(buildRoutine(analysis, saved.level, saved.minutes), saved.checks || []);
  els.results.hidden = false;
}

function updateProgress() {
  const inputs = routineInputs();
  const done = inputs.filter((input) => input.checked).length;
  els.progressBar.style.width = inputs.length ? `${(done / inputs.length) * 100}%` : '0%';
  els.progressText.textContent = `${done} de ${inputs.length} bloques`;
}

/* ---------------- Flujo ---------------- */

function showTraits(a) {
  els.traits.innerHTML = '';
  describeTraits(a).forEach((trait) => {
    const li = document.createElement('li');
    li.textContent = trait;
    els.traits.appendChild(li);
  });
  els.preview.hidden = false;
}

/* Miniatura ligera para que la referencia sobreviva al recargar sin llenar el localStorage. */
function makeThumb(img) {
  const scale = Math.min(1, THUMB_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}

function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    els.previewImg.onload = () => {
      analysis = analyzeImage(els.previewImg);
      thumb = makeThumb(els.previewImg);
      showTraits(analysis);
      els.generateBtn.disabled = false;
    };
    els.previewImg.src = reader.result;
  };
  reader.readAsDataURL(file);
}

els.fileInput.addEventListener('change', (event) => loadFile(event.target.files[0]));

['dragenter', 'dragover'].forEach((type) => {
  els.dropzone.addEventListener(type, (event) => {
    event.preventDefault();
    els.dropzone.classList.add('is-over');
  });
});
['dragleave', 'drop'].forEach((type) => {
  els.dropzone.addEventListener(type, (event) => {
    event.preventDefault();
    els.dropzone.classList.remove('is-over');
  });
});
els.dropzone.addEventListener('drop', (event) => loadFile(event.dataTransfer.files[0]));

els.generateBtn.addEventListener('click', () => {
  if (!analysis) return;
  const level = els.level.value;
  const minutes = Number(els.minutes.value);
  const drills = pickDrills(analysis);
  session = { analysis, level, minutes, drillIds: drills.map((drill) => drill.id), checks: [], thumb };
  renderDrills(drills);
  renderSkin(buildSkinPractice(analysis, level));
  renderRoutine(buildRoutine(analysis, level, minutes));
  els.results.hidden = false;
  saveSession();
  newPhrase();
  els.results.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

els.phraseBtn.addEventListener('click', newPhrase);
newPhrase();
restoreSession();
