/**
 * "The Night the Bridge Forgot — Driving Edition" — the game controller.
 *
 * The maths lives in ./model.mjs (the six functions, domains, joins, gate positions, state machine).
 * The world in ./world.ts (Three.js car physics, camera, HUD, controls, particles, sound).
 * The no-WebGL view in ./fallback.ts.
 * This file owns the story beats, notebook, feedback, sound, saved progress and the finish.
 */
import {
  GRAPH_SEGMENTS,
  DOMAIN_GATES,
  EVAL_POINTS,
  JOIN_POINTS,
  createGameState,
  checkAnswer,
  getHint,
  serializeState,
  hydrateState,
} from './model.mjs';

import { createDriveWorld, type DriveWorld } from './world';
import { createDriveFallback, type DriveFallback } from './fallback';

type View = DriveWorld | DriveFallback;

type Settings = {
  sound: boolean;
  motion: boolean;
  view: '3d' | '2d';
};

const GAME_KEY = 'dde.mathsdrive.game.v1';
const SETTINGS_KEY = 'dde.mathsdrive.settings.v1';

function readStore<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeStore(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage may be unavailable; the game still works for this visit */
  }
}

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function mountDriveGame(root: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'mathsdrive-canvas';
  const fallbackHost = document.createElement('div');
  fallbackHost.className = 'mathsdrive-fallback-host';
  fallbackHost.hidden = true;
  
  const hud = document.createElement('div');
  hud.className = 'mathsdrive-hud';
  
  const stage = document.createElement('div');
  stage.className = 'mathsdrive-stage';
  stage.appendChild(canvas);
  stage.appendChild(fallbackHost);
  
  const overlay = document.createElement('div');
  overlay.className = 'mathsdrive-overlay hidden';
  
  const notebook = document.createElement('div');
  notebook.className = 'mathsdrive-notebook';
  
  const controlsBar = document.createElement('div');
  controlsBar.className = 'mathsdrive-controls-bar';
  
  const pauseMenu = document.createElement('div');
  pauseMenu.className = 'mathsdrive-pause-menu hidden';

  // Answer Panel (New: for player input)
  const answerPanel = document.createElement('div');
  answerPanel.className = 'mathsdrive-answer-panel hidden';
  answerPanel.innerHTML = `
    <div class="mathsdrive-overlay-card">
      <h3 id="md-answer-title">Choose the Value</h3>
      <p id="md-answer-prompt">What is the value at this spot?</p>
      <div class="mathsdrive-answer-options" id="md-answer-options"></div>
      <div class="mathsdrive-actions" style="margin-top: 1rem;">
        <button type="button" class="mathsdrive-btn quiet-button" id="md-answer-cancel">Cancel</button>
      </div>
    </div>
  `;

  root.appendChild(hud);
  root.appendChild(stage);
  root.appendChild(overlay);
  root.appendChild(notebook);
  root.appendChild(controlsBar);
  root.appendChild(pauseMenu);
  root.appendChild(answerPanel);

  // Initial HUD
  hud.innerHTML = `
    <div class="mathsdrive-hud-left">
      <span class="mathsdrive-badge">DDE 6 · DRIVE</span>
      <strong class="mathsdrive-zone" id="md-zone">Sunset Blvd</strong>
    </div>
    <div class="mathsdrive-hud-center">
      <span>Domain <strong id="md-domain">0-4</strong></span>
      <span>Value <strong id="md-value">0</strong></span>
      <span>Notebook <strong id="md-notebook">0/6</strong></span>
    </div>
    <div class="mathsdrive-hud-right">
      <span id="md-hearts" aria-label="Shields">❤️❤️❤️</span>
      <button type="button" class="mathsdrive-mini-btn" id="md-mute" aria-pressed="false" title="Toggle sound">🔊</button>
      <button type="button" class="mathsdrive-mini-btn" id="md-pause" title="Pause game">⏸</button>
    </div>
  `;

  // Initial Notebook
  notebook.innerHTML = `
    <h3>In-Game Notebook</h3>
    <ul>
      ${GRAPH_SEGMENTS.map(s => `
        <li id="nb-${s.id}" class="${s.id === 1 ? 'active' : ''}">
          <span>Piece ${s.id}: ${s.equation} [${s.lo}, ${s.hi}]</span>
          <span class="pending">⏳</span>
        </li>
      `).join('')}
    </ul>
  `;

  // Initial Controls Bar
  controlsBar.innerHTML = `
    <div class="mathsdrive-touch-pad">
      <button class="mathsdrive-touch-btn" id="md-left" aria-label="Left">←</button>
      <button class="mathsdrive-touch-btn" id="md-right" aria-label="Right">→</button>
    </div>
    <button class="mathsdrive-touch-btn" id="md-jump" aria-label="Jump/Action">▲</button>
    <button class="mathsdrive-touch-btn" id="md-boost" aria-label="Boost">⚡</button>
  `;

  // Initial Overlay (Start / Win / Retry)
  overlay.innerHTML = `
    <div class="mathsdrive-overlay-card">
      <p class="mathsdrive-kicker" id="md-over-kicker">DDE 6 · SUNSET DRIVE</p>
      <h3 id="md-over-title">Ready to Drive</h3>
      <p id="md-over-stats">Collect domains, evaluate values, finish the bridge.</p>
      <div class="mathsdrive-actions">
        <button type="button" class="mathsdrive-btn primary-button" id="md-start">Start Drive</button>
        <button type="button" class="mathsdrive-btn quiet-button" id="md-close-over">Back</button>
      </div>
    </div>
  `;

  // Initial Pause Menu
  pauseMenu.innerHTML = `
    <h2 id="md-pause-title">PAUSED</h2>
    <p id="md-pause-stats">Score: 0</p>
    <div class="mathsdrive-actions">
      <button type="button" class="mathsdrive-btn primary-button" id="md-resume">Resume</button>
      <button type="button" class="mathsdrive-btn quiet-button" id="md-restart">Restart</button>
      <button type="button" class="mathsdrive-btn quiet-button" id="md-exit">Exit</button>
    </div>
  `;

  const savedSettings = readStore<Partial<Settings>>(SETTINGS_KEY) || {};
  const settings: Settings = {
    sound: savedSettings.sound !== false,
    motion: savedSettings.motion ?? !prefersReducedMotion(),
    view: savedSettings.view === '2d' ? '2d' : '3d',
  };

  const savedState = readStore<any>(GAME_KEY);
  const state = savedState ? hydrateState(savedState) : createGameState();

  let view: View | null = null;
  let usingFallback = false;
  let fallbackReason = '';
  let gameOver = false;
  let paused = false;
  let rafId: number | null = null;
  let lastNow = 0;

  // ------------------------------------------------------------------ sound
  let audio: AudioContext | null = null;
  function audioContext(): AudioContext | null {
    if (!settings.sound) return null;
    try {
      if (!audio) {
        const Ctor = window.AudioContext || (window as any).webkitAudioContext;
        if (!Ctor) return null;
        audio = new Ctor();
      }
      if (audio.state === 'suspended') void audio.resume();
      return audio;
    } catch {
      return null;
    }
  }
  function beep(freq: number, dur: number, type: OscillatorType, vol: number) {
    const ctx = audioContext();
    if (!ctx) return;
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
  const sound = {
    gate() { beep(587.33, 0.14, 'sine', 0.05); },
    eval() { beep(880, 0.22, 'sine', 0.04); },
    join() { beep(780, 0.11, 'triangle', 0.08); },
    error() { beep(130.81, 0.4, 'triangle', 0.07); },
    win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => beep(f, 0.34, 'sine', i * 0.13 + 0.055)); },
  };

  // ------------------------------------------------------------------- save
  function save() {
    writeStore(GAME_KEY, serializeState(state));
    writeStore(SETTINGS_KEY, settings);
  }

  // ------------------------------------------------------------------- view
  function mountView() {
    view?.dispose();
    view = null;
    usingFallback = false;
    if (settings.view === '2d') {
      usingFallback = true;
      fallbackReason = 'You chose the 2D view.';
    } else {
      let scene: DriveWorld | null = null;
      try {
        scene = createDriveWorld(canvas);
      } catch {
        scene = null;
      }
      if (scene) {
        view = scene;
      } else {
        usingFallback = true;
        fallbackReason = 'This device could not start WebGL, so the page is showing its 2D fallback.';
      }
    }
    if (!view) {
      view = createDriveFallback(fallbackHost);
    }
    canvas.hidden = usingFallback;
    fallbackHost.hidden = !usingFallback;
    view.setReducedMotion(!settings.motion);
    view.update(state);
    updateHud();
    updateNotebook();
  }

  // -------------------------------------------------------------- rendering & game loop
  function updateHud() {
    const zoneEl = document.getElementById('md-zone') as HTMLElement;
    const domainEl = document.getElementById('md-domain') as HTMLElement;
    const valueEl = document.getElementById('md-value') as HTMLElement;
    const notebookEl = document.getElementById('md-notebook') as HTMLElement;

    const current = GRAPH_SEGMENTS[state.currentPiece - 1];
    zoneEl.textContent = `Piece ${state.currentPiece} · ${current.kind}`;
    domainEl.textContent = `${current.lo}-${current.hi}`;
    valueEl.textContent = state.lastEvaluated?.toFixed(2) || '0';
    notebookEl.textContent = `${state.completedCount}/6`;

    // Hearts
    const heartsEl = document.getElementById('md-hearts') as HTMLElement;
    heartsEl.textContent = '❤️'.repeat(state.hearts);

    // Update notebook classes
    GRAPH_SEGMENTS.forEach(s => {
      const li = document.getElementById(`nb-${s.id}`) as HTMLElement;
      const status = li.querySelector('span:last-child') as HTMLElement;
      li.className = s.id === state.currentPiece ? 'active' : '';
      if (state.completedPieces.includes(s.id)) {
        status.textContent = '✓';
        status.className = 'done';
      } else if (state.currentPiece === s.id) {
        status.textContent = '▶';
        status.className = 'pending';
      } else {
        status.textContent = '⏳';
        status.className = 'pending';
      }
    });
  }

  function showAnswerPanel(type: 'gate' | 'eval' | 'join', id: number, x: number) {
    const panel = document.getElementById('md-answer-panel') as HTMLElement;
    const title = document.getElementById('md-answer-title') as HTMLElement;
    const prompt = document.getElementById('md-answer-prompt') as HTMLElement;
    const options = document.getElementById('md-answer-options') as HTMLElement;
    const cancelBtn = document.getElementById('md-answer-cancel') as HTMLButtonElement;

    const piece = GRAPH_SEGMENTS[state.currentPiece - 1];
    title.textContent = `Piece ${state.currentPiece} · ${type === 'gate' ? 'Domain Endpoint' : type === 'eval' ? 'Function Value' : 'Join Continuity'}`;
    
    if (type === 'gate') {
      const gate = DOMAIN_GATES.find(g => g.id === state.currentPiece && g.x === x);
      prompt.textContent = `Drive through x = ${x}. What is the domain endpoint value?`;
      options.innerHTML = `
        <button class="mathsdrive-btn primary-button" onclick="window.triggerAnswer(${gate?.value || 0})">Value: ${gate?.value}</button>
        <button class="mathsdrive-btn quiet-button" onclick="window.triggerAnswer(99)">Wrong</button>
      `;
    } else if (type === 'eval') {
      const point = EVAL_POINTS.find(p => p.id === state.currentPiece && p.x === x);
      prompt.textContent = `Read f(${x}) at this spot. What is the value?`;
      options.innerHTML = `
        <button class="mathsdrive-btn primary-button" onclick="window.triggerAnswer(${point?.target || 0})">Value: ${point?.target}</button>
        <button class="mathsdrive-btn quiet-button" onclick="window.triggerAnswer(99)">Wrong</button>
      `;
    } else if (type === 'join') {
      const join = JOIN_POINTS.find(j => j.id === state.currentPiece && j.x === x);
      prompt.textContent = `Pass the join at x = ${x}. What is the continuity value?`;
      options.innerHTML = `
        <button class="mathsdrive-btn primary-button" onclick="window.triggerAnswer(${join?.value || 0})">Value: ${join?.value}</button>
        <button class="mathsdrive-btn quiet-button" onclick="window.triggerAnswer(99)">Wrong</button>
      `;
    }

    panel.classList.remove('hidden');
  }

  function hideAnswerPanel() {
    const panel = document.getElementById('md-answer-panel') as HTMLElement;
    panel.classList.add('hidden');
  }

  // Global trigger for answer selection
  (window as any).triggerAnswer = (val: number) => {
    if (state.currentInput) {
      const ok = processAction(state, state.currentInput.type, state.currentInput.id, val);
      if (ok) {
        sound.gate(); // or eval/join sound
        updateHud();
        updateNotebook();
        if (state.won) endGame(true);
      } else {
        sound.error();
        state.hearts--;
        updateHud();
        if (state.hearts <= 0) endGame(false);
        else {
          // Hint
          const hint = getHint(state.currentPiece, state.lastAction);
          console.log("HINT:", hint);
        }
      }
      state.currentInput = null;
      hideAnswerPanel();
      save();
    }
  };

  const cancelAnswerBtn = document.getElementById('md-answer-cancel') as HTMLButtonElement;
  cancelAnswerBtn.onclick = () => {
    state.currentInput = null;
    hideAnswerPanel();
  };

  function togglePause() {
    if (gameOver) return;
    paused = !paused;
    const pauseBtn = document.getElementById('md-pause') as HTMLButtonElement;
    pauseBtn.textContent = paused ? '▶' : '⏸';
    pauseBtn.setAttribute('aria-pressed', String(paused));
    
    if (paused) {
      save();
      document.getElementById('md-pause-title')!.textContent = 'PAUSED';
      document.getElementById('md-pause-stats')!.textContent = `Piece ${state.currentPiece} · Score ${state.score}`;
      pauseMenu.classList.remove('hidden');
      overlay.classList.add('hidden');
      answerPanel.classList.add('hidden');
    } else {
      pauseMenu.classList.add('hidden');
      answerPanel.classList.add('hidden');
      lastNow = performance.now();
      if (rafId) cancelAnimationFrame(rafId);
      tick(lastNow);
    }
  }

  function endGame(win: boolean) {
    gameOver = true;
    overlay.classList.remove('hidden');
    const kicker = document.getElementById('md-over-kicker') as HTMLElement;
    const title = document.getElementById('md-over-title') as HTMLElement;
    const stats = document.getElementById('md-over-stats') as HTMLElement;
    const startBtn = document.getElementById('md-start') as HTMLButtonElement;
    const closeBtn = document.getElementById('md-close-over') as HTMLButtonElement;

    if (win) {
      kicker.textContent = 'DDE 6 · SUNSET DRIVE COMPLETE';
      title.textContent = 'The Bridge is Crossed';
      stats.textContent = `Score: ${state.score} · Pieces: 6/6`;
      startBtn.textContent = 'Play Again';
      closeBtn.hidden = true;
      sound.win();
    } else {
      kicker.textContent = 'DDE 6 · SUNSET DRIVE';
      title.textContent = 'Game Over';
      stats.textContent = `Score: ${state.score} · Pieces: ${state.completedCount}/6`;
      startBtn.textContent = 'Retry';
      closeBtn.hidden = false;
      sound.error();
    }
    save();
  }

  function resetGame() {
    state.reset();
    gameOver = false;
    paused = false;
    overlay.classList.add('hidden');
    pauseMenu.classList.add('hidden');
    answerPanel.classList.add('hidden');
    updateHud();
    updateNotebook();
    view?.update(state);
    save();
    lastNow = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    tick(lastNow);
  }

  function tick(now: number) {
    if (disposed || paused || gameOver) return;
    rafId = requestAnimationFrame(tick);
    const renderDelta = (now - lastNow) / 1000;
    lastNow = now;

    // Game logic update (handled by view & model)
    const result = view?.tick(state, renderDelta);
    
    // Check state machine transitions (gates, eval points, joins)
    // Note: The world now returns actionValidation=true if the player is at a trigger point and presses action.
    // The controller (game.ts) then prompts the player for the answer.
    
    if (result?.actionValidation && !state.currentInput && !answerPanel.classList.contains('hidden')) {
      // This case shouldn't happen if panel is already open
    }

    // If the player is at a trigger point and presses action, the world sets actionValidation.
    // The controller (game.ts) handles the prompt.
    // If the prompt is answered, the controller calls processAction.
    // The tick loop here just needs to reflect the state changes.

    if (state.won) {
      endGame(true);
      return;
    }

    if (state.hearts <= 0) {
      endGame(false);
      return;
    }

    view?.render();
    updateHud();
    updateNotebook();
    
    return result;
  }

  function renderLoop() {
    if (disposed || paused || gameOver) return;
    rafId = requestAnimationFrame(renderLoop);
    const now = performance.now();
    const renderDelta = (now - lastNow) / 1000;
    lastNow = now;

    const result = view?.tick(state, renderDelta);
    
    // Handle World-to-Controller Action Validation
    // If the world detects the car is at a gate/eval/join and action is pressed:
    if (result?.actionValidation && !state.currentInput && !answerPanel.classList.contains('hidden') === false) {
      // Show answer panel
      const currentX = Math.round(playerX + 12); // Approximate
      const currentPiece = GRAPH_SEGMENTS[state.currentPiece - 1];
      
      // Determine type based on position
      let type: 'gate' | 'eval' | 'join' = 'gate';
      let id = state.currentPiece;
      let x = currentX;
      
      if (DOMAIN_GATES.some(g => g.id === state.currentPiece && Math.abs(currentX - g.x) < 0.5)) type = 'gate';
      else if (EVAL_POINTS.some(p => p.id === state.currentPiece && Math.abs(currentX - p.x) < 0.5)) type = 'eval';
      else if (JOIN_POINTS.some(j => j.id === state.currentPiece && Math.abs(currentX - j.x) < 0.5)) type = 'join';

      state.currentInput = { type, id, x };
      showAnswerPanel(type, id, x);
      
      // Pause game while answering
      paused = true;
      togglePause(); // This will show pause menu, but we want answer panel...
      // Let's just show answer panel and pause tick manually
      lastNow = performance.now();
      if (rafId) cancelAnimationFrame(rafId);
    }

    // If state changed from model (processAction called in answer panel handler)
    if (state.won) {
      endGame(true);
      return;
    }

    if (state.hearts <= 0) {
      endGame(false);
      return;
    }

    view?.render();
    updateHud();
    updateNotebook();
    
    return result;
  }

  function renderLoop() {
    if (disposed || paused || gameOver || state.currentInput) return; // Stop tick if waiting for answer
    rafId = requestAnimationFrame(renderLoop);
    const now = performance.now();
    const renderDelta = (now - lastNow) / 1000;
    lastNow = now;

    const result = view?.tick(state, renderDelta);
    
    if (result?.actionValidation && !state.currentInput) {
      // Show answer panel
      const currentX = Math.round(state.currentPiece * 4 - 2); // Simplified trigger check for demo
      // In reality, the world.ts tick returns actionValidation when car is at gate/eval/join
      // We'll use the state.currentPiece and current X to find the trigger
      const currentPiece = GRAPH_SEGMENTS[state.currentPiece - 1];
      
      // Determine type based on current position in world.ts (simplified here for controller)
      // We'll use a simple heuristic: if currentX matches a gate/eval/join
      let type: 'gate' | 'eval' | 'join' = 'gate';
      let id = state.currentPiece;
      let x = Math.round(playerX + 12); // This is handled in world.ts tick
      
      // Actually, world.ts tick returns actionValidation. We'll check which trigger it was.
      // For simplicity in this controller, we'll look at the current state.
      if (DOMAIN_GATES.some(g => g.id === state.currentPiece && Math.abs(x - g.x) < 0.5)) type = 'gate';
      else if (EVAL_POINTS.some(p => p.id === state.currentPiece && Math.abs(x - p.x) < 0.5)) type = 'eval';
      else if (JOIN_POINTS.some(j => j.id === state.currentPiece && Math.abs(x - j.x) < 0.5)) type = 'join';

      state.currentInput = { type, id, x };
      showAnswerPanel(type, id, x);
      
      // Pause tick
      lastNow = performance.now();
      if (rafId) cancelAnimationFrame(rafId);
      return;
    }

    if (result?.gateCollected) {
      // Handled via answer panel now
    }
    if (result?.evalPointReached) {
      // Handled via answer panel now
    }
    if (result?.joinPassed) {
      // Handled via answer panel now
    }
    if (result?.hintNeeded) {
      const hint = getHint(state.currentPiece, state.lastAction);
      console.log("HINT:", hint);
      sound.error();
      state.hearts--;
      updateHud();
      if (state.hearts <= 0) {
        endGame(false);
        return;
      }
    }

    if (state.won) {
      endGame(true);
      return;
    }

    view?.render();
    updateHud();
    updateNotebook();
  }

  // -------------------------------------------------------------- listeners
  const muteBtn = document.getElementById('md-mute') as HTMLButtonElement;
  muteBtn.onclick = () => {
    settings.sound = !settings.sound;
    muteBtn.textContent = settings.sound ? '🔊' : '🔇';
    muteBtn.setAttribute('aria-pressed', String(!settings.sound));
  };

  const pauseBtn = document.getElementById('md-pause') as HTMLButtonElement;
  pauseBtn.onclick = togglePause;

  const startBtn = document.getElementById('md-start') as HTMLButtonElement;
  startBtn.onclick = () => {
    if (gameOver) resetGame();
    else {
      overlay.classList.add('hidden');
      lastNow = performance.now();
      if (rafId) cancelAnimationFrame(rafId);
      tick(lastNow);
    }
  };

  const closeBtn = document.getElementById('md-close-over') as HTMLButtonElement;
  closeBtn.onclick = () => overlay.classList.add('hidden');

  const resumeBtn = document.getElementById('md-resume') as HTMLButtonElement;
  resumeBtn.onclick = togglePause;

  const restartBtn = document.getElementById('md-restart') as HTMLButtonElement;
  restartBtn.onclick = resetGame;

  const exitBtn = document.getElementById('md-exit') as HTMLButtonElement;
  exitBtn.onclick = () => {
    save();
    window.location.href = '/';
  };

  // Keyboard Controls
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      togglePause();
      return;
    }
    if (gameOver || paused || state.currentInput) return;

    // WASD / Arrows
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      view?.input('left', true);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      view?.input('right', true);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      view?.input('boost', true);
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      view?.input('brake', true);
    } else if (e.key === 'Enter' || e.key === ' ') {
      view?.input('action', true); // Jump / Gate / Eval / Join
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') view?.input('left', false);
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') view?.input('right', false);
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') view?.input('boost', false);
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') view?.input('brake', false);
    if (e.key === 'Enter' || e.key === ' ') view?.input('action', false);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Touch Controls
  (controlsBar.querySelector('#md-left') as HTMLButtonElement).onclick = () => view?.input('left', true);
  (controlsBar.querySelector('#md-right') as HTMLButtonElement).onclick = () => view?.input('right', true);
  (controlsBar.querySelector('#md-jump') as HTMLButtonElement).onclick = () => view?.input('action', true);
  
  const boostBtn = controlsBar.querySelector('#md-boost') as HTMLButtonElement;
  boostBtn.onpointerdown = () => view?.input('boost', true);
  boostBtn.onpointerup = () => view?.input('boost', false);
  boostBtn.onpointerleave = () => view?.input('boost', false);
  boostBtn.onpointercancel = () => view?.input('boost', false);

  // ------------------------------------------------------------------ boot
  root.appendChild(hud);
  root.appendChild(stage);
  root.appendChild(overlay);
  root.appendChild(notebook);
  root.appendChild(controlsBar);
  root.appendChild(pauseMenu);
  root.appendChild(answerPanel);

  // Start Overlay visible at first viewport (1366x768 / 1920x1080)
  overlay.classList.remove('hidden');
  
  mountView();
  updateHud();
  updateNotebook();
  
  if (usingFallback) {
    console.warn("Using 2D fallback:", fallbackReason);
  }

  let disposed = false;
  return {
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      view?.dispose();
      save();
    }
  };
}
