(function () {
  'use strict';

  const W = window;
  const R3D = W.R3D || (W.R3D = {});
  const THREE = W.THREE;
  const Model = W.PathModel;

  if (!THREE) throw new Error('Missing window.THREE');
  if (!Model || typeof Model.f !== 'function') {
    throw new Error('Missing window.PathModel');
  }
  if (!R3D.Art) throw new Error('Missing window.R3D.Art');

  /*
   * The level engine and the Level 1 numbers are real files in this repo:
   * src/levels/engine.js (window.R3D.Levels) and src/levels/level1.js
   * (window.R3D.LevelData[1]). build.mjs inlines both ahead of this file, so
   * there is exactly one copy of the binding numbers and no fallback here.
   */
  if (!R3D.Levels) {
    throw new Error('Missing window.R3D.Levels: src/levels/engine.js must be inlined before src/scene.js');
  }

  R3D.LevelData = R3D.LevelData || {};

  if (!R3D.LevelData[1]) {
    throw new Error('Missing window.R3D.LevelData[1]: src/levels/level1.js must be inlined before src/scene.js');
  }


  const E = R3D.Levels;
  const Art = R3D.Art;
  const T = E.TUNING;
  const DT = 1 / 120;
  const MAX_STEPS = 4;
  const EPS = 1e-8;

  if (!E || !T || !E.buildLevel || !E.stepRun ||
      !E.createRunState || !E.forwardAt || !E.speedAt) {
    throw new Error('Missing window.R3D.Levels runtime API');
  }

  /*
   * Every level on the same engine. prepareLevel() takes a level id from
   * src/levels/levelN.js, builds it with src/levels/engine.js and returns the
   * level plus the collision level that also carries the traffic rows.
   */
  function prepareLevel(id) {
    const data = R3D.LevelData[id];
    if (!data) throw new Error('Missing level data: R3D.LevelData[' + id + ']');

    const built = E.buildLevel(data, Model);
    const expected = (built.speedStart + built.speedEnd) / 2 * built.duration;

    if (Math.abs(built.trackLength - expected) > 0.5) {
      throw new Error('Invalid binding parameters for level ' + id);
    }

    for (let i = 0; i < built.arches.length; i++) {
      built.arches[i].labelled = true;
    }

    built.arches[built.arches.length - 1].forward = built.trackLength;
    built.coins = built.coins.filter(c => c.forward <= built.trackLength);

    /*
     * Traffic occupies non-route lanes during stable repeats.
     * The visual descriptions and engine collision rows share exact dimensions.
     */
    built.traffic = [];
    const physicsRows = built.rows.slice();

    for (let repeat = 2; repeat < built.repeatCount - 1; repeat++) {
      if (repeat % 3 !== 2) continue;

      const safeLane = built.routeLanes[repeat];
      const phase = [0, 1, 2, 1][Math.floor(repeat / 3) % 4];
      const curveLane = (1 + phase) % 3;
      let lane = -1;

      for (let i = 0; i < 3; i++) {
        if (i !== safeLane && i !== curveLane) {
          lane = i;
          break;
        }
      }

      if (lane < 0) continue;

      const type = built.traffic.length % 2 === 0 ? 'train' : 'cart';
      const length = type === 'train' ? 3.0 : 1.2;
      const height = type === 'train' ? 2.75 : 1.75;
      const forward = repeat * built.repeatPitch + 6;

      built.traffic.push({
        type,
        kind: type,
        lane,
        forward,
        length,
        depth: length,
        width: 2.4,
        height,
        repeat
      });

      for (let d = 0.30; d < length - EPS; d += 0.60) {
        physicsRows.push({
          index: physicsRows.length,
          repeat,
          forward: forward - length / 2 + d,
          lane,
          height,
          kind: 'block',
          traffic: type,
          marker: false
        });
      }
    }

    physicsRows.sort((a, b) => a.forward - b.forward);

    return {
      level: built,
      physics: Object.assign({}, built, { rows: physicsRows })
    };
  }

  function levelEyebrow(current) {
    const piece = current && current.subtitle ? String(current.subtitle).toUpperCase() : '';
    const name = current && current.name ? String(current.name).toUpperCase() : '';
    return piece && name ? piece + ' / ' + name : (piece || name);
  }

  const LEVEL_IDS = [1, 2, 3, 4, 5, 6];
  let levelId = 1;
  let prepared = prepareLevel(levelId);
  let level = prepared.level;
  let physicsLevel = prepared.physics;

  const app = document.getElementById('app');
  if (!app) throw new Error('Missing #app');

  const buildWorld = Art.build || Art.buildWorld || Art.buildLevel;

  if (typeof buildWorld !== 'function') {
    throw new Error('Missing window.R3D.Art world builder');
  }

  let world = buildWorld.call(Art, level);
  let scene = world.scene || (world.isScene ? world : null);
  let keyLight = null;
  let skyGroup = null;

  // Phones are the primary target: coarser shadows and a lower pixel ratio there.
  const coarsePointer = !!((W.matchMedia && W.matchMedia('(pointer: coarse)').matches) ||
    (W.innerWidth > 0 && W.innerWidth <= 820));
  const devicePixelCap = coarsePointer ? 1.25 : 1.5;

  if (Art.setShadowQuality) Art.setShadowQuality(coarsePointer ? 'low' : 'high');

  const heroLight = new THREE.PointLight(0xffd7a1, 1.25, 14, 2);
  heroLight.position.set(0, 3, 2);
  scene.add(heroLight);

  function bindWorldLights() {
    const data = (scene && scene.userData) || {};
    keyLight = data.keyLight || null;
    skyGroup = data.sky || null;

    if (scene && heroLight && heroLight.parent !== scene) {
      scene.add(heroLight);
    }

    if (coarsePointer && keyLight && keyLight.shadow) {
      keyLight.shadow.mapSize.set(1024, 1024);

      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
        keyLight.shadow.map = null;
      }
    }
  }

  if (!scene || !scene.isScene) {
    throw new Error('R3D.Art must supply a THREE.Scene');
  }

  bindWorldLights();

  let runner = world.runner ||
    (typeof Art.makeRunner === 'function' ? Art.makeRunner() : null);

  if (!runner) throw new Error('Missing R3D.Art runner');

  let runnerLimbs = (runner.userData && runner.userData.limbs) || null;
  if (!runner.parent) scene.add(runner);

  const camera = new THREE.PerspectiveCamera(
    T.camera.fov, 1, 0.1, 110
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });

  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x0b0a1d);

  app.classList.add('r3d-app');
  app.appendChild(renderer.domElement);

  renderer.domElement.classList.add('r3d-canvas');
  renderer.domElement.setAttribute('aria-label', 'Path of Remembrance 3D runner');

  const ui = document.createElement('div');
  ui.className = 'r3d-ui';

  ui.innerHTML = `
    <header class="r3d-hud">
      <div class="r3d-heading">
        <span class="r3d-eyebrow">PATH OF REMEMBRANCE</span>
        <span class="r3d-level" id="r3d-level">01 / Rising staircase</span>
      </div>
      <div class="r3d-stats">
        <div class="r3d-stat"><span>TIME</span><strong id="r3d-time">0.0 s</strong></div>
        <div class="r3d-stat"><span>DISTANCE</span><strong id="r3d-distance">0.0 m</strong></div>
        <div class="r3d-stat"><span>SPEED</span><strong id="r3d-speed">8.0 m/s</strong></div>
        <div class="r3d-stat"><span>COINS</span><strong id="r3d-coins">0</strong></div>
        <div class="r3d-stat"><span>LIVES</span><strong id="r3d-lives">3</strong></div>
        <div class="r3d-stat r3d-stat--xp"><span>XP</span><strong id="r3d-xp">0</strong></div>
      </div>
      <div class="r3d-progress">
        <div id="r3d-progress-fill"></div>
      </div>
    </header>
    <aside class="r3d-maths">
      <span class="r3d-eyebrow" id="r3d-maths-kicker">LINE 1 / THE RISING CURVE</span>
      <strong id="r3d-equation"></strong>
      <span id="r3d-domain"></span>
      <span id="r3d-coordinate">x = 0.00</span>
      <span id="r3d-value"></span>
      <span class="r3d-scale">1 x-unit = 3 m / 1 y-unit = 0.30 m</span>
    </aside>
    <div class="r3d-popups" id="r3d-popups"></div>
    <div class="r3d-touch" id="r3d-touch">Swipe up to jump, down to slide, sideways to change lane</div>
    <div class="r3d-controls">
      <span><kbd>A</kbd><kbd>D</kbd> Move</span>
      <span><kbd>SPACE</kbd> Jump</span>
      <span><kbd>S</kbd> Slide</span>
      <span><kbd>P</kbd> Pause</span>
      <span><kbd>R</kbd> Restart</span>
    </div>
    <div id="r3d-mode" class="r3d-mode" hidden>GUIDED RECORDING</div>
    <section class="r3d-overlay" id="r3d-overlay">
      <div class="r3d-panel" role="dialog" aria-labelledby="r3d-title">
        <div class="r3d-eyebrow" id="r3d-kicker">LEVEL 01 / MEXICO</div>
        <h1 id="r3d-title">Path of Remembrance</h1>
        <p id="r3d-description"></p>
        <p class="r3d-working" id="r3d-working"></p>
        <button type="button" id="r3d-button">Press Enter to run</button>
        <p class="r3d-hint" id="r3d-hint"></p>
      </div>
    </section>
  `;

  app.appendChild(ui);

  function element(id) {
    return document.getElementById('r3d-' + id);
  }

  const hud = {
    time: element('time'),
    distance: element('distance'),
    speed: element('speed'),
    coins: element('coins'),
    level: element('level'),
    lives: element('lives'),
    progress: element('progress-fill'),
    equation: element('equation'),
    domain: element('domain'),
    coordinate: element('coordinate'),
    value: element('value'),
    mathsKicker: element('maths-kicker'),
    overlay: element('overlay'),
    title: element('title'),
    description: element('description'),
    working: element('working'),
    button: element('button'),
    hint: element('hint'),
    kicker: element('kicker'),
    mode: element('mode'),
    xp: element('xp'),
    popups: element('popups')
  };

  hud.equation.textContent = level.sign.equation;
  hud.domain.textContent = level.sign.domain;
  hud.value.textContent = level.sign.value;
  hud.mathsKicker.textContent = levelEyebrow(level);

  const LEFT = 1;
  const RIGHT = 2;
  const JUMP = 4;
  const SLIDE = 8;

  const keyActions = Object.freeze({
    ArrowLeft: LEFT, KeyA: LEFT,
    ArrowRight: RIGHT, KeyD: RIGHT,
    Space: JUMP, ArrowUp: JUMP, KeyW: JUMP,
    ArrowDown: SLIDE, KeyS: SLIDE
  });

  const held = new Set();
  const lookTarget = new THREE.Vector3();
  const frameWatch = { t: 0, n: 0, done: false };
  // Portrait phones are the primary frame: pull the chase camera back so the
  // runner keeps a readable share of a tall screen without blocking the track.
  const portraitCamera = { back: 1, up: 1 };
  const runnerScale = runner.scale.clone();

  let state = E.createRunState(level);
  let mode = 'ready';
  let practice = false;
  let failures = 0;
  let pending = 0;
  let pendingLane = 0;
  let laneExpiry = -1;
  let jumpExpiry = -1;
  let tick = 0;
  let accumulator = 0;
  let lastFrame = 0;
  let lastHud = -1;
  let previousS = 0;
  let previousLat = state.lat;
  let previousOffset = 0;
  let lastCoinCursor = -1;
  let redraw = true;
  let practiceIndex = 0;
  let touchX = 0;
  let touchY = 0;
  let touchId = -1;

  const practiceJumps = [];

  for (let r = 0; r < level.repeatCount; r++) {
    let earliest = -Infinity;
    let latest = Infinity;
    const lane = level.routeLanes[r];

    for (const row of level.rows) {
      if (row.repeat !== r || row.lane !== lane || row.kind !== 'block') continue;

      const window = E.jumpWindow(row.height);
      if (!window) continue;

      earliest = Math.max(
        earliest,
        E.timeAtForward(level, row.forward + 0.30) - window[1]
      );
      latest = Math.min(
        latest,
        E.timeAtForward(level, Math.max(0, row.forward - 0.30)) - window[0]
      );
    }

    if (Number.isFinite(earliest) && Number.isFinite(latest) && earliest <= latest) {
      practiceJumps.push(Math.max(0, (earliest + latest) / 2));
    }
  }

  function clearInput() {
    held.clear();
    pending = 0;
    pendingLane = 0;
    laneExpiry = -1;
    jumpExpiry = -1;
    touchId = -1;
  }

  function showPanel(kicker, title, description, button, hint, working) {
    hud.kicker.textContent = kicker;
    hud.title.textContent = title;
    hud.description.textContent = description;
    hud.working.textContent = working || '';
    hud.button.textContent = button;
    hud.hint.textContent = hint || '';
    hud.overlay.hidden = false;
    redraw = true;
  }

  function updateHud(force) {
    if (!force && state.t - lastHud < 0.1) return;
    lastHud = state.t;

    const local = state.s % level.repeatPitch;
    const x = Math.min(
      level.domain[1],
      level.domain[0] + local / level.forwardScale
    );

    hud.time.textContent = state.t.toFixed(1) + ' s';
    hud.distance.textContent = state.s.toFixed(1) + ' m';
    hud.speed.textContent = E.speedAt(level, state.t).toFixed(1) + ' m/s';
    hud.coins.textContent = String(state.coins);
    hud.lives.textContent = String(lives);
    hud.xp.textContent = String(state.xp || 0);
    hud.coordinate.textContent = 'x = ' + x.toFixed(2);
    hud.progress.style.transform =
      'scaleX(' + Math.min(1, state.s / level.trackLength) + ')';
    hud.mode.hidden = !practice;
  }

  function syncCoins() {
    if (lastCoinCursor === state.coinCursor) return;
    lastCoinCursor = state.coinCursor;

    if (typeof world.setCoinCursor === 'function') {
      world.setCoinCursor(state.coinCursor);
    } else if (typeof world.updateCoins === 'function') {
      world.updateCoins(state);
    }
  }

  const MAX_LIVES = 3;
  let lives = MAX_LIVES;
  let nextLevel = 0;

  /*
   * Swap the whole world for another level. The renderer, camera and HUD are
   * kept; only the scene graph, the level data and the run state are replaced.
   */
  function disposeScene(root) {
    if (!root || typeof root.traverse !== 'function') return;
    root.traverse(function (node) {
      if (node.geometry && node.geometry.dispose) node.geometry.dispose();
      const material = node.material;
      if (Array.isArray(material)) {
        material.forEach(function (m) { if (m && m.dispose) m.dispose(); });
      } else if (material && material.dispose) {
        material.dispose();
      }
    });
  }

  function loadLevel(id) {
    const previous = scene;
    const previousRunner = runner;

    prepared = prepareLevel(id);
    level = prepared.level;
    physicsLevel = prepared.physics;
    levelId = id;

    world = buildWorld.call(Art, level);
    scene = world.scene || (world.isScene ? world : null);

    if (!scene || !scene.isScene) {
      throw new Error('R3D.Art must supply a THREE.Scene');
    }

    bindWorldLights();

    if (previousRunner && previousRunner.parent) {
      previousRunner.parent.remove(previousRunner);
    }

    runner = world.runner || previousRunner ||
      (typeof Art.makeRunner === 'function' ? Art.makeRunner() : null);

    if (!runner) throw new Error('Missing R3D.Art runner');
    if (!runner.parent) scene.add(runner);

    runnerLimbs = (runner.userData && runner.userData.limbs) || null;
    runnerScale.copy(runner.scale);

    disposeScene(previous);

    hud.equation.textContent = level.sign.equation;
    hud.domain.textContent = level.sign.domain;
    hud.value.textContent = level.sign.value;
    hud.mathsKicker.textContent = levelEyebrow(level);
    hud.level.textContent = '0' + id + ' / ' + level.name;

    nextLevel = 0;
    practice = false;
    reset(false);
    renderer.compile(scene, camera);
    redraw = true;
  }

  let lastAwardSeq = 0;

  function spawnAward(award) {
    if (!hud.popups) return;

    const el = document.createElement('div');
    el.className = 'r3d-popup r3d-popup--' + award.kind;
    el.textContent = '+' + award.amount + ' XP ' + (award.kind === 'jump' ? 'JUMP' : 'SLIDE');
    el.style.setProperty('--drift', ((award.seq % 5) * 16 - 32) + 'px');
    hud.popups.appendChild(el);

    W.setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1100);
  }

  function reset(start) {
    lives = MAX_LIVES;
    state = E.createRunState(level);
    clearInput();

    tick = 0;
    accumulator = 0;
    lastFrame = 0;
    lastHud = -1;
    previousS = 0;
    previousLat = state.lat;
    previousOffset = 0;
    lastCoinCursor = -1;
    practiceIndex = 0;
    lastAwardSeq = 0;

    if (hud.popups) hud.popups.textContent = '';

    if (typeof world.resetCoins === 'function') world.resetCoins();
    syncCoins();

    mode = start ? 'running' : 'ready';
    hud.overlay.hidden = start;

    if (!start) {
      showPanel(
        'LEVEL ' + (level.id < 10 ? '0' + level.id : level.id) + ' / ' + String(level.name).toUpperCase(),
        'Path of Remembrance',
        'Follow the golden coins, jump over the rising curve, slide beneath banners and avoid traffic. Reach the ofrenda.',
        'Press Enter to run',
        level.duration.toFixed(0) + ' seconds / ' + level.trackLength.toFixed(1) + ' metres / T for guided recording',
        level.working
      );
    }

    updateHud(true);
    redraw = true;
  }

  function pause() {
    if (mode !== 'running') return;

    mode = 'paused';
    accumulator = 0;
    clearInput();

    showPanel(
      'RUN PAUSED',
      'Take a moment',
      'Your progress is waiting.',
      'Press Enter to resume',
      'P to resume / R to restart'
    );
  }

  function resume() {
    if (mode !== 'paused') return;
    accumulator = 0;
    lastFrame = 0;
    mode = 'running';
    hud.overlay.hidden = true;
  }

  function finish() {
    mode = 'finished';
    clearInput();
    accumulator = 0;
    updateHud(true);

    const index = LEVEL_IDS.indexOf(levelId);
    nextLevel = index >= 0 && index < LEVEL_IDS.length - 1 ? LEVEL_IDS[index + 1] : 0;

    if (practice) {
      showPanel(
        'OFRENDA REACHED',
        'Guided run complete',
        'Final time: ' + state.t.toFixed(2) + ' s | ' +
          state.s.toFixed(1) + ' m | ' + state.coins + ' coins',
        'Restart',
        'Press R or Enter to run again',
        level.sign.equation + ' / ' + level.sign.domain
      );
      return;
    }

    if (nextLevel) {
      showPanel(
        'LEVEL ' + levelId + ' COMPLETE',
        'Next: level ' + nextLevel,
        'Time: ' + state.t.toFixed(2) + ' s | ' +
          state.s.toFixed(1) + ' m | ' + state.coins + ' coins',
        'Play level ' + nextLevel,
        'Press Enter for level ' + nextLevel + ' or R to run this one again',
        level.sign.equation + ' / ' + level.sign.domain
      );
      return;
    }

    showPanel(
      'ALL SIX LEVELS DONE',
      'Final level complete',
      'Time: ' + state.t.toFixed(2) + ' s | ' +
        state.s.toFixed(1) + ' m | ' + state.coins + ' coins',
      'Restart level 6',
      'Press R or Enter to run level 6 again',
      level.sign.equation + ' / ' + level.sign.domain
    );
  }

  function crash() {
    failures++;
    mode = 'crashed';
    clearInput();
    accumulator = 0;
    updateHud(true);

    const hit = state.firstHit;
    const obstacle = hit && hit.kind === 'bar'
      ? 'Slide beneath the banner.'
      : 'Jump over low blocks or change lanes before solid obstacles.';

    showPanel(
      'RUN ENDED',
      'Try again',
      'Distance: ' + state.s.toFixed(1) + ' m | ' +
        state.coins + ' coins. ' + obstacle,
      'Restart',
      failures >= 3
        ? 'Press R to retry or T for guided recording.'
        : 'Press R or Enter to restart'
    );
  }

  function activate() {
    if (mode === 'paused') {
      resume();
      return;
    }
    if (mode === 'finished' && nextLevel) {
      const following = nextLevel;
      loadLevel(following);
      reset(true);
      return;
    }
    if (mode !== 'running') reset(true);
  }

  function enablePractice() {
    practice = true;
    practiceIndex = 0;

    while (practiceIndex < practiceJumps.length &&
      practiceJumps[practiceIndex] < state.t - 0.1) {
      practiceIndex++;
    }

    if (mode === 'crashed' || mode === 'finished') reset(true);
    updateHud(true);
  }

  function guidedInput() {
    let mask = 0;
    const repeat = Math.min(
      level.repeatCount - 1,
      Math.floor((state.s + 1.1) / level.repeatPitch)
    );

    const target = level.routeLanes[repeat];

    if (state.laneElapsed >= T.laneChange - EPS) {
      if (target < state.laneTarget) mask |= LEFT;
      if (target > state.laneTarget) mask |= RIGHT;
    }

    if (practiceIndex < practiceJumps.length &&
      state.t + EPS >= practiceJumps[practiceIndex]) {
      mask |= JUMP;
      practiceIndex++;
    }

    return mask;
  }

  /*
   * Stage input before calling the frozen engine.
   * Its stepRun motion reads the incoming state, not the input-updated copy.
   * Staging preserves its physics and provides the specified edge semantics.
   */
  function stageInput(mask) {
    const now = state.t;

    if (state.jumpStart !== null &&
        now - state.jumpStart >= T.jumpDuration - EPS) {
      state.jumpStart = null;
      state.offset = 0;
    }

    if ((mask & LEFT) && !(mask & RIGHT)) {
      pendingLane = -1;
      laneExpiry = now + T.inputBuffer;
    } else if ((mask & RIGHT) && !(mask & LEFT)) {
      pendingLane = 1;
      laneExpiry = now + T.inputBuffer;
    }

    if (pendingLane && now > laneExpiry + EPS) pendingLane = 0;

    if (pendingLane && state.laneElapsed >= T.laneChange - EPS) {
      const target = Math.max(0, Math.min(2, state.laneTarget + pendingLane));

      if (target !== state.laneTarget) {
        state.laneStartLat = state.lat;
        state.laneTarget = target;
        state.laneElapsed = 0;
      }

      pendingLane = 0;
    }

    if (mask & JUMP) jumpExpiry = now + T.inputBuffer;

    if (jumpExpiry >= now - EPS && state.jumpStart === null) {
      state.jumpStart = now;
      state.slideEnd = -1;
      jumpExpiry = -1;
    }

    if (jumpExpiry < now - EPS) jumpExpiry = -1;

    if ((mask & SLIDE) && state.jumpStart === null) {
      state.slideEnd = now + T.slideDuration;
    }

    state.jumpBuffer = -1;
  }

  function fixedStep() {
    previousS = state.s;
    previousLat = state.lat;
    previousOffset = state.offset;

    let mask = pending;
    pending = 0;

    if (practice) mask |= guidedInput();

    stageInput(mask);

    const hitsBefore = state.hits;
    const nextTick = tick + 1;
    const now = tick * DT;
    const nextTime = Math.min(level.duration, nextTick * DT);
    const targetDistance = nextTime >= level.duration - EPS
      ? level.trackLength
      : E.forwardAt(level, nextTime);

    /*
     * Compensate for the frozen engine's left-endpoint Euler integration.
     * The original linear speed ramp and engine collision checks remain active.
     */
    state.t = now;
    state.s = Math.max(
      0,
      targetDistance - E.speedAt(level, now) * (nextTime - now)
    );

    state = E.stepRun(state, physicsLevel, null, nextTime - now);
    tick = nextTick;

    if (Math.abs(state.s - targetDistance) < EPS) {
      state.s = targetDistance;
    }

    state.t = nextTime;
    syncCoins();

    if (state.hits > hitsBefore && !practice) {
      lives -= 1;
      if (lives <= 0) {
        crash();
        return;
      }
    }

    if (state.s >= level.trackLength - EPS) {
      state.s = level.trackLength;
      state.finished = true;
      finish();
    }
  }

  function render(alpha) {
    if (!frameWatch.done) {
      const nowMs = (W.performance && W.performance.now) ? W.performance.now() : Date.now();

      if (!frameWatch.t) {
        frameWatch.t = nowMs;
      } else {
        frameWatch.n++;

        if (nowMs - frameWatch.t > 2500) {
          const fps = (frameWatch.n * 1000) / (nowMs - frameWatch.t);

          if (fps < 42 && renderer.shadowMap.enabled) {
            renderer.shadowMap.enabled = false;
            console.warn('[runner] shadows off to hold frame rate at ' + fps.toFixed(0) + ' fps');
          }

          frameWatch.done = true;
        }
      }
    }

    const active = mode === 'running';
    const k = active ? alpha : 1;

    const s = previousS + (state.s - previousS) * k;
    const lat = previousLat + (state.lat - previousLat) * k;
    const offset = previousOffset + (state.offset - previousOffset) * k;

    const sliding = state.slideEnd > state.t &&
      state.jumpStart === null;

    runner.position.set(lat, offset, -s);
    runner.scale.set(
      runnerScale.x,
      runnerScale.y * (sliding ? T.slideHeight / T.standHeight : 1),
      runnerScale.z
    );

    if (world.shadow && world.shadow.parent !== runner) {
      world.shadow.position.set(lat, 0.012, -s);
    }

    camera.position.set(
      lat,
      T.camera.up * 0.95 * portraitCamera.up,
      -s + T.camera.back * 0.75 * portraitCamera.back
    );
    lookTarget.set(lat, portraitCamera.back > 1 ? 1.15 : 1.00, -s - 5.0);
    camera.lookAt(lookTarget);

    if (keyLight) {
      keyLight.position.set(lat + 10, 18, -s + 8);
      keyLight.target.position.set(lat, 0, -s - 6);
      keyLight.target.updateMatrixWorld();
    }

    if (skyGroup) {
      skyGroup.position.set(lat, 0, -s);
    }

    heroLight.position.set(lat, 3.05, -s + 2.2);

    if (runnerLimbs) {
      const airborne = state.jumpStart !== null;
      const swing = sliding ? 0.12 : airborne ? 0 : Math.sin(state.t * 9.4) * 0.72;
      if (runnerLimbs.legL) runnerLimbs.legL.rotation.x = airborne ? -0.55 : swing;
      if (runnerLimbs.legR) runnerLimbs.legR.rotation.x = airborne ? 0.35 : -swing;
      if (runnerLimbs.armL) runnerLimbs.armL.rotation.x = airborne ? -1.05 : -swing * 0.8;
      if (runnerLimbs.armR) runnerLimbs.armR.rotation.x = airborne ? -1.05 : swing * 0.8;
    }

    if (state.lastAward && state.lastAward.seq !== lastAwardSeq) {
      lastAwardSeq = state.lastAward.seq;
      spawnAward(state.lastAward);
    }

    if (typeof world.update === 'function') world.update(state, alpha);

    renderer.render(scene, camera);
    redraw = false;
  }

  function frame(now) {
    W.requestAnimationFrame(frame);

    if (!lastFrame) lastFrame = now;

    const elapsed = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;

    if (mode !== 'running') {
      if (redraw) render(1);
      return;
    }

    accumulator = Math.min(accumulator + elapsed, MAX_STEPS * DT);

    let steps = 0;

    while (accumulator + EPS >= DT &&
      steps < MAX_STEPS &&
      mode === 'running') {
      accumulator = Math.max(0, accumulator - DT);
      fixedStep();
      steps++;
    }

    updateHud(false);
    render(Math.min(1, accumulator / DT));
    noteDrawCalls(elapsed);
  }

  function resize() {
    const width = Math.max(1, app.clientWidth || W.innerWidth);
    const height = Math.max(1, app.clientHeight || W.innerHeight);

    renderer.setPixelRatio(Math.min(W.devicePixelRatio || 1, devicePixelCap));
    renderer.setSize(width, height, false);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const portrait = camera.aspect < 0.85;

    portraitCamera.back = portrait ? 1.45 : 1;
    portraitCamera.up = portrait ? 1.05 : 1;
    redraw = true;
  }

  W.addEventListener('keydown', function (event) {
    const code = event.code;
    const action = keyActions[code];

    if (action || code === 'Enter' || code === 'KeyR' ||
        code === 'KeyP' || code === 'KeyT' || /^Digit[1-6]$/.test(code)) {
      event.preventDefault();
    } else {
      return;
    }

    if (event.repeat || held.has(code)) return;
    held.add(code);

    if (/^Digit[1-6]$/.test(code)) {
      const wanted = Number(code.slice(5));
      if (R3D.LevelData[wanted]) {
        loadLevel(wanted);
        reset(true);
      }
      return;
    }

    if (code === 'Enter') activate();
    else if (code === 'KeyR') {
      practice = false;
      reset(true);
    } else if (code === 'KeyP') {
      if (mode === 'running') pause();
      else if (mode === 'paused') resume();
    } else if (code === 'KeyT') {
      enablePractice();
    } else if (mode === 'running') {
      pending |= action;
    }
  });

  W.addEventListener('keyup', function (event) {
    held.delete(event.code);
  });

  // Touch: swipe up to jump, down to slide, sideways to change lane, tap to start.
  const swipe = { x: 0, y: 0, id: -1 };
  const SWIPE_MIN = 24;

  function onTouchStart(event) {
    const touch = event.changedTouches && event.changedTouches[0];

    if (!touch) return;

    swipe.x = touch.clientX;
    swipe.y = touch.clientY;
    swipe.id = touch.identifier;
  }

  function onTouchEnd(event) {
    if (swipe.id < 0) return;

    const list = event.changedTouches || [];
    let touch = null;

    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === swipe.id) touch = list[i];
    }

    swipe.id = -1;

    if (!touch) return;

    const dx = touch.clientX - swipe.x;
    const dy = touch.clientY - swipe.y;

    if (mode !== 'running') {
      activate();
      return;
    }

    if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) return;

    if (Math.abs(dx) > Math.abs(dy)) pending |= dx > 0 ? RIGHT : LEFT;
    else pending |= dy < 0 ? JUMP : SLIDE;

    event.preventDefault();
  }

  const touchSurface = renderer.domElement;

  touchSurface.addEventListener('touchstart', onTouchStart, { passive: true });
  touchSurface.addEventListener('touchend', onTouchEnd, { passive: false });

  W.addEventListener('blur', function () {
    clearInput();
    pause();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearInput();
      pause();
      lastFrame = 0;
    }
  });

  const canvas = renderer.domElement;

  canvas.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'mouse' || mode !== 'running') return;
    touchId = event.pointerId;
    touchX = event.clientX;
    touchY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointerup', function (event) {
    if (event.pointerId !== touchId) return;
    touchId = -1;

    if (mode !== 'running') return;

    const dx = event.clientX - touchX;
    const dy = event.clientY - touchY;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      pending |= dx < 0 ? LEFT : RIGHT;
    } else {
      pending |= dy < 0 ? JUMP : SLIDE;
    }
  });

  canvas.addEventListener('pointercancel', function () {
    touchId = -1;
  });

  hud.button.addEventListener('click', activate);
  W.addEventListener('resize', resize);

  R3D.Scene = Object.freeze({
    level,
    renderer,
    scene,
    camera,
    restart: function () {
      practice = false;
      reset(true);
    },
    pause,
    resume,
    start: activate,
    getState: function () {
      return state;
    },
    getStatus: function () {
      return mode;
    }
  });

  reset(false);
  resize();
  renderer.compile(scene, camera);
  render(1);

  /*
   * Draw-call budget: never fatal. The run must never crash in front of an
   * audience, so going over budget only reports itself in the console.
   * The dev flag is opt-in: window.R3D.SceneDebug = true (or a ?debug=1 URL)
   * logs the count every second; otherwise a single warning is logged once.
   */
  const DRAW_CALL_BUDGET = 100;
  const debugOn = (typeof W.R3D === 'object' && W.R3D && W.R3D.SceneDebug === true) ||
    /[?&]debug=1\b/.test(String(W.location.search || ''));
  let drawWarned = false;
  let drawClock = 0;

  function noteDrawCalls(dt) {
    const calls = renderer.info.render.calls;
    if (debugOn) {
      drawClock += dt;
      if (drawClock >= 1) {
        drawClock = 0;
        console.log('[runner] draw calls: ' + calls + ' / ' + DRAW_CALL_BUDGET);
      }
      return;
    }
    if (calls > DRAW_CALL_BUDGET && !drawWarned) {
      drawWarned = true;
      console.warn('[runner] draw calls ' + calls + ' exceed the ' + DRAW_CALL_BUDGET + ' budget');
    }
  }

  noteDrawCalls(0);

  W.requestAnimationFrame(frame);
})();
