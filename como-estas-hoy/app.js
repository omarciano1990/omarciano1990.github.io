const MOODS = {
  feliz:      { label: 'Feliz',      jp: '幸福', color: '#ff6fae', says: '¡Qué bonito verte así! Aprovechemos la energía.' },
  enfermo:    { label: 'Enfermo',    jp: '病気', color: '#4bd37b', says: 'Cuídate mucho, vamos despacio hoy.' },
  estresado:  { label: 'Estresado',  jp: '緊張', color: '#ff8c33', says: 'Respira. Vamos pendiente por pendiente.' },
  desanimado: { label: 'Desanimado', jp: '無気力', color: '#ffd93d', says: 'Un paso pequeño también cuenta.' },
  triste:     { label: 'Triste',     jp: '悲しみ', color: '#4d8bff', says: 'Aquí estoy contigo, no hay prisa.' },
  enojado:    { label: 'Enojado',    jp: '怒り', color: '#ff3b3b', says: 'Sácalo, y luego seguimos con calma.' },
  nervioso:   { label: 'Nervioso',   jp: '不安', color: '#a259ff', says: 'Tranquilo, lo tienes bajo control.' },
};

const $ = (id) => document.getElementById(id);
const state = {
  mood: localStorage.getItem('mood') || 'feliz',
  load: Number(localStorage.getItem('load') ?? 50),
  todos: JSON.parse(localStorage.getItem('todos') || '[]'),
  alerting: null,
  hiFived: false,
};

/* ---------------- Mood ---------------- */
function buildMoodButtons() {
  $('moodGrid').innerHTML = '';
  for (const [key, m] of Object.entries(MOODS)) {
    const b = document.createElement('button');
    b.className = 'mood-btn';
    b.type = 'button';
    b.style.setProperty('--c', m.color);
    b.setAttribute('aria-pressed', String(key === state.mood));
    b.dataset.mood = key;
    b.innerHTML = `<span class="dot"></span><span>${m.label}</span><small>${m.jp}</small>`;
    b.addEventListener('click', () => setMood(key));
    $('moodGrid').appendChild(b);
  }
}

function setMood(key) {
  state.mood = key;
  localStorage.setItem('mood', key);
  document.body.dataset.mood = key;
  $('robotSays').textContent = MOODS[key].says;
  document.querySelectorAll('.mood-btn').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.mood === key))
  );
}

/* ---------------- Carga de trabajo ---------------- */
function setLoad(value) {
  state.load = Number(value);
  localStorage.setItem('load', state.load);
  $('loadRange').value = state.load;
  $('loadReadout').textContent = state.load + '%';
  $('loadAdvice').textContent =
    state.load <= 25 ? 'Carga ligera: buen momento para adelantar algo.' :
    state.load <= 60 ? 'Carga media: ritmo sostenible, sigue así.' :
    state.load <= 85 ? 'Carga alta: prioriza y delega lo que puedas.' :
                       'Carga al tope: toma un respiro de 5 minutos.';
}

/* ---------------- Pendientes ---------------- */
const saveTodos = () => localStorage.setItem('todos', JSON.stringify(state.todos));

function addTodo(text, time) {
  state.todos.push({ id: crypto.randomUUID(), text, time, done: false, alertedFor: null, snoozeUntil: null });
  sortTodos();
  saveTodos();
  renderTodos();
}

function sortTodos() {
  state.todos.sort((a, b) => a.time.localeCompare(b.time));
}

function renderTodos() {
  const list = $('todoList');
  list.innerHTML = '';
  $('emptyMsg').hidden = state.todos.length > 0;
  const now = nowHHMM();
  for (const t of state.todos) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (t.done ? ' done' : '') + (!t.done && t.time <= now ? ' due' : '');
    li.innerHTML = `
      <span class="t-time"></span>
      <span class="t-text"></span>
      <span class="t-state">${t.done ? 'completado ✔' : (t.time <= now ? 'vencido' : 'pendiente')}</span>
      <button class="icon-btn" title="Eliminar">🗑️</button>`;
    li.querySelector('.t-time').textContent = t.time;
    li.querySelector('.t-text').textContent = t.text;
    li.querySelector('.icon-btn').addEventListener('click', () => {
      state.todos = state.todos.filter((x) => x.id !== t.id);
      saveTodos();
      renderTodos();
    });
    list.appendChild(li);
  }
}

function nowHHMM() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

/* ---------------- Alarma ---------------- */
function checkDue() {
  $('clock').textContent = nowHHMM();
  if (state.alerting) return;
  const now = nowHHMM();
  const today = new Date().toDateString();
  const due = state.todos.find((t) => {
    if (t.done) return false;
    if (t.snoozeUntil) return Date.now() >= t.snoozeUntil;
    return t.time <= now && t.alertedFor !== today;
  });
  if (due) triggerAlert(due);
}

function triggerAlert(todo) {
  state.alerting = todo.id;
  state.hiFived = false;
  todo.snoozeUntil = null;
  todo.alertedFor = new Date().toDateString();
  saveTodos();
  $('alertText').textContent = todo.text;
  $('alertTime').textContent = 'Programado para las ' + todo.time;
  $('doneBtn').disabled = true;
  $('hiFiveHint').textContent = 'Primero chócalas con el robot para poder marcarlo como completado.';
  $('alertOverlay').hidden = false;
  $('robotSays').textContent = '¡Oye! Tienes un pendiente: ' + todo.text;
  beep();
  renderTodos();
}

function closeAlert() {
  $('alertOverlay').hidden = true;
  state.alerting = null;
  state.hiFived = false;
}

let audioCtx = null;
function beep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume?.();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.value = 660;
    g.gain.value = 0.08;
    o.connect(g).connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + 0.35);
  } catch (_) { /* audio no disponible */ }
}

/* ---------------- Ventana flotante (mini robot) ---------------- */
let miniWin = null;
let miniCanvas = null;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const EYE_SHAPE = {
  feliz:      { w: 1.00, h: 0.60, tilt: 0,     r: 0.35 },
  enfermo:    { w: 1.00, h: 0.42, tilt: 0,     r: 0.10, dim: 0.65 },
  estresado:  { w: 0.74, h: 0.92, tilt: 0,     r: 0.10, shake: 2 },
  desanimado: { w: 1.00, h: 0.26, tilt: 0,     r: 0.10, dim: 0.8 },
  triste:     { w: 1.00, h: 0.38, tilt: 0.16,  r: 0.30 },
  enojado:    { w: 1.00, h: 0.50, tilt: -0.20, r: 0.10 },
  nervioso:   { w: 0.62, h: 0.80, tilt: 0,     r: 0.10, shake: 3 },
};

function drawEyes(ctx, w, h, mood, alerting, t) {
  const m = MOODS[mood];
  const s = EYE_SHAPE[mood];
  ctx.clearRect(0, 0, w, h);

  // chasis + visor
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ff6a00';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = '#ff6a00';
  ctx.font = `bold ${Math.round(h * 0.1)}px Arial Narrow, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('NERV', 10, Math.max(16, h * 0.14));
  const vw = w * 0.82, vh = h * 0.56;
  const vx = (w - vw) / 2, vy = (h - vh) / 2;
  ctx.fillStyle = '#070a14';
  ctx.strokeStyle = '#3a2a12';
  ctx.lineWidth = 1;
  roundRect(ctx, vx, vy, vw, vh, 6);
  ctx.fill();
  ctx.stroke();

  const eyeW = vw * 0.32 * s.w;
  const eyeH = vh * 0.5 * s.h;
  const cy = h / 2;
  const shake = s.shake ? Math.sin(t / 45) * s.shake : 0;
  const dim = (s.dim || 1) * (alerting && Math.sin(t / 180) < 0 ? 0.25 : 1);

  ctx.save();
  ctx.globalAlpha = dim;
  ctx.fillStyle = m.color;
  ctx.shadowColor = m.color;
  ctx.shadowBlur = 22;
  [-1, 1].forEach((side) => {
    const cx = w / 2 + side * vw * 0.21 + shake;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(side * s.tilt);
    roundRect(ctx, -eyeW / 2, -eyeH / 2, eyeW, eyeH, eyeH * s.r);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  // rejilla inferior
  ctx.fillStyle = alerting ? m.color : '#3a2a12';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(w / 2 - 22 + i * 10, h - Math.max(14, h * 0.12), 4, 4);
  }

  if (alerting) {
    ctx.fillStyle = m.color;
    ctx.font = `bold ${Math.round(h * 0.11)}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('PENDIENTE', w / 2, h - Math.max(4, h * 0.03));
  }
}

function startMiniLoop() {
  const ctx = miniCanvas.getContext('2d');
  const loop = (t) => {
    if (!miniCanvas || !miniCanvas.isConnected) return;
    drawEyes(ctx, miniCanvas.width, miniCanvas.height, state.mood, !!state.alerting, t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

async function openMiniWindow() {
  if (miniWin && !miniWin.closed) { miniWin.focus?.(); return true; }
  if (!('documentPictureInPicture' in window)) {
    $('robotSays').textContent = 'Tu navegador no soporta la ventana flotante (usa Chrome/Edge).';
    return false;
  }
  try {
    miniWin = await documentPictureInPicture.requestWindow({ width: 320, height: 190 });
    const style = miniWin.document.createElement('style');
    style.textContent = 'html,body{margin:0;background:#000;overflow:hidden}canvas{display:block;width:100%;height:100%}';
    miniWin.document.head.appendChild(style);
    miniCanvas = miniWin.document.createElement('canvas');
    miniWin.document.body.appendChild(miniCanvas);
    const fit = () => {
      miniCanvas.width = miniWin.innerWidth || 320;
      miniCanvas.height = miniWin.innerHeight || 190;
    };
    fit();
    miniWin.addEventListener('resize', fit);
    miniWin.addEventListener('pagehide', () => { miniWin = null; miniCanvas = null; });
    startMiniLoop();
    return true;
  } catch (e) {
    return false;
  }
}

/* ---------------- Init ---------------- */
buildMoodButtons();
setMood(state.mood);
setLoad(state.load);
renderTodos();
setInterval(checkDue, 1000);
checkDue();

$('loadRange').addEventListener('input', (e) => setLoad(e.target.value));

$('todoForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('todoText').value.trim();
  if (!text) { $('todoText').focus(); return; }
  addTodo(text, $('todoTime').value);
  $('todoText').value = '';
  $('todoText').focus();
});

$('miniBtn').addEventListener('click', openMiniWindow);

$('hiFiveBtn').addEventListener('click', (e) => {
  state.hiFived = true;
  const btn = e.currentTarget;
  btn.classList.add('hit');
  setTimeout(() => btn.classList.remove('hit'), 500);
  $('doneBtn').disabled = false;
  $('hiFiveHint').textContent = '¡Chócalas! 🙌 Ahora puedes marcarlo como completado.';
});

$('doneBtn').addEventListener('click', () => {
  const todo = state.todos.find((t) => t.id === state.alerting);
  if (todo && state.hiFived) {
    todo.done = true;
    todo.alertedFor = new Date().toDateString();
    saveTodos();
  }
  closeAlert();
  renderTodos();
  $('robotSays').textContent = '¡Bien hecho! Un pendiente menos.';
});

$('snoozeBtn').addEventListener('click', () => {
  const todo = state.todos.find((t) => t.id === state.alerting);
  if (todo) {
    const until = Date.now() + 5 * 60 * 1000;
    const d = new Date(until);
    todo.snoozeUntil = until;
    todo.time = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    sortTodos();
    saveTodos();
  }
  closeAlert();
  renderTodos();
});

// Al minimizar / cambiar de pestaña: mostrar la ventana flotante con los ojos
document.addEventListener('visibilitychange', () => {
  if (document.hidden) openMiniWindow();
});
