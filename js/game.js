import { ABILITIES } from './data.js';
import { initChrome, loadState, saveState, playTone, showToast } from './state.js';

initChrome('game');

let state = loadState();
const perks = new Set(state.selectedPowers);

const canvas = document.getElementById('sleigh-canvas');
const ctx = canvas.getContext('2d');

// Fixed logical coordinate space scaled cleanly to DPR
const W = 1280;
const H = 720;

const hudScore = document.getElementById('hud-score');
const hudBest = document.getElementById('hud-best');
const hudGifts = document.getElementById('hud-gifts');
const hudHull = document.getElementById('hud-hull');
const hudWave = document.getElementById('hud-wave');
const perksLine = document.getElementById('active-perks-line');

const overlayTitle = document.getElementById('overlay-title');
const overlayPause = document.getElementById('overlay-pause');
const overlayGameover = document.getElementById('overlay-gameover');
const gameoverStats = document.getElementById('gameover-stats');
const gameoverHeading = document.getElementById('gameover-heading');

const startBtn = document.getElementById('start-game-btn');
const resumeBtn = document.getElementById('resume-game-btn');
const restartPauseBtn = document.getElementById('restart-from-pause-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const novaBtn = document.getElementById('btn-nova');
const pauseBtn = document.getElementById('btn-pause');

if (hudBest) hudBest.textContent = state.sleighBestScore.toLocaleString();
if (perksLine) {
  const names = ABILITIES.filter(a => perks.has(a.id)).map(a => a.name);
  perksLine.textContent = `Equipped suit perks: ${names.join(' · ')}`;
}

// Game state machine: 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER'
let mode = 'TITLE';
let rafId = null;
let lastTime = 0;

let score = 0;
let gifts = 0;
let combo = 1;
let comboTimer = 0;
let wave = 1;
let elapsed = 0;
let novaCharge = 35; // 0..100
let freezeFlash = 0;
let hitInvuln = 0;
let fireCooldown = 0;
let spawnTimer = 0;
let giftTimer = 0;
let shieldOrbTimer = 6;
let shake = 0;

const player = {
  x: 190,
  y: H / 2,
  w: 76,
  h: 36,
  vx: 0,
  vy: 0,
  hull: 3,
  shield: perks.has('shield') ? 2 : 1,
  speed: perks.has('sleigh') ? 560 : 450
};

let bgStars = [];
let lasers = [];
let entities = []; // gifts, shield orbs, asteroids, void mines
let particles = [];
let popups = [];

const keys = new Set();
let pointerTarget = null;

function seedStars() {
  bgStars = [];
  for (let i = 0; i < 110; i++) {
    bgStars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.9 + 0.5,
      speed: Math.random() * 140 + 45,
      alpha: Math.random() * 0.65 + 0.25
    });
  }
}

function resetGame() {
  state = loadState();
  score = 0;
  gifts = 0;
  combo = 1;
  comboTimer = 0;
  wave = 1;
  elapsed = 0;
  novaCharge = perks.has('frost') ? 65 : 35;
  freezeFlash = 0;
  hitInvuln = 0;
  fireCooldown = 0;
  spawnTimer = 0.65;
  giftTimer = 0.45;
  shieldOrbTimer = 10;
  shake = 0;

  player.x = 190;
  player.y = H / 2;
  player.vx = 0;
  player.vy = 0;
  player.hull = 3;
  player.shield = perks.has('shield') ? 2 : 1;
  player.speed = perks.has('sleigh') ? 560 : 450;

  lasers = [];
  entities = [];
  particles = [];
  popups = [];
  pointerTarget = null;

  updateHud();
}

function startGame() {
  resetGame();
  mode = 'PLAYING';
  overlayTitle.classList.add('hidden');
  overlayPause.classList.add('hidden');
  overlayGameover.classList.add('hidden');
  playTone('powerup');
  lastTime = performance.now();
  if (!rafId) rafId = requestAnimationFrame(loop);
}

function togglePause() {
  if (mode === 'PLAYING') {
    mode = 'PAUSED';
    overlayPause.classList.remove('hidden');
    if (pauseBtn) pauseBtn.textContent = 'Resume';
  } else if (mode === 'PAUSED') {
    mode = 'PLAYING';
    overlayPause.classList.add('hidden');
    if (pauseBtn) pauseBtn.textContent = 'Pause';
    lastTime = performance.now();
  }
}

function endGame() {
  mode = 'GAME_OVER';
  const prevBest = state.sleighBestScore || 0;
  const isNewBest = score > prevBest;
  const finalBest = Math.max(prevBest, score);
  state = saveState({
    sleighBestScore: finalBest,
    sleighTotalGifts: (state.sleighTotalGifts || 0) + gifts,
    sleighLastWave: wave
  });

  updateHud();
  playTone(isNewBest ? 'victory' : 'hit');
  if (gameoverHeading) {
    gameoverHeading.textContent = isNewBest ? 'New Galactic Record!' : 'Delivery Run Complete';
  }
  if (gameoverStats) {
    gameoverStats.textContent = `Score: ${score.toLocaleString()} · Gifts Delivered: ${gifts} · Wave Reached: ${wave} · All-Time Best: ${finalBest.toLocaleString()}`;
  }
  overlayGameover.classList.remove('hidden');
  if (isNewBest) showToast(`New Sleigh Run high score: ${score.toLocaleString()}!`, 'gold');
}

function spawnBurst(x, y, color, count = 14, speedMax = 240) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = Math.random() * speedMax + 40;
    particles.push({
      x, y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      r: Math.random() * 4 + 1.5,
      color,
      life: Math.random() * 0.45 + 0.2,
      maxLife: 0.65
    });
  }
}

function addPopup(x, y, text, color = '#FFD879') {
  popups.push({ x, y, text, color, life: 0.9 });
}

function fireLaser() {
  if (mode !== 'PLAYING' || fireCooldown > 0) return;
  const twin = perks.has('starflare');
  fireCooldown = twin ? 0.16 : 0.26;
  if (twin) {
    lasers.push({ x: player.x + 42, y: player.y - 11, vx: 980, w: 34, h: 5, color: '#39E7FF' });
    lasers.push({ x: player.x + 42, y: player.y + 11, vx: 980, w: 34, h: 5, color: '#39E7FF' });
  } else {
    lasers.push({ x: player.x + 44, y: player.y, vx: 860, w: 28, h: 5, color: '#FFD879' });
  }
  playTone('laser');
}

function triggerNova() {
  if (mode !== 'PLAYING' || novaCharge < 100) {
    if (mode === 'PLAYING') {
      showToast(`Frost Nova charging (${Math.round(novaCharge)}%). Collect gifts to charge faster.`, 'cyan');
    }
    return;
  }
  novaCharge = 0;
  freezeFlash = 0.9;
  shake = 14;
  playTone('freeze');

  let cleared = 0;
  entities = entities.filter(ent => {
    if (ent.kind === 'asteroid' || ent.kind === 'mine') {
      spawnBurst(ent.x, ent.y, '#8BE9FF', 16, 260);
      cleared++;
      return false;
    }
    return true;
  });

  if (cleared > 0) {
    const bonus = cleared * 65;
    score += bonus;
    addPopup(player.x + 120, player.y - 40, `FROST NOVA +${bonus}`, '#8BE9FF');
  } else {
    addPopup(player.x + 120, player.y - 40, 'FROST NOVA!', '#8BE9FF');
  }
  updateHud();
}

function updateHud() {
  if (hudScore) hudScore.textContent = score.toLocaleString();
  if (hudBest) hudBest.textContent = Math.max(state.sleighBestScore || 0, score).toLocaleString();
  if (hudGifts) hudGifts.textContent = String(gifts);
  if (hudHull) hudHull.textContent = `${player.hull} / ${player.shield}`;
  if (hudWave) hudWave.textContent = `${wave} · ${Math.round(novaCharge)}%`;
  if (novaBtn) {
    novaBtn.textContent = novaCharge >= 100 ? 'Launch Frost Nova (Ready!)' : `Frost Nova (${Math.round(novaCharge)}%)`;
    novaBtn.style.borderColor = novaCharge >= 100 ? 'var(--cyan)' : 'var(--border-subtle)';
    novaBtn.style.color = novaCharge >= 100 ? 'var(--cyan)' : 'var(--white)';
  }
}

function update(dt) {
  elapsed += dt;
  wave = 1 + Math.floor(elapsed / 18);

  if (fireCooldown > 0) fireCooldown -= dt;
  if (hitInvuln > 0) hitInvuln -= dt;
  if (freezeFlash > 0) freezeFlash = Math.max(0, freezeFlash - dt * 1.4);
  if (shake > 0) shake = Math.max(0, shake - dt * 36);
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  // Passive Nova recharge (faster with Frost Nova equipped)
  novaCharge = Math.min(100, novaCharge + dt * (perks.has('frost') ? 9.5 : 5.5));

  // Auto-move background stars
  const worldSpeed = 1 + (wave - 1) * 0.14;
  for (const s of bgStars) {
    s.x -= s.speed * worldSpeed * dt;
    if (s.x < -10) {
      s.x = W + 10;
      s.y = Math.random() * H;
    }
  }

  // Player movement
  let dx = 0;
  let dy = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;

  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    player.x += (dx / len) * player.speed * dt;
    player.y += (dy / len) * player.speed * dt;
    pointerTarget = null;
  } else if (pointerTarget) {
    const tx = pointerTarget.x - player.x;
    const ty = pointerTarget.y - player.y;
    const dist = Math.hypot(tx, ty);
    if (dist > 6) {
      const move = Math.min(dist, player.speed * 1.25 * dt);
      player.x += (tx / dist) * move;
      player.y += (ty / dist) * move;
    }
  }

  if (keys.has('Space')) {
    fireLaser();
  }

  // Clamp player inside canvas bounds
  player.x = Math.max(58, Math.min(W - 90, player.x));
  player.y = Math.max(46, Math.min(H - 46, player.y));

  // Spawn enemies
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    const isMine = Math.random() < Math.min(0.45, 0.18 + wave * 0.04);
    const r = isMine ? 22 : (Math.random() * 22 + 24);
    entities.push({
      kind: isMine ? 'mine' : 'asteroid',
      x: W + 60,
      y: Math.random() * (H - 120) + 60,
      r,
      vx: -(Math.random() * 140 + 230 + wave * 28),
      vy: isMine ? (Math.random() - 0.5) * 90 : (Math.random() - 0.5) * 40,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 2.2,
      hp: isMine ? 1 : (r > 38 ? 2 : 1)
    });
    spawnTimer = Math.max(0.34, 1.05 - wave * 0.08);
  }

  // Spawn gifts
  giftTimer -= dt;
  if (giftTimer <= 0) {
    entities.push({
      kind: 'gift',
      x: W + 40,
      y: Math.random() * (H - 120) + 60,
      r: 20,
      vx: -(200 + wave * 18),
      vy: Math.sin(elapsed * 2.4) * 28,
      rot: 0,
      vRot: 0
    });
    giftTimer = Math.random() * 0.75 + 0.85;
  }

  // Spawn shield orb occasionally
  shieldOrbTimer -= dt;
  if (shieldOrbTimer <= 0) {
    entities.push({
      kind: 'shield',
      x: W + 40,
      y: Math.random() * (H - 140) + 70,
      r: 18,
      vx: -230,
      vy: 0,
      rot: 0,
      vRot: 0
    });
    shieldOrbTimer = Math.random() * 8 + 14;
  }

  // Update lasers
  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i];
    l.x += l.vx * dt;
    if (l.x > W + 60) lasers.splice(i, 1);
  }

  // Update entities & collisions
  for (let i = entities.length - 1; i >= 0; i--) {
    const ent = entities[i];

    // Joy Pulse gift magnet
    if (ent.kind === 'gift' && perks.has('joy')) {
      const dxp = player.x - ent.x;
      const dyp = player.y - ent.y;
      const dist = Math.hypot(dxp, dyp);
      if (dist < 250 && dist > 1) {
        ent.x += (dxp / dist) * 320 * dt;
        ent.y += (dyp / dist) * 320 * dt;
      }
    }

    ent.x += ent.vx * dt;
    ent.y += ent.vy * dt;
    ent.rot += ent.vRot * dt;

    if (ent.y < 36 || ent.y > H - 36) ent.vy *= -1;
    if (ent.x < -80) {
      entities.splice(i, 1);
      continue;
    }

    // Laser hits on hazards
    if (ent.kind === 'asteroid' || ent.kind === 'mine') {
      let destroyed = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        const l = lasers[j];
        if (Math.hypot(l.x - ent.x, l.y - ent.y) < ent.r + 18) {
          lasers.splice(j, 1);
          ent.hp -= 1;
          spawnBurst(l.x, l.y, '#39E7FF', 7, 140);
          if (ent.hp <= 0) {
            const pts = ent.kind === 'mine' ? 90 : 60;
            score += pts;
            novaCharge = Math.min(100, novaCharge + 5);
            spawnBurst(ent.x, ent.y, ent.kind === 'mine' ? '#FF315D' : '#FFD879', 14, 220);
            addPopup(ent.x, ent.y, `+${pts}`, '#39E7FF');
            playTone('collect');
            entities.splice(i, 1);
            destroyed = true;
          }
          break;
        }
      }
      if (destroyed) continue;
    }

    // Player collision
    const hitDist = Math.hypot(ent.x - player.x, ent.y - player.y);
    if (hitDist < ent.r + 28) {
      if (ent.kind === 'gift') {
        gifts++;
        combo = Math.min(5, combo + 1);
        comboTimer = 4.2;
        const pts = 100 * combo;
        score += pts;
        novaCharge = Math.min(100, novaCharge + 10);
        spawnBurst(ent.x, ent.y, '#FFD879', 12, 180);
        addPopup(ent.x, ent.y - 12, combo > 1 ? `+${pts} (${combo}x)` : `+${pts}`, '#FFD879');
        playTone('collect');
        entities.splice(i, 1);
      } else if (ent.kind === 'shield') {
        if (player.shield < 3) player.shield++;
        else score += 150;
        spawnBurst(ent.x, ent.y, '#39E7FF', 16, 200);
        addPopup(ent.x, ent.y - 12, 'SHIELD +1', '#39E7FF');
        playTone('powerup');
        entities.splice(i, 1);
      } else if (hitInvuln <= 0) {
        hitInvuln = 1.1;
        shake = 16;
        combo = 1;
        playTone('hit');
        spawnBurst(ent.x, ent.y, '#FF315D', 20, 260);
        entities.splice(i, 1);
        if (player.shield > 0) {
          player.shield--;
          addPopup(player.x, player.y - 34, 'SHIELD ABSORBED', '#368BFF');
        } else {
          player.hull--;
          addPopup(player.x, player.y - 34, 'HULL HIT!', '#FF315D');
          if (player.hull <= 0) {
            endGame();
            return;
          }
        }
      }
    }
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  // Update floating popups
  for (let i = popups.length - 1; i >= 0; i--) {
    const pop = popups[i];
    pop.y -= 42 * dt;
    pop.life -= dt;
    if (pop.life <= 0) popups.splice(i, 1);
  }

  updateHud();
}

function drawSleigh() {
  if (hitInvuln > 0 && Math.floor(elapsed * 16) % 2 === 0) return;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Shield aura
  if (player.shield > 0) {
    ctx.strokeStyle = `rgba(57, 231, 255, ${0.35 + 0.15 * Math.sin(elapsed * 6)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(2, 0, 56, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ion thruster flame
  const flameLen = 28 + Math.random() * 18;
  const fGrad = ctx.createLinearGradient(-42, 0, -42 - flameLen, 0);
  fGrad.addColorStop(0, '#F7F9FF');
  fGrad.addColorStop(0.35, '#39E7FF');
  fGrad.addColorStop(1, 'rgba(54, 139, 255, 0)');
  ctx.fillStyle = fGrad;
  ctx.beginPath();
  ctx.moveTo(-36, -9);
  ctx.lineTo(-42 - flameLen, 0);
  ctx.lineTo(-36, 9);
  ctx.closePath();
  ctx.fill();

  // Golden runner skids
  ctx.strokeStyle = '#FFD879';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, 21);
  ctx.lineTo(34, 21);
  ctx.quadraticCurveTo(46, 21, 48, 11);
  ctx.stroke();

  // Sleek crimson armor fuselage
  const hullGrad = ctx.createLinearGradient(-34, -18, 38, 18);
  hullGrad.addColorStop(0, '#C2133B');
  hullGrad.addColorStop(0.55, '#FF315D');
  hullGrad.addColorStop(1, '#FF6B8A');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-36, -12);
  ctx.lineTo(14, -12);
  ctx.lineTo(42, 0);
  ctx.lineTo(30, 14);
  ctx.lineTo(-34, 14);
  ctx.closePath();
  ctx.fill();

  // Gold trim line
  ctx.strokeStyle = '#FFD879';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-30, 2);
  ctx.lineTo(36, 2);
  ctx.stroke();

  // Super Santa cockpit visor
  ctx.fillStyle = '#39E7FF';
  ctx.beginPath();
  ctx.ellipse(6, -12, 14, 7, -0.1, Math.PI, 0);
  ctx.fill();

  // Energy core nose glow
  ctx.fillStyle = '#F7F9FF';
  ctx.beginPath();
  ctx.arc(36, 0, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function render() {
  ctx.save();

  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  // Deep cosmos backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#030611');
  bg.addColorStop(0.5, '#050B19');
  bg.addColorStop(1, '#09162B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle nebula glow accents
  const neb = ctx.createRadialGradient(W * 0.78, H * 0.3, 40, W * 0.78, H * 0.3, 420);
  neb.addColorStop(0, 'rgba(54, 139, 255, 0.16)');
  neb.addColorStop(1, 'transparent');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, W, H);

  // Parallax stars
  for (const s of bgStars) {
    ctx.fillStyle = `rgba(247, 249, 255, ${s.alpha})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lasers
  for (const l of lasers) {
    ctx.fillStyle = l.color;
    ctx.fillRect(l.x - l.w / 2, l.y - l.h / 2, l.w, l.h);
  }

  // Entities
  for (const ent of entities) {
    ctx.save();
    ctx.translate(ent.x, ent.y);
    ctx.rotate(ent.rot);

    if (ent.kind === 'gift') {
      ctx.fillStyle = '#FF315D';
      ctx.fillRect(-16, -15, 32, 30);
      ctx.fillStyle = '#FFD879';
      ctx.fillRect(-4, -15, 8, 30);
      ctx.fillRect(-16, -4, 32, 8);
      ctx.strokeStyle = 'rgba(255,216,121,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-18, -17, 36, 34);
    } else if (ent.kind === 'shield') {
      ctx.strokeStyle = '#39E7FF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, ent.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(57, 231, 255, 0.28)';
      ctx.fill();
      ctx.fillStyle = '#F7F9FF';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (ent.kind === 'mine') {
      ctx.fillStyle = '#1E1129';
      ctx.strokeStyle = '#FF315D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const rr = k % 2 === 0 ? ent.r + 4 : ent.r - 6;
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#34F5B1';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Asteroid
      ctx.fillStyle = '#26344D';
      ctx.strokeStyle = 'rgba(190, 208, 240, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const rr = ent.r * (k % 2 === 0 ? 1 : 0.8);
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Player sleigh
  drawSleigh();

  // Particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Score popups
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const pop of popups) {
    ctx.globalAlpha = Math.min(1, pop.life * 1.4);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // Frost Nova flash
  if (freezeFlash > 0) {
    ctx.fillStyle = `rgba(139, 233, 255, ${freezeFlash * 0.28})`;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (mode === 'PLAYING') {
    update(dt);
  }
  render();

  rafId = requestAnimationFrame(loop);
}

// Controls
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    if (mode === 'PLAYING') e.preventDefault();
  }
  keys.add(e.code);
  if (e.code === 'KeyP' || e.code === 'Escape') {
    togglePause();
  }
  if (e.code === 'KeyE') {
    triggerNova();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

function toCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * H
  };
}

let pointerDown = false;
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'PLAYING') return;
  pointerDown = true;
  pointerTarget = toCanvasCoords(e.clientX, e.clientY);
  fireLaser();
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointerDown || mode !== 'PLAYING') return;
  pointerTarget = toCanvasCoords(e.clientX, e.clientY);
});

window.addEventListener('pointerup', () => {
  pointerDown = false;
});

startBtn?.addEventListener('click', startGame);
resumeBtn?.addEventListener('click', togglePause);
restartPauseBtn?.addEventListener('click', startGame);
playAgainBtn?.addEventListener('click', startGame);
novaBtn?.addEventListener('click', triggerNova);
pauseBtn?.addEventListener('click', togglePause);

seedStars();
resetGame();
render();
