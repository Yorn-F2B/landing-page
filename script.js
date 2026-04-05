/* ============================================================
   StudyFlow — Full App Logic
   ============================================================ */

// ── STORAGE HELPERS ──────────────────────────────────────────
const S = {
  get: k => { try { return JSON.parse(localStorage.getItem('sf_' + k)); } catch { return null; } },
  set: (k, v) => localStorage.setItem('sf_' + k, JSON.stringify(v)),
  del: k => localStorage.removeItem('sf_' + k)
};

// ── STATE ─────────────────────────────────────────────────────
let currentUser = S.get('user');       // { name, email, pw }
let schedules   = S.get('schedules') || [];
let todayTasks  = S.get('todayTasks') || [];
let pomoData    = S.get('pomoData')   || { sessions: 0, total: 0, history: {} };
let streak      = S.get('streak')     || { count: 0, lastDate: '' };

// ── LANDING TIMER (mockup) ────────────────────────────────────
let landSec = 23 * 60 + 14;
const landTimerEl = document.getElementById('landingTimer');
if (landTimerEl) {
  setInterval(() => {
    landSec = landSec > 0 ? landSec - 1 : 25 * 60;
    landTimerEl.textContent = fmt(landSec);
  }, 1000);
}
function fmt(s) {
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// ── NAV SCROLL ────────────────────────────────────────────────
const nav = document.getElementById('nav');
if (nav) window.addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 50));

// ── BURGER ────────────────────────────────────────────────────
const burger     = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');
let mOpen = false;
if (burger) {
  burger.addEventListener('click', () => {
    mOpen = !mOpen;
    mobileMenu.classList.toggle('open', mOpen);
    document.body.style.overflow = mOpen ? 'hidden' : '';
    const s = burger.querySelectorAll('span');
    if (mOpen) { s[0].style.transform='rotate(45deg) translate(5px,5px)'; s[1].style.opacity='0'; s[2].style.transform='rotate(-45deg) translate(5px,-5px)'; }
    else s.forEach(x => { x.style.transform=''; x.style.opacity=''; });
  });
  document.querySelectorAll('.mobile-link').forEach(l => l.addEventListener('click', () => {
    mOpen = false; mobileMenu.classList.remove('open'); document.body.style.overflow = '';
    burger.querySelectorAll('span').forEach(x => { x.style.transform=''; x.style.opacity=''; });
  }));
}

// ── REVEAL ────────────────────────────────────────────────────
const revObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const siblings = [...e.target.parentElement.querySelectorAll('.reveal:not(.visible)')];
    setTimeout(() => e.target.classList.add('visible'), Math.min(siblings.indexOf(e.target) * 100, 350));
    revObs.unobserve(e.target);
  });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));

// ── AUTH MODAL ────────────────────────────────────────────────
const authModal   = document.getElementById('authModal');
const modalClose  = document.getElementById('modalClose');
const loginForm   = document.getElementById('loginForm');
const registerForm= document.getElementById('registerForm');

function openAuth(tab = 'login') {
  authModal.classList.add('open');
  document.body.style.overflow = 'hidden';
  switchTab(tab);
}
function closeAuth() {
  authModal.classList.remove('open');
  document.body.style.overflow = '';
}
function switchTab(tab) {
  document.querySelectorAll('.modal__tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  loginForm.classList.toggle('hidden', tab !== 'login');
  registerForm.classList.toggle('hidden', tab !== 'register');
  document.getElementById('loginErr').textContent = '';
  document.getElementById('regErr').textContent = '';
}

// open buttons
['loginBtn','mobileLoginBtn'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', () => {
    if (currentUser) showDashboard();
    else openAuth('login');
  });
});
['registerBtn','heroRegisterBtn','ctaRegisterBtn','mobileRegisterBtn'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', () => {
    if (currentUser) showDashboard();
    else openAuth('register');
  });
});
if (modalClose) modalClose.addEventListener('click', closeAuth);
if (authModal)  authModal.addEventListener('click', e => { if (e.target === authModal) closeAuth(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeAuth(); closeScheduleModal(); closeTaskModal(); } });

// tab switch
document.querySelectorAll('.modal__tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));
document.querySelectorAll('.link-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

// pw toggle
const pwEye = document.getElementById('pwEye');
const loginPw = document.getElementById('loginPw');
if (pwEye) pwEye.addEventListener('click', () => {
  loginPw.type = loginPw.type === 'password' ? 'text' : 'password';
  pwEye.textContent = loginPw.type === 'text' ? '🙈' : '👁';
});

// REGISTER
if (registerForm) registerForm.addEventListener('submit', e => {
  e.preventDefault();
  const name  = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const pw    = document.getElementById('regPw').value;
  const err   = document.getElementById('regErr');
  if (pw.length < 6) { err.textContent = 'Mật khẩu phải có ít nhất 6 ký tự.'; return; }
  const users = S.get('users') || [];
  if (users.find(u => u.email === email)) { err.textContent = 'Email này đã được đăng ký.'; return; }
  const user = { name, email, pw };
  users.push(user);
  S.set('users', users);
  S.set('user', user);
  currentUser = user;
  closeAuth();
  showDashboard();
});

// LOGIN
if (loginForm) loginForm.addEventListener('submit', e => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pw    = document.getElementById('loginPw').value;
  const err   = document.getElementById('loginErr');
  const users = S.get('users') || [];
  const user  = users.find(u => u.email === email && u.pw === pw);
  if (!user) { err.textContent = 'Email hoặc mật khẩu không đúng.'; return; }
  S.set('user', user);
  currentUser = user;
  closeAuth();
  showDashboard();
});

// ── SHOW / HIDE PAGES ─────────────────────────────────────────
function showLanding() {
  document.getElementById('landingPage').classList.remove('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  // cập nhật nav theo trạng thái đăng nhập
  const actions = document.querySelector('.nav__actions');
  if (currentUser) {
    actions.innerHTML = `<span style="font-size:.88rem;font-weight:600;color:rgba(255,255,255,.8)" id="navUserName">👋 ${currentUser.name}</span><button class="btn btn--primary" id="goAppBtn">Vào app →</button>`;
    document.getElementById('goAppBtn').addEventListener('click', showDashboard);
  } else {
    actions.innerHTML = `<button class="btn btn--ghost-dark" id="loginBtn">Đăng nhập</button><button class="btn btn--primary" id="registerBtn">Dùng miễn phí</button>`;
    document.getElementById('loginBtn').addEventListener('click', () => openAuth('login'));
    document.getElementById('registerBtn').addEventListener('click', () => openAuth('register'));
  }
}
function showDashboard() {
  document.getElementById('landingPage').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  initDashboard();
}

// ── DASHBOARD INIT ────────────────────────────────────────────
function initDashboard() {
  // user info
  document.getElementById('sbName').textContent = currentUser.name;
  document.getElementById('sbAvatar').textContent = currentUser.name.charAt(0).toUpperCase();

  // date
  const now = new Date();
  document.getElementById('viewDate').textContent = now.toLocaleDateString('vi-VN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  // streak
  updateStreak();

  // default view
  switchView('today');

  // sidebar nav
  document.querySelectorAll('.sb-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // sidebar toggle (mobile)
  document.getElementById('sidebarToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // logout
  document.getElementById('logoutBtn').addEventListener('click', () => {
    S.del('user');
    currentUser = null;
    showLanding();
  });

  // về trang chủ (không đăng xuất)
  document.getElementById('goHomeBtn').addEventListener('click', () => {
    showLanding();
  });
}

function switchView(view) {
  document.querySelectorAll('.sb-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.getElementById('view' + view.charAt(0).toUpperCase() + view.slice(1)).classList.remove('hidden');
  const titles = { today: 'Hôm nay', schedule: 'Lịch học', pomodoro: 'Pomodoro', stats: 'Thống kê' };
  document.getElementById('viewTitle').textContent = titles[view] || view;
  if (view === 'today')    renderToday();
  if (view === 'schedule') renderSchedule();
  if (view === 'stats')    renderStats();
  if (view === 'pomodoro') initPomoFull();
}

// ── STREAK ────────────────────────────────────────────────────
function updateStreak() {
  const today = new Date().toISOString().slice(0, 10);
  if (streak.lastDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (streak.lastDate === yesterday) streak.count++;
    else if (streak.lastDate !== today) streak.count = 1;
    streak.lastDate = today;
    S.set('streak', streak);
  }
  document.getElementById('streakCount').textContent = streak.count;
}

// ── TODAY VIEW ────────────────────────────────────────────────
function renderToday() {
  const today = new Date().toISOString().slice(0, 10);
  // pull today's schedules as tasks if not already added
  schedules.filter(s => s.date === today).forEach(s => {
    if (!todayTasks.find(t => t.schedId === s.id)) {
      todayTasks.push({ id: Date.now() + Math.random(), schedId: s.id, name: s.subject, subject: s.subject, duration: s.duration, done: false });
      S.set('todayTasks', todayTasks);
    }
  });

  const list = document.getElementById('todayTaskList');
  list.innerHTML = '';
  if (!todayTasks.length) {
    list.innerHTML = '<div class="empty-state"><span>📋</span>Chưa có nhiệm vụ nào.<br/>Nhấn "+ Thêm" để bắt đầu!</div>';
  } else {
    todayTasks.forEach(task => {
      const el = document.createElement('div');
      el.className = 'task-item' + (task.done ? ' done' : '');
      el.innerHTML = `
        <div class="task-cb ${task.done ? 'checked' : ''}" data-id="${task.id}">${task.done ? '✓' : ''}</div>
        <div class="task-item__info">
          <span class="task-item__name">${task.name}</span>
          <span class="task-item__meta">${task.subject || ''}${task.duration ? ' · ' + task.duration + ' phút' : ''}</span>
        </div>
        <button class="task-item__del" data-id="${task.id}">🗑</button>`;
      list.appendChild(el);
    });
  }
  updateTodayProgress();

  // checkbox
  list.querySelectorAll('.task-cb').forEach(cb => cb.addEventListener('click', () => {
    const t = todayTasks.find(x => x.id == cb.dataset.id);
    if (t) { t.done = !t.done; S.set('todayTasks', todayTasks); renderToday(); }
  }));
  // delete
  list.querySelectorAll('.task-item__del').forEach(btn => btn.addEventListener('click', () => {
    todayTasks = todayTasks.filter(x => x.id != btn.dataset.id);
    S.set('todayTasks', todayTasks); renderToday();
  }));

  // pomodoro mini
  initPomoMini();
  renderWeekBars('weekBars');
}

function updateTodayProgress() {
  const total = todayTasks.length;
  const done  = todayTasks.filter(t => t.done).length;
  const pct   = total ? Math.round(done / total * 100) : 0;
  document.getElementById('todayProgVal').textContent  = pct + '%';
  document.getElementById('todayProgFill').style.width = pct + '%';
}

// add task button
document.getElementById('addTaskTodayBtn')?.addEventListener('click', openTaskModal);

// ── TASK MODAL ────────────────────────────────────────────────
const taskModal = document.getElementById('taskModal');
function openTaskModal() { taskModal.classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeTaskModal() { taskModal.classList.remove('open'); document.body.style.overflow = ''; }
document.getElementById('taskModalClose')?.addEventListener('click', closeTaskModal);
taskModal?.addEventListener('click', e => { if (e.target === taskModal) closeTaskModal(); });

document.getElementById('taskForm')?.addEventListener('submit', e => {
  e.preventDefault();
  const name     = document.getElementById('taskName').value.trim();
  const subject  = document.getElementById('taskSubject').value.trim();
  const duration = parseInt(document.getElementById('taskDuration').value) || 0;
  todayTasks.push({ id: Date.now(), name, subject, duration, done: false });
  S.set('todayTasks', todayTasks);
  e.target.reset();
  closeTaskModal();
  renderToday();
});

// ── SCHEDULE VIEW ─────────────────────────────────────────────
function renderSchedule() {
  const list = document.getElementById('scheduleList');
  list.innerHTML = '';
  const today = new Date().toISOString().slice(0, 10);
  const sorted = [...schedules].sort((a, b) => (a.date + a.time) > (b.date + b.time) ? 1 : -1);
  if (!sorted.length) {
    list.innerHTML = '<div class="empty-state"><span>📅</span>Chưa có lịch học nào.<br/>Nhấn "+ Thêm lịch học" để tạo!</div>';
    return;
  }
  sorted.forEach(s => {
    const el = document.createElement('div');
    el.className = 'sched-item';
    const dateStr = new Date(s.date + 'T00:00:00').toLocaleDateString('vi-VN', { weekday:'short', day:'2-digit', month:'2-digit' });
    el.innerHTML = `
      <div class="sched-color" style="background:${s.color}"></div>
      <div class="sched-info">
        <div class="sched-name">${s.subject}</div>
        <div class="sched-meta">${dateStr} · ${s.time} · ${s.duration} phút</div>
        ${s.note ? `<div class="sched-note">${s.note}</div>` : ''}
      </div>
      ${s.date === today ? '<span class="sched-today-badge">Hôm nay</span>' : ''}
      <button class="sched-del" data-id="${s.id}">🗑</button>`;
    list.appendChild(el);
  });
  list.querySelectorAll('.sched-del').forEach(btn => btn.addEventListener('click', () => {
    schedules = schedules.filter(x => x.id != btn.dataset.id);
    S.set('schedules', schedules); renderSchedule();
  }));
}

// ── SCHEDULE MODAL ────────────────────────────────────────────
const scheduleModal = document.getElementById('scheduleModal');
let selectedColor = '#4f46e5';

function openScheduleModal() {
  scheduleModal.classList.add('open');
  document.body.style.overflow = 'hidden';
  // default date = today
  document.getElementById('scheduleDate').value = new Date().toISOString().slice(0, 10);
}
function closeScheduleModal() { scheduleModal.classList.remove('open'); document.body.style.overflow = ''; }

document.getElementById('openAddScheduleBtn')?.addEventListener('click', openScheduleModal);
document.getElementById('scheduleModalClose')?.addEventListener('click', closeScheduleModal);
scheduleModal?.addEventListener('click', e => { if (e.target === scheduleModal) closeScheduleModal(); });

// color picker
document.querySelectorAll('.color-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.color-opt').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    selectedColor = opt.dataset.color;
  });
});

document.getElementById('scheduleForm')?.addEventListener('submit', e => {
  e.preventDefault();
  const s = {
    id:       Date.now(),
    subject:  document.getElementById('subjectName').value.trim(),
    date:     document.getElementById('scheduleDate').value,
    time:     document.getElementById('scheduleTime').value,
    duration: parseInt(document.getElementById('scheduleDuration').value) || 60,
    note:     document.getElementById('scheduleNote').value.trim(),
    color:    selectedColor
  };
  schedules.push(s);
  S.set('schedules', schedules);
  e.target.reset();
  document.getElementById('scheduleDate').value = new Date().toISOString().slice(0, 10);
  closeScheduleModal();
  renderSchedule();
});

// ── POMODORO ──────────────────────────────────────────────────
let pomoTimer = null, pomoSec = 25 * 60, pomoRunning = false, pomoMinutes = 25;

function initPomoMini() {
  const display   = document.getElementById('pomoDisplay');
  const startBtn  = document.getElementById('pomoStartBtn');
  const resetBtn  = document.getElementById('pomoResetBtn');
  const sessEl    = document.getElementById('pomoSessions');
  if (!display) return;

  display.textContent = fmt(pomoSec);
  if (sessEl) sessEl.textContent = pomoData.sessions;

  document.querySelectorAll('#viewToday .pomo-mode').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#viewToday .pomo-mode').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      pomoMinutes = parseInt(btn.dataset.min);
      pomoSec = pomoMinutes * 60;
      pomoRunning = false;
      clearInterval(pomoTimer);
      display.textContent = fmt(pomoSec);
      startBtn.textContent = '▶ Bắt đầu';
    });
  });

  startBtn.onclick = () => {
    if (pomoRunning) {
      clearInterval(pomoTimer); pomoRunning = false;
      startBtn.textContent = '▶ Tiếp tục';
    } else {
      pomoRunning = true;
      startBtn.textContent = '⏸ Dừng';
      pomoTimer = setInterval(() => {
        pomoSec--;
        display.textContent = fmt(pomoSec);
        syncPomoFull();
        if (pomoSec <= 0) {
          clearInterval(pomoTimer); pomoRunning = false;
          startBtn.textContent = '▶ Bắt đầu';
          pomoData.sessions++; pomoData.total++;
          const today = new Date().toISOString().slice(0, 10);
          pomoData.history[today] = (pomoData.history[today] || 0) + 1;
          S.set('pomoData', pomoData);
          if (sessEl) sessEl.textContent = pomoData.sessions;
          pomoSec = pomoMinutes * 60;
          display.textContent = fmt(pomoSec);
          alert('🍅 Pomodoro hoàn thành! Nghỉ ngơi một chút nhé.');
        }
      }, 1000);
    }
  };

  resetBtn.onclick = () => {
    clearInterval(pomoTimer); pomoRunning = false;
    pomoSec = pomoMinutes * 60;
    display.textContent = fmt(pomoSec);
    startBtn.textContent = '▶ Bắt đầu';
    syncPomoFull();
  };
}

// full pomodoro view (mirrors mini)
function initPomoFull() {
  const display  = document.getElementById('pomoFullDisplay');
  const startBtn = document.getElementById('pomoFullStartBtn');
  const resetBtn = document.getElementById('pomoFullResetBtn');
  const ring     = document.getElementById('pomoRing');
  const sessEl   = document.getElementById('pomoFullSessions');
  const totalEl  = document.getElementById('pomoTotalSessions');
  if (!display) return;

  const total = pomoMinutes * 60;
  display.textContent = fmt(pomoSec);
  if (sessEl)  sessEl.textContent  = pomoData.sessions;
  if (totalEl) totalEl.textContent = pomoData.total;
  updateRing(ring, pomoSec, total);

  document.querySelectorAll('#viewPomodoro .pomo-mode').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#viewPomodoro .pomo-mode').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      pomoMinutes = parseInt(btn.dataset.min);
      pomoSec = pomoMinutes * 60;
      pomoRunning = false;
      clearInterval(pomoTimer);
      display.textContent = fmt(pomoSec);
      startBtn.textContent = '▶ Bắt đầu';
      updateRing(ring, pomoSec, pomoMinutes * 60);
    });
  });

  startBtn.onclick = () => {
    if (pomoRunning) {
      clearInterval(pomoTimer); pomoRunning = false;
      startBtn.textContent = '▶ Tiếp tục';
    } else {
      pomoRunning = true;
      startBtn.textContent = '⏸ Dừng';
      pomoTimer = setInterval(() => {
        pomoSec--;
        display.textContent = fmt(pomoSec);
        updateRing(ring, pomoSec, pomoMinutes * 60);
        syncPomoMini();
        if (pomoSec <= 0) {
          clearInterval(pomoTimer); pomoRunning = false;
          startBtn.textContent = '▶ Bắt đầu';
          pomoData.sessions++; pomoData.total++;
          const today = new Date().toISOString().slice(0, 10);
          pomoData.history[today] = (pomoData.history[today] || 0) + 1;
          S.set('pomoData', pomoData);
          if (sessEl)  sessEl.textContent  = pomoData.sessions;
          if (totalEl) totalEl.textContent = pomoData.total;
          pomoSec = pomoMinutes * 60;
          display.textContent = fmt(pomoSec);
          updateRing(ring, pomoSec, pomoMinutes * 60);
          alert('🍅 Pomodoro hoàn thành! Nghỉ ngơi một chút nhé.');
        }
      }, 1000);
    }
  };

  resetBtn.onclick = () => {
    clearInterval(pomoTimer); pomoRunning = false;
    pomoSec = pomoMinutes * 60;
    display.textContent = fmt(pomoSec);
    startBtn.textContent = '▶ Bắt đầu';
    updateRing(ring, pomoSec, pomoMinutes * 60);
    syncPomoMini();
  };
}

function updateRing(ring, sec, total) {
  if (!ring) return;
  const circ = 339.3;
  const offset = circ - (sec / total) * circ;
  ring.style.strokeDashoffset = offset;
}
function syncPomoFull() {
  const d = document.getElementById('pomoFullDisplay');
  const r = document.getElementById('pomoRing');
  if (d) d.textContent = fmt(pomoSec);
  if (r) updateRing(r, pomoSec, pomoMinutes * 60);
}
function syncPomoMini() {
  const d = document.getElementById('pomoDisplay');
  if (d) d.textContent = fmt(pomoSec);
}

// ── WEEK BARS ─────────────────────────────────────────────────
function renderWeekBars(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';
  const days = ['CN','T2','T3','T4','T5','T6','T7'];
  const today = new Date();
  const max = Math.max(1, ...Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(today.getDate() - 6 + i);
    return pomoData.history[d.toISOString().slice(0, 10)] || 0;
  }));
  for (let i = 0; i < 7; i++) {
    const d = new Date(today); d.setDate(today.getDate() - 6 + i);
    const key = d.toISOString().slice(0, 10);
    const val = pomoData.history[key] || 0;
    const pct = Math.round(val / max * 100);
    const isToday = key === today.toISOString().slice(0, 10);
    const wrap = document.createElement('div');
    wrap.className = 'wbar-wrap';
    wrap.innerHTML = `
      <span class="wbar-val">${val > 0 ? val + '🍅' : ''}</span>
      <div class="wbar" style="height:${Math.max(4, pct)}%;${isToday ? 'opacity:1' : 'opacity:.55'}"></div>
      <span class="wbar-label" style="${isToday ? 'color:var(--primary);font-weight:800' : ''}">${days[d.getDay()]}</span>`;
    el.appendChild(wrap);
  }
}

// ── STATS VIEW ────────────────────────────────────────────────
function renderStats() {
  document.getElementById('statTotalSubjects').textContent = [...new Set(schedules.map(s => s.subject))].length;
  document.getElementById('statDoneTasks').textContent     = todayTasks.filter(t => t.done).length;
  document.getElementById('statPomoTotal').textContent     = pomoData.total;
  document.getElementById('statStreak').textContent        = streak.count;
  renderWeekBars('weekBarsBig');
}

// ── BOOT ──────────────────────────────────────────────────────
if (currentUser) {
  showDashboard();
} else {
  showLanding();
}
