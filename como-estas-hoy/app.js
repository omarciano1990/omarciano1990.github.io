const MOODS = {
  feliz:      { label: 'Feliz',      emoji: '😄', color: '#ff6fae', says: '¡Qué bonito verte así! Aprovechemos la energía.' },
  enfermo:    { label: 'Enfermo',    emoji: '🤒', color: '#4bd37b', says: 'Cuídate mucho, vamos despacio hoy.' },
  estresado:  { label: 'Estresado',  emoji: '😖', color: '#ff8c33', says: 'Respira. Vamos pendiente por pendiente.' },
  desanimado: { label: 'Desanimado', emoji: '😔', color: '#ffd93d', says: 'Un paso pequeño también cuenta.' },
  triste:     { label: 'Triste',     emoji: '😢', color: '#4d8bff', says: 'Aquí estoy contigo, no hay prisa.' },
  enojado:    { label: 'Enojado',    emoji: '😠', color: '#ff3b3b', says: 'Sácalo, y luego seguimos con calma.' },
  nervioso:   { label: 'Nervioso',   emoji: '😬', color: '#a259ff', says: 'Tranquilo, lo tienes bajo control.' },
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
    b.innerHTML = `<span class="dot"></span><span>${m.emoji} ${m.label}</span>`;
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

function drawEyes(ctx, w, h, mood, alerting, t) {
  const m = MOODS[mood];
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#10142a';
  ctx.fillRect(0, 0, w, h);

  const cy = h / 2;
  const r = Math.min(w / 6, h / 3);
  const gap = r * 2.6;
  const jitter = mood === 'nervioso' ? Math.sin(t / 60) * 3 : 0;
  const blink = alerting ? (Math.sin(t / 200) > 0 ? 1 : 0.35) : 1;

  [-1, 1].forEach((side) => {
    const cx = w / 2 + side * gap / 2 + jitter;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#05070f';
    ctx.fill();
    ctx.clip();

    const pr = r * (mood === 'estresado' || mood === 'nervioso' ? 0.4 : mood === 'enojado' ? 0.5 : 0.7) * blink;
    const grd = ctx.createRadialGradient(cx - pr / 3, cy - pr / 3, pr / 6, cx, cy, pr);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.35, m.color);
    grd.addColorStop(1, m.color);
    ctx.beginPath();
    ctx.arc(cx, cy + (mood === 'triste' || mood === 'desanimado' ? r * 0.2 : 0), pr, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.shadowColor = m.color;
    ctx.shadowBlur = 25;
    ctx.fill();
    ctx.shadowBlur = 0;

    // párpados por estado
    ctx.fillStyle = '#10142a';
    const lid = mood === 'desanimado' ? 0.5 : mood === 'triste' ? 0.4 : mood === 'enfermo' ? 0.3 : mood === 'enojado' ? 0.42 : mood === 'feliz' ? 0.25 : 0;
    if (lid) {
      ctx.save();
      ctx.translate(cx, cy - r);
      if (mood === 'enojado') ctx.rotate(side * -0.25);
      if (mood === 'triste') ctx.rotate(side * 0.18);
      ctx.fillRect(-r * 1.6, -r, r * 3.2, r + r * 2 * lid);
      ctx.restore();
    }
    if (mood === 'feliz') {
      ctx.fillStyle = '#10142a';
      ctx.fillRect(cx - r, cy + r * 0.55, r * 2, r);
    }
    ctx.restore();
  });

  if (alerting) {
    ctx.fillStyle = m.color;
    ctx.font = `bold ${Math.round(h * 0.13)}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('¡Pendiente!', w / 2, h - 12);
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
    style.textContent = 'html,body{margin:0;background:#10142a;overflow:hidden}canvas{display:block;width:100%;height:100%}';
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
