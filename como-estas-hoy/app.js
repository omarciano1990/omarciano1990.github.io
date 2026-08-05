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

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

const EYE_SHAPE = {
  feliz:      { w: 1.00, h: 0.70, tilt: 0 },
  enfermo:    { w: 1.00, h: 0.60, tilt: 0, dim: 0.6 },
  estresado:  { w: 0.80, h: 1.15, tilt: 0, shake: 2 },
  desanimado: { w: 1.00, h: 0.40, tilt: 0, dim: 0.75 },
  triste:     { w: 1.00, h: 0.55, tilt: -1 },
  enojado:    { w: 1.00, h: 1.00, tilt: 1 },
  nervioso:   { w: 0.70, h: 1.05, tilt: 0, shake: 3 },
};

// Cabeza del EVA-01 dibujada a escala del lienzo
function drawEyes(ctx, w, h, mood, alerting, t) {
  const m = MOODS[mood];
  const s = EYE_SHAPE[mood];
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#ff6a00';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = '#ff6a00';
  ctx.font = `bold ${Math.round(h * 0.1)}px Arial Narrow, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('EVA-01', 10, Math.max(15, h * 0.14));

  const cx = w / 2;
  const hh = h * 0.74;                 // alto de la cabeza
  const hw = hh * 0.9;                 // ancho de la cabeza
  const top = h * 0.2;

  // cuerno
  ctx.fillStyle = '#d9dde6';
  poly(ctx, [[cx, top - h * 0.16], [cx - hw * 0.06, top + 2], [cx + hw * 0.06, top + 2]]);
  ctx.fill();

  // casco
  const g = ctx.createLinearGradient(0, top, 0, top + hh);
  g.addColorStop(0, '#6f43a8');
  g.addColorStop(0.45, '#4c2a7a');
  g.addColorStop(1, '#2d1748');
  ctx.fillStyle = g;
  poly(ctx, [
    [cx, top],
    [cx + hw / 2, top + hh * 0.26],
    [cx + hw * 0.42, top + hh * 0.74],
    [cx + hw * 0.12, top + hh],
    [cx - hw * 0.12, top + hh],
    [cx - hw * 0.42, top + hh * 0.74],
    [cx - hw / 2, top + hh * 0.26],
  ]);
  ctx.fill();

  // cresta
  ctx.fillStyle = 'rgba(138,95,196,.9)';
  ctx.fillRect(cx - hw * 0.06, top + hh * 0.06, hw * 0.12, hh * 0.42);

  // ojos
  const eyeW = hw * 0.3 * s.w;
  const eyeH = hh * 0.14 * s.h;
  const ey = top + hh * 0.42;
  const shake = s.shake ? Math.sin(t / 45) * s.shake : 0;
  ctx.save();
  ctx.globalAlpha = (s.dim || 1) * (alerting && Math.sin(t / 180) < 0 ? 0.25 : 1);
  ctx.fillStyle = m.color;
  ctx.shadowColor = m.color;
  ctx.shadowBlur = 24;
  [-1, 1].forEach((side) => {
    const ex = cx + side * hw * 0.19 + shake;
    const tilt = s.tilt * side;
    poly(ctx, [
      [ex - side * eyeW / 2, ey - eyeH * 0.1 * tilt],
      [ex + side * eyeW / 2, ey - eyeH / 2 + eyeH * 0.5 * tilt],
      [ex + side * eyeW / 2, ey + eyeH * 0.2 + eyeH * 0.5 * tilt],
      [ex - side * eyeW / 2, ey + eyeH * 0.6 - eyeH * 0.1 * tilt],
    ]);
    ctx.fill();
  });
  ctx.restore();

  // mordaza
  const mw = hw * 0.46, mx = cx - mw / 2, my = top + hh * 0.68;
  ctx.fillStyle = '#d3d8e2';
  poly(ctx, [[mx, my], [mx + mw, my], [mx + mw * 0.82, my + hh * 0.2], [mx + mw * 0.18, my + hh * 0.2]]);
  ctx.fill();
  ctx.fillStyle = alerting ? m.color : '#4a4f5e';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(mx + mw * 0.2 + i * mw * 0.14, my + hh * 0.03, mw * 0.07, hh * 0.13);
  }

  if (alerting) {
    ctx.fillStyle = '#ff6a00';
    ctx.font = `bold ${Math.round(h * 0.11)}px Arial Narrow, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('警告', w - 10, Math.max(15, h * 0.14));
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
