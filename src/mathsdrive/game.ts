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
  STATE_MACHINE,
  createGameState,
  checkAnswer,
  getHint,
  serializeState,
  hydrateState,
} from './model';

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

  root.appendChild(hud);
  root.appendChild(stage);
  root.appendChild(overlay);
  root.appendChild(notebook);
  root.appendChild(controlsBar);
  root.appendChild(pauseMenu);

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
        <li id="nb-${s.id}">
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
  }

  function updateNotebook() {
    GRAPH_SEGMENTS.forEach(s => {
      const li = document.getElementById(`nb-${s.id}`) as HTMLElement;
      const status = li.querySelector('span:last-child') as HTMLElement;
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
    } else {
      pauseMenu.classList.add('hidden');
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
    if (result?.gateCollected) {
      state.collectDomainGate(result.gateCollected);
      sound.gate();
      updateHud();
      updateNotebook();
    }
    if (result?.evalPointReached) {
      state.evaluateFunction(result.evalPointReached);
      sound.eval();
      updateHud();
    }
    if (result?.joinPassed) {
      state.passJoin(result.joinPassed);
      sound.join();
      updateHud();
      updateNotebook();
    }
    if (result?.hintNeeded) {
      const hint = getHint(state.currentPiece, state.lastAction);
      // Show hint in HUD or overlay briefly (simplified here)
      console.log("HINT:", hint);
      sound.error();
      state.hearts--;
      updateHud();
      if (state.hearts <= 0) {
        endGame(false);
        return;
      }
    }
    if (result?.finished) {
      endGame(true);
      return;
    }

    view?.render();
    updateHud();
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
    // In a real app, navigate back or close
    window.location.href = '/';
  };

  // Keyboard Controls
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      togglePause();
      return;
    }
    if (gameOver || paused) return;

    // WASD / Arrows
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      view?.input('left', true);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      view?.input('right', true);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      view?.input('boost', true);
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      view?.input('brake', true);
    } else if (e.key === ' ') {
      view?.input('action', true); // Jump / Gate / Eval / Join
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') view?.input('left', false);
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') view?.input('right', false);
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') view?.input('boost', false);
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') view?.input('brake', false);
    if (e.key === ' ') view?.input('action', false);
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
