import {
  initChrome,
  loadState,
  saveState,
  getCollectedCoresCount,
  playTone,
  showToast
} from './state.js';

initChrome('battle');

let state = loadState();
const cores = getCollectedCoresCount(state);
const equipped = new Set(state.selectedPowers);

const coreBoostEl = document.getElementById('battle-core-boost');
const phaseLabel = document.getElementById('battle-phase-label');
const santaPortrait = document.getElementById('santa-portrait');
const grinchPortrait = document.getElementById('grinch-portrait');
const santaHpText = document.getElementById('santa-hp-text');
const santaHpBar = document.getElementById('santa-hp-bar');
const grinchHpText = document.getElementById('grinch-hp-text');
const grinchHpBar = document.getElementById('grinch-hp-bar');
const energyText = document.getElementById('energy-text');
const energyBar = document.getElementById('energy-bar');
const santaStatusLine = document.getElementById('santa-status-line');
const grinchStatusLine = document.getElementById('grinch-status-line');
const grinchIntentEl = document.getElementById('grinch-intent');
const turnCounterEl = document.getElementById('turn-counter');
const logEl = document.getElementById('battle-log');
const commandsEl = document.getElementById('battle-commands');
const ultimateBtn = document.getElementById('cmd-ultimate');
const restartBtn = document.getElementById('battle-restart-btn');
const outcomeBox = document.getElementById('battle-outcome');
const outcomeKicker = document.getElementById('outcome-kicker');
const outcomeTitle = document.getElementById('outcome-title');
const outcomeDesc = document.getElementById('outcome-desc');
const rematchBtn = document.getElementById('outcome-rematch-btn');
const fxCanvas = document.getElementById('battle-fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const MAX_SANTA_HP = 140 + cores * 10;
const MAX_GRINCH_HP = 280;

let santaHp = MAX_SANTA_HP;
let grinchHp = MAX_GRINCH_HP;
let energy = Math.min(100, 30 + cores * 10);
let shieldActive = false;
let grinchFrozenTurns = 0;
let frostCooldown = 0;
let turn = 1;
let busy = false;
let over = false;
let nextIntent = 'Shadow Barrage';

// Particle/beam FX engine
let fxParticles = [];
let fxBeams = [];

function resizeFx() {
  if (!fxCanvas) return;
  const rect = fxCanvas.parentElement.getBoundingClientRect();
  fxCanvas.width = Math.max(300, Math.floor(rect.width));
  fxCanvas.height = Math.max(240, Math.floor(rect.height));
}

function fireBeam(fromLeft, color) {
  resizeFx();
  const w = fxCanvas.width;
  const h = fxCanvas.height * 0.42;
  fxBeams.push({
    x1: fromLeft ? w * 0.2 : w * 0.8,
    x2: fromLeft ? w * 0.8 : w * 0.2,
    y: h + (Math.random() - 0.5) * 40,
    color,
    life: 0.36
  });
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = Math.random() * 240 + 60;
    fxParticles.push({
      x: fromLeft ? w * 0.78 : w * 0.22,
      y: h,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: Math.random() * 4.5 + 2,
      color,
      life: Math.random() * 0.45 + 0.2
    });
  }
}

let lastFxTime = performance.now();
function tickFx(now) {
  const dt = Math.min(0.05, (now - lastFxTime) / 1000);
  lastFxTime = now;
  fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

  for (let i = fxBeams.length - 1; i >= 0; i--) {
    const b = fxBeams[i];
    b.life -= dt;
    if (b.life <= 0) {
      fxBeams.splice(i, 1);
      continue;
    }
    fxCtx.save();
    fxCtx.globalAlpha = b.life / 0.36;
    fxCtx.strokeStyle = b.color;
    fxCtx.lineWidth = 14 * (b.life / 0.36);
    fxCtx.lineCap = 'round';
    fxCtx.beginPath();
    fxCtx.moveTo(b.x1, b.y);
    fxCtx.lineTo(b.x2, b.y);
    fxCtx.stroke();
    fxCtx.strokeStyle = '#F7F9FF';
    fxCtx.lineWidth = 4 * (b.life / 0.36);
    fxCtx.stroke();
    fxCtx.restore();
  }

  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const p = fxParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      fxParticles.splice(i, 1);
      continue;
    }
    fxCtx.globalAlpha = Math.max(0, p.life / 0.65);
    fxCtx.fillStyle = p.color;
    fxCtx.beginPath();
    fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    fxCtx.fill();
  }
  fxCtx.globalAlpha = 1;
  requestAnimationFrame(tickFx);
}

function flashHit(el) {
  if (!el) return;
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
}

function pickIntent() {
  if (grinchHp < MAX_GRINCH_HP * 0.35) {
    nextIntent = Math.random() < 0.5 ? 'Zero-Joy Nova' : 'Void Cleave';
  } else if (grinchHp < MAX_GRINCH_HP * 0.7) {
    nextIntent = Math.random() < 0.5 ? 'Grinch Rift' : 'Shadow Barrage';
  } else {
    nextIntent = Math.random() < 0.6 ? 'Shadow Barrage' : 'Obsidian Spike';
  }
}

function updateUI() {
  const coreMultiplier = Math.round((1 + cores * 0.12) * 100);
  if (coreBoostEl) {
    coreBoostEl.textContent = `${cores} / 5 Joy Cores · ${coreMultiplier}% Attack`;
  }

  const phase = grinchHp <= MAX_GRINCH_HP * 0.35
    ? 'Phase 3: Zero-Joy Storm'
    : grinchHp <= MAX_GRINCH_HP * 0.7
      ? 'Phase 2: Grinch Rift'
      : 'Phase 1: Rift Guard';
  if (phaseLabel) phaseLabel.textContent = phase;

  if (santaHpText) santaHpText.textContent = `${Math.max(0, santaHp)} / ${MAX_SANTA_HP} HP`;
  if (santaHpBar) santaHpBar.style.width = `${Math.max(0, (santaHp / MAX_SANTA_HP) * 100)}%`;

  if (grinchHpText) grinchHpText.textContent = `${Math.max(0, grinchHp)} / ${MAX_GRINCH_HP} HP`;
  if (grinchHpBar) grinchHpBar.style.width = `${Math.max(0, (grinchHp / MAX_GRINCH_HP) * 100)}%`;

  if (energyText) energyText.textContent = `${Math.round(energy)}%`;
  if (energyBar) energyBar.style.width = `${Math.min(100, energy)}%`;

  if (santaStatusLine) {
    santaStatusLine.innerHTML = shieldActive
      ? '<span style="color: var(--emerald);">Shield: Active (65% block)</span>'
      : '<span style="color: var(--text-muted);">Shield: Standby</span>';
  }
  if (grinchStatusLine) {
    grinchStatusLine.innerHTML = grinchFrozenTurns > 0
      ? '<span style="color: var(--cyan);">Status: Frozen (Skips Next Attack)</span>'
      : '<span>Armor: Active</span>';
  }
  if (grinchIntentEl) grinchIntentEl.textContent = grinchFrozenTurns > 0 ? 'Frozen' : nextIntent;
  if (turnCounterEl) turnCounterEl.textContent = `Turn ${turn}`;

  commandsEl?.querySelectorAll('.cmd-btn').forEach(btn => {
    const act = btn.dataset.action;
    if (over || busy) {
      btn.disabled = true;
      return;
    }
    if (act === 'ultimate') btn.disabled = energy < 100;
    else if (act === 'frost') btn.disabled = frostCooldown > 0;
    else btn.disabled = false;
  });

  if (ultimateBtn && !over) {
    const sub = ultimateBtn.querySelector('span');
    if (sub) {
      sub.textContent = energy >= 100
        ? 'READY! Unleash all Joy Cores'
        : `Requires 100% Charge (${Math.round(energy)}%)`;
    }
  }
}

function setLog(msg) {
  if (logEl) logEl.textContent = msg;
}

function resetBattle() {
  state = loadState();
  santaHp = MAX_SANTA_HP;
  grinchHp = MAX_GRINCH_HP;
  energy = Math.min(100, 30 + cores * 10);
  shieldActive = false;
  grinchFrozenTurns = 0;
  frostCooldown = 0;
  turn = 1;
  busy = false;
  over = false;
  outcomeBox.hidden = true;
  pickIntent();
  setLog(`The Void Grinch blocks the orbital starlight. ${cores > 0 ? `Your ${cores} Joy Core(s) empower every strike!` : 'Choose an ability to strike!'}`);
  updateUI();
}

function finishBattle(won) {
  over = true;
  busy = false;
  outcomeBox.hidden = false;
  if (won) {
    state = saveState({
      battleWon: true,
      battleTurns: turn,
      battleHpLeft: santaHp,
      battleWonAt: new Date().toISOString()
    });
    playTone('victory');
    outcomeKicker.textContent = 'Victory Confirmed';
    outcomeTitle.textContent = 'The Void Grinch Is Defeated!';
    outcomeDesc.textContent = `Light pours back across all five planets in ${turn} turns with ${santaHp} HP remaining. Your name has been enshrined in the Hall of Heroes.`;
    showToast('Galaxy saved! Visit the Hall of Heroes to claim your certificate.', 'gold');
  } else {
    playTone('hit');
    outcomeKicker.textContent = 'Mission Interrupted';
    outcomeTitle.textContent = 'Shields Breached — Try Again';
    outcomeDesc.textContent = 'Regroup, equip more powers in the Hero Lab, or collect Joy Cores on the Galaxy Map for a decisive damage boost.';
  }
  updateUI();
}

function calcDamage(base, bonusPerkId) {
  const coreBoost = 1 + cores * 0.12;
  const perkBoost = equipped.has(bonusPerkId) ? 1.18 : 1;
  const variance = 0.92 + Math.random() * 0.18;
  return Math.round(base * coreBoost * perkBoost * variance);
}

function performPlayerAction(action) {
  if (busy || over) return;
  busy = true;
  let msg = '';

  if (action === 'starflare') {
    const dmg = calcDamage(42, 'starflare');
    grinchHp = Math.max(0, grinchHp - dmg);
    energy = Math.min(100, energy + 18);
    fireBeam(true, '#39E7FF');
    flashHit(grinchPortrait);
    playTone('laser');
    msg = `Starflare Blast pierces the dark for ${dmg} damage!`;
  } else if (action === 'shield') {
    shieldActive = true;
    energy = Math.min(100, energy + 22);
    playTone('powerup');
    msg = 'Quantum Shield locked at full resonance. Next incoming strike reduced by 65%.';
  } else if (action === 'sleigh') {
    const isCrit = Math.random() < (equipped.has('sleigh') ? 0.55 : 0.35);
    const dmg = Math.round(calcDamage(isCrit ? 56 : 34, 'sleigh'));
    grinchHp = Math.max(0, grinchHp - dmg);
    energy = Math.min(100, energy + 16);
    fireBeam(true, '#FF315D');
    flashHit(grinchPortrait);
    playTone('hit');
    msg = isCrit
      ? `Critical Hyper Sleigh pass! ${dmg} kinetic damage!`
      : `Hyper Sleigh Strike slams the Void Grinch for ${dmg} damage.`;
  } else if (action === 'frost') {
    const dmg = calcDamage(26, 'frost');
    grinchHp = Math.max(0, grinchHp - dmg);
    grinchFrozenTurns = 1;
    frostCooldown = 3;
    energy = Math.min(100, energy + 14);
    fireBeam(true, '#8BE9FF');
    flashHit(grinchPortrait);
    playTone('freeze');
    msg = `Frost Nova deals ${dmg} damage and freezes the Void Grinch solid!`;
  } else if (action === 'joy') {
    const heal = equipped.has('joy') ? 46 : 34;
    santaHp = Math.min(MAX_SANTA_HP, santaHp + heal);
    energy = Math.min(100, energy + 25);
    playTone('collect');
    msg = `Joy Pulse radiates warm starlight, restoring ${heal} HP and charging the core.`;
  } else if (action === 'ultimate') {
    if (energy < 100) {
      busy = false;
      return;
    }
    energy = 0;
    const dmg = Math.round((95 + cores * 16) * (0.95 + Math.random() * 0.15));
    grinchHp = Math.max(0, grinchHp - dmg);
    fireBeam(true, '#FFD879');
    flashHit(grinchPortrait);
    playTone('victory');
    msg = `GALAXY CONVERGENCE erupts in golden light for ${dmg} massive damage!`;
  }

  setLog(msg);
  updateUI();

  if (grinchHp <= 0) {
    setTimeout(() => finishBattle(true), 550);
    return;
  }

  // Boss response
  setTimeout(() => {
    if (over) return;
    if (frostCooldown > 0) frostCooldown--;

    if (grinchFrozenTurns > 0) {
      grinchFrozenTurns--;
      setLog(`${msg} Void Grinch is frozen and misses his turn!`);
    } else {
      let bossDmg = 24;
      if (nextIntent === 'Zero-Joy Nova') bossDmg = 42;
      else if (nextIntent === 'Void Cleave') bossDmg = 34;
      else if (nextIntent === 'Grinch Rift') bossDmg = 30;
      else if (nextIntent === 'Obsidian Spike') bossDmg = 28;

      if (shieldActive) {
        bossDmg = Math.round(bossDmg * 0.35);
        shieldActive = false;
      }

      santaHp = Math.max(0, santaHp - bossDmg);
      fireBeam(false, '#B16DFF');
      flashHit(santaPortrait);
      playTone('hit');
      setLog(`Void Grinch unleashes ${nextIntent} for ${bossDmg} damage!`);
    }

    turn++;
    pickIntent();
    busy = false;
    updateUI();

    if (santaHp <= 0) {
      setTimeout(() => finishBattle(false), 450);
    }
  }, 850);
}

commandsEl?.querySelectorAll('.cmd-btn').forEach(btn => {
  btn.addEventListener('click', () => performPlayerAction(btn.dataset.action));
});

restartBtn?.addEventListener('click', resetBattle);
rematchBtn?.addEventListener('click', resetBattle);

window.addEventListener('resize', resizeFx);
resizeFx();
requestAnimationFrame(tickFx);
resetBattle();
