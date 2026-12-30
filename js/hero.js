import { ABILITIES } from './data.js';
import { initChrome, loadState, saveState, playTone, showToast } from './state.js';

initChrome('hero');

let state = loadState();
let selected = new Set(state.selectedPowers);

const colLeft = document.getElementById('ability-col-left');
const colRight = document.getElementById('ability-col-right');
const rowBottom = document.getElementById('ability-row-bottom');
const countEl = document.getElementById('lab-selection-count');
const pilotEl = document.getElementById('lab-pilot-label');
const meterFill = document.getElementById('power-meter-fill');
const powerPct = document.getElementById('suit-power-pct');
const statusText = document.getElementById('suit-status-text');
const summaryText = document.getElementById('activation-summary');
const coreRing = document.getElementById('santa-core-ring');
const activateBtn = document.getElementById('activate-santa-btn');

if (pilotEl) {
  pilotEl.textContent = `Co-Pilot: ${state.pilotName || 'Unassigned'}`;
}

function buildCard(ability) {
  const isSelected = selected.has(ability.id);
  const el = document.createElement('div');
  el.className = `flip-card ${isSelected ? 'selected' : ''}`;
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', `${ability.name}. Click to flip card.`);
  el.dataset.abilityId = ability.id;

  el.innerHTML = `
    <div class="flip-card-inner">
      <div class="flip-face flip-front">
        <div class="ability-head">
          <div class="ability-icon">${ability.svg}</div>
          <span class="ability-state">${isSelected ? 'EQUIPPED' : 'STANDBY'}</span>
        </div>
        <div>
          <h2 class="ability-title">${ability.name}</h2>
          <p class="ability-hint">${ability.shortPower} · ${ability.stat}</p>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.78rem; color: var(--cyan);">Click to inspect</span>
          <button type="button" class="ability-select-btn" data-toggle="${ability.id}">
            ${isSelected ? 'Equipped' : 'Equip Power'}
          </button>
        </div>
      </div>

      <div class="flip-face flip-back">
        <div class="ability-head">
          <strong style="font-family: var(--font-display); color: ${ability.color};">${ability.name}</strong>
          <span style="font-size: 0.74rem; color: var(--text-muted);">Tap card to flip back</span>
        </div>
        <p class="ability-desc">${ability.description}</p>
        <p style="font-size: 0.8rem; color: var(--gold); margin: 0;">${ability.special}</p>
        <button type="button" class="ability-select-btn" data-toggle="${ability.id}">
          ${isSelected ? 'Remove Power' : 'Equip Power'}
        </button>
      </div>
    </div>
  `;

  el.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle]');
    if (toggleBtn) {
      e.stopPropagation();
      toggleAbility(ability.id);
      return;
    }
    el.classList.toggle('flipped');
    playTone('click');
  });

  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.closest('[data-toggle]')) return;
      e.preventDefault();
      el.classList.toggle('flipped');
      playTone('click');
    }
  });

  return el;
}

function renderCards() {
  if (!colLeft || !colRight || !rowBottom) return;
  colLeft.innerHTML = '';
  colRight.innerHTML = '';
  rowBottom.innerHTML = '';

  // Arrange 1-2 beside Santa on desktop? Better: 1 left, 1 right, 3 bottom row
  colLeft.appendChild(buildCard(ABILITIES[0]));
  colRight.appendChild(buildCard(ABILITIES[1]));
  rowBottom.appendChild(buildCard(ABILITIES[2]));
  rowBottom.appendChild(buildCard(ABILITIES[3]));
  rowBottom.appendChild(buildCard(ABILITIES[4]));
  syncMetrics();
}

function toggleAbility(id) {
  if (selected.has(id)) {
    if (selected.size === 1) {
      showToast('Keep at least one ability equipped for the mission.', 'red');
      playTone('wrong');
      return;
    }
    selected.delete(id);
  } else {
    selected.add(id);
  }

  state = saveState({ selectedPowers: Array.from(selected) });
  playTone('select');

  const ability = ABILITIES.find(a => a.id === id);
  showToast(
    selected.has(id)
      ? `${ability.name} equipped to Super Santa’s suit.`
      : `${ability.name} placed on standby.`,
    selected.has(id) ? 'gold' : 'cyan'
  );

  // Update card visual state in place without losing flipped state
  document.querySelectorAll('.flip-card').forEach(card => {
    const cid = card.dataset.abilityId;
    const isSel = selected.has(cid);
    card.classList.toggle('selected', isSel);
    const badge = card.querySelector('.ability-state');
    if (badge) badge.textContent = isSel ? 'EQUIPPED' : 'STANDBY';
    card.querySelectorAll('[data-toggle]').forEach((btn, idx) => {
      if (idx === 0) btn.textContent = isSel ? 'Equipped' : 'Equip Power';
      else btn.textContent = isSel ? 'Remove Power' : 'Equip Power';
    });
  });

  syncMetrics();
}

function syncMetrics() {
  const count = selected.size;
  const pct = Math.round((count / ABILITIES.length) * 100);
  if (countEl) countEl.textContent = `${count} / ${ABILITIES.length} Active`;
  if (meterFill) meterFill.style.width = `${pct}%`;
  if (powerPct) powerPct.textContent = `${pct}% Output`;
  if (statusText) {
    statusText.textContent = count === 5 ? 'Full Suit Overdrive' : count >= 3 ? 'Combat Ready' : 'Core Charged';
  }
  if (coreRing) {
    coreRing.classList.toggle('supercharged', count >= 4);
  }
  if (summaryText) {
    const names = ABILITIES.filter(a => selected.has(a.id)).map(a => a.name).join(', ');
    summaryText.textContent = `Active loadout: ${names}`;
  }
}

activateBtn?.addEventListener('click', () => {
  state = saveState({
    selectedPowers: Array.from(selected),
    powersActivated: true
  });
  playTone('powerup');
  coreRing?.classList.add('supercharged');
  if (activateBtn) {
    activateBtn.disabled = true;
    activateBtn.textContent = 'Super Santa Activated — Launching Map...';
  }
  showToast('Orbit Protocol suit online. Plotting course to the five worlds.', 'gold');
  setTimeout(() => {
    window.location.href = './map.html';
  }, 1100);
});

renderCards();
