import {
  initChrome,
  loadState,
  saveState,
  getCollectedCoresCount,
  getPilotRank,
  playTone
} from './state.js';

initChrome('index');

const state = loadState();

// Populate progress strip
function refreshSummary(current) {
  const pilotEl = document.getElementById('stat-pilot');
  const rankEl = document.getElementById('stat-rank');
  const powersEl = document.getElementById('stat-powers');
  const coresEl = document.getElementById('stat-cores');
  const scoreEl = document.getElementById('stat-highscore');
  const returningWrap = document.getElementById('returning-pilot');
  const returningName = document.getElementById('returning-pilot-name');
  const nameInput = document.getElementById('pilot-name-input');

  if (pilotEl) pilotEl.textContent = current.pilotName || 'Not Assigned';
  if (rankEl) rankEl.textContent = getPilotRank(current);
  if (powersEl) powersEl.textContent = `${current.selectedPowers.length} / 5`;
  if (coresEl) coresEl.textContent = `${getCollectedCoresCount(current)} / 5`;
  if (scoreEl) scoreEl.textContent = current.sleighBestScore.toLocaleString();

  if (current.pilotName && returningWrap && returningName) {
    returningWrap.hidden = false;
    returningName.textContent = current.pilotName;
    if (nameInput && !nameInput.value) {
      nameInput.value = current.pilotName;
    }
  }
}

refreshSummary(state);

// Live countdown to December 25, 3026 (UTC)
const TARGET_TIME = Date.UTC(3026, 11, 25, 0, 0, 0);
const daysEl = document.getElementById('cd-days');
const hoursEl = document.getElementById('cd-hours');
const minsEl = document.getElementById('cd-mins');
const secsEl = document.getElementById('cd-secs');

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, '0');
}

function updateCountdown() {
  const diff = Math.max(0, TARGET_TIME - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  if (daysEl) daysEl.textContent = days.toLocaleString();
  if (hoursEl) hoursEl.textContent = pad2(hours);
  if (minsEl) minsEl.textContent = pad2(mins);
  if (secsEl) secsEl.textContent = pad2(secs);
}

updateCountdown();
setInterval(updateCountdown, 1000);

// Pilot registration form
const form = document.getElementById('pilot-form');
const input = document.getElementById('pilot-name-input');
const errorEl = document.getElementById('form-error');
const overlay = document.getElementById('mission-overlay');
const acceptedNameEl = document.getElementById('accepted-name');

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const rawName = (input?.value || '').trim().replace(/\s+/g, ' ');

  if (rawName.length < 2) {
    if (errorEl) errorEl.textContent = 'Please enter at least 2 characters for your co-pilot name.';
    playTone('wrong');
    input?.focus();
    return;
  }

  if (!/^[a-zA-Z0-9 .'-]+$/.test(rawName)) {
    if (errorEl) errorEl.textContent = 'Use letters, numbers, spaces, hyphens, or apostrophes only.';
    playTone('wrong');
    input?.focus();
    return;
  }

  if (errorEl) errorEl.textContent = '';

  const updated = saveState({
    pilotName: rawName,
    missionAcceptedAt: new Date().toISOString()
  });

  refreshSummary(updated);
  playTone('powerup');

  if (acceptedNameEl) acceptedNameEl.textContent = rawName;
  if (overlay) overlay.classList.add('open');

  setTimeout(() => {
    window.location.href = './hero.html';
  }, 1900);
});
