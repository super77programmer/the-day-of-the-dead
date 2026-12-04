import {mathEvidenceHTML} from './academics/math-evidence.mjs';
import * as T from 'three';
import { routeFunctions, routeGraphSVG } from './academics/route-graph.mjs';
import { jumpSamples, measureBridge, raceJump, raceJumpHeight, raceRoad } from './ps5-race-math.mjs';
import {sharedBeep,resumeSharedAudio} from './audio-manager';
import {controlForKey,createHeldInputs,isActivatableTarget,isTextEntryTarget,keySourceId} from './input-lifecycle.mjs';
import {clampFrameDelta} from './frame-delta.mjs';
import {attachContextRecovery} from './webgl-recovery.mjs';

export interface Ps5RacingSession {
  dispose(): void;
}

const BEST_KEY = 'dotd-ps5-sunset-drive-best';
const LANES = raceRoad.laneCentres;

type RacingOptions = { startMath?:boolean; completeAcademic?:()=>void };
type PhonePadSample = { steer?:unknown; throttle?:unknown; buttons?:unknown };
type BridgePhase = 'ready'|'driving'|'paused'|'question'|'finished'|'submitted';

const bridgeQuestions = [
  { stop:4, sample:2 },
  { stop:12, sample:10 },
  { stop:raceRoad.tileLength, sample:22 },
];

function bindBridgeDrive(pane:HTMLElement, completeAcademic:(()=>void)|undefined, showCar:(x:number,y:number)=>void) {
  const range=pane.querySelector<HTMLInputElement>('#ps5-t-slider')!;
  const button=pane.querySelector<HTMLButtonElement>('#ps5-trace')!;
  const output=pane.querySelector<HTMLOutputElement>('#ps5-t-out')!;
  const equation=pane.querySelector<HTMLElement>('#ps5-active-equation')!;
  const next=pane.querySelector<HTMLButtonElement>('#ps5-continue-academic');
  const status=pane.querySelector<HTMLElement>('#ps5-academic-status');
  const restart=pane.querySelector<HTMLButtonElement>('#ps5-bridge-restart')!;
  const form=pane.querySelector<HTMLFormElement>('#ps5-question');
  const prompt=form?.querySelector<HTMLLabelElement>('label');
  const answer=form?.querySelector<HTMLInputElement>('input');
  const feedback=form?.querySelector<HTMLElement>('[role="status"]');
  const cards=Array.from(pane.querySelectorAll<HTMLElement>('[data-road-piece]'));
  let phase:BridgePhase='ready', position=0, answered=0, lastPiece=-1, disposed=false;
  function show(distance:number) {
    const {x,height,piece}=measureBridge(distance);
    showCar(x,height);
    output.textContent=`x = ${x.toFixed(1)} m · height = ${height.toFixed(2)} m · piece ${piece.id}`;
    if (piece.id===lastPiece) return;
    lastPiece=piece.id;
    const data=routeFunctions[piece.id-1];
    equation.textContent=`${data.equation} · ${data.domain}`;
    cards.forEach((card,i)=>card.classList.toggle('is-active',i===piece.id-1));
  }
  function move(distance:number) {
    position=distance;
    range.value=String(distance);
    show(distance);
  }
  function setPhase(value:BridgePhase) {
    phase=value;
    range.disabled=value!=='ready'&&(value!=='finished'||!!completeAcademic);
    button.disabled=value==='question'||value==='submitted'||(!!completeAcademic&&value==='finished');
    button.textContent=value==='driving'?'Pause bridge drive':value==='paused'?'Resume bridge drive':
      value==='question'?'Bridge checkpoint':value==='finished'&&completeAcademic?'Bridge complete':'Drive the bridge';
    restart.disabled=value==='ready'||value==='submitted';
    if (form) form.hidden=value!=='question';
    if (next) { next.hidden=value!=='finished'&&value!=='submitted'; next.disabled=value==='submitted'; }
  }
  function showProgress() {
    if (!status) return;
    const progress=`${answered} / ${bridgeQuestions.length} maths questions answered`;
    status.textContent=phase==='ready'?'Drive the six-function bridge and answer three maths questions to continue the Academic Tour.':
      phase==='driving'?`${progress} · Driving to the next checkpoint`:`${progress} · ${position.toFixed(1)} m driven`;
  }
  function pause() {
    if (phase==='driving') { setPhase('paused'); showProgress(); }
  }
  range.oninput=()=>{
    if (range.disabled) return;
    setPhase('ready');
    show(range.valueAsNumber);
  };
  button.onclick=()=>{
    if (phase==='driving') { pause(); return; }
    if (phase!=='ready'&&phase!=='paused'&&(phase!=='finished'||completeAcademic)) return;
    if (phase!=='paused') move(completeAcademic||range.valueAsNumber>=raceRoad.tileLength?0:range.valueAsNumber);
    setPhase('driving');
    showProgress();
  };
  restart.onclick=()=>{
    if (phase==='submitted') return;
    answered=0;
    move(0);
    setPhase('ready');
    showProgress();
    button.focus();
  };
  if (form&&answer&&feedback) form.onsubmit=event=>{
    event.preventDefault();
    if (phase!=='question') return;
    const expected=measureBridge(bridgeQuestions[answered].sample).height;
    if (!Number.isFinite(answer.valueAsNumber)||Math.abs(answer.valueAsNumber-expected)>1e-6) {
      feedback.textContent='Not quite. Substitute x into the active equation and try again.';
      answer.focus();
      return;
    }
    answered++;
    if (answered===bridgeQuestions.length) {
      setPhase('finished');
      if (status) status.textContent=`Bridge complete: ${answered} / ${bridgeQuestions.length} correct · ${routeFunctions.length} / ${routeFunctions.length} functions driven · ${position.toFixed(1)} m.`;
      next?.focus();
    } else {
      setPhase('paused');
      showProgress();
      if (status) status.textContent+= ' · Correct! Resume to reach the next checkpoint.';
      button.focus();
    }
  };
  if (next) next.onclick=()=>{
    if (phase!=='finished') return;
    setPhase('submitted');
    completeAcademic?.();
  };
  show(0);
  setPhase('ready');
  showProgress();
  return {
    pause,
    tick(seconds:number) {
      if (disposed||phase!=='driving'||document.hidden) return;
      const checkpoint=completeAcademic?bridgeQuestions[answered]:undefined;
      const stop=checkpoint?.stop??raceRoad.tileLength;
      move(Math.min(stop,position+2.4*seconds));
      if (position<stop) return;
      if (checkpoint&&prompt&&answer&&feedback) {
        prompt.textContent=`Checkpoint ${answered+1} of ${bridgeQuestions.length}: what is the height in metres at x = ${checkpoint.sample} m?`;
        answer.value='';
        feedback.textContent='';
        setPhase('question');
        showProgress();
        answer.focus();
      } else {
        setPhase('finished');
      }
    },
    dispose() {
      disposed=true;
      range.oninput=button.onclick=restart.onclick=null;
      if (form) form.onsubmit=null;
      if (next) next.onclick=null;
    },
  };
}

const activeSessions = new WeakMap<HTMLElement, Ps5RacingSession>();

export function mountPs5RacingGame(container: HTMLElement, onClose?: () => void, options:RacingOptions={}): Ps5RacingSession {
  activeSessions.get(container)?.dispose();
  const game = createRacingSession(container,onClose&&(()=>{
    session.dispose();
    onClose();
  }),options);
  const session = {dispose() {
    game.dispose();
    if (activeSessions.get(container)===session) activeSessions.delete(container);
  }};
  activeSessions.set(container,session);
  return session;
}

function createRacingSession(container: HTMLElement, onClose: (() => void)|undefined, options:RacingOptions): Ps5RacingSession {
  container.innerHTML = '';
  container.className = 'ps5-arcade-shell';

  let bestScore = 0;
  try {
    bestScore = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {}

  const hud = document.createElement('div');
  hud.className = 'ps5-hud';
  hud.innerHTML = `
    <div class="ps5-hud-left">
      <span class="ps5-badge">PS5 · DDE 6</span>
      <strong class="ps5-zone" id="ps5-zone">Sunset Blvd</strong>
      <div class="ps5-mode-tabs" role="tablist" aria-label="PS5 game mode">
        <button type="button" class="ps5-mode-btn" id="ps5-mode-play" role="tab" aria-selected="true" aria-pressed="true">Play Mode</button>
        <button type="button" class="ps5-mode-btn" id="ps5-mode-teacher" role="tab" aria-selected="false" aria-pressed="false">Teacher Mode</button>
      </div>
    </div>
    <div class="ps5-hud-center">
      <span>Score <strong id="ps5-score">0</strong></span>
      <span>Best <strong id="ps5-best">${bestScore}</strong></span>
      <span>Speed <strong id="ps5-speed">110</strong> km/h</span>
      <span>Jump <strong id="ps5-eq">y = 0</strong></span>
    </div>
    <div class="ps5-hud-right">
      <span id="ps5-hearts" aria-label="Shields">❤️❤️❤️</span>
      <button type="button" class="ps5-mini-btn" id="ps5-mute" aria-pressed="false" title="Toggle arcade sound">🔊</button>
      <button type="button" class="ps5-mini-btn" id="ps5-pause" title="Pause game">⏸</button>
      <button type="button" class="ps5-mini-btn ps5-exit" id="ps5-exit" title="Exit PS5">✕</button>
    </div>
  `;

  const stage = document.createElement('div');
  stage.className = 'ps5-stage';
  stage.tabIndex = -1;

  const teacherPane = document.createElement('div');
  teacherPane.className = 'ps5-teacher-pane';
  teacherPane.hidden = true;
  teacherPane.innerHTML = `
    <h3>Measure the car and the road</h3>
    <p>The Sunset Drive highway is flat. Each road tile is <b>${raceRoad.tileLength} m</b> long and <b>${raceRoad.width} m</b> wide, with lane centres <b>${LANES[1]-LANES[0]} m</b> apart in the game model. The practice bridge below uses a tile-length route with changing height.</p>
    <section class="ps5-teacher-card">
      <h4>Bridge test drive</h4>
      <p>Move the car along the centre of the road, then compare its position with the graph. Distance is measured horizontally from the start. The bridge is a separate test drive inside DDE 6.</p>
      <div class="ps5-bridge-view"></div>
      <label for="ps5-t-slider">Distance along bridge</label>
      <input type="range" id="ps5-t-slider" min="0" max="${raceRoad.tileLength}" step="0.2" value="0">
      <output id="ps5-t-out" for="ps5-t-slider"></output>
      <p id="ps5-active-equation"></p>
      <button type="button" class="quiet-button" id="ps5-trace">Drive the bridge</button>
      <button type="button" class="quiet-button" id="ps5-bridge-restart">Restart bridge drive</button>
      ${options.completeAcademic?`<div class="ps5-academic-gate">
        <p id="ps5-academic-status" role="status"></p>
        <form id="ps5-question" hidden>
          <label for="ps5-answer"></label>
          <input id="ps5-answer" type="number" inputmode="decimal" step="any" required>
          <button type="submit" class="quiet-button">Check answer</button>
          <p role="status"></p>
        </form>
        <button type="button" id="ps5-continue-academic" class="primary-button" hidden>Continue academic tour</button>
      </div>`:''}
      <div class="ps5-road-graph">${routeGraphSVG()}</div>
      ${mathEvidenceHTML()}
    </section>
    <div class="ps5-teacher-grid">
      ${routeFunctions.map(({id,kind,equation,domain,range,through,work}) => `
        <article class="ps5-teacher-card" data-road-piece="${id}">
          <b>Road piece ${id} · ${kind === 'line' ? 'Straight slope' : 'Parabolic hill'}</b>
          <code>${equation}</code>
          <span>${domain} · ${range}</span>
          <p>Measured endpoints ${through.map(point => '('+point.join(', ')+')').join(' and ')}.</p>
          <details><summary>Derive the equation</summary><ol>${work.map(line=>`<li>${line}</li>`).join('')}</ol></details>
        </article>`).join('')}
    </div>
    <section class="ps5-teacher-card">
      <h4>Measure the car’s jump</h4>
      <p>In Play Mode, press Space or Jump. The car lands after ${raceJump.duration} s and peaks at ${raceJump.peakHeight} m halfway through. The table and graph sample the same simulated height that moves the car.</p>
      <svg class="ps5-jump-graph" viewBox="0 0 480 176" role="img" aria-label="Jump height against time. Starts at zero, peaks at 2.8 metres at 0.43 seconds, lands at 0.86 seconds.">
        <path d="M40 24V131H448" fill="none" stroke="#b0a1cb"/>
        <polyline points="${Array.from({length:41},(_,i)=>`${40+408*i/40},${131-36*raceJumpHeight(raceJump.duration*i/40)}`).join(' ')}" fill="none" stroke="#82f3ff" stroke-width="3"/>
        ${jumpSamples.map(({seconds,height})=>`<circle cx="${40+408*seconds/raceJump.duration}" cy="${131-36*height}" r="4" fill="#ffcf7a"/>`).join('')}
        <text x="40" y="16">Height (m)</text><text x="40" y="151">0</text><text x="226" y="151">0.43</text><text x="420" y="151">0.86</text><text x="380" y="171">Time (s)</text>
      </svg>
      <table class="ps5-measurements">
        <thead><tr><th scope="col">Elapsed time (s)</th><th scope="col">Height above road (m)</th></tr></thead>
        <tbody>${jumpSamples.map(({seconds,height})=>`<tr><td>${seconds.toFixed(3)}</td><td>${height.toFixed(2)}</td></tr>`).join('')}</tbody>
      </table>
      <p>Ground contact at t = 0 and t = 0.86 gives the form <code>h(t) = a t(0.86 − t)</code>. At t = 0.43, the measured height 2.8 gives a = 2.8 ÷ 0.43² ≈ 15.1433.</p>
      <code>h(t) = 11.2(t/0.86)(1 − t/0.86), 0 ≤ t ≤ 0.86</code>
      <p>The domain is elapsed time. The bridge uses horizontal distance instead. The bridge joins meet at equal heights even when their slopes change.</p>
    </section>
    <div class="ps5-teacher-links">
      <button type="button" class="primary-button" id="ps5-back-play">Return to Play Mode</button>
      <a class="quiet-button" href="/game.html" target="_blank" rel="noreferrer">Open project game page</a>
      <a class="quiet-button" href="/project/car-road-math.pdf" target="_blank" rel="noreferrer">Car and road worksheet</a>
      <a class="quiet-button" href="/project/car-road-measurements.csv" download>Download measurements (CSV)</a>
      <a class="quiet-button" href="/project/math.pdf" target="_blank" rel="noreferrer">Task Sheet 2 calculations</a>
    </div>
  `;

  const overlay = document.createElement('div');
  overlay.className = 'ps5-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="ps5-overlay-card">
      <p class="ps5-kicker" id="ps5-over-kicker">PS5 · SUNSET DRIVE</p>
      <h3 id="ps5-over-title">Race Complete</h3>
      <p id="ps5-over-stats">Score: 0</p>
      <div class="ps5-overlay-actions">
        <button type="button" class="primary-button" id="ps5-resume" hidden>Resume race</button>
        <button type="button" class="primary-button" id="ps5-restart">Play Again</button>
        <button type="button" class="quiet-button" id="ps5-close-over">Back to Playroom</button>
      </div>
    </div>
  `;

  const controlsBar = document.createElement('div');
  controlsBar.className = 'ps5-controls';
  controlsBar.innerHTML = `
    <div class="ps5-touch-pad">
      <button type="button" class="ps5-pad-btn" id="ps5-left" aria-label="Steer left">◀ Steer</button>
      <button type="button" class="ps5-pad-btn ps5-boost-btn" id="ps5-jump" aria-label="Parabolic Jump">⏫ Jump (Space)</button>
      <button type="button" class="ps5-pad-btn ps5-boost-btn" id="ps5-boost" aria-label="Nitro boost">⚡ Boost (W / ↑)</button>
      <button type="button" class="ps5-pad-btn" id="ps5-right" aria-label="Steer right">Steer ▶</button>
    </div>
    <p class="ps5-hint">A / D or ← / → to steer · Space to Jump (parabola!) · W / ↑ for Nitro Boost · Switch to Teacher Mode anytime!</p>
  `;

  stage.append(overlay, teacherPane);
  container.append(hud, stage, controlsBar);

  const scoreEl = hud.querySelector('#ps5-score')!;
  const bestEl = hud.querySelector('#ps5-best')!;
  const speedEl = hud.querySelector('#ps5-speed')!;
  const eqEl = hud.querySelector('#ps5-eq')!;
  const heartsEl = hud.querySelector('#ps5-hearts')!;
  const zoneEl = hud.querySelector('#ps5-zone')!;
  const playModeBtn = hud.querySelector('#ps5-mode-play') as HTMLButtonElement;
  const teacherModeBtn = hud.querySelector('#ps5-mode-teacher') as HTMLButtonElement;
  const backPlayBtn = teacherPane.querySelector('#ps5-back-play') as HTMLButtonElement;
  const bridgeView = teacherPane.querySelector<HTMLElement>('.ps5-bridge-view')!;
  const muteBtn = hud.querySelector('#ps5-mute') as HTMLButtonElement;
  const pauseBtn = hud.querySelector('#ps5-pause') as HTMLButtonElement;
  const exitBtn = hud.querySelector('#ps5-exit') as HTMLButtonElement;
  const resumeBtn = overlay.querySelector('#ps5-resume') as HTMLButtonElement;
  const restartBtn = overlay.querySelector('#ps5-restart') as HTMLButtonElement;
  const closeOverBtn = overlay.querySelector('#ps5-close-over') as HTMLButtonElement;
  const overTitle = overlay.querySelector('#ps5-over-title')!;
  const overStats = overlay.querySelector('#ps5-over-stats')!;
  const overKicker = overlay.querySelector('#ps5-over-kicker')!;

  // Optional crisp Web Audio synth feedback (shared audio context)
  let muted = false;
  const beep = (freq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.065) => {
    if (muted) return;
    sharedBeep(freq, dur, type, vol);
  };

  // Three.js Scene Setup
  const width = Math.max(360, stage.clientWidth || 720);
  const height = Math.max(220, stage.clientHeight || 405);
  let renderer:T.WebGLRenderer;
  try {
    renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  } catch {
    // When 3D cannot start, both launch paths can still use the real bridge trace.
    playModeBtn.disabled=true;backPlayBtn.hidden=true;pauseBtn.hidden=true;muteBtn.hidden=true;
    playModeBtn.setAttribute('aria-selected','false');playModeBtn.setAttribute('aria-pressed','false');
    teacherModeBtn.setAttribute('aria-selected','true');teacherModeBtn.setAttribute('aria-pressed','true');
    controlsBar.hidden=true;teacherPane.hidden=false;stage.classList.add('ps5-measuring');
    bridgeView.innerHTML=routeGraphSVG({label:'The DDE 6 bridge and the current position of the car'});
    const graph=bridgeView.querySelector('svg')!;
    const marker=document.createElementNS('http://www.w3.org/2000/svg','circle');
    marker.setAttribute('r','9');marker.setAttribute('fill','#87f0e8');marker.setAttribute('stroke','#1a2130');marker.setAttribute('stroke-width','3');graph.append(marker);
    teacherPane.querySelector('.ps5-road-graph')?.remove();
    const drive=bindBridgeDrive(teacherPane,options.completeAcademic,(x,y)=>{
      marker.setAttribute('cx',String(54+x/24*844));
      marker.setAttribute('cy',String(314-y/5*288));
    });
    let frame=0, last=performance.now(), disposed=false;
    const tick=(now:number)=>{
      if (disposed) return;
      drive.tick(clampFrameDelta((now-last)/1000,{max:.1}));
      last=now;
      frame=requestAnimationFrame(tick);
    };
    const onVisibility=()=>{if (document.hidden) drive.pause(); last=performance.now();};
    window.addEventListener('blur',drive.pause);
    document.addEventListener('visibilitychange',onVisibility);
    frame=requestAnimationFrame(tick);exitBtn.onclick=()=>onClose?.();
    teacherPane.querySelector<HTMLButtonElement>('#ps5-trace')?.focus({preventScroll:true});
    return {dispose(){
      if (disposed) return;
      disposed=true;
      drive.dispose();
      exitBtn.onclick=null;
      cancelAnimationFrame(frame);
      window.removeEventListener('blur',drive.pause);
      document.removeEventListener('visibilitychange',onVisibility);
    }};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  renderer.outputColorSpace = T.SRGBColorSpace;
  stage.prepend(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color('#190d2d');
  scene.fog = new T.FogExp2('#24123d', 0.011);

  const camera = new T.PerspectiveCamera(62, width / height, 0.1, 260);
  camera.position.set(0, 3.3, 6.8);
  camera.lookAt(0, 1.1, -18);

  const hemi = new T.HemisphereLight('#ffb885', '#2a1647', 1.35);
  scene.add(hemi);
  const sunLight = new T.DirectionalLight('#ffd08a', 1.5);
  sunLight.position.set(8, 18, -30);
  scene.add(sunLight);

  // Horizon Sunset Disc & Glow
  const sunDisc = new T.Mesh(
    new T.CircleGeometry(18, 32),
    new T.MeshBasicMaterial({ color: '#ffbd5c', fog: false }),
  );
  sunDisc.position.set(0, 16, -185);
  scene.add(sunDisc);
  const sunRing = new T.Mesh(
    new T.RingGeometry(19, 25, 32),
    new T.MeshBasicMaterial({ color: '#ff5ea8', transparent: true, opacity: 0.45, fog: false, side: T.DoubleSide }),
  );
  sunRing.position.set(0, 16, -186);
  scene.add(sunRing);

  // Scrolling Highway Tiles
  const SEG_LEN = raceRoad.tileLength;
  const SEG_COUNT = 8;
  const roadMat = new T.MeshStandardMaterial({ color: '#1b1a2f', roughness: 0.85 });
  const curbMat = new T.MeshBasicMaterial({ color: '#ff5eb3' });
  const dashMat = new T.MeshBasicMaterial({ color: '#ffd96e' });
  const towerMat = new T.MeshStandardMaterial({ color: '#241740', roughness: 0.9 });
  const towerGlowMat = new T.MeshBasicMaterial({ color: '#58e8ff' });
  const trunkMat = new T.MeshStandardMaterial({ color: '#1e132c', roughness: 0.9 });
  const leafMat = new T.MeshStandardMaterial({ color: '#132a36', roughness: 0.85 });
  const paperMats = ['#ff4fa0', '#39dfd1', '#ffa42e', '#b66cff'].map(
    c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }),
  );

  const segments: T.Group[] = [];
  for (let s = 0; s < SEG_COUNT; s++) {
    const seg = new T.Group();
    seg.position.z = -s * SEG_LEN;
    scene.add(seg);
    segments.push(seg);

    const asphalt = new T.Mesh(new T.BoxGeometry(raceRoad.width, 0.2, SEG_LEN), roadMat);
    asphalt.position.set(0, -0.1, 0);
    seg.add(asphalt);

    const groundL = new T.Mesh(new T.BoxGeometry(36, 0.16, SEG_LEN), new T.MeshStandardMaterial({ color: '#120b21', roughness: 1 }));
    groundL.position.set(-23.3, -0.18, 0);
    seg.add(groundL);
    const groundR = groundL.clone();
    groundR.position.x = 23.3;
    seg.add(groundR);

    for (const side of [-1, 1]) {
      const rail = new T.Mesh(new T.BoxGeometry(0.26, 0.22, SEG_LEN), curbMat);
      rail.position.set(side * 5.2, 0.08, 0);
      seg.add(rail);

      // Palms & Skyline Towers flanking highway
      for (const pz of [-6, 6]) {
        const palm = new T.Group();
        palm.position.set(side * 6.8, 0, pz);
        const trunk = new T.Mesh(new T.CylinderGeometry(0.14, 0.22, 4.6, 6), trunkMat);
        trunk.position.y = 2.3;
        trunk.rotation.z = -side * 0.1;
        palm.add(trunk);
        for (let f = 0; f < 5; f++) {
          const ang = (f / 5) * Math.PI * 2;
          const frond = new T.Mesh(new T.BoxGeometry(1.7, 0.08, 0.42), leafMat);
          frond.position.set(-side * 0.25 + Math.cos(ang) * 0.75, 4.55, Math.sin(ang) * 0.75);
          frond.rotation.y = -ang;
          palm.add(frond);
        }
        seg.add(palm);
      }

      const bH = 6 + ((s * 3 + (side > 0 ? 5 : 2)) % 7) * 2.1;
      const bldg = new T.Mesh(new T.BoxGeometry(4.2, bH, 5.5), towerMat);
      bldg.position.set(side * 12.5, bH / 2 - 0.1, 0);
      seg.add(bldg);
      const trim = new T.Mesh(new T.BoxGeometry(4.3, 0.22, 5.6), side > 0 ? curbMat : towerGlowMat);
      trim.position.set(side * 12.5, bH - 0.4, 0);
      seg.add(trim);
    }

    // Lane dashes
    for (const lx of [-1.45, 1.45]) {
      for (const dz of [-8, 0, 8]) {
        const dash = new T.Mesh(new T.BoxGeometry(0.16, 0.03, 3.6), dashMat);
        dash.position.set(lx, 0.015, dz);
        seg.add(dash);
      }
    }

    // Overhead Fiesta Papel Picado Arch every 2nd segment
    if (s % 2 === 0) {
      for (const side of [-1, 1]) {
        const post = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 5.2, 6), towerMat);
        post.position.set(side * 5.4, 2.6, 0);
        seg.add(post);
      }
      const wire = new T.Mesh(new T.BoxGeometry(11.0, 0.05, 0.05), dashMat);
      wire.position.set(0, 5.1, 0);
      seg.add(wire);
      for (let i = 0; i < 8; i++) {
        const flag = new T.Mesh(new T.PlaneGeometry(0.95, 0.72), paperMats[(i + s) % paperMats.length]);
        flag.position.set(-4.0 + i * 1.14, 4.68, 0);
        seg.add(flag);
      }
    }
  }

  // Player 3D Sports Coupe
  const player = new T.Group();
  player.position.set(0, 0, 1.4);
  scene.add(player);

  const carBodyMat = new T.MeshStandardMaterial({ color: '#2b1b47', metalness: 0.4, roughness: 0.35 });
  const carNeonMat = new T.MeshBasicMaterial({ color: '#45ecff' });
  const tailMat = new T.MeshBasicMaterial({ color: '#ff2b6b' });
  const wheelMat = new T.MeshStandardMaterial({ color: '#14131c', roughness: 0.9 });
  const boostFlameMat = new T.MeshBasicMaterial({ color: '#ffaa38' });

  const chassis = new T.Mesh(new T.BoxGeometry(1.78, 0.56, 3.45), carBodyMat);
  chassis.position.y = 0.46;
  player.add(chassis);
  const cabin = new T.Mesh(new T.BoxGeometry(1.36, 0.44, 1.65), carNeonMat);
  cabin.position.set(0, 0.88, 0.15);
  player.add(cabin);
  const stripe = new T.Mesh(new T.BoxGeometry(0.24, 0.04, 3.46), curbMat);
  stripe.position.set(0, 0.76, 0);
  player.add(stripe);
  for (const sx of [-0.62, 0.62]) {
    const tail = new T.Mesh(new T.BoxGeometry(0.42, 0.16, 0.08), tailMat);
    tail.position.set(sx, 0.52, 1.74);
    player.add(tail);
  }
  for (const [wx, wz] of [[-0.92, -1.05], [0.92, -1.05], [-0.92, 1.05], [0.92, 1.05]]) {
    const w = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.24, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.32, wz);
    player.add(w);
  }
  const boostFlames: T.Mesh[] = [];
  for (const fx of [-0.36, 0.36]) {
    const fl = new T.Mesh(new T.ConeGeometry(0.14, 0.72, 8), boostFlameMat);
    fl.rotation.x = Math.PI / 2;
    fl.position.set(fx, 0.38, 2.08);
    fl.visible = false;
    player.add(fl);
    boostFlames.push(fl);
  }

  // Traffic & Marigold Coin Pools
  type TrafficCar = { group: T.Group; lane: number; z: number; active: boolean; speedOffset: number };
  type CoinItem = { mesh: T.Mesh; lane: number; z: number; active: boolean };
  const trafficPool: TrafficCar[] = [];
  const coinPool: CoinItem[] = [];
  const trafficColors = ['#d9468f', '#26b0a6', '#e88b2e'];
  const headMat = new T.MeshBasicMaterial({ color: '#fff3c4' });

  for (let i = 0; i < 8; i++) {
    const g = new T.Group();
    const body = new T.Mesh(new T.BoxGeometry(1.72, 0.62, 3.2), new T.MeshStandardMaterial({ color: trafficColors[i % trafficColors.length], roughness: 0.45 }));
    body.position.y = 0.48;
    g.add(body);
    const roof = new T.Mesh(new T.BoxGeometry(1.3, 0.42, 1.45), new T.MeshStandardMaterial({ color: '#1a1528', roughness: 0.3 }));
    roof.position.y = 0.92;
    g.add(roof);
    for (const sx of [-0.56, 0.56]) {
      const tLight = new T.Mesh(new T.BoxGeometry(0.36, 0.14, 0.08), tailMat);
      tLight.position.set(sx, 0.52, 1.62);
      g.add(tLight);
      const hLight = new T.Mesh(new T.BoxGeometry(0.32, 0.14, 0.08), headMat);
      hLight.position.set(sx, 0.52, -1.62);
      g.add(hLight);
    }
    g.visible = false;
    scene.add(g);
    trafficPool.push({ group: g, lane: 1, z: -80, active: false, speedOffset: 0 });
  }

  const coinGeo = new T.OctahedronGeometry(0.52, 0);
  const coinMat = new T.MeshBasicMaterial({ color: '#ffcf48' });
  for (let i = 0; i < 12; i++) {
    const m = new T.Mesh(coinGeo, coinMat);
    m.visible = false;
    scene.add(m);
    coinPool.push({ mesh: m, lane: 1, z: -50, active: false });
  }

  // Game State
  let laneIndex = 1;
  let playerX = LANES[1];
  let score = 0;
  let hearts = 3;
  let boostEnergy = 0;
  let invuln = 0;
  let paused = false;
  let teacherMode = false;
  let gameOver = false;
  let boosting = false;
  const heldKeys = createHeldInputs();
  let jumpT = 0;
  let spawnTimer = 0.6;
  let coinTimer = 0.35;
  let disposed = false;
  let padSteer = 0;
  let padThrottle = 0;
  let padGas = false;
  let padBrake = false;
  let padHandbrake = false;
  let padPauseHeld = false;
  let padBus: BroadcastChannel | null = null;
  let rafId = 0;
  let contextLost = false;
  let lastNow = performance.now();
  let swipeStartX: number | null = null;
  const releaseHeld = () => {
    boosting=false;heldKeys.releaseAll();swipeStartX=null;
    padSteer=padThrottle=0;padGas=padBrake=padHandbrake=false;
  };
  const publishPadState = (mode:'walk'|'rally', isPaused=paused):void => {
    try { padBus?.postMessage({kind:'mode',mode});padBus?.postMessage({kind:'pause-state',paused:isPaused}); } catch {}
  };
  if (typeof BroadcastChannel !== 'undefined') {
    try { padBus = new BroadcastChannel('dotd-pad-runtime'); } catch { padBus = null; }
  }

  const bridgeScene = new T.Scene();
  bridgeScene.background = new T.Color('#19132d');
  bridgeScene.add(new T.HemisphereLight('#fff2d5', '#43346b', 2.4));
  const bridgeCamera = new T.OrthographicCamera(-15, 15, 5.6, -5.6, .1, 80);
  bridgeCamera.position.set(12, 10, 25);
  bridgeCamera.lookAt(12, 1.5, 0);
  const bridgeCar = player.clone(true);
  bridgeCar.rotation.y = -Math.PI / 2;
  bridgeScene.add(bridgeCar);
  for (const piece of routeFunctions) {
    const from = piece.through[0][0];
    const to = piece.through[1][0];
    const positions = [], indices = [];
    for (let i = 0; i <= 24; i++) {
      const { x, height } = measureBridge(from + (to-from)*i/24);
      positions.push(x, height, -2.2, x, height, 2.2);
      if (i > 0) {
        const j = i * 2;
        indices.push(j-2, j-1, j, j, j-1, j+1);
      }
    }
    const mesh = new T.BufferGeometry();
    mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    bridgeScene.add(new T.Mesh(mesh, new T.MeshStandardMaterial({
      color: piece.kind === 'line' ? '#e29b52' : '#da72a9', side: T.DoubleSide,
    })));
  }

  let bridgeDirty = true;
  const drive=bindBridgeDrive(teacherPane,options.completeAcademic,(x,height)=>{
    bridgeCar.position.set(x,height,0);
    bridgeDirty=true;
  });

  const setMode = (teacher: boolean) => {
    if (disposed||teacherMode===teacher||(!teacher&&options.completeAcademic)) return;
    teacherMode = teacher;
    teacherPane.hidden = !teacher;
    controlsBar.hidden = teacher;
    overlay.inert = teacher;
    pauseBtn.disabled = teacher||gameOver;
    releaseHeld();
    padPauseHeld = false;
    if (teacher) {
      stage.classList.add('ps5-measuring');
      bridgeView.append(renderer.domElement);
      teacherPane.scrollTop = 0;
    } else {
      drive.pause();
      stage.classList.remove('ps5-measuring');
      stage.prepend(renderer.domElement);
    }
    onResize();
    playModeBtn.setAttribute('aria-pressed', String(!teacher));
    playModeBtn.setAttribute('aria-selected', String(!teacher));
    teacherModeBtn.setAttribute('aria-pressed', String(teacher));
    teacherModeBtn.setAttribute('aria-selected', String(teacher));
    if (!teacher) lastNow = performance.now();
    publishPadState(teacher ? 'walk' : 'rally', paused);
  };
  playModeBtn.onclick = () => setMode(false);
  teacherModeBtn.onclick = () => setMode(true);
  backPlayBtn.onclick = () => setMode(false);

  let savedBest=bestScore;
  const saveBest = (val: number) => {
    bestScore=Math.max(bestScore,Math.floor(val));
    if (bestScore<=savedBest) return;
    bestEl.textContent=String(bestScore);
    try { localStorage.setItem(BEST_KEY,String(bestScore)); savedBest=bestScore; } catch {}
  };

  const updateHud = (speedKmh: number) => {
    const shownScore = Math.floor(score);
    scoreEl.textContent = String(shownScore);
    if (shownScore > bestScore) {
      bestScore = shownScore;
      bestEl.textContent = String(bestScore);
    }
    speedEl.textContent = String(Math.round(speedKmh));
    heartsEl.textContent = hearts > 0 ? '❤️'.repeat(hearts) : '💥';
    zoneEl.textContent = shownScore < 800 ? 'Sunset Blvd' : shownScore < 2000 ? 'Marigold Bridge' : 'Spirit Highway';
    eqEl.textContent = jumpT > 0 ? `${player.position.y.toFixed(2)} m at ${jumpT.toFixed(2)} s` : 'y = 0 m';
  };

  const triggerJump = () => {
    if (disposed || contextLost || paused || gameOver || teacherMode || document.hidden || jumpT > 0) return;
    jumpT = 0.0001;
    beep(540, 0.14, 'sine', 0.07);
  };

  const resetGame = () => {
    if (disposed||contextLost||teacherMode) return;
    saveBest(score);
    lastNow=performance.now();
    laneIndex = 1;
    playerX = LANES[1];
    score = 0;
    hearts = 3;
    boostEnergy = 0;
    invuln = 0;
    paused = false;
    gameOver = false;
    releaseHeld();
    jumpT = 0;
    player.visible = true;
    player.position.set(playerX, 0, 1.4);
    player.rotation.set(0, 0, 0);
    camera.position.set(0,3.3,6.8);
    camera.fov = 62;
    camera.updateProjectionMatrix();
    segments.forEach((segment,i)=>{segment.position.z=-i*SEG_LEN;});
    boostFlames.forEach(flame=>{flame.visible=false;});
    overlay.hidden = true;
    pauseBtn.disabled=false;
    pauseBtn.textContent = '⏸';
    pauseBtn.title='Pause game';
    trafficPool.forEach(c => { c.active = false; c.group.visible = false; });
    coinPool.forEach(c => { c.active = false; c.mesh.visible = false; });
    spawnTimer = 0.5;
    coinTimer = 0.2;
    updateHud(110);
    stage.focus({preventScroll:true});
    publishPadState('rally', false);
    beep(440, 0.12);
  };

  const endGame = () => {
    gameOver = true;
    releaseHeld();
    pauseBtn.disabled=true;
    resumeBtn.hidden=true;
    restartBtn.textContent='Play Again';
    const finalScore = Math.floor(score);
    const isRecord = finalScore >= bestScore && finalScore > 0;
    saveBest(finalScore);
    overKicker.textContent = isRecord ? 'NEW RECORD · PS5 DDE 6' : 'PS5 · SUNSET DRIVE';
    overTitle.textContent = 'Run Finished!';
    overStats.textContent = `Score: ${finalScore} · Best: ${bestScore}`;
    overlay.hidden = false;
    restartBtn.focus({preventScroll:true});
    beep(180, 0.3, 'sawtooth', 0.065);
  };

  const steer = (dir: -1 | 1) => {
    if (disposed || contextLost || paused || gameOver || teacherMode || document.hidden) return;
    const next = Math.max(0, Math.min(2, laneIndex + dir));
    if (next !== laneIndex) {
      laneIndex = next;
      beep(320 + laneIndex * 60, 0.06, 'sine', 0.04);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (disposed||contextLost||document.hidden||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented) return;
    if (teacherMode) {
      if (!options.completeAcademic&&e.key==='Escape'&&!e.repeat) { e.preventDefault(); e.stopPropagation(); setMode(false); }
      return;
    }
    if (isTextEntryTarget(e.target)||(e.key===' '&&!overlay.hidden&&isActivatableTarget(e.target))) return;
    const control=controlForKey(e.key);
    if (!control&&e.key!==' '&&e.key.toLowerCase()!=='p') return;
    e.preventDefault(); e.stopPropagation();
    if (e.repeat) return;
    resumeSharedAudio();
    if (control==='left'||control==='right') steer(control==='left'?-1:1);
    else if (control==='gas'||control==='brake') {
      if (!paused&&!gameOver) heldKeys.set(keySourceId(e.code||e.key),control,true);
    } else if (e.key.toLowerCase()==='p') togglePause();
    else if (gameOver) resetGame();
    else if (paused) togglePause();
    else triggerJump();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    heldKeys.set(keySourceId(e.code||e.key),null,false);
  };
  const togglePause = () => {
    if (disposed||gameOver||teacherMode) return;
    paused = !paused;
    releaseHeld();
    pauseBtn.textContent = paused ? '▶' : '⏸';
    pauseBtn.title=paused?'Resume game':'Pause game';
    if (paused) {
      saveBest(score);
      overKicker.textContent = 'PAUSED';
      overTitle.textContent = 'DDE 6 · Sunset Drive';
      overStats.textContent = `Current score: ${Math.floor(score)}`;
      restartBtn.textContent='Restart race';
      resumeBtn.hidden=false;
      overlay.hidden = false;
      if (!document.hidden) resumeBtn.focus({preventScroll:true});
    } else {
      overlay.hidden = true;
      stage.focus({preventScroll:true});
      lastNow = performance.now();
    }
    publishPadState(teacherMode ? 'walk' : 'rally', paused);
  };

  if (padBus) {
    padBus.onmessage = (event: MessageEvent): void => {
      const data = event.data as { kind?: string; mode?: string; input?: PhonePadSample } | null;
      if (!data || teacherMode || disposed) return;
      if (contextLost || document.hidden) return;
      if (data.kind !== 'input' || data.mode !== 'rally' || !data.input) {
        if (data.kind === 'mode' && data.mode === 'walk') {
          padSteer = padThrottle = 0;
          padGas = padBrake = padHandbrake = padPauseHeld = false;
        }
        return;
      }
      const sample = data.input;
      const numeric = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
      padSteer = numeric(sample.steer);
      padThrottle = numeric(sample.throttle);
      const held = typeof sample.buttons === 'object' && sample.buttons !== null ? sample.buttons as Record<string, unknown> : {};
      padGas = held.gas === true;
      padBrake = held.brake === true;
      padHandbrake = held.handbrake === true;
      const pauseNow = held.pause === true;
      if (pauseNow && !padPauseHeld) togglePause();
      padPauseHeld = pauseNow;
    };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  (controlsBar.querySelector('#ps5-left') as HTMLButtonElement).onclick = () => steer(-1);
  (controlsBar.querySelector('#ps5-right') as HTMLButtonElement).onclick = () => steer(1);
  (controlsBar.querySelector('#ps5-jump') as HTMLButtonElement).onclick = () => triggerJump();
  const boostBtn = controlsBar.querySelector('#ps5-boost') as HTMLButtonElement;
  boostBtn.onpointerdown = () => {
    if (!disposed&&!contextLost&&!paused&&!teacherMode&&!gameOver&&!document.hidden) boosting=true;
  };
  boostBtn.onpointerup = boostBtn.onpointerleave = boostBtn.onpointercancel = boostBtn.onlostpointercapture = () => { boosting=false; };
  stage.onpointerdown = e => {
    resumeSharedAudio();
    if (disposed||contextLost||paused||teacherMode||gameOver||document.hidden) return;
    swipeStartX = e.clientX;
  };
  stage.onpointerup = e => {
    if (swipeStartX === null) return;
    const delta = e.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(delta) >= 28) steer(delta > 0 ? 1 : -1);
  };
  stage.onpointercancel = stage.onpointerleave = () => { swipeStartX=null; };
  muteBtn.onclick = () => {
    muted = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.textContent = muted ? '🔇' : '🔊';
  };
  pauseBtn.onclick = resumeBtn.onclick = () => { if (!contextLost) togglePause(); };
  restartBtn.onclick = resetGame;
  const closeHandler = () => { saveBest(score); onClose?.(); };
  exitBtn.onclick = closeHandler;
  closeOverBtn.onclick = closeHandler;

  const onResize = () => {
    if (disposed) return;
    if (teacherMode) {
      renderer.setSize(bridgeView.clientWidth || 480, bridgeView.clientHeight || 180);
      bridgeDirty = true;
      return;
    }
    const w = Math.max(320, stage.clientWidth || 720);
    const h = Math.max(200, stage.clientHeight || 405);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const onBlur = () => { releaseHeld(); drive.pause(); };
  const onVisibility = () => {
    lastNow=performance.now();
    if (!document.hidden) return;
    onBlur();
    if (!paused&&!gameOver&&!teacherMode) togglePause();
  };
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisibility);
  const detachRecovery = attachContextRecovery(renderer.domElement, {
    onLost() {
      contextLost=true;
      cancelAnimationFrame(rafId);
      onBlur();
      if (!paused&&!gameOver&&!teacherMode) togglePause();
    },
    onRestored() {
      if (disposed) return;
      contextLost=false;
      bridgeDirty=true;
      lastNow=performance.now();
      cancelAnimationFrame(rafId); rafId = requestAnimationFrame(tick);
    },
  });

  const spawnTraffic = () => {
    const slot = trafficPool.find(c => !c.active);
    if (!slot) return;
    const lane = Math.floor(Math.random() * 3);
    // Avoid blocking all 3 lanes at the same depth or overlapping a car ahead in the same lane
    const sameRow = trafficPool.filter(c => c.active && c.z < -122);
    const sameLaneConflict = trafficPool.some(c => c.active && c.lane === lane && c.z < -112);
    if (sameRow.some(c => c.lane === lane) || sameRow.length >= 2 || sameLaneConflict) return;
    slot.active = true;
    slot.lane = lane;
    slot.z = -155;
    slot.speedOffset = 3.5 + Math.random() * 2.5;
    slot.group.position.set(LANES[lane], 0, slot.z);
    slot.group.visible = true;
  };

  const spawnCoin = () => {
    const slot = coinPool.find(c => !c.active);
    if (!slot) return;
    const lane = Math.floor(Math.random() * 3);
    if (trafficPool.some(c => c.active && c.lane === lane && Math.abs(c.z - (-150)) < 10)) return;
    slot.active = true;
    slot.lane = lane;
    slot.z = -150;
    slot.mesh.position.set(LANES[lane], 0.85, slot.z);
    slot.mesh.visible = true;
  };

  const tick = (now: number) => {
    if (disposed || contextLost) return;
    rafId = requestAnimationFrame(tick);
    const renderDelta=(now-lastNow)/1000;
    const dt = clampFrameDelta(renderDelta);
    lastNow = now;

    if (teacherMode) {
      drive.tick(clampFrameDelta(renderDelta,{max:.1}));
      if (bridgeDirty) {
        renderer.render(bridgeScene, bridgeCamera);
        bridgeDirty = false;
      }
      return;
    }
    if (!paused && !gameOver && !document.hidden) {
      const difficulty = Math.min(22, score * 0.0055);
      const isHandbraking = padHandbrake;
      const isBraking = heldKeys.active('brake') || padBrake || isHandbraking || padThrottle < -.15;
      const isBoosting = boosting || heldKeys.active('gas') || padGas || padThrottle > .15 || boostEnergy > 0;
      if (boostEnergy > 0) boostEnergy = Math.max(0, boostEnergy - dt);
      const baseSpeed = 30 + difficulty + (isHandbraking ? -20 : isBraking ? -10 : isBoosting ? 18 : 0);

      score += dt * baseSpeed * 0.9;

      // Parabolic jump physics y(u) = 4 * H * u * (1 - u)
      if (jumpT > 0) {
        jumpT += dt;
        if (jumpT >= raceJump.duration) {
          jumpT = 0;
          player.position.y = 0;
        } else {
          player.position.y = raceJumpHeight(jumpT);
        }
      } else {
        player.position.y = 0;
      }

      // The phone wheel is analog: small turns move a little; full lock crosses
      // the road in about a second and a half. Keyboard arrows keep their lane steps.
      const targetX = LANES[laneIndex];
      if (Math.abs(padSteer) > 0.025) {
        playerX = T.MathUtils.clamp(playerX + padSteer * dt * 6, LANES[0] - 1.1, LANES[2] + 1.1);
        laneIndex = LANES.reduce((nearest, lane, index) => Math.abs(lane - playerX) < Math.abs(LANES[nearest] - playerX) ? index : nearest, 0);
      } else {
        playerX += (targetX - playerX) * (1 - Math.exp(-dt * 16));
      }
      const steeringVisual = Math.abs(padSteer) > 0.025 ? padSteer : T.MathUtils.clamp((targetX - playerX) / (LANES[1] - LANES[0]), -1, 1);
      player.position.x = playerX;
      player.rotation.z = -steeringVisual * 0.18;
      player.rotation.y = -steeringVisual * 0.08;
      player.rotation.x = jumpT > 0 ? Math.cos((jumpT / raceJump.duration) * Math.PI) * 0.22 : 0;
      camera.position.x = playerX * 0.35;
      camera.position.y = 3.3 + player.position.y * 0.45;
      const nextFov = T.MathUtils.lerp(camera.fov, isBoosting ? 71 : 62, 1 - Math.exp(-dt * 6));
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      boostFlames.forEach((f, idx) => {
        f.visible = isBoosting;
        if (isBoosting) f.scale.setScalar(0.85 + Math.sin(now * 0.03 + idx) * 0.25);
      });

      // Scroll road segments
      for (const seg of segments) {
        seg.position.z += baseSpeed * dt;
        if (seg.position.z > SEG_LEN) {
          seg.position.z -= SEG_LEN * SEG_COUNT;
        }
      }

      // Spawn obstacles & coins
      spawnTimer -= dt * (1 + difficulty * 0.03);
      if (spawnTimer <= 0) {
        spawnTraffic();
        spawnTimer = 0.55 + Math.random() * 0.55;
      }
      coinTimer -= dt;
      if (coinTimer <= 0) {
        spawnCoin();
        coinTimer = 0.5 + Math.random() * 0.65;
      }

      if (invuln > 0) {
        invuln = Math.max(0, invuln - dt);
        player.visible = Math.floor(invuln * 16) % 2 === 0;
      } else {
        player.visible = true;
      }

      // Advance traffic & check collisions
      for (const c of trafficPool) {
        if (!c.active) continue;
        c.z += (baseSpeed - c.speedOffset) * dt;
        c.group.position.z = c.z;
        if (c.z > 14) {
          c.active = false;
          c.group.visible = false;
          continue;
        }
        if (invuln <= 0 && player.position.y < 1.15 && Math.abs(c.z - player.position.z) < 2.8 && Math.abs(LANES[c.lane] - playerX) < 1.35) {
          c.active = false;
          c.group.visible = false;
          hearts--;
          invuln = 1.4;
          beep(140, 0.22, 'sawtooth', 0.075);
          if (hearts <= 0) {
            endGame();
            break;
          }
        }
      }

      // Advance marigold coins & check pickup
      for (const coin of coinPool) {
        if (gameOver) break;
        if (!coin.active) continue;
        coin.z += baseSpeed * dt;
        coin.mesh.position.z = coin.z;
        coin.mesh.rotation.y += dt * 4.5;
        if (coin.z > 12) {
          coin.active = false;
          coin.mesh.visible = false;
          continue;
        }
        if (Math.abs(coin.z - player.position.z) < 2.1 && Math.abs(LANES[coin.lane] - playerX) < 1.45) {
          coin.active = false;
          coin.mesh.visible = false;
          score += 100;
          boostEnergy = Math.min(2.2, boostEnergy + 0.9);
          beep(780, 0.11, 'triangle', 0.065);
        }
      }

      updateHud(baseSpeed * 3.4);
    }

    renderer.render(scene, camera);
  };

  updateHud(110);
  if (options.completeAcademic) {
    playModeBtn.disabled=true;
    backPlayBtn.hidden=true;
  }
  if (options.startMath||options.completeAcademic) {
    setMode(true);
    teacherPane.querySelector<HTMLButtonElement>('#ps5-trace')?.focus({preventScroll:true});
  }
  publishPadState(teacherMode ? 'walk' : 'rally', paused);
  rafId = requestAnimationFrame(tick);

  return {
    dispose() {
      if (disposed) return;
      publishPadState('walk', false);
      disposed = true;
      drive.dispose();
      releaseHeld();
      exitBtn.onclick=closeOverBtn.onclick=null;
      try { padBus?.close(); } catch {}
      padBus = null;
      saveBest(score);
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      detachRecovery();
      // Deliberately not closing the shared audio context: it outlives this drive (city music,
      // rally and other modes keep their node graph on it). Closing here left them on a dead context.
      renderer.dispose();
      renderer.forceContextLoss?.();
      const geos = new Set<T.BufferGeometry>();
      const mats = new Set<T.Material>();
      const resources = new T.Group();
      resources.add(scene, bridgeScene);
      resources.traverse(obj => {
        if (obj instanceof T.Mesh) {
          geos.add(obj.geometry);
          if (Array.isArray(obj.material)) obj.material.forEach(m => mats.add(m));
          else mats.add(obj.material);
        }
      });
      geos.forEach(g => g.dispose());
      mats.forEach(m => m.dispose());
    },
  };
}
