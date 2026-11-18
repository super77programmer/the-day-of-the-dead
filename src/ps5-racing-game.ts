import * as T from 'three';

export interface Ps5RacingSession {
  dispose(): void;
}

const BEST_KEY = 'dotd-ps5-sunset-drive-best';
const LANES = [-2.9, 0, 2.9];

export function mountPs5RacingGame(container: HTMLElement, onClose?: () => void): Ps5RacingSession {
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

  const teacherPane = document.createElement('div');
  teacherPane.className = 'ps5-teacher-pane';
  teacherPane.hidden = true;
  teacherPane.innerHTML = `
    <p class="ps5-kicker">TEACHER MODE · DDE 6 &amp; SIX-FUNCTION PARABOLA BRIDGE</p>
    <h3>Equations, Domains &amp; Game Math Breakdown</h3>
    <p>Every jump and bridge span in our game is driven directly by algebraic functions—never guessed keyframes. In <b>Play Mode</b>, pressing <b>Space / Jump</b> launches the car along a true parabola <code>y(t) = -11.2t² + 11.2t</code> (vertex height <code>2.8 m</code> at <code>t = 0.5 s</code>), while the Procession Bridge joins six continuous piecewise functions from <code>(0, 0)</code> to <code>(24, 2)</code>.</p>
    <div class="ps5-teacher-grid">
      <article class="ps5-teacher-card"><b>1. Linear Ascent · [0, 6]</b><code>f₁(x) = 0.25x</code><span>Starts at (0, 0), climbs smoothly with slope 0.25 to (6, 1.5).</span></article>
      <article class="ps5-teacher-card"><b>2. Constant Step · [6, 10]</b><code>f₂(x) = 1.5</code><span>Horizontal rest landing across 4 m; slope = 0.</span></article>
      <article class="ps5-teacher-card"><b>3. Parabolic Arch · [10, 14]</b><code>f₃(x) = -0.35(x - 12)² + 5.1</code><span>Downward parabola, vertex (12, 5.1), crossing (10, 3.7) &amp; (14, 3.7).</span></article>
      <article class="ps5-teacher-card"><b>4. Linear Descent · [14, 16]</b><code>f₄(x) = -0.85(x - 14) + 3.7</code><span>Connects (14, 3.7) straight down to (16, 2.0).</span></article>
      <article class="ps5-teacher-card"><b>5. Hanging Chain · [16, 22]</b><code>f₅(x) = 0.08(x - 19)² + 1.28</code><span>Upward parabola with minimum vertex at (19, 1.28), joining at (16, 2) &amp; (22, 2).</span></article>
      <article class="ps5-teacher-card"><b>6. Final Landing · [22, 24]</b><code>f₆(x) = 2</code><span>Arrives level at the World of the Dead gate (24, 2).</span></article>
    </div>
    <div class="ps5-teacher-card">
      <b>Live Function Evaluator (x ∈ [0, 24])</b>
      <label style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px">
        <span>x = <strong id="ps5-t-x">12.0</strong> m</span>
        <input type="range" id="ps5-t-slider" min="0" max="24" step="0.2" value="12" style="flex:1;min-width:160px;accent-color:#e86f15">
        <code id="ps5-t-out">f₃(12.0) = 5.10 m</code>
      </label>
    </div>
    <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">
      <button type="button" class="primary-button" id="ps5-back-play">Return to Play Mode</button>
      <a class="quiet-button" href="/game.html" target="_blank" rel="noreferrer" style="text-decoration:none;display:inline-flex;align-items:center">Open 2D Math Bridge Course ↗</a>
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
  const tSlider = teacherPane.querySelector('#ps5-t-slider') as HTMLInputElement;
  const tX = teacherPane.querySelector('#ps5-t-x')!;
  const tOut = teacherPane.querySelector('#ps5-t-out')!;
  const muteBtn = hud.querySelector('#ps5-mute') as HTMLButtonElement;
  const pauseBtn = hud.querySelector('#ps5-pause') as HTMLButtonElement;
  const exitBtn = hud.querySelector('#ps5-exit') as HTMLButtonElement;
  const restartBtn = overlay.querySelector('#ps5-restart') as HTMLButtonElement;
  const closeOverBtn = overlay.querySelector('#ps5-close-over') as HTMLButtonElement;
  const overTitle = overlay.querySelector('#ps5-over-title')!;
  const overStats = overlay.querySelector('#ps5-over-stats')!;
  const overKicker = overlay.querySelector('#ps5-over-kicker')!;

  // Optional crisp Web Audio synth feedback
  let muted = false;
  let audioCtx: AudioContext | null = null;
  const beep = (freq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.08) => {
    if (muted) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') void audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  };

  // Three.js Scene Setup
  const width = Math.max(360, stage.clientWidth || 720);
  const height = Math.max(220, stage.clientHeight || 405);
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
  const SEG_LEN = 24;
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

    const asphalt = new T.Mesh(new T.BoxGeometry(10.6, 0.2, SEG_LEN), roadMat);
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
  let braking = false;
  let jumpT = 0;
  const JUMP_DUR = 0.86;
  const JUMP_HEIGHT = 2.8;
  let spawnTimer = 0.6;
  let coinTimer = 0.35;
  let disposed = false;
  let rafId = 0;
  let lastNow = performance.now();

  const evalBridge = (x: number): [string, number] => {
    if (x <= 6) return [`f₁(${x.toFixed(1)}) = ${(0.25 * x).toFixed(2)} m`, 0.25 * x];
    if (x <= 10) return [`f₂(${x.toFixed(1)}) = 1.50 m`, 1.5];
    if (x <= 14) return [`f₃(${x.toFixed(1)}) = ${(-0.35 * (x - 12) ** 2 + 5.1).toFixed(2)} m`, -0.35 * (x - 12) ** 2 + 5.1];
    if (x <= 16) return [`f₄(${x.toFixed(1)}) = ${(-0.85 * (x - 14) + 3.7).toFixed(2)} m`, -0.85 * (x - 14) + 3.7];
    if (x <= 22) return [`f₅(${x.toFixed(1)}) = ${(0.08 * (x - 19) ** 2 + 1.28).toFixed(2)} m`, 0.08 * (x - 19) ** 2 + 1.28];
    return [`f₆(${x.toFixed(1)}) = 2.00 m`, 2.0];
  };
  const updateTeacherCalc = () => {
    const x = Number(tSlider.value) || 0;
    tX.textContent = x.toFixed(1);
    tOut.textContent = evalBridge(x)[0];
  };
  tSlider.oninput = updateTeacherCalc;
  updateTeacherCalc();

  const setMode = (teacher: boolean) => {
    teacherMode = teacher;
    teacherPane.hidden = !teacher;
    playModeBtn.setAttribute('aria-pressed', String(!teacher));
    playModeBtn.setAttribute('aria-selected', String(!teacher));
    teacherModeBtn.setAttribute('aria-pressed', String(teacher));
    teacherModeBtn.setAttribute('aria-selected', String(teacher));
    if (!teacher) lastNow = performance.now();
  };
  playModeBtn.onclick = () => setMode(false);
  teacherModeBtn.onclick = () => setMode(true);
  backPlayBtn.onclick = () => setMode(false);

  const saveBest = (val: number) => {
    const clean = Math.floor(val);
    if (clean > bestScore) {
      bestScore = clean;
      bestEl.textContent = String(bestScore);
      try { localStorage.setItem(BEST_KEY, String(bestScore)); } catch {}
    }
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
    eqEl.textContent = jumpT > 0 ? `y=${player.position.y.toFixed(1)}m (-11.2t²+11.2t)` : 'y = 0 m';
  };

  const triggerJump = () => {
    if (paused || gameOver || teacherMode || jumpT > 0) return;
    jumpT = 0.0001;
    beep(540, 0.14, 'sine', 0.07);
  };

  const resetGame = () => {
    laneIndex = 1;
    playerX = LANES[1];
    score = 0;
    hearts = 3;
    boostEnergy = 0;
    invuln = 0;
    paused = false;
    gameOver = false;
    boosting = false;
    braking = false;
    jumpT = 0;
    player.visible = true;
    player.position.set(playerX, 0, 1.4);
    player.rotation.set(0, 0, 0);
    camera.fov = 62;
    camera.updateProjectionMatrix();
    overlay.hidden = true;
    pauseBtn.textContent = '⏸';
    trafficPool.forEach(c => { c.active = false; c.group.visible = false; });
    coinPool.forEach(c => { c.active = false; c.mesh.visible = false; });
    spawnTimer = 0.5;
    coinTimer = 0.2;
    updateHud(110);
    beep(440, 0.12);
  };

  const endGame = () => {
    gameOver = true;
    const finalScore = Math.floor(score);
    const isRecord = finalScore >= bestScore && finalScore > 0;
    saveBest(finalScore);
    overKicker.textContent = isRecord ? 'NEW RECORD · PS5 DDE 6' : 'PS5 · SUNSET DRIVE';
    overTitle.textContent = 'Run Finished!';
    overStats.textContent = `Score: ${finalScore} · Best: ${bestScore}`;
    overlay.hidden = false;
    beep(180, 0.3, 'sawtooth', 0.1);
  };

  const steer = (dir: -1 | 1) => {
    if (paused || gameOver || teacherMode) return;
    const next = Math.max(0, Math.min(2, laneIndex + dir));
    if (next !== laneIndex) {
      laneIndex = next;
      beep(320 + laneIndex * 60, 0.06, 'sine', 0.04);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (teacherMode) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMode(false); }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); e.stopPropagation(); steer(-1); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); e.stopPropagation(); steer(1); }
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); e.stopPropagation(); boosting = true; }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); e.stopPropagation(); braking = true; }
    else if (e.key === 'p' || e.key === 'P') { e.preventDefault(); e.stopPropagation(); togglePause(); }
    else if (e.key === ' ') {
      e.preventDefault(); e.stopPropagation();
      if (gameOver) resetGame();
      else triggerJump();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.stopPropagation(); boosting = false; }
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.stopPropagation(); braking = false; }
  };
  const togglePause = () => {
    if (gameOver) return;
    paused = !paused;
    boosting = false;
    braking = false;
    pauseBtn.textContent = paused ? '▶' : '⏸';
    if (paused) {
      saveBest(score);
      overKicker.textContent = 'PAUSED';
      overTitle.textContent = 'DDE 6 · Sunset Drive';
      overStats.textContent = `Current score: ${Math.floor(score)}`;
      overlay.hidden = false;
    } else {
      overlay.hidden = true;
      lastNow = performance.now();
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  (controlsBar.querySelector('#ps5-left') as HTMLButtonElement).onclick = () => steer(-1);
  (controlsBar.querySelector('#ps5-right') as HTMLButtonElement).onclick = () => steer(1);
  (controlsBar.querySelector('#ps5-jump') as HTMLButtonElement).onclick = () => triggerJump();
  const boostBtn = controlsBar.querySelector('#ps5-boost') as HTMLButtonElement;
  boostBtn.onpointerdown = () => { boosting = true; };
  boostBtn.onpointerup = () => { boosting = false; };
  boostBtn.onpointerleave = () => { boosting = false; };
  boostBtn.onpointercancel = () => { boosting = false; };
  let swipeStartX: number | null = null;
  stage.addEventListener('pointerdown', e => {
    if ((e.target as Element).closest('.ps5-overlay')) return;
    swipeStartX = e.clientX;
  });
  stage.addEventListener('pointerup', e => {
    if (swipeStartX === null) return;
    const delta = e.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(delta) >= 28) steer(delta > 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { swipeStartX = null; });
  muteBtn.onclick = () => {
    muted = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.textContent = muted ? '🔇' : '🔊';
  };
  pauseBtn.onclick = togglePause;
  restartBtn.onclick = resetGame;
  const closeHandler = () => { saveBest(score); onClose?.(); };
  exitBtn.onclick = closeHandler;
  closeOverBtn.onclick = closeHandler;

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(320, stage.clientWidth || 720);
    const h = Math.max(200, stage.clientHeight || 405);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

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
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    if (!paused && !gameOver && !teacherMode) {
      const difficulty = Math.min(22, score * 0.0055);
      const isBoosting = boosting || boostEnergy > 0;
      if (boostEnergy > 0) boostEnergy = Math.max(0, boostEnergy - dt);
      const baseSpeed = 30 + difficulty + (isBoosting ? 18 : braking ? -10 : 0);

      score += dt * baseSpeed * 0.9;

      // Parabolic jump physics y(u) = 4 * H * u * (1 - u)
      if (jumpT > 0) {
        jumpT += dt;
        if (jumpT >= JUMP_DUR) {
          jumpT = 0;
          player.position.y = 0;
        } else {
          const u = jumpT / JUMP_DUR;
          player.position.y = 4 * JUMP_HEIGHT * u * (1 - u);
        }
      } else {
        player.position.y = 0;
      }

      // Smooth steering & chassis roll/pitch
      const targetX = LANES[laneIndex];
      const dx = targetX - playerX;
      playerX += dx * Math.min(1, dt * 14);
      player.position.x = playerX;
      player.rotation.z = -dx * 0.08;
      player.rotation.y = -dx * 0.04;
      player.rotation.x = jumpT > 0 ? Math.cos((jumpT / JUMP_DUR) * Math.PI) * 0.22 : 0;
      camera.position.x = playerX * 0.35;
      camera.position.y = 3.3 + player.position.y * 0.45;
      const nextFov = T.MathUtils.lerp(camera.fov, isBoosting ? 71 : 62, dt * 6);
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
          beep(140, 0.22, 'sawtooth', 0.12);
          if (hearts <= 0) {
            endGame();
            break;
          }
        }
      }

      // Advance marigold coins & check pickup
      for (const coin of coinPool) {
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
          beep(780, 0.11, 'triangle', 0.08);
        }
      }

      updateHud(baseSpeed * 3.4);
    }

    renderer.render(scene, camera);
  };

  updateHud(110);
  rafId = requestAnimationFrame(tick);

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      saveBest(score);
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      try { audioCtx?.close(); } catch {}
      renderer.dispose();
      const geos = new Set<T.BufferGeometry>();
      const mats = new Set<T.Material>();
      scene.traverse(obj => {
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
