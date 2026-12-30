import { PLANETS } from './data.js';
import {
  initChrome,
  loadState,
  saveState,
  getCollectedCoresCount,
  playTone,
  showToast
} from './state.js';

initChrome('map');

let state = loadState();
let activePlanetId = PLANETS[0].id;

// Active quiz state
let quizPlanet = null;
let quizIndex = 0;
let quizCorrectCount = 0;
let quizLocked = false;

const nodesGroup = document.getElementById('galaxy-nodes');
const coreStrip = document.getElementById('core-strip');
const mapCoreCount = document.getElementById('map-core-count');

const briefKicker = document.getElementById('brief-kicker');
const briefTitle = document.getElementById('brief-title');
const briefEnv = document.getElementById('brief-env');
const briefStatus = document.getElementById('brief-status');
const briefMission = document.getElementById('brief-mission');
const briefCoreIcon = document.getElementById('brief-core-icon');
const briefCoreName = document.getElementById('brief-core-name');
const briefScoreNote = document.getElementById('brief-score-note');
const startMissionBtn = document.getElementById('start-mission-btn');
const mapBattleLink = document.getElementById('map-battle-link');

const quizModal = document.getElementById('quiz-modal');
const quizHeading = document.getElementById('quiz-planet-heading');
const quizMeta = document.getElementById('quiz-q-meta');
const quizProgressFill = document.getElementById('quiz-progress-fill');
const quizBody = document.getElementById('quiz-body');
const quizQuestionText = document.getElementById('quiz-question-text');
const quizOptions = document.getElementById('quiz-options');
const quizFeedback = document.getElementById('quiz-feedback');
const quizNextBtn = document.getElementById('quiz-next-btn');
const quizCloseBtn = document.getElementById('quiz-close-btn');
const quizResult = document.getElementById('quiz-result');
const resultCoreSvg = document.getElementById('result-core-svg');
const resultTitle = document.getElementById('result-title');
const resultDesc = document.getElementById('result-desc');
const resultRetryBtn = document.getElementById('result-retry-btn');
const resultContinueBtn = document.getElementById('result-continue-btn');

function coreSvg(color, active = true) {
  const op = active ? '1' : '0.32';
  return `<svg viewBox="0 0 64 64" fill="none" style="width:100%;height:100%;opacity:${op};" aria-hidden="true">
    <circle cx="32" cy="32" r="24" stroke="${color}" stroke-width="2" stroke-opacity="0.45" />
    <path d="M32 10L48 32L32 54L16 32L32 10Z" fill="${color}" fill-opacity="0.28" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" />
    <circle cx="32" cy="32" r="6" fill="#F7F9FF" />
  </svg>`;
}

function renderGalaxy() {
  if (!nodesGroup) return;
  nodesGroup.innerHTML = '';

  const svgNS = 'http://www.w3.org/2000/svg';

  PLANETS.forEach((planet, idx) => {
    const pState = state.planets[planet.id];
    const done = Boolean(pState?.completed);
    const isActive = planet.id === activePlanetId;

    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', `planet-node ${isActive ? 'active' : ''}`);
    g.setAttribute('transform', `translate(${planet.mapX}, ${planet.mapY})`);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `${planet.name}, ${done ? 'Joy Core Restored' : 'Mission Ready'}`);

    const gradId = `pg-${planet.id}`;
    const defs = document.createElementNS(svgNS, 'defs');
    defs.innerHTML = `<radialGradient id="${gradId}" cx="35%" cy="32%" r="70%">
      <stop offset="0%" stop-color="#F7F9FF" stop-opacity="0.85"/>
      <stop offset="32%" stop-color="${planet.color}"/>
      <stop offset="100%" stop-color="${planet.secondary}"/>
    </radialGradient>`;
    g.appendChild(defs);

    const ring = document.createElementNS(svgNS, 'circle');
    ring.setAttribute('class', 'planet-ring-hover');
    ring.setAttribute('r', String(planet.radius + 14));
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', done ? '#FFD879' : planet.color);
    ring.setAttribute('stroke-width', '2');
    ring.setAttribute('stroke-dasharray', '7 5');
    g.appendChild(ring);

    const body = document.createElementNS(svgNS, 'circle');
    body.setAttribute('r', String(planet.radius));
    body.setAttribute('fill', `url(#${gradId})`);
    body.setAttribute('filter', 'url(#planetGlow)');
    g.appendChild(body);

    // Subtle planetary ring on Nebulon & Solaris
    if (planet.id === 'nebulon' || planet.id === 'solaris') {
      const orbit = document.createElementNS(svgNS, 'ellipse');
      orbit.setAttribute('rx', String(planet.radius + 18));
      orbit.setAttribute('ry', '10');
      orbit.setAttribute('transform', 'rotate(-16)');
      orbit.setAttribute('fill', 'none');
      orbit.setAttribute('stroke', 'rgba(247,249,255,0.45)');
      orbit.setAttribute('stroke-width', '2');
      g.appendChild(orbit);
    }

    if (done) {
      const checkRing = document.createElementNS(svgNS, 'circle');
      checkRing.setAttribute('r', String(planet.radius + 6));
      checkRing.setAttribute('fill', 'none');
      checkRing.setAttribute('stroke', '#FFD879');
      checkRing.setAttribute('stroke-width', '2');
      g.appendChild(checkRing);
    }

    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('y', String(planet.radius + 26));
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('fill', '#F7F9FF');
    label.setAttribute('font-family', 'Outfit, sans-serif');
    label.setAttribute('font-size', '15');
    label.setAttribute('font-weight', '700');
    label.textContent = `${idx + 1}. ${planet.name}`;
    g.appendChild(label);

    const status = document.createElementNS(svgNS, 'text');
    status.setAttribute('y', String(planet.radius + 43));
    status.setAttribute('text-anchor', 'middle');
    status.setAttribute('fill', done ? '#FFD879' : 'rgba(232,240,255,0.65)');
    status.setAttribute('font-family', 'JetBrains Mono, monospace');
    status.setAttribute('font-size', '11');
    status.textContent = done ? 'CORE RESTORED' : 'READY';
    g.appendChild(status);

    g.addEventListener('click', () => {
      activePlanetId = planet.id;
      playTone('click');
      renderAll();
    });

    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activePlanetId = planet.id;
        playTone('click');
        renderAll();
      }
    });

    nodesGroup.appendChild(g);
  });
}

function renderCoreStrip() {
  if (!coreStrip) return;
  coreStrip.innerHTML = PLANETS.map(planet => {
    const done = Boolean(state.planets[planet.id]?.completed);
    return `<button type="button" class="core-slot ${done ? 'collected' : ''}" data-select-planet="${planet.id}">
      <div style="width: 38px; height: 38px;">${coreSvg(planet.color, done)}</div>
      <strong>${planet.name}</strong>
      <span>${done ? planet.coreName : 'Unrecovered'}</span>
    </button>`;
  }).join('');

  coreStrip.querySelectorAll('[data-select-planet]').forEach(btn => {
    btn.addEventListener('click', () => {
      activePlanetId = btn.dataset.selectPlanet;
      playTone('click');
      renderAll();
    });
  });
}

function renderBriefing() {
  const idx = PLANETS.findIndex(p => p.id === activePlanetId);
  const planet = PLANETS[idx >= 0 ? idx : 0];
  const pState = state.planets[planet.id];
  const done = Boolean(pState?.completed);

  if (briefKicker) briefKicker.textContent = `Planet 0${idx + 1} · ${planet.name}`;
  if (briefTitle) briefTitle.textContent = planet.name;
  if (briefEnv) briefEnv.textContent = planet.environment;
  if (briefStatus) {
    briefStatus.textContent = done ? 'Core Restored' : 'Mission Ready';
    briefStatus.style.color = done ? 'var(--gold)' : 'var(--cyan)';
  }
  if (briefMission) briefMission.textContent = planet.mission;
  if (briefCoreIcon) briefCoreIcon.innerHTML = coreSvg(planet.color, done);
  if (briefCoreName) briefCoreName.textContent = planet.coreName;
  if (briefScoreNote) {
    briefScoreNote.textContent = done
      ? `Best score: ${pState.score} / 3 · Joy Core synced to Sleigh`
      : '3 Challenges · Answer at least 1 correctly to earn this Core';
  }
  if (startMissionBtn) {
    startMissionBtn.textContent = done ? 'Replay Planet Mission' : 'Start Planet Mission';
  }

  const collected = getCollectedCoresCount(state);
  if (mapCoreCount) {
    mapCoreCount.textContent = `${collected} / 5 Joy Cores Restored`;
  }
  if (mapBattleLink) {
    mapBattleLink.textContent = collected === 5
      ? 'All Cores Ready — Final Battle'
      : `Final Battle (${collected}/5 Core Boost)`;
    mapBattleLink.className = collected === 5 ? 'btn btn-gold' : 'btn btn-ghost';
  }
}

function renderAll() {
  state = loadState();
  renderGalaxy();
  renderBriefing();
  renderCoreStrip();
}

/* ---------- Quiz Engine ---------- */
function openMission(planet) {
  quizPlanet = planet;
  quizIndex = 0;
  quizCorrectCount = 0;
  quizLocked = false;
  if (quizHeading) quizHeading.textContent = `${planet.name} — ${planet.coreName}`;
  if (quizBody) quizBody.hidden = false;
  if (quizResult) quizResult.hidden = true;
  if (quizModal) quizModal.classList.add('open');
  renderQuestion();
}

function renderQuestion() {
  const q = quizPlanet.questions[quizIndex];
  quizLocked = false;
  if (quizMeta) quizMeta.textContent = `Question ${quizIndex + 1} of ${quizPlanet.questions.length} · ${q.type}`;
  if (quizProgressFill) {
    quizProgressFill.style.width = `${((quizIndex + 1) / quizPlanet.questions.length) * 100}%`;
  }
  if (quizQuestionText) quizQuestionText.textContent = q.question;
  if (quizFeedback) quizFeedback.textContent = '';
  if (quizNextBtn) quizNextBtn.hidden = true;

  if (quizOptions) {
    quizOptions.innerHTML = q.options.map((opt, i) => `
      <button type="button" class="quiz-option" data-opt="${i}">
        ${String.fromCharCode(65 + i)}. ${opt}
      </button>
    `).join('');

    quizOptions.querySelectorAll('.quiz-option').forEach(btn => {
      btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.opt)));
    });
  }
}

function handleAnswer(choiceIndex) {
  if (quizLocked) return;
  quizLocked = true;
  const q = quizPlanet.questions[quizIndex];
  const isCorrect = choiceIndex === q.correct;

  if (isCorrect) {
    quizCorrectCount++;
    playTone('correct');
  } else {
    playTone('wrong');
  }

  quizOptions.querySelectorAll('.quiz-option').forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.correct) btn.classList.add('correct');
    else if (idx === choiceIndex && !isCorrect) btn.classList.add('wrong');
  });

  if (quizFeedback) {
    quizFeedback.textContent = `${isCorrect ? 'Correct! ' : 'Not quite. '}${q.explanation}`;
    quizFeedback.style.color = isCorrect ? 'var(--emerald)' : '#FFB3C4';
  }

  if (quizNextBtn) {
    quizNextBtn.hidden = false;
    quizNextBtn.textContent = quizIndex < quizPlanet.questions.length - 1 ? 'Next Question' : 'Complete Mission';
  }
}

function finishMission() {
  if (quizBody) quizBody.hidden = true;
  if (quizResult) quizResult.hidden = false;

  const earnedCore = quizCorrectCount >= 1;
  const prev = state.planets[quizPlanet.id];
  const bestScore = Math.max(prev?.score || 0, quizCorrectCount);

  if (earnedCore) {
    const nextPlanets = {
      ...state.planets,
      [quizPlanet.id]: {
        completed: true,
        score: bestScore,
        completedAt: prev?.completedAt || new Date().toISOString()
      }
    };
    state = saveState({ planets: nextPlanets });
    playTone('victory');
    if (resultCoreSvg) resultCoreSvg.innerHTML = coreSvg(quizPlanet.color, true);
    if (resultTitle) resultTitle.textContent = `${quizPlanet.coreName} Restored`;
    const total = getCollectedCoresCount(state);
    if (resultDesc) {
      resultDesc.textContent = total === 5
        ? `You scored ${quizCorrectCount} / 3 on ${quizPlanet.name}! All five Joy Cores now power the Cyber Sleigh. Head to Sleigh Run or confront the Void Grinch in the Final Battle.`
        : `You scored ${quizCorrectCount} / 3 on ${quizPlanet.name}. ${total} of 5 Joy Cores are now back aboard Santa’s sleigh.`;
    }
    showToast(`${quizPlanet.coreName} secured! (${total}/5)`, 'gold');
  } else {
    playTone('wrong');
    if (resultCoreSvg) resultCoreSvg.innerHTML = coreSvg(quizPlanet.color, false);
    if (resultTitle) resultTitle.textContent = 'Signal Lost — Try Again';
    if (resultDesc) {
      resultDesc.textContent = `You scored 0 / 3 on ${quizPlanet.name}. Answer at least one challenge correctly to stabilize and claim the ${quizPlanet.coreName}.`;
    }
  }

  renderAll();
}

startMissionBtn?.addEventListener('click', () => {
  const planet = PLANETS.find(p => p.id === activePlanetId);
  if (planet) openMission(planet);
});

quizNextBtn?.addEventListener('click', () => {
  if (quizIndex < quizPlanet.questions.length - 1) {
    quizIndex++;
    renderQuestion();
  } else {
    finishMission();
  }
});

quizCloseBtn?.addEventListener('click', () => {
  quizModal?.classList.remove('open');
});

resultRetryBtn?.addEventListener('click', () => {
  if (quizPlanet) openMission(quizPlanet);
});

resultContinueBtn?.addEventListener('click', () => {
  quizModal?.classList.remove('open');
  const collected = getCollectedCoresCount(state);
  if (collected === 5) {
    window.location.href = './game.html';
  }
});

quizModal?.addEventListener('click', (e) => {
  if (e.target === quizModal) quizModal.classList.remove('open');
});

renderAll();
