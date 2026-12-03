/**
 * Calle Taxi · the page
 * =====================
 *
 * The presentation shell for the taxi mode: renderer, chase camera, HUD, dialogs,
 * shared audio and the town's own polish lanes (dust, skid ribbons, spinning papel
 * picado and a crowd that cheers as the cab goes by). All of the rules live in
 * `model.mjs`, so this file only ever reads state and writes pixels.
 *
 * Quality follows the project's one switch: `renderProfile` plus the `?quality=`
 * preset, and a `createFrameBudget` that quietly lowers the pixel ratio if a school
 * PC cannot hold the frame rate. Nothing here allocates per frame.
 */
import * as THREE from 'three';
import {CITY_EXTENT, createTaxiCity, deckInfoAt} from './city';
import {createTaxiActors, type ActorStand} from './actors';
import {
  CANDLE_MAX, PARK_SPEED, advanceTaxi, bearingToStand, createTaxiState,
  resetTaxiState, shiftSummary,
} from './model.mjs';
import {AVENUES_X, STREETS_Z, TAXI_STOPS, TOWN_BOUNDS, VIADUCT_Z, groundHeightAt} from './town-data.mjs';
import {createFrameBudget, renderProfile, resolvePreset} from '../render-policy.mjs';
import {createPerfOverlay, perfRequested} from '../perf-overlay.mjs';
import {probeGraphicsInfo} from '../world/graphics-capability.mjs';
import {driveFeel} from '../world/cinematic-camera.mjs';
import {createDustPlumes} from '../world/dust-plumes';
import {createSkidMarks} from '../world/skid-marks';
import {createGateBanners} from '../world/gate-banners';
import {createCheerCrowd} from '../world/cheer-wave';
import {controlForKey, createHeldInputs, shouldAutoPauseOnHide, shouldPreventGameKey, steerFromHeld} from '../input-lifecycle.mjs';
import {attachContextRecovery} from '../webgl-recovery.mjs';
// The town's own typefaces, exactly as the hub loads them: Fraunces for the titles,
// Source Sans 3 for everything the hands and eyes work with.
import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import {closeSharedAudio, getSharedAudioContext, getSharedMasterDestination, resumeSharedAudio, sharedBeep} from '../audio-manager';
import './style.css';

type TaxiEvent = {type: string} & Record<string, unknown>;

const embed = /[?&]embed=1/.test(location.search);
if (embed) document.body.classList.add('ct-embed');
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
document.body.classList.add(reducedMotion ? 'ct-still' : 'ct-motion');

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
const host = $<HTMLDivElement>('#ct-scene')!;
const overlay = $<HTMLElement>('#ct-overlay')!;
const objective = $<HTMLElement>('#ct-objective')!;
const distanceEl = $<HTMLElement>('#ct-distance')!;
const petalsEl = $<HTMLElement>('#ct-petals')!;
const petalsTotalEl = $<HTMLElement>('#ct-petals-total');
const standPill = $<HTMLElement>('#ct-stand');
const clockEl = $<HTMLElement>('#ct-shift')!;
const candleEl = $<HTMLElement>('#ct-candle-fill')!;
const speedEl = $<HTMLElement>('#ct-speed')!;
const arrowEl = $<HTMLElement>('#ct-arrow')!;
const ledger = $<HTMLOListElement>('#ct-ledger')!;
const mapList = $<HTMLElement>('#ct-map')!;
const toast = $<HTMLElement>('#ct-toast')!;
const minimap = document.querySelector<HTMLCanvasElement>('#ct-map-canvas');

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let city: ReturnType<typeof createTaxiCity> | null = null;
let actors: ReturnType<typeof createTaxiActors> | null = null;
let dust: ReturnType<typeof createDustPlumes> | null = null;
let skids: ReturnType<typeof createSkidMarks> | null = null;
let banners: ReturnType<typeof createGateBanners> | null = null;
let crowd: ReturnType<typeof createCheerCrowd> | null = null;

const preset = resolvePreset({search: location.search, gpu: () => probeGraphicsInfo().name});
// A shift is seeded, not random: `?seed=` makes a run reproducible for a demo or a test.
const seedParam = Number(new URLSearchParams(location.search).get('seed'));
const shiftSeed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 20261102;
const perfOverlay = perfRequested(location.search) ? createPerfOverlay() : undefined;
const budget = createFrameBudget();
let profile = renderProfile({width: 1, height: 1, dpr: 1, preset});

const state = createTaxiState({seed: shiftSeed});
let frameCount = 0;
let autoPausedByHide = false;
let detachRecovery: (() => void) | undefined;
const heldInputs = createHeldInputs();
let throttle = 0, brake = false, steer = 0, handbrake = false;
let started = false, paused = false, muted = false, dialogOpen = false;
let visible = true, contextLost = false, disposed = false, hasWebGL = false;
let raf = 0, lastTime = performance.now(), toastTimer = 0, hudCache = '';
let engineOsc: OscillatorNode | null = null, engineGain: GainNode | null = null;
let audio: AudioContext | null = null;
let minimapBase: HTMLCanvasElement | null = null;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const standHeight = (index: number): ActorStand & {y: number} => {
  const stand = state.stops[index] ?? TAXI_STOPS[index];
  return {...stand, y: groundHeightAt(stand.x, stand.z)};
};

// ── the scene ─────────────────────────────────────────────────────────────────

function buildScene() {
  const width = Math.max(320, host.clientWidth), height = Math.max(240, host.clientHeight);
  try {
    renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
  } catch {
    host.innerHTML = '<div class="ct-fallback"><h2>WebGL is unavailable here</h2><p>Calle Taxi needs WebGL to build the town. The maths rally has a 2D fallback you can use instead.</p><a href="/math-bridge.html">Open the 2D bridge</a></div>';
    return false;
  }
  profile = renderProfile({width, height, dpr: devicePixelRatio || 1, quality: 'auto', preset});
  renderer.setPixelRatio(profile.ratio);
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false; // the taxi town is lit, not shadow-mapped
  host.dataset.qualityPreset = preset;
  host.dataset.pixelRatio = profile.ratio.toFixed(3);
  host.append(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a1226');
  scene.fog = new THREE.FogExp2('#2a1b2e', 0.0032);
  camera = new THREE.PerspectiveCamera(58, width / height, 0.2, 620);
  camera.position.set(0, 10, 26);

  city = createTaxiCity({density: profile.density.crowd});
  scene.add(city.root);
  actors = createTaxiActors({traffic: state.traffic.length, stands: state.stops.length, riders: 16});
  scene.add(actors.root);

  // Four bounded pools, exactly as the rally polishes its course.
  dust = createDustPlumes(scene, {capacity: 90, color: '#c9a079'});
  skids = createSkidMarks(scene, {capacity: 160, color: '#120d15'});
  banners = createGateBanners(scene, {capacity: state.stops.length * 2});
  const palette = ['#e8734a', '#f0a83c', '#d94f70', '#59b7a8'];
  state.stops.forEach((stand, index) => {
    const y = groundHeightAt(stand.x, stand.z);
    for (const side of [-1, 1]) banners!.add({x: stand.x + side * 3.1, y: y + 4.15, z: stand.z + 1.9, color: palette[(index + (side > 0 ? 1 : 0)) % palette.length], scale: 1.05});
  });
  crowd = createCheerCrowd(scene, {capacity: 54});
  const shirts = ['#c8543c', '#e0a13c', '#7a4b8f', '#3f7d78', '#b8476f', '#d97b45'];
  let seat = 0;
  for (const stand of state.stops) {
    const y = groundHeightAt(stand.x, stand.z);
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      crowd.add({
        x: stand.x + 3.6 * side, y, z: stand.z - 3.2 + (i >> 1) * 1.6,
        courseX: stand.x, facing: side > 0 ? -Math.PI / 2 : Math.PI / 2,
        shirt: shirts[(seat + i) % shirts.length], scale: 0.92 + ((seat * 7) % 5) * 0.04,
      });
      seat++;
    }
  }
  placeCamera(0);
  return true;
}

// ── camera ────────────────────────────────────────────────────────────────────

const cameraTrail = new THREE.Vector3();
const cameraLook = new THREE.Vector3();

function placeCamera(dt: number) {
  if (!camera) return;
  const car = state.car;
  const speedRatio = clamp(Math.abs(car.speed) / 8.4, 0, 1);
  // The cab's nose is its own -z, so "behind it" is (+sin yaw, +cos yaw).
  const trail = 11.5 + speedRatio * 3.5;
  cameraTrail.set(car.x + Math.sin(car.yaw) * trail, car.y + 5.6 + speedRatio * 1.1, car.z + Math.cos(car.yaw) * trail);
  camera.position.lerp(cameraTrail, 1 - Math.exp(-dt * (3.6 + speedRatio * 1.6)));
  cameraLook.set(car.x - Math.sin(car.yaw) * 6, car.y + 1.6, car.z - Math.cos(car.yaw) * 6);
  if (!reducedMotion) {
    const feel = driveFeel({speed: speedRatio, steer, time: performance.now() / 1000});
    camera.position.x += feel.x; camera.position.y += feel.y;
    cameraLook.x += feel.x * 0.6;
    camera.rotation.z = THREE.MathUtils.damp(camera.rotation.z, -steer * 0.03 + feel.roll, 3.4, dt);
    camera.fov = THREE.MathUtils.damp(camera.fov, 58 + speedRatio * 11 + feel.fov, 3.2, dt);
    camera.updateProjectionMatrix();
  }
  camera.lookAt(cameraLook);
}

// ── HUD ───────────────────────────────────────────────────────────────────────

function formatClock(seconds: number) {
  const whole = Math.max(0, seconds);
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${(whole % 60).toFixed(1).padStart(4, '0')}`;
}

function showHint(text: string, ms = 2600) {
  toast.textContent = text;
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toast.hidden = true; }, ms);
}

function updateHud() {
  const car = state.car;
  const bearing = bearingToStand(state);
  const deck = deckInfoAt(car.x, car.z);
  const riding = state.riding;
  const stand = state.hail >= 0 ? state.stops[state.hail] : null;
  const distance = bearing ? bearing.distance : 0;
  const key = `${Math.round(state.petals)}|${Math.round(state.candle * 10)}|${state.hail}|${riding?.name ?? ''}|${Math.round(distance)}|${deck.span}|${state.fares.length}`;
  if (key !== hudCache) {
    hudCache = key;
    petalsEl.textContent = String(state.petals);
    if (petalsTotalEl) petalsTotalEl.textContent = String(state.petals);
    if (standPill) standPill.textContent = deck.onDeck
      ? `AVENIDA DEL PUENTE · SPAN ${deck.span} / 6`
      : `SHIFT · ${stand ? stand.short.toUpperCase() : 'CRUISING'}`;
    clockEl.textContent = formatClock(state.candle);
    candleEl.style.width = `${clamp((state.candle / CANDLE_MAX) * 100, 0, 100).toFixed(1)}%`;
    speedEl.textContent = String(Math.round(Math.abs(car.speed) * 3.6));
    objective.textContent = riding
      ? `Take ${riding.name} to ${stand ? stand.short : 'the next corner'}`
      : stand
        ? `Pick up a passenger at ${stand.short}`
        : 'Cruise the plaza — a hail will come';
    distanceEl.textContent = stand
      ? `${distance.toFixed(0)} m away · pull up beside the ring and stop under ${PARK_SPEED.toFixed(1)} m/s`
      : 'Space handbrake · P pause';
    // The glyph points right at 0°, so a stand dead ahead is -90° and one to the
    // cab's right is 0° — measured from the car's own forward axis.
    arrowEl.style.transform = bearing ? `rotate(${(Math.atan2(bearing.side, bearing.ahead) * 180) / Math.PI - 90}deg)` : 'none';
    arrowEl.dataset.carrying = riding ? 'dropoff' : 'pickup';
    objective.dataset.deck = deck.onDeck ? String(deck.span) : '0';
    renderLedger();
    renderMap();
  }
  const deckLine = deck.onDeck
    ? `Avenida del Puente · span ${deck.span} of 6 · ${deck.equation} · ${deck.rise.toFixed(2)} m of lift`
    : `${state.stops.filter(entry => entry.rider).length} passengers waiting · ${state.traffic.length} town cars out`;
  distanceEl.title = deckLine;
}

function renderLedger() {
  const rows = state.fares.slice(-6).reverse();
  ledger.innerHTML = rows.length
    ? rows.map(fare => `<li><b>${fare.total} pétalos</b><span>${fare.fromName} → ${fare.toName}</span><code>${fare.statement}</code><small>${fare.seconds.toFixed(1)} s${fare.bridge ? ' · puente' : ''}</small></li>`).join('')
    : '<li class="ct-empty">No fares yet. Drive into a gold ring at a kerb stand and stop.</li>';
}

function renderMap() {
  const rows = state.stops.map((stand, index) => {
    const active = index === state.hail;
    const ridingTo = state.riding?.to === index;
    return `<li class="${active ? 'is-active' : ''} ${ridingTo ? 'is-drop' : ''}"><i>${index + 1}</i><span>${stand.short}</span>${stand.rider ? `<em>${(stand.rider as {name?: string}).name ?? 'waiting'}</em>` : '<em class="ct-free">free kerb</em>'}</li>`;
  });
  mapList.innerHTML = rows.join('');
}

// ── minimap: one cached street plate, three dots per frame ────────────────────

function buildMinimapBase() {
  const source = minimap;
  if (!source || !source.width) return;
  const base = document.createElement('canvas');
  base.width = source.width; base.height = source.height;
  const ctx = base.getContext('2d');
  if (!ctx) return;
  const ctx2 = minimapProjection(base.width, base.height);
  ctx.fillStyle = '#150f1e';
  ctx.fillRect(0, 0, base.width, base.height);
  ctx.strokeStyle = '#4a3a52';
  ctx.lineWidth = 3;
  for (const avenue of AVENUES_X as number[]) { const px = ctx2.sx(avenue); ctx.beginPath(); ctx.moveTo(px, ctx2.sz(TOWN_BOUNDS.z0)); ctx.lineTo(px, ctx2.sz(TOWN_BOUNDS.z1)); ctx.stroke(); }
  for (const street of STREETS_Z as number[]) { const pz = ctx2.sz(street); ctx.beginPath(); ctx.moveTo(ctx2.sx(TOWN_BOUNDS.x0), pz); ctx.lineTo(ctx2.sx(TOWN_BOUNDS.x1), pz); ctx.stroke(); }
  // The six-span avenue, drawn once and always the same colour as the deck in town.
  ctx.strokeStyle = '#f0a83c';
  ctx.lineWidth = 2;
  const deck = ctx2.sz(VIADUCT_Z as number);
  ctx.beginPath(); ctx.moveTo(ctx2.sx(CITY_EXTENT.x0 - 6), deck); ctx.lineTo(ctx2.sx(CITY_EXTENT.x1 + 6), deck); ctx.stroke();
  for (const stand of TAXI_STOPS) { ctx.fillStyle = '#6a5870'; ctx.beginPath(); ctx.arc(ctx2.sx(stand.x), ctx2.sz(stand.z), 1.8, 0, Math.PI * 2); ctx.fill(); }
  minimapBase = base;
}

function minimapProjection(width: number, height: number) {
  const pad = 6;
  const x0 = TOWN_BOUNDS.x0 - pad, x1 = TOWN_BOUNDS.x1 + pad, z0 = TOWN_BOUNDS.z0 - pad, z1 = TOWN_BOUNDS.z1 + pad;
  return {
    sx: (x: number) => ((x - x0) / (x1 - x0)) * width,
    sz: (z: number) => ((z - z0) / (z1 - z0)) * height,
  };
}

function drawMinimap() {
  const source = minimap;
  const ctx = source?.getContext('2d');
  if (!ctx || !source || !minimapBase) return;
  const {sx, sz} = minimapProjection(source.width, source.height);
  ctx.drawImage(minimapBase, 0, 0);
  ctx.fillStyle = '#8f7f95';
  for (const car of state.traffic) ctx.fillRect(sx(car.x) - 1.5, sz(car.z) - 1.5, 3, 3);
  ctx.fillStyle = '#ffd98a';
  state.stops.forEach((stand, index) => {
    if (!stand.rider && index !== state.hail) return;
    ctx.beginPath(); ctx.arc(sx(stand.x), sz(stand.z), index === state.hail ? 3.6 : 2.4, 0, Math.PI * 2); ctx.fill();
  });
  const target = state.hail >= 0 ? state.stops[state.hail] : null;
  if (target) {
    ctx.strokeStyle = state.riding ? '#7ce0c0' : '#ffc65d';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx(target.x), sz(target.z), 6.5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#fff3d2';
  ctx.beginPath(); ctx.arc(sx(state.car.x), sz(state.car.z), 2.8, 0, Math.PI * 2); ctx.fill();
}

// ── dialogs ───────────────────────────────────────────────────────────────────

function showOverlay(html: string) {
  dialogOpen = true;
  overlay.innerHTML = html;
  overlay.hidden = false;
  releaseControls();
  $<HTMLElement>('#ct-overlay button')?.focus({preventScroll: true});
}

function hideOverlay() {
  dialogOpen = false;
  overlay.hidden = true;
  overlay.innerHTML = '';
  lastTime = performance.now();
}

function intro() {
  showOverlay(`<article class="ct-dialog"><p class="ct-kicker">DÍA DE MUERTOS · CALLE TAXI</p><h2 id="ct-overlay-title">The cab is waiting at the plaza</h2>
  <p class="ct-story">Eleven kerb stands, one burning candle and a town that only moves tonight. Pick up whoever is waiting, take them where they asked to go, and the meter pays in marigold petals.</p>
  <p><b>W / ↑</b> gas · <b>S / ↓</b> brake and reverse · <b>A D / ← →</b> steer · <b>Space</b> handbrake · <b>P</b> pause</p>
  <ul class="ct-rules"><li>Roll into a gold ring and stop, and the passenger gets in.</li><li>Deliver before the candle burns out: every fare gives it back some time.</li><li>The avenue over the six-span bridge is a shortcut that pays a bridge bonus.</li><li>Town traffic keeps its side of the road. A bump costs ${1.5} seconds.</li></ul>
  <div class="ct-dialog-actions"><button class="ct-primary" id="ct-begin" type="button">Start the shift</button><a class="ct-secondary" href="/maths-rally.html">Drive the maths rally</a></div></article>`);
  $<HTMLButtonElement>('#ct-begin')?.addEventListener('click', () => { hideOverlay(); started = true; });
}

function showPause() {
  paused = true;
  const summary = shiftSummary(state);
  showOverlay(`<article class="ct-dialog"><p class="ct-kicker">SHIFT PAUSED</p><h2 id="ct-overlay-title">The meter is still running down, but nothing is moving.</h2>
  <p class="ct-story">${summary.fares} fare${summary.fares === 1 ? '' : 's'} earned · ${summary.petals} petals · candle at ${formatClock(state.candle)}.</p>
  <div class="ct-dialog-actions"><button class="ct-primary" id="ct-resume" type="button">Resume shift</button><button class="ct-secondary" id="ct-restart-pause" type="button">Start a new shift</button></div></article>`);
  $<HTMLButtonElement>('#ct-resume')?.addEventListener('click', () => { paused = false; hideOverlay(); });
  $<HTMLButtonElement>('#ct-restart-pause')?.addEventListener('click', restart);
}

function showResults() {
  const summary = shiftSummary(state);
  const stars = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
  showOverlay(`<article class="ct-dialog"><p class="ct-kicker">SHIFT OVER · THE CANDLE IS OUT</p><h2 id="ct-overlay-title">${summary.fares ? 'The town got where it was going.' : 'The candle burned out before the first fare.'}</h2>
  <p class="ct-story">${summary.fares} fares · ${summary.petals} marigold petals · ${summary.viaduct} across the bridge · ${summary.hits} bump${summary.hits === 1 ? '' : 's'} · ${summary.lost} passenger${summary.lost === 1 ? '' : 's'} left waiting.</p>
  <p class="ct-stars">${stars} <small>three stars from six fares</small></p>
  <div class="ct-dialog-actions"><button class="ct-primary" id="ct-again" type="button">Drive another shift</button><a class="ct-secondary" href="/game.html">Back to the project hub</a></div></article>`);
  $<HTMLButtonElement>('#ct-again')?.addEventListener('click', restart);
  announce(`Shift over. ${summary.fares} fares for ${summary.petals} petals.`);
  if (embed && window.parent !== window) {
    try { window.parent.postMessage({type: 'calle-taxi-shift', ...summary}, location.origin); } catch { /* a foreign host gets nothing */ }
  }
}

function announce(text: string) {
  const live = $<HTMLElement>('#ct-live');
  if (live) live.textContent = text;
}

function handleEvents(events: TaxiEvent[], now: number) {
  for (const event of events) {
    if (event.type === 'pickup') {
      beep(680, 0.16, 'triangle', 0.05);
      actors?.pulse(0.7);
      showHint(`${String(event.name)} gets in — ${String(event.to)}`);
      announce(`Picked up ${String(event.name)}.`);
      crowd?.waveAt(state.car.x, now / 1000, 1.1);
    } else if (event.type === 'fare') {
      const total = Number(event.total ?? 0);
      beep(880, 0.2, 'sine', 0.06);
      window.setTimeout(() => beep(1180, 0.16, 'sine', 0.045), 110);
      actors?.pulse(1.3);
      if (banners) banners.pass((Number(event.stand ?? 0) + state.stops.length) % Math.max(1, state.stops.length) * 2, 1.2);
      showHint(`${String(event.statement ?? `${total} pétalos`)}`, 3200);
      announce(`Fare complete. ${total} petals.`);
      crowd?.waveAt(state.car.x, now / 1000, 1.35);
      for (const side of [-1, 1]) dust?.emit({x: state.car.x + side, y: state.car.y + 0.2, z: state.car.z + side}, {vy: 1.6, vz: -0.4, size: 0.7, life: 1.1, strength: 0.9});
    } else if (event.type === 'bump') {
      beep(180, 0.22, 'sawtooth', 0.07);
      flashImpact();
      showHint(`Bumped a town car — ${Number(event.penalty ?? 0).toFixed(1)} s off the candle`);
      announce('You bumped into traffic.');
    } else if (event.type === 'lost') {
      showHint(`${String(event.name)} gave up waiting at ${String(event.stand)}`, 3000);
      announce('A passenger gave up waiting.');
    } else if (event.type === 'over') {
      started = false;
      showResults();
    }
  }
}

function flashImpact() {
  const world = $<HTMLElement>('.ct-world');
  if (!world) return;
  world.classList.remove('is-hit');
  void world.offsetWidth;
  world.classList.add('is-hit');
  window.setTimeout(() => world.classList.remove('is-hit'), 380);
}

// ── sound: the shared context, one engine voice ───────────────────────────────

function startAudio() {
  if (muted) return;
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (!audio) {
      audio = ctx;
      const destination = getSharedMasterDestination() ?? ctx.destination;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = 42;
      gain.gain.value = 0;
      oscillator.connect(gain); gain.connect(destination);
      oscillator.start();
      engineOsc = oscillator; engineGain = gain;
    }
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
  } catch { /* audio is a garnish */ }
}

function unlockAudio() {
  if (disposed || muted) return;
  startAudio();
  resumeSharedAudio();
}

function updateAudio() {
  if (!audio || !engineOsc || !engineGain) return;
  const speed = Math.abs(state.car.speed);
  engineOsc.frequency.setTargetAtTime(38 + speed * 9, audio.currentTime, 0.09);
  engineGain.gain.setTargetAtTime(muted ? 0 : 0.006 + speed * 0.0022 + (state.car.offRoad ? 0.006 : 0), audio.currentTime, 0.14);
}

function beep(freq: number, dur: number, type: OscillatorType, vol: number) {
  if (muted) return;
  startAudio();
  sharedBeep(freq, dur, type, vol);
}

// ── input ─────────────────────────────────────────────────────────────────────

function syncControls() {
  steer = steerFromHeld(heldInputs);
  throttle = heldInputs.active('gas') ? 1 : 0;
  brake = heldInputs.active('brake');
  handbrake = heldInputs.active('handbrake');
}

function setControl(id: string, control: string, on: boolean) {
  heldInputs.set(id, control, on);
  syncControls();
}

function releaseControls() {
  heldInputs.releaseAll();
  syncControls();
}

function onKeyDown(event: KeyboardEvent) {
  if (shouldPreventGameKey(event.key, event.target, {dialogOpen})) event.preventDefault();
  if (event.repeat) return;
  if (dialogOpen) {
    if (paused && (event.key === 'Escape' || event.key === 'p' || event.key === 'P')) { paused = false; hideOverlay(); }
    return;
  }
  if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') { showPause(); return; }
  if (event.key === ' ') { setControl('key:space', 'handbrake', true); return; }
  const control = controlForKey(event.key);
  if (control) setControl(`key:${event.key.toLowerCase()}`, control, true);
}

function onKeyUp(event: KeyboardEvent) {
  const key = event.key.toLowerCase();
  if (key === ' ') setControl('key:space', 'handbrake', false);
  const control = controlForKey(event.key);
  if (control) setControl(`key:${key}`, control, false);
}

function restart() {
  resetTaxiState(state);
  started = false;
  paused = false;
  hudCache = '';
  dust?.reset(); skids?.reset(); banners?.reset(); crowd?.reset();
  releaseControls();
  hideOverlay();
  intro();
  updateHud();
}

// ── the loop ──────────────────────────────────────────────────────────────────

let dustClock = 0;

function tick(now: number) {
  if (disposed || !visible || contextLost) return;
  raf = requestAnimationFrame(tick);
  const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
  frameCount++;
  lastTime = now;
  if (!renderer || !scene || !camera) return;
  syncControls();
  if (started && !paused && !dialogOpen) {
    const events = advanceTaxi(state, {throttle, brake, steer, handbrake}, dt) as TaxiEvent[];
    handleEvents(events, now);
    const car = state.car;
    const speed = Math.abs(car.speed);
    const slipping = Math.abs(car.lateralSpeed) > 1.1;
    dustClock += dt;
    if (dustClock > 0.06 && (speed > 0.7 || car.offRoad)) {
      dustClock = 0;
      const strength = Math.min(1, speed / 8) * (car.offRoad ? 1 : 0.5) + (brake ? 0.3 : 0);
      for (const side of [-1, 1]) dust?.emit({x: car.x + side * 0.9, y: car.y + 0.2, z: car.z + side * 0.4}, {vy: 0.9, size: 0.45 + strength * 0.4, life: 0.9 + strength * 0.4, strength});
    }
    if ((brake && speed > 2.2) || slipping) for (const side of [-1, 1]) skids?.mark(side < 0 ? 0 : 1, {x: car.x + side * 0.95, y: car.y + 0.02, z: car.z + side * 0.4});
    crowd?.observeCar(car.x, now / 1000);
  }
  if (state.over && started) started = false;
  const target = state.hail >= 0 ? standHeight(state.hail) : null;
  actors?.setTaxi(state.car, dt);
  actors?.setTraffic(state.traffic);
  actors?.setStands(state.stops.map((_stand, index) => standHeight(index)) as ActorStand[], state.hail, now / 1000);
  actors?.setBeacon(target, state.riding ? 'dropoff' : 'pickup', now / 1000);
  actors?.tick(dt);
  placeCamera(dt);
  if (!reducedMotion) $<HTMLElement>('.ct-world')?.classList.toggle('is-fast', Math.abs(state.car.speed) > 5);
  dust?.update(dt, camera);
  skids?.update(dt);
  banners?.update(dt, !reducedMotion);
  crowd?.update(now / 1000);
  city?.update(now / 1000, !reducedMotion);
  updateHud();
  updateAudio();
  if (frameCount % 6 === 0) drawMinimap();
  renderer.render(scene, camera);
  const downshift = budget.sample(dt, {quality: profile.preset === 'adaptive' ? 'auto' : profile.preset, active: started && !paused, fps: profile.fps});
  if (downshift && renderer) {
    profile = renderProfile({width: host.clientWidth, height: host.clientHeight, dpr: devicePixelRatio || 1, quality: 'auto', preset, tier: budget.tier});
    renderer.setPixelRatio(profile.ratio);
  }
  perfOverlay?.frame(dt, {
    calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
    programs: renderer.info.programs?.length ?? 0, preset, quality: 'auto', tier: budget.tier,
    ratio: profile.ratio, width: renderer.domElement.width, height: renderer.domElement.height,
    realm: 'taxi', fpsLimit: profile.fps,
  });
}

// ── lifecycle ─────────────────────────────────────────────────────────────────

function onResize() {
  if (!renderer || !camera) return;
  const width = host.clientWidth, height = host.clientHeight;
  profile = renderProfile({width, height, dpr: devicePixelRatio || 1, quality: 'auto', preset, tier: budget.tier});
  renderer.setPixelRatio(profile.ratio);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function onVisibilityChange() {
  const autoPause = shouldAutoPauseOnHide({started, paused, dialogOpen});
  visible = !document.hidden;
  if (!visible) {
    if (autoPause) { paused = true; autoPausedByHide = true; }
    cancelAnimationFrame(raf);
    releaseControls();
  } else if (hasWebGL && !disposed) {
    if (autoPausedByHide) { paused = false; autoPausedByHide = false; }
    lastTime = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

function releaseGpu() {
  if (!renderer) return;
  try { renderer.dispose(); renderer.renderLists?.dispose(); renderer.forceContextLoss?.(); } catch { /* already gone */ }
}

function disposeTaxi() {
  disposed = true;
  cancelAnimationFrame(raf);
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('resize', onResize);
  window.removeEventListener('blur', releaseControls);
  document.removeEventListener('visibilitychange', onVisibilityChange);
  detachRecovery?.();
  try {
    engineOsc?.stop();
    city?.dispose();
    actors?.dispose();
    dust?.dispose(); skids?.dispose(); banners?.dispose(); crowd?.dispose();
    releaseGpu();
  } catch { /* teardown is best effort */ }
  perfOverlay?.dispose();
  closeSharedAudio();
}

// ── wire up ───────────────────────────────────────────────────────────────────

hasWebGL = buildScene();
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('resize', onResize);
window.addEventListener('blur', releaseControls);
document.addEventListener('visibilitychange', onVisibilityChange);
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);
window.addEventListener('beforeunload', disposeTaxi);
window.addEventListener('pagehide', disposeTaxi);

$<HTMLButtonElement>('#ct-pause')?.addEventListener('click', () => { if (!dialogOpen) showPause(); });
$<HTMLButtonElement>('#ct-mute')?.addEventListener('click', event => {
  muted = !muted;
  const button = event.currentTarget as HTMLButtonElement;
  button.setAttribute('aria-pressed', String(muted));
  button.textContent = muted ? '♪̸' : '♫';
  if (!muted) startAudio();
  updateAudio();
});
$<HTMLButtonElement>('#ct-restart')?.addEventListener('click', restart);
document.querySelectorAll<HTMLButtonElement>('[data-control]').forEach(button => {
  const control = button.dataset.control!;
  button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); setControl(`pad:${control}`, control, true); });
  const off = () => setControl(`pad:${control}`, control, false);
  button.addEventListener('pointerup', off);
  button.addEventListener('pointercancel', off);
  button.addEventListener('lostpointercapture', off);
});

renderLedger();
renderMap();
buildMinimapBase();
if (hasWebGL) {
  intro();
  updateHud();
  drawMinimap();
  raf = requestAnimationFrame(tick);
  detachRecovery = attachContextRecovery(renderer!.domElement, {
    onLost() {
      contextLost = true;
      cancelAnimationFrame(raf);
      releaseControls();
      objective.textContent = 'Graphics reset · the cab waits for the view to come back.';
    },
    onRestored() {
      if (disposed) return;
      contextLost = false;
      if (visible) { lastTime = performance.now(); raf = requestAnimationFrame(tick); }
      hudCache = '';
      updateHud();
    },
  });
} else {
  overlay.hidden = true;
  showHint('WebGL is unavailable, so the town cannot be built here.');
}

// The page owns the whole experience: no exports, nothing for another entry to pull in.
