// app.js — Parallel Absurdity (Windows XP × Hallway 2001 Edition)
// Loads assets/quiz.txt and assets/results.txt at runtime via parser.js.

import { parseQuiz, parseResults, isResultId } from './parser.js';
import { BackgroundEngine, SCENES, MOOD_TINTS } from './backgrounds.js';

const RETRY_WORDS = [
  "How did you even manage to get this message?",
  "No, twice is plenty enough.",
  "Third time's the charm. No.",
  "What's the point of this? No.",
  "Hexagons are not the bestagons, I'm out.",
  "Hexagons are the bestagons, I can't do things more than 6 times.",
  "By the way, I stopped writing unique 'no' messages after the 6th one.",
  "By the way, I lied about the 6th one. Also, No.",
  "Okay, this is the actual last 'No' message. No."
];

const ACH = {
  impatient: "Impatient: You finished the quiz as quickly as possible!",
  trusting: "Trusting: You finished the quiz after I said there were no more unique No options!",
  notTrusting: "Not trusting: I kind of deserved that...",
  repetitive: "Repetitive: You got the same result multiple times!",
  greenerGrass: "Seeking greener grass: You came back to the same result after ignoring it the first time!",
  unremarkable: "Unremarkable: You didn't get any achievements! That's remarkable in itself!"
};

const STORAGE_KEY = 'parallel_absurdity_xp_visited_v1';
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

const el = {
  canvas: document.getElementById('bg-canvas'),
  moodVeil: document.getElementById('mood-veil'),
  rewindOsd: document.getElementById('rewind-osd'),
  win: document.getElementById('app-window'),
  titlebar: document.getElementById('window-titlebar'),
  btnMinimize: document.getElementById('btn-minimize'),
  btnMaximize: document.getElementById('btn-maximize'),
  btnClose: document.getElementById('btn-close'),
  taskbarPill: document.getElementById('taskbar-pill'),
  btnRevert: document.getElementById('btn-revert'),
  btnRestart: document.getElementById('btn-restart'),
  footsteps: document.getElementById('footsteps-bar'),
  storyStage: document.getElementById('story-stage'),
  storyCard: document.getElementById('story-card'),
  closeOverlay: document.getElementById('close-overlay'),
  btnCloseCancelX: document.getElementById('btn-close-cancel-x'),
  btnCloseMinimize: document.getElementById('btn-close-minimize'),
  btnCloseRestart: document.getElementById('btn-close-restart'),
  btnCloseCancel: document.getElementById('btn-close-cancel')
};

let QUESTIONS = {};
let RESULTS = {};

const bgEngine = new BackgroundEngine(el.canvas);
bgEngine.start();

function loadVisitedChoices() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveVisitedChoices(map) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (_) {}
}

function computeAchievements(lastResults) {
  const out = [];
  const n = lastResults.length;
  if (n === 2) out.push(ACH.impatient);
  if (n === 7) out.push(ACH.trusting);
  if (n > 10) out.push(ACH.notTrusting);
  if (new Set(lastResults).size !== lastResults.length) out.push(ACH.repetitive);
  if (
    lastResults.length > 0 &&
    lastResults.filter((r) => r === lastResults[lastResults.length - 1]).length > 1
  ) {
    out.push(ACH.greenerGrass);
  }
  if (out.length === 0) out.push(ACH.unremarkable);
  return [...new Set(out)];
}

const state = {
  current: '1',
  lastChoices: [],
  lastResults: [],
  finished: false,
  achievements: [],
  visitedChoices: loadVisitedChoices(),
  lastBranchFrom: {},
  driftTimer: null,
  isMinimized: false,
  isMaximized: false,
  savedRect: null,
  anims: []
};

function cancelAnims() {
  while (state.anims.length) {
    try { state.anims.pop().cancel(); } catch (_) {}
  }
}

function trackAnim(anim) {
  if (anim) state.anims.push(anim);
  return anim;
}

function getActiveMood() {
  if (state.lastChoices.length === 0) return 'neutral';
  const first = state.lastChoices[0];
  if (first.parentId === '1') {
    if (first.target === '2' || first.letter === 'a') return 'blue';
    if (first.target === '3' || first.letter === 'b') return 'yellow';
    if (first.target === '4' || first.letter === 'c') return 'green';
  }
  return 'neutral';
}

function applyMoodTheme() {
  const mood = getActiveMood();
  const cfg = MOOD_TINTS[mood] || MOOD_TINTS.neutral;

  bgEngine.setMood(mood);

  el.moodVeil.classList.remove('mood-blue', 'mood-yellow', 'mood-green');
  if (mood !== 'neutral') {
    el.moodVeil.classList.add('mood-' + mood);
  }

  document.documentElement.style.setProperty('--mood-accent', cfg.accent);
}

// Permanent Wander mode
function pickWanderBg() {
  let next = Math.floor(Math.random() * SCENES.length);
  if (next === bgEngine.getCurrentScene().id) {
    next = (next + 1) % SCENES.length;
  }
  return next;
}

// Permanent Drift mode (auto-cycles every 10s)
function startPermanentDrift() {
  if (state.driftTimer) clearInterval(state.driftTimer);
  state.driftTimer = setInterval(() => {
    bgEngine.setScene(pickWanderBg(), false);
  }, 10000);
}

function animateTransition(direction) {
  if (reducedMotion || !direction) return;
  cancelAnims();

  const isBack = direction === 'back';
  const isRestart = direction === 'restart';

  const startScale = isBack ? 1.09 : (isRestart ? 1.06 : 1.0);
  const midScale = isBack ? 0.97 : (isRestart ? 0.98 : 1.08);
  trackAnim(el.canvas.animate(
    [
      { transform: 'scale(' + startScale + ')' },
      { transform: 'scale(' + midScale + ')', offset: 0.38 },
      { transform: 'scale(1)' }
    ],
    { duration: 560, easing: EASE_OUT }
  ));

  const dx = isBack ? -36 : (isRestart ? 0 : 36);
  const dy = isRestart ? -14 : 0;
  trackAnim(el.storyCard.animate(
    [
      { opacity: 0, transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.99)' },
      { opacity: 1, transform: 'translate(0px, 0px) scale(1)' }
    ],
    { duration: 460, easing: EASE_OUT }
  ));

  const buttons = el.storyCard.querySelectorAll('.choice-btn');
  buttons.forEach((btn, idx) => {
    if (idx > 7) return;
    trackAnim(btn.animate(
      [
        { opacity: 0, transform: 'translateX(' + (isBack ? -14 : 14) + 'px)' },
        { opacity: 1, transform: 'translateX(0px)' }
      ],
      { duration: 320, delay: 65 + idx * 45, easing: EASE_OUT, fill: 'backwards' }
    ));
  });

  if (isBack) {
    trackAnim(el.rewindOsd.animate(
      [
        { opacity: 0, transform: 'translateY(-6px)' },
        { opacity: 1, transform: 'translateY(0px)', offset: 0.16 },
        { opacity: 1, transform: 'translateY(0px)', offset: 0.72 },
        { opacity: 0, transform: 'translateY(-4px)' }
      ],
      { duration: 640, easing: EASE_OUT }
    ));
  }
}

function formatChoiceText(rawText) {
  return String(rawText)
    .replace(/^[a-z]\)\s*/i, '')
    .replace(/\s*\(Go to [^)]+\)\s*$/i, '')
    .trim();
}

function renderFootsteps() {
  el.footsteps.innerHTML = '';
  const trail = [];
  state.lastChoices.forEach((ch, idx) => {
    trail.push({ label: 'Q' + ch.parentId, title: 'Rewind to Q' + ch.parentId + ' (chose: ' + formatChoiceText(ch.text) + ')', idx });
  });
  const currLabel = state.finished
    ? 'Finished'
    : (isResultId(state.current) ? state.current : 'Q' + state.current);
  trail.push({ label: currLabel, title: 'Current location', idx: -1 });

  trail.forEach((item, i) => {
    if (i > 0) {
      const sep = document.createElement('span');
      sep.className = 'footstep-sep';
      sep.textContent = '\u203A';
      el.footsteps.appendChild(sep);
    }
    const chip = document.createElement('button');
    chip.type = 'button';
    const isCurr = i === trail.length - 1;
    chip.className = 'footstep-chip' + (isCurr ? ' current' : '');
    chip.textContent = item.label;
    chip.title = item.title;
    if (!isCurr && !state.finished) {
      chip.addEventListener('click', () => rewindTo(item.idx));
    } else if (!isCurr && state.finished) {
      chip.disabled = true;
    }
    el.footsteps.appendChild(chip);
  });
  el.footsteps.scrollLeft = el.footsteps.scrollWidth;
}

function markChoiceVisited(questionId, answer) {
  const key = String(questionId);
  const choiceId = answer.letter + ':' + answer.target;
  if (!Array.isArray(state.visitedChoices[key])) {
    state.visitedChoices[key] = [];
  }
  if (!state.visitedChoices[key].includes(choiceId)) {
    state.visitedChoices[key].push(choiceId);
    saveVisitedChoices(state.visitedChoices);
  }
  state.lastBranchFrom[key] = choiceId;
}

function hasChosenBefore(questionId, answer) {
  const arr = state.visitedChoices[String(questionId)];
  if (!Array.isArray(arr)) return false;
  return arr.includes(answer.letter + ':' + answer.target);
}

function wasLastBranch(questionId, answer) {
  return state.lastBranchFrom[String(questionId)] === (answer.letter + ':' + answer.target);
}

/* ------------------------------ Game Actions ------------------------------ */
function chooseAnswer(answer, btnEl) {
  if (!answer) return;
  const currQ = state.current;
  markChoiceVisited(currQ, answer);

  if (btnEl && !reducedMotion) {
    btnEl.classList.add('picked-pulse');
  }

  state.lastChoices.push({
    parentId: currQ,
    text: answer.text,
    target: answer.target,
    letter: answer.letter,
    bgIndexBefore: bgEngine.getCurrentScene().id
  });

  state.current = answer.target;
  if (isResultId(answer.target)) {
    state.lastResults.push(RESULTS[answer.target] || '');
  }

  applyMoodTheme();
  bgEngine.setScene(pickWanderBg(), false);
  renderQuiz('forward');
}

function rewindTo(index) {
  const entry = state.lastChoices[index];
  if (!entry) return;
  state.finished = false;
  state.current = entry.parentId;
  state.lastChoices = state.lastChoices.slice(0, index);

  applyMoodTheme();
  const restoreBg = typeof entry.bgIndexBefore === 'number' ? entry.bgIndexBefore : pickWanderBg();
  bgEngine.setScene(restoreBg, false);
  renderQuiz('back');
}

function revertStep() {
  if (state.finished || state.lastChoices.length === 0) return;
  rewindTo(state.lastChoices.length - 1);
}

function finishQuiz() {
  state.finished = true;
  state.achievements = computeAchievements(state.lastResults);
  renderQuiz('forward');
}

function restartQuiz() {
  state.current = '1';
  state.lastChoices = [];
  state.lastResults = [];
  state.finished = false;
  state.achievements = [];
  applyMoodTheme();
  bgEngine.setScene(pickWanderBg(), false);
  renderQuiz('restart');
}

/* ------------------------------ UI Rendering ------------------------------ */
function renderQuiz(direction) {
  el.storyCard.innerHTML = '';
  el.btnRevert.disabled = state.finished || state.lastChoices.length === 0;

  if (state.finished) {
    renderFinishedView();
  } else if (isResultId(state.current)) {
    renderResultView();
  } else {
    renderQuestionView();
  }

  renderFootsteps();
  el.storyStage.scrollTop = 0;
  ensureWindowFitsContent();
  requestAnimationFrame(ensureWindowFitsContent);

  if (direction) animateTransition(direction);
}

function renderQuestionView() {
  const q = QUESTIONS[state.current];
  if (!q) {
    renderDanglingView(state.current);
    return;
  }

  const title = document.createElement('h1');
  title.className = 'scene-title';
  title.textContent = q.text;
  el.storyCard.appendChild(title);

  const list = document.createElement('div');
  list.className = 'choices-list';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Answer choices');

  const answers = q.answers.slice(0, 3);
  const startColorDots = state.current === '1'
    ? { a: '#2563eb', b: '#eab308', c: '#16a34a' }
    : null;

  answers.forEach((ans, idx) => {
    const visited = hasChosenBefore(state.current, ans);
    const recent = wasLastBranch(state.current, ans);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn' + (recent ? ' last-picked' : (visited ? ' chosen-before' : ''));
    btn.dataset.choiceIndex = String(idx + 1);

    const left = document.createElement('span');
    left.className = 'choice-left';

    const key = document.createElement('span');
    key.className = 'choice-key';
    key.textContent = (ans.letter || String.fromCharCode(65 + idx)).toUpperCase();
    left.appendChild(key);

    if (startColorDots && startColorDots[ans.letter]) {
      const swatch = document.createElement('span');
      swatch.className = 'choice-color-swatch';
      swatch.style.background = startColorDots[ans.letter];
      left.appendChild(swatch);
    }

    const txt = document.createElement('span');
    txt.className = 'choice-text';
    txt.textContent = formatChoiceText(ans.text);
    left.appendChild(txt);
    btn.appendChild(left);

    if (recent || visited) {
      const badges = document.createElement('span');
      badges.className = 'choice-badges';
      const badge = document.createElement('span');
      badge.className = 'choice-badge ' + (recent ? 'recent' : 'visited');
      badge.textContent = recent ? '\u2713 Chosen last time' : '\u2713 Chosen before';
      badges.appendChild(badge);
      btn.appendChild(badges);
    }

    btn.addEventListener('click', () => chooseAnswer(ans, btn));
    list.appendChild(btn);
  });

  el.storyCard.appendChild(list);
}

function renderResultView() {
  const id = state.current;
  const resultText = RESULTS[id] || '(Unknown result)';

  const banner = document.createElement('div');
  banner.className = 'result-banner';

  const kicker = document.createElement('p');
  kicker.className = 'result-kicker';
  kicker.textContent = 'You are:';
  banner.appendChild(kicker);

  const headline = document.createElement('h1');
  headline.className = 'result-headline';
  headline.textContent = resultText;
  banner.appendChild(headline);

  const prior = state.lastResults.slice(0, -1);
  if (prior.length > 0) {
    const prev = document.createElement('p');
    prev.className = 'previously-note';
    prev.textContent = 'You were previously: ' + [...prior].reverse().join(', ');
    banner.appendChild(prev);
  }

  el.storyCard.appendChild(banner);

  const regretHeading = document.createElement('h2');
  regretHeading.className = 'section-heading';
  regretHeading.textContent = 'Do you regret any of your decisions?';
  el.storyCard.appendChild(regretHeading);

  const regretList = document.createElement('div');
  regretList.className = 'choices-list';
  state.lastChoices.forEach((ch, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn regret-btn';

    const left = document.createElement('span');
    left.className = 'choice-left';

    const tag = document.createElement('span');
    tag.className = 'regret-step-tag';
    tag.textContent = 'Q' + ch.parentId;
    left.appendChild(tag);

    const txt = document.createElement('span');
    txt.className = 'choice-text';
    txt.textContent = formatChoiceText(ch.text);
    left.appendChild(txt);

    btn.appendChild(left);

    const badge = document.createElement('span');
    badge.className = 'choice-badge visited';
    badge.textContent = '\u21A9 Rewind';
    btn.appendChild(badge);

    btn.addEventListener('click', () => rewindTo(idx));
    regretList.appendChild(btn);
  });
  el.storyCard.appendChild(regretList);

  if (state.lastResults.length > 1) {
    const retryHeading = document.createElement('h2');
    retryHeading.className = 'section-heading';
    retryHeading.textContent = 'Maybe not...';
    el.storyCard.appendChild(retryHeading);

    const n = state.lastResults.length - 1;
    const word = RETRY_WORDS[Math.min(n, RETRY_WORDS.length - 1)];
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'choice-btn retry-btn';
    retryBtn.textContent = word;
    retryBtn.addEventListener('click', finishQuiz);
    el.storyCard.appendChild(retryBtn);
  }
}

function renderFinishedView() {
  const resHeading = document.createElement('h1');
  resHeading.className = 'scene-title';
  resHeading.textContent = 'You are:';
  el.storyCard.appendChild(resHeading);

  const resList = document.createElement('ul');
  resList.className = 'summary-list';
  state.lastResults.forEach((res, i) => {
    const li = document.createElement('li');
    if (i === 0) li.className = 'first-result';
    li.textContent = res;
    resList.appendChild(li);
  });
  el.storyCard.appendChild(resList);

  const achHeading = document.createElement('h2');
  achHeading.className = 'section-heading';
  achHeading.textContent = 'Based on your retries, you are:';
  el.storyCard.appendChild(achHeading);

  const achList = document.createElement('ul');
  achList.className = 'summary-list ach-list';
  state.achievements.forEach((a) => {
    const li = document.createElement('li');
    li.textContent = a;
    achList.appendChild(li);
  });
  el.storyCard.appendChild(achList);

  const restartBtn = document.createElement('button');
  restartBtn.type = 'button';
  restartBtn.className = 'xp-btn primary';
  restartBtn.style.padding = '8px 16px';
  restartBtn.textContent = 'Restart Quiz';
  restartBtn.addEventListener('click', restartQuiz);
  el.storyCard.appendChild(restartBtn);
}

function renderDanglingView(id) {
  const title = document.createElement('h1');
  title.className = 'scene-title';
  title.textContent = 'Hmm, this path leads nowhere.';
  el.storyCard.appendChild(title);

  const p = document.createElement('p');
  p.style.margin = '0 0 14px';
  p.textContent = 'That choice points to "' + id + '", which does not exist in the original source file. You can step back and try another branch.';
  el.storyCard.appendChild(p);

  const row = document.createElement('div');
  row.className = 'choices-list';
  if (state.lastChoices.length > 0) {
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'choice-btn';
    back.textContent = '\u21A9 Regret that last choice';
    back.addEventListener('click', revertStep);
    row.appendChild(back);
  }
  const rst = document.createElement('button');
  rst.type = 'button';
  rst.className = 'choice-btn';
  rst.textContent = '\u21BA Restart quiz';
  rst.addEventListener('click', restartQuiz);
  row.appendChild(rst);
  el.storyCard.appendChild(row);
}

/* ==========================================================================
   WINDOWS XP DRAGGABLE / MINIMIZABLE / MAXIMIZABLE WINDOW ENGINE
   ========================================================================== */
function centerWindowInitial() {
  const w = el.win.offsetWidth || Math.min(860, window.innerWidth - 24);
  const h = el.win.offsetHeight || 420;
  const left = Math.max(12, Math.round((window.innerWidth - w) / 2));
  const top = Math.max(12, Math.round((window.innerHeight - h) / 2));
  el.win.style.left = left + 'px';
  el.win.style.top = top + 'px';
  state.savedRect = { left, top };
}

function clampWindowPosition(left, top) {
  const rect = el.win.getBoundingClientRect();
  const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
  const maxTop = Math.max(8, window.innerHeight - 52);
  return {
    left: Math.max(8, Math.min(maxLeft, left)),
    top: Math.max(8, Math.min(maxTop, top))
  };
}

function ensureWindowFitsContent() {
  if (state.isMaximized || state.isMinimized) return;
  const margin = 8;
  const maxW = Math.max(340, window.innerWidth - margin * 2);
  const maxH = Math.max(180, window.innerHeight - margin * 2);

  if (el.win.style.height && el.storyStage.scrollHeight > el.storyStage.clientHeight) {
    const extraH = el.storyStage.scrollHeight - el.storyStage.clientHeight;
    const neededH = Math.min(maxH, el.win.offsetHeight + extraH);
    if (neededH > el.win.offsetHeight) {
      el.win.style.height = neededH + 'px';
    }
  }

  if (el.win.style.width && el.storyStage.scrollWidth > el.storyStage.clientWidth) {
    const extraW = el.storyStage.scrollWidth - el.storyStage.clientWidth;
    const neededW = Math.min(maxW, el.win.offsetWidth + extraW);
    if (neededW > el.win.offsetWidth) {
      el.win.style.width = neededW + 'px';
    }
  }

  const rect = el.win.getBoundingClientRect();
  let left = rect.left;
  let top = rect.top;

  if (rect.right > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - rect.width - margin);
  }
  if (left < margin) left = margin;

  if (rect.bottom > window.innerHeight - margin) {
    top = Math.max(margin, window.innerHeight - rect.height - margin);
  }
  if (top < margin) top = margin;

  if (Math.round(left) !== Math.round(rect.left) || Math.round(top) !== Math.round(rect.top)) {
    el.win.style.left = Math.round(left) + 'px';
    el.win.style.top = Math.round(top) + 'px';
    state.savedRect = { left: Math.round(left), top: Math.round(top) };
  }
}

function toggleMaximize() {
  if (state.isMinimized) restoreFromMinimize();
  if (!state.isMaximized) {
    const rect = el.win.getBoundingClientRect();
    state.savedRect = { left: rect.left, top: rect.top };
    state.isMaximized = true;
    el.win.classList.add('maximized');
    el.btnMaximize.title = 'Restore Down';
  } else {
    state.isMaximized = false;
    el.win.classList.remove('maximized');
    if (state.savedRect) {
      const clamped = clampWindowPosition(state.savedRect.left, state.savedRect.top);
      el.win.style.left = clamped.left + 'px';
      el.win.style.top = clamped.top + 'px';
    }
    el.btnMaximize.title = 'Maximize';
  }
}

function minimizeWindow() {
  if (state.isMinimized) return;
  if (!state.isMaximized) {
    const rect = el.win.getBoundingClientRect();
    state.savedRect = { left: rect.left, top: rect.top };
  }
  state.isMinimized = true;
  if (!reducedMotion) {
    const anim = el.win.animate(
      [
        { opacity: 1, transform: 'scale(1) translateY(0)' },
        { opacity: 0, transform: 'scale(0.86) translateY(48px)' }
      ],
      { duration: 200, easing: EASE_OUT }
    );
    anim.onfinish = () => {
      if (state.isMinimized) {
        el.win.classList.add('hidden-window');
        el.taskbarPill.classList.remove('hidden');
      }
    };
  } else {
    el.win.classList.add('hidden-window');
    el.taskbarPill.classList.remove('hidden');
  }
}

function restoreFromMinimize() {
  if (!state.isMinimized) return;
  state.isMinimized = false;
  el.taskbarPill.classList.add('hidden');
  el.win.classList.remove('hidden-window');
  if (!state.isMaximized && state.savedRect) {
    const clamped = clampWindowPosition(state.savedRect.left, state.savedRect.top);
    el.win.style.left = clamped.left + 'px';
    el.win.style.top = clamped.top + 'px';
  }
  if (!reducedMotion) {
    el.win.animate(
      [
        { opacity: 0, transform: 'scale(0.9) translateY(36px)' },
        { opacity: 1, transform: 'scale(1) translateY(0)' }
      ],
      { duration: 220, easing: EASE_OUT }
    );
  }
}

let dragState = null;
el.titlebar.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.xp-titlebar-controls')) return;
  if (e.button !== 0) return;

  if (state.isMaximized) {
    state.isMaximized = false;
    el.win.classList.remove('maximized');
    el.btnMaximize.title = 'Maximize';
    const restoredW = el.win.offsetWidth || 860;
    const newLeft = Math.max(8, Math.min(window.innerWidth - restoredW - 8, e.clientX - restoredW / 2));
    const newTop = Math.max(8, e.clientY - 14);
    el.win.style.left = newLeft + 'px';
    el.win.style.top = newTop + 'px';
  }

  const rect = el.win.getBoundingClientRect();
  dragState = { pointerId: e.pointerId, offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top };
  el.win.classList.add('dragging');
  try { el.titlebar.setPointerCapture(e.pointerId); } catch (_) {}
});

el.titlebar.addEventListener('pointermove', (e) => {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  const clamped = clampWindowPosition(e.clientX - dragState.offsetX, e.clientY - dragState.offsetY);
  el.win.style.left = clamped.left + 'px';
  el.win.style.top = clamped.top + 'px';
});

function endDrag(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  el.win.classList.remove('dragging');
  const rect = el.win.getBoundingClientRect();
  state.savedRect = { left: rect.left, top: rect.top };
  try { el.titlebar.releasePointerCapture(e.pointerId); } catch (_) {}
  dragState = null;
}
el.titlebar.addEventListener('pointerup', endDrag);
el.titlebar.addEventListener('pointercancel', endDrag);
el.titlebar.addEventListener('dblclick', (e) => {
  if (e.target.closest('.xp-titlebar-controls')) return;
  toggleMaximize();
});

window.addEventListener('resize', () => {
  if (!state.isMaximized && !state.isMinimized) {
    if (el.win.style.width) {
      const maxW = Math.max(340, window.innerWidth - 16);
      if (el.win.offsetWidth > maxW) el.win.style.width = maxW + 'px';
    }
    if (el.win.style.height) {
      const maxH = Math.max(260, window.innerHeight - 16);
      if (el.win.offsetHeight > maxH) el.win.style.height = maxH + 'px';
    }
    const rect = el.win.getBoundingClientRect();
    const clamped = clampWindowPosition(rect.left, rect.top);
    el.win.style.left = clamped.left + 'px';
    el.win.style.top = clamped.top + 'px';
    ensureWindowFitsContent();
  }
});

/* ------------------------------ Window Resizing --------------------------- */
let resizeState = null;
const MIN_WIN_W = 340;
const MIN_WIN_H = 260;

el.win.querySelectorAll('.xp-resize-handle').forEach((handle) => {
  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || state.isMaximized || state.isMinimized) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = el.win.getBoundingClientRect();
    resizeState = {
      pointerId: e.pointerId,
      dir: handle.dataset.dir,
      startX: e.clientX,
      startY: e.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      startWidth: rect.width,
      startHeight: rect.height,
      handle
    };
    el.win.classList.add('resizing');
    try { handle.setPointerCapture(e.pointerId); } catch (_) {}
  });

  handle.addEventListener('pointermove', (e) => {
    if (!resizeState || e.pointerId !== resizeState.pointerId) return;
    const { dir, startX, startY, startLeft, startTop, startWidth, startHeight } = resizeState;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const margin = 8;

    let left = startLeft;
    let top = startTop;
    let width = startWidth;
    let height = startHeight;

    if (dir.includes('e')) {
      const maxW = window.innerWidth - startLeft - margin;
      width = Math.max(MIN_WIN_W, Math.min(maxW, startWidth + dx));
    }
    if (dir.includes('s')) {
      const maxH = window.innerHeight - startTop - margin;
      height = Math.max(MIN_WIN_H, Math.min(maxH, startHeight + dy));
    }
    if (dir.includes('w')) {
      const rightEdge = startLeft + startWidth;
      const maxW = rightEdge - margin;
      width = Math.max(MIN_WIN_W, Math.min(maxW, startWidth - dx));
      left = rightEdge - width;
    }
    if (dir.includes('n')) {
      const bottomEdge = startTop + startHeight;
      const maxH = bottomEdge - margin;
      height = Math.max(MIN_WIN_H, Math.min(maxH, startHeight - dy));
      top = bottomEdge - height;
    }

    el.win.style.left = left + 'px';
    el.win.style.top = top + 'px';
    el.win.style.width = width + 'px';
    el.win.style.height = height + 'px';
  });

  function endResize(e) {
    if (!resizeState || e.pointerId !== resizeState.pointerId) return;
    el.win.classList.remove('resizing');
    const rect = el.win.getBoundingClientRect();
    state.savedRect = { left: rect.left, top: rect.top };
    try { resizeState.handle.releasePointerCapture(e.pointerId); } catch (_) {}
    resizeState = null;
  }

  handle.addEventListener('pointerup', endResize);
  handle.addEventListener('pointercancel', endResize);
});

/* ------------------------------ Event Wiring ------------------------------ */
el.btnMinimize.addEventListener('click', minimizeWindow);
el.btnMaximize.addEventListener('click', toggleMaximize);
el.taskbarPill.addEventListener('click', restoreFromMinimize);

el.btnClose.addEventListener('click', minimizeWindow);
el.btnCloseCancel.addEventListener('click', () => el.closeOverlay.classList.add('hidden'));
el.btnCloseCancelX.addEventListener('click', () => el.closeOverlay.classList.add('hidden'));
el.closeOverlay.addEventListener('click', (e) => {
  if (e.target === el.closeOverlay) el.closeOverlay.classList.add('hidden');
});
el.btnCloseMinimize.addEventListener('click', () => {
  el.closeOverlay.classList.add('hidden');
  minimizeWindow();
});
el.btnCloseRestart.addEventListener('click', () => {
  el.closeOverlay.classList.add('hidden');
  restartQuiz();
});

el.btnRevert.addEventListener('click', revertStep);
el.btnRestart.addEventListener('click', restartQuiz);

window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

  if (e.key === 'Escape') {
    el.closeOverlay.classList.add('hidden');
    return;
  }
  if (!el.closeOverlay.classList.contains('hidden')) return;

  if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
    if (!state.isMinimized) {
      e.preventDefault();
      revertStep();
    }
  } else if (/^[1-3a-c]$/i.test(e.key) && !state.isMinimized && !state.finished && !isResultId(state.current)) {
    const keyMap = { a: '1', b: '2', c: '3' };
    const mappedIndex = keyMap[e.key.toLowerCase()] || e.key;
    const btn = el.storyCard.querySelector('.choice-btn[data-choice-index="' + mappedIndex + '"]');
    if (btn) {
      e.preventDefault();
      btn.click();
    }
  }
});

/* ------------------------------ Boot & Load ------------------------------- */
async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url} (${res.status})`);
  return res.text();
}

async function init() {
  try {
    const [quizText, resultsText] = await Promise.all([
      fetchText(new URL('assets/quiz.txt', document.baseURI)),
      fetchText(new URL('assets/results.txt', document.baseURI))
    ]);
    QUESTIONS = parseQuiz(quizText).questions;
    RESULTS = parseResults(resultsText);

    applyMoodTheme();
    bgEngine.setScene(3, true);
    startPermanentDrift();
    renderQuiz(null);
    centerWindowInitial();
  } catch (err) {
    el.storyCard.innerHTML = '';
    const h = document.createElement('h1');
    h.className = 'scene-title';
    h.textContent = "Couldn't load the quiz files.";
    const p = document.createElement('p');
    p.textContent =
      'Serve this folder over HTTP (for example, `python3 -m http.server`) so the browser can fetch assets/quiz.txt and assets/results.txt. ' +
      String(err && err.message ? err.message : err);
    el.storyCard.append(h, p);
    centerWindowInitial();
  }
}

init();
