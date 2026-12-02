import * as THREE from 'three';
import './gate.css';
import { answerTaxiGate, createTaxiGateState, observeTaxiCheckpoint } from './model.mjs';
import { TAXI_GATE_QUESTIONS } from './model.mjs';

export type TaxiGateMode = 'ACADEMIC' | 'FREE_PLAY';
export type TaxiGateQuestion = { id: string; type: string; prompt: string; answer: string; accepted?: string[] };
export type TaxiGateOptions = {
  root: HTMLElement;
  mode: TaxiGateMode;
  checkpoints?: number[];
  /** TAXI-MATH adapter: return a question for the checkpoint, or undefined to use the built-in set. */
  getQuestion?: (checkpoint: number, index: number) => TaxiGateQuestion | undefined;
  onStop?: (checkpoint: number) => void;
  onResume?: (checkpoint: number) => void;
};

/** Creates the visual checkpoint. Geometry is a single line and a small fixed set of labels. */
export function createTaxiBridgeDisplay(host: HTMLElement) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101b2a');
  scene.fog = new THREE.Fog('#101b2a', 26, 70);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  camera.position.set(12, 11, 19);
  camera.lookAt(0, 3.5, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(900, 520, false);
  renderer.domElement.setAttribute('aria-label', 'Three-dimensional parabolic bridge with labelled coordinates');
  host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xb9d8ff, 0x243040, 2));
  const key = new THREE.DirectionalLight(0xffd99a, 2.3);
  key.position.set(-4, 13, 8); scene.add(key);

  const road = new THREE.Mesh(new THREE.BoxGeometry(14, 0.28, 2.8), new THREE.MeshStandardMaterial({ color: '#313d4b', roughness: 0.86 }));
  road.position.y = 0; scene.add(road);
  const curvePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 80; i += 1) { const x = -6 + i * 0.15; curvePoints.push(new THREE.Vector3(x, Math.max(0.05, 8 - 0.5 * x * x), 0)); }
  const arch = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curvePoints), new THREE.LineBasicMaterial({ color: '#ffbe5c', linewidth: 2 }));
  scene.add(arch);
  const axis = new THREE.AxesHelper(7); axis.position.set(-6.5, 0.1, 1.65); scene.add(axis);

  const points = [[0, 8, 0], [-4, 0, 0], [4, 0, 0], [-2, 6, 0], [2, 6, 0]] as const;
  const dotGeometry = new THREE.SphereGeometry(0.16, 8, 6);
  const dotMaterial = new THREE.MeshStandardMaterial({ color: '#f7f4ec', emissive: '#f7a638', emissiveIntensity: 0.4 });
  const dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, points.length);
  const matrix = new THREE.Matrix4();
  points.forEach(([x, y, z], i) => { matrix.makeTranslation(x, y, z); dots.setMatrixAt(i, matrix); });
  scene.add(dots);

  const labels = new THREE.Group(); scene.add(labels);
  for (const [x, y, text] of [[0, 8, '(0, 8)'], [-4, 0, '(-4, 0)'], [4, 0, '(4, 0)'], [-2, 6, '(-2, 6)'], [2, 6, '(2, 6)']] as const) {
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d'); if (ctx) { ctx.fillStyle = '#fff7e8'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(text, 128, 43); }
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.position.set(x, y + 0.7, 0); sprite.scale.set(2.2, 0.55, 1); labels.add(sprite);
  }
  const grid = new THREE.GridHelper(18, 18, '#4e6378', '#314353'); grid.position.y = -0.16; scene.add(grid);

  function resize() { const w = Math.max(320, host.clientWidth); const h = Math.max(220, Math.round(w * 0.48)); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false); }
  const observer = new ResizeObserver(resize); observer.observe(host); resize(); renderer.render(scene, camera);
  return { render() { renderer.render(scene, camera); }, dispose() { observer.disconnect(); renderer.dispose(); arch.geometry.dispose(); dotGeometry.dispose(); dotMaterial.dispose(); scene.traverse((o) => { if (o instanceof THREE.Sprite) { o.material.map?.dispose(); o.material.dispose(); } }); host.replaceChildren(); } };
}

/** Mounts academic-only taxi checkpoints; Free Play is a deliberate no-op. */
export function mountTaxiGates(options: TaxiGateOptions) {
  const { root, mode, getQuestion, onStop, onResume } = options;
  const state = createTaxiGateState({ mode, checkpoints: options.checkpoints });
  if (state.mode !== 'ACADEMIC') return { observe: () => null, dispose() {} };
  const panel = document.createElement('section'); panel.className = 'taxi-gate-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'taxi-gate-title');
  panel.innerHTML = `<div class="taxi-gate-card"><p class="taxi-gate-kicker">ACADEMIC CHECKPOINT</p><h2 id="taxi-gate-title">Bridge crossing</h2><p class="taxi-gate-copy">Use the labelled points on the arch to solve the taxi-math challenge.</p><div class="taxi-gate-scene"></div><form class="taxi-gate-form"><label class="taxi-gate-prompt" for="taxi-gate-answer"></label><div class="taxi-gate-entry"><input id="taxi-gate-answer" autocomplete="off" inputmode="text" aria-label="Your answer"><button type="submit">Check answer</button></div><p class="taxi-gate-feedback" aria-live="polite"></p></form></div>`;
  root.appendChild(panel);
  const sceneHost = panel.querySelector<HTMLElement>('.taxi-gate-scene')!;
  const display = createTaxiBridgeDisplay(sceneHost);
  const form = panel.querySelector<HTMLFormElement>('form')!;
  const input = panel.querySelector<HTMLInputElement>('input')!;
  const prompt = panel.querySelector<HTMLElement>('.taxi-gate-prompt')!;
  const feedback = panel.querySelector<HTMLElement>('.taxi-gate-feedback')!;
  let active: { checkpoint: number; question: TaxiGateQuestion; index: number } | null = null;
  form.addEventListener('submit', (event) => {
    event.preventDefault(); if (!active) return;
    const result = answerTaxiGate(state, active.question, input.value);
    if (!result.correct) { feedback.textContent = 'Not quite—check the coordinates and try again.'; input.focus(); return; }
    feedback.textContent = 'Correct. The road is clear—continue the race.';
    const checkpoint = active.checkpoint; active = null;
    window.setTimeout(() => { panel.hidden = true; input.value = ''; onResume?.(checkpoint); }, 650);
  });
  function observe(distance: number) {
    const hit = observeTaxiCheckpoint(state, distance); if (!hit) return null;
    const question = getQuestion?.(hit.checkpoint, hit.index) ?? hit.question ?? TAXI_GATE_QUESTIONS[hit.index % TAXI_GATE_QUESTIONS.length];
    active = { ...hit, question };
    prompt.textContent = question.prompt; feedback.textContent = ''; panel.hidden = false;
    display.render(); input.focus(); onStop?.(hit.checkpoint); return active;
  }
  return { observe, get stopped() { return state.stopped; }, dispose() { display.dispose(); panel.remove(); } };
}
