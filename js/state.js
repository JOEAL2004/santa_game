/* =========================================================
   SUPER SANTA: ORBIT PROTOCOL — SHARED STATE, AUDIO & FX
   Pure Vanilla JS | LocalStorage | Web Audio API | Starfield
   ========================================================= */

const STORAGE_KEY = 'super_santa_orbit_protocol_v1';

const DEFAULT_STATE = {
  pilotName: '',
  missionAcceptedAt: null,
  selectedPowers: ['starflare', 'shield'],
  powersActivated: false,
  planets: {}, // { frostara: { completed: true, score: 3, completedAt: iso } }
  sleighBestScore: 0,
  sleighTotalGifts: 0,
  sleighLastWave: 0,
  battleWon: false,
  battleTurns: null,
  battleHpLeft: null,
  battleWonAt: null,
  muted: false
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, planets: {} };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      planets: { ...(parsed.planets || {}) },
      selectedPowers: Array.isArray(parsed.selectedPowers) && parsed.selectedPowers.length > 0
        ? parsed.selectedPowers
        : [...DEFAULT_STATE.selectedPowers]
    };
  } catch {
    return { ...DEFAULT_STATE, planets: {} };
  }
}

export function saveState(patch) {
  const current = loadState();
  const next = {
    ...current,
    ...patch,
    planets: patch.planets ? { ...patch.planets } : current.planets
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return { ...DEFAULT_STATE, planets: {} };
}

export function getCollectedCoresCount(state = loadState()) {
  return Object.values(state.planets).filter(p => p && p.completed).length;
}

export function getPilotRank(state = loadState()) {
  const cores = getCollectedCoresCount(state);
  if (state.battleWon && cores === 5) return 'Grand Guardian of Christmas';
  if (state.battleWon) return 'Void Breaker';
  if (cores === 5) return 'Starlight Commander';
  if (cores >= 3) return 'Nebula Lieutenant';
  if (state.powersActivated) return 'Orbital Co-Pilot';
  if (state.pilotName) return 'Cadet Navigator';
  return 'Unregistered Pilot';
}

/* ---------- Toast feedback ---------- */
export function showToast(message, tone = 'cyan') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }, 3200);
}

/* ---------- Synthesized Web Audio FX ---------- */
let audioCtx = null;

function ensureAudio() {
  const state = loadState();
  if (state.muted) return null;
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(type = 'click') {
  const ctx = ensureAudio();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playNote = (freq, dur, wave = 'sine', gainVal = 0.08, delay = 0, slideTo = null) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + delay);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + delay + dur);
    }
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + delay + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.02);
  };

  switch (type) {
    case 'click':
      playNote(520, 0.09, 'triangle', 0.05, 0, 740);
      break;
    case 'select':
      playNote(440, 0.12, 'sine', 0.07, 0);
      playNote(660, 0.16, 'sine', 0.07, 0.06);
      break;
    case 'powerup':
      playNote(330, 0.18, 'triangle', 0.07, 0, 520);
      playNote(523, 0.22, 'sine', 0.08, 0.09, 784);
      playNote(784, 0.32, 'sine', 0.09, 0.2, 1046);
      break;
    case 'collect':
      playNote(784, 0.09, 'sine', 0.065, 0);
      playNote(1046, 0.15, 'sine', 0.07, 0.05);
      break;
    case 'laser':
      playNote(920, 0.12, 'sawtooth', 0.035, 0, 260);
      break;
    case 'freeze':
      playNote(1180, 0.26, 'triangle', 0.06, 0, 380);
      playNote(880, 0.24, 'sine', 0.05, 0.08, 1320);
      break;
    case 'hit':
      playNote(190, 0.18, 'sawtooth', 0.08, 0, 65);
      break;
    case 'correct':
      playNote(523, 0.14, 'sine', 0.07, 0);
      playNote(659, 0.14, 'sine', 0.07, 0.08);
      playNote(784, 0.24, 'sine', 0.08, 0.16);
      break;
    case 'wrong':
      playNote(240, 0.18, 'sawtooth', 0.06, 0, 170);
      break;
    case 'victory':
      playNote(523, 0.18, 'triangle', 0.08, 0);
      playNote(659, 0.18, 'triangle', 0.08, 0.12);
      playNote(784, 0.18, 'triangle', 0.08, 0.24);
      playNote(1046, 0.45, 'sine', 0.095, 0.36);
      break;
    default:
      playNote(480, 0.08, 'sine', 0.04);
  }
}

/* ---------- Shared Header & Mobile Drawer ---------- */
const NAV_ITEMS = [
  { id: 'index', label: 'Launch', href: './index.html' },
  { id: 'hero', label: 'Hero Lab', href: './hero.html' },
  { id: 'map', label: 'Galaxy Map', href: './map.html' },
  { id: 'game', label: 'Sleigh Run', href: './game.html' },
  { id: 'battle', label: 'Final Battle', href: './battle.html' },
  { id: 'heroes', label: 'Heroes', href: './heroes.html' }
];

export function initChrome(activePage) {
  const headerMount = document.getElementById('site-header');
  const footerMount = document.getElementById('site-footer');
  const state = loadState();

  const soundOnIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
  const soundOffIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;

  if (headerMount) {
    const nextAction = activePage === 'index'
      ? { label: state.pilotName ? 'Resume Lab' : 'Hero Lab', href: './hero.html' }
      : activePage === 'heroes'
        ? { label: 'Launch Pad', href: './index.html' }
        : { label: 'Hall of Heroes', href: './heroes.html' };

    headerMount.className = 'site-header';
    headerMount.innerHTML = `
      <div class="header-inner">
        <a href="./index.html" class="brand-mark">SUPER <span class="brand-accent">SANTA</span></a>
        <nav class="nav-links" aria-label="Primary navigation">
          ${NAV_ITEMS.map(item => `
            <a href="${item.href}" class="nav-link ${item.id === activePage ? 'active' : ''}">${item.label}</a>
          `).join('')}
        </nav>
        <div class="header-actions">
          <button type="button" class="audio-toggle" id="audio-toggle-btn" aria-label="Toggle sound effects" aria-pressed="${!state.muted}" title="Toggle sound">
            ${state.muted ? soundOffIcon : soundOnIcon}
          </button>
          <a href="${nextAction.href}" class="header-cta">${nextAction.label}</a>
          <button type="button" class="menu-btn" id="mobile-menu-btn" aria-label="Open menu" aria-expanded="false">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
        </div>
      </div>
      <div class="mobile-drawer" id="mobile-drawer" aria-label="Mobile navigation">
        ${NAV_ITEMS.map(item => `
          <a href="${item.href}" class="nav-link ${item.id === activePage ? 'active' : ''}">${item.label}</a>
        `).join('')}
      </div>
    `;

    const audioBtn = document.getElementById('audio-toggle-btn');
    audioBtn?.addEventListener('click', () => {
      const current = loadState();
      const nextMuted = !current.muted;
      saveState({ muted: nextMuted });
      audioBtn.setAttribute('aria-pressed', String(!nextMuted));
      audioBtn.innerHTML = nextMuted ? soundOffIcon : soundOnIcon;
      if (!nextMuted) playTone('click');
      showToast(nextMuted ? 'Sound effects muted.' : 'Sound effects enabled.');
    });

    const menuBtn = document.getElementById('mobile-menu-btn');
    const drawer = document.getElementById('mobile-drawer');
    menuBtn?.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  if (footerMount) {
    footerMount.className = 'site-footer';
    footerMount.innerHTML = `
      <div class="container footer-inner">
        <p class="footer-quote">
          “Christmas isn’t just about receiving gifts. It’s about spreading joy, protecting hope and bringing light into the darkest corners of the universe.”
        </p>
        <div class="footer-links">
          <span>Bethlehem Techne ’26</span>
          <span class="meta-sep" aria-hidden="true">·</span>
          <a href="./map.html">Galaxy Map</a>
          <span class="meta-sep" aria-hidden="true">·</span>
          <a href="./heroes.html">Hall of Heroes</a>
        </div>
      </div>
    `;
  }

  initCosmosCanvas();
}

/* ---------- Ambient Starfield & Floating Christmas Snow Particles ---------- */
let cosmosInitialized = false;

function initCosmosCanvas() {
  if (cosmosInitialized) return;
  cosmosInitialized = true;

  let canvas = document.getElementById('cosmos-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'cosmos-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  const stars = [];
  const embers = [];

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seed() {
    stars.length = 0;
    embers.length = 0;
    const starCount = Math.min(130, Math.floor((width * height) / 11000));
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.5 + 0.4,
        alpha: Math.random() * 0.65 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.008
      });
    }
    const emberColors = ['#F7F9FF', '#39E7FF', '#FFD879', '#FF315D'];
    for (let i = 0; i < 24; i++) {
      embers.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.1 + 0.9,
        vy: Math.random() * 0.42 + 0.16,
        vx: (Math.random() - 0.5) * 0.24,
        color: emberColors[i % emberColors.length],
        alpha: Math.random() * 0.45 + 0.2
      });
    }
  }

  resize();
  seed();
  window.addEventListener('resize', () => {
    resize();
    seed();
  });

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      s.phase += s.speed;
      const a = s.alpha * (0.65 + 0.35 * Math.sin(s.phase));
      ctx.fillStyle = `rgba(247, 249, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const e of embers) {
      e.y += e.vy;
      e.x += e.vx;
      if (e.y > height + 8) {
        e.y = -8;
        e.x = Math.random() * width;
      }
      if (e.x < -8) e.x = width + 8;
      if (e.x > width + 8) e.x = -8;
      ctx.globalAlpha = e.alpha;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!prefersReduced) {
      requestAnimationFrame(draw);
    }
  }

  draw();
}
