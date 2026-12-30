import { LEGACY_HEROES, ABILITIES } from './data.js';
import {
  initChrome,
  loadState,
  resetState,
  getCollectedCoresCount,
  getPilotRank,
  playTone,
  showToast
} from './state.js';

initChrome('heroes');

let state = loadState();
let currentFilter = 'All';

const pilotNameEl = document.getElementById('hero-pilot-name');
const pilotRankEl = document.getElementById('hero-pilot-rank');
const statCoresEl = document.getElementById('hero-stat-cores');
const statPowersEl = document.getElementById('hero-stat-powers');
const statScoreEl = document.getElementById('hero-stat-score');
const statBattleEl = document.getElementById('hero-stat-battle');
const legacyGrid = document.getElementById('legacy-grid');
const downloadBtn = document.getElementById('download-cert-btn');
const resetBtn = document.getElementById('reset-progress-btn');
const confirmRow = document.getElementById('reset-confirm-row');
const confirmYes = document.getElementById('confirm-reset-yes');
const confirmNo = document.getElementById('confirm-reset-no');

function renderPilotCard() {
  state = loadState();
  const cores = getCollectedCoresCount(state);
  const rank = getPilotRank(state);

  if (pilotNameEl) pilotNameEl.textContent = state.pilotName || 'Unregistered Co-Pilot';
  if (pilotRankEl) {
    pilotRankEl.textContent = state.pilotName
      ? `${rank} · Mission Active Since ${state.missionAcceptedAt ? new Date(state.missionAcceptedAt).toLocaleDateString() : 'Today'}`
      : 'Visit the Launch Pad to register your co-pilot call sign.';
  }
  if (statCoresEl) statCoresEl.textContent = `${cores} / 5`;
  if (statPowersEl) statPowersEl.textContent = `${state.selectedPowers.length} / 5`;
  if (statScoreEl) statScoreEl.textContent = (state.sleighBestScore || 0).toLocaleString();
  if (statBattleEl) statBattleEl.textContent = state.battleWon ? 'Victory' : 'Pending';
}

function renderArchive() {
  if (!legacyGrid) return;
  const list = currentFilter === 'All'
    ? LEGACY_HEROES
    : LEGACY_HEROES.filter(h => h.role === currentFilter);

  legacyGrid.innerHTML = list.map(hero => `
    <article class="glass-panel legacy-card">
      <div class="meta-line">
        <span style="color: var(--cyan);">${hero.role}</span>
        <span class="meta-sep" aria-hidden="true">·</span>
        <span>${hero.planet}</span>
        <span class="meta-sep" aria-hidden="true">·</span>
        <span class="tabular">${hero.era}</span>
      </div>
      <h3>${hero.name}</h3>
      <p>${hero.achievement}</p>
    </article>
  `).join('');
}

document.querySelectorAll('.filter-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    currentFilter = tab.dataset.filter;
    document.querySelectorAll('.filter-tab').forEach(t => {
      const active = t === tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    playTone('click');
    renderArchive();
  });
});

// Client-side SVG Certificate Download (no backend!)
function escapeXml(str) {
  return String(str).replace(/[<>&'"]/g, c => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
  }[c]));
}

downloadBtn?.addEventListener('click', () => {
  const s = loadState();
  const name = escapeXml(s.pilotName || 'Galactic Co-Pilot');
  const rank = escapeXml(getPilotRank(s));
  const cores = getCollectedCoresCount(s);
  const powerNames = escapeXml(
    ABILITIES.filter(a => s.selectedPowers.includes(a.id)).map(a => a.name).join(' · ')
  );
  const dateStr = new Date().toLocaleDateString();

  const svgDoc = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#030611"/>
      <stop offset="55%" stop-color="#050B19"/>
      <stop offset="100%" stop-color="#09162B"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFD879"/>
      <stop offset="50%" stop-color="#39E7FF"/>
      <stop offset="100%" stop-color="#FFD879"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="760" fill="url(#bg)"/>
  <rect x="34" y="34" width="1132" height="692" rx="18" fill="none" stroke="url(#gold)" stroke-width="3"/>
  <rect x="50" y="50" width="1100" height="660" rx="12" fill="none" stroke="rgba(247,249,255,0.16)" stroke-width="1"/>
  <text x="600" y="138" text-anchor="middle" fill="#39E7FF" font-family="sans-serif" font-size="18" letter-spacing="6">BETHLEHEM TECHNE '26 · ORBIT PROTOCOL</text>
  <text x="600" y="210" text-anchor="middle" fill="#FFD879" font-family="sans-serif" font-size="46" font-weight="700">CERTIFICATE OF HEROISM</text>
  <text x="600" y="276" text-anchor="middle" fill="rgba(247,249,255,0.7)" font-family="sans-serif" font-size="22">Awarded to Super Santa's Official Co-Pilot</text>
  <text x="600" y="360" text-anchor="middle" fill="#F7F9FF" font-family="sans-serif" font-size="58" font-weight="800">${name}</text>
  <line x1="280" y1="388" x2="920" y2="388" stroke="#FFD879" stroke-opacity="0.55" stroke-width="2"/>
  <text x="600" y="438" text-anchor="middle" fill="#39E7FF" font-family="sans-serif" font-size="24" font-weight="600">${rank}</text>
  <text x="600" y="505" text-anchor="middle" fill="rgba(247,249,255,0.82)" font-family="sans-serif" font-size="20">Joy Cores Recovered: ${cores} / 5   ·   Sleigh Run Best: ${(s.sleighBestScore || 0).toLocaleString()}   ·   Final Battle: ${s.battleWon ? 'Victory' : 'Pending'}</text>
  <text x="600" y="550" text-anchor="middle" fill="rgba(255,216,121,0.85)" font-family="sans-serif" font-size="17">${powerNames}</text>
  <text x="600" y="636" text-anchor="middle" fill="rgba(247,249,255,0.55)" font-family="sans-serif" font-size="16">“Spreading joy, protecting hope and bringing light into the darkest corners of the universe.”</text>
  <text x="600" y="676" text-anchor="middle" fill="rgba(247,249,255,0.45)" font-family="sans-serif" font-size="14">Issued ${escapeXml(dateStr)} · Unit Saint-01</text>
</svg>`;

  const blob = new Blob([svgDoc], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `super-santa-certificate-${(s.pilotName || 'pilot').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  playTone('victory');
  showToast('Commendation certificate downloaded.', 'gold');
});

// Inline reset confirmation (no window.confirm)
resetBtn?.addEventListener('click', () => {
  confirmRow.hidden = false;
  resetBtn.hidden = true;
});

confirmNo?.addEventListener('click', () => {
  confirmRow.hidden = true;
  resetBtn.hidden = false;
});

confirmYes?.addEventListener('click', () => {
  resetState();
  confirmRow.hidden = true;
  resetBtn.hidden = false;
  playTone('click');
  showToast('Saved mission progress cleared.', 'cyan');
  renderPilotCard();
});

renderPilotCard();
renderArchive();
