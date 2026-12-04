/*
 * Level 2 runner - 3D scene (three.js, WebGL only).
 * arena-agent, arena-api/r3d base. NO flat rendering anywhere: the whole
 * experience is a WebGL scene; DOM text is used only for HUD numbers and captions.
 *
 * Binding numbers (R3D_CONTRACT.md): lanes at -2.4/0/+2.4 m, blocks 0.60 m deep
 * with top = 0.30 f(x), forward = 3(x - start), camera 5.5 m back / 3.0 m up /
 * FOV 60 with no roll or bob, 120 Hz fixed step with max 4 catch-up steps,
 * six recycled 24 m chunks, pools of coins (192), train cars (8) and warnings (8),
 * InstancedMesh everywhere, one render pass, no dynamic shadows and no bloom.
 * 60+ fps budget: matrices are written only when a chunk recycles (every ~2 s),
 * the per-frame loop allocates nothing (tested on the state side).
 */
(function (root, factory) {
  'use strict';
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory(root, root.THREE, root.R3D && root.R3D.Level2, root.R3D && root.R3D.RunnerState);
  } else {
    root.R3D = root.R3D || {};
    root.R3D.RunnerScene = factory(root, root.THREE, root.R3D.Level2, root.R3D.RunnerState);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (root, THREE, L, RunnerState) {
  'use strict';

  // palette: marigold orange / papel picado pink / night blue (Day of the Dead)
  const COL = {
    sky: 0x191233,
    fog: 0x241a4a,
    ground: 0x2c2154,
    guide: 0xff8c3a,
    block: 0xff9d2e,
    blockAlt: 0xff6f91,
    coin: 0xffc93c,
    train: 0x3d2c68,
    trainStripe: 0xff6f91,
    warning: 0xff4d6d,
    candle: 0xffe1a8,
    flame: 0xffb347,
    sign: 0x2a1e52,
    arch: 0xffc93c,
    runner: 0xff8c3a,
    runnerHead: 0xffe1a8
  };

  function signTexture(equation, domainText, aText) {
    // painted texture for a 3D sign board (the board itself is 3D geometry)
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">' +
      '<rect width="512" height="256" fill="#2a1e52"/>' +
      '<rect x="10" y="10" width="492" height="236" fill="none" stroke="#ff8c3a" stroke-width="6"/>' +
      '<text x="256" y="86" font-family="Georgia, serif" font-size="42" fill="#ffe1a8" text-anchor="middle">' + equation + '</text>' +
      '<text x="256" y="150" font-family="Georgia, serif" font-size="34" fill="#ffb347" text-anchor="middle">' + domainText + '</text>' +
      '<text x="256" y="212" font-family="Georgia, serif" font-size="34" fill="#ff6f91" text-anchor="middle">' + aText + '</text>' +
      '</svg>';
    const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return new THREE.TextureLoader().load(uri);
  }

  function createRunnerScene(canvas, options = {}) {
    const level = L.generateRows(options.seed ?? 2);
    const state = RunnerState.createState({ level, seed: options.seed ?? 2 });

    // ---- renderer (WebGL, one render pass, no shadows) ----
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(COL.sky, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(COL.fog, 40, 170);

    const camera = new THREE.PerspectiveCamera(L.CAMERA_FOV, 16 / 9, 0.1, 220);
    camera.position.set(0, L.CAMERA_UP, -L.CAMERA_BACK);
    scene.add(camera);

    // dusk moon riding with the camera (3D object in the scene graph)
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(9, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe9c4, fog: false })
    );
    moon.position.set(-24, 26, -120);
    camera.add(moon);

    // lights: hemisphere + one directional (no shadows: budget)
    scene.add(new THREE.HemisphereLight(0x8a7bd8, 0x241a4a, 1.15));
    const sun = new THREE.DirectionalLight(0xffb98a, 0.9);
    sun.position.set(-18, 26, -6);
    scene.add(sun);

    // ---- ground and lane guides (fog fades the far end) ----
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 220),
      new THREE.MeshLambertMaterial({ color: COL.ground })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const guideMat = new THREE.MeshBasicMaterial({ color: COL.guide });
    for (const gx of [-1.2, 1.2]) {
      const guide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 220), guideMat);
      guide.position.set(gx, 0.011, 0);
      scene.add(guide);
    }

    // ---- instanced pools (matrices are rewritten only when a chunk recycles) ----
    const scratchMatrix = new THREE.Matrix4();
    const scratchQuat = new THREE.Quaternion();
    const scratchPos = new THREE.Vector3();
    const scratchScale = new THREE.Vector3(1, 1, 1);
    const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);

    const blockGeo = new THREE.BoxGeometry(L.BLOCK_WIDTH, 1, L.BLOCK_DEPTH);
    const blocks = new THREE.InstancedMesh(
      blockGeo,
      new THREE.MeshLambertMaterial({ color: COL.block }),
      L.OBSTACLE_POOL
    );
    scene.add(blocks);

    const coinGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.09, 14);
    const coins = new THREE.InstancedMesh(
      coinGeo,
      new THREE.MeshLambertMaterial({ color: COL.coin, emissive: 0x7a5210 }),
      L.COIN_POOL
    );
    scene.add(coins);

    const trainGeo = new THREE.BoxGeometry(L.BLOCK_WIDTH, L.TRAIN_HEIGHT, L.TRAIN_LENGTH);
    const trains = new THREE.InstancedMesh(
      trainGeo,
      new THREE.MeshLambertMaterial({ color: COL.train }),
      L.TRAIN_POOL
    );
    scene.add(trains);

    const warnGeo = new THREE.BoxGeometry(0.5, 2.2, 0.12);
    const warnings = new THREE.InstancedMesh(
      warnGeo,
      new THREE.MeshBasicMaterial({ color: COL.warning }),
      L.WARNING_POOL
    );
    scene.add(warnings);

    const candleGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.55, 8);
    const candles = new THREE.InstancedMesh(
      candleGeo,
      new THREE.MeshLambertMaterial({ color: COL.candle, emissive: 0x664411 }),
      L.CHUNK_COUNT * 12
    );
    scene.add(candles);

    // ---- trackside sign: 3D board with the equation, domain and value of a ----
    const signTex = signTexture(L.LEVEL_2.equation, L.LEVEL_2.domainStart + ' <= x <= ' + L.LEVEL_2.domainEnd, L.LEVEL_2.aText);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signGeo = new THREE.PlaneGeometry(3.2, 1.6);
    for (const sz of [36, 624]) {
      const sign = new THREE.Mesh(signGeo, signMat);
      sign.position.set(4.6, 2.1, sz);
      sign.rotation.y = -Math.PI / 2.6;
      scene.add(sign);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), guideMat);
      post.position.set(4.6, 1.1, sz);
      scene.add(post);
    }

    // ---- the full labelled curve as a glowing arch at the finish ----
    {
      const arch = new THREE.Group();
      const pillarGeo = new THREE.BoxGeometry(0.45, 3.4, 0.45);
      for (const px of [-3.2, 3.2]) {
        const pillar = new THREE.Mesh(pillarGeo, new THREE.MeshLambertMaterial({ color: COL.sign }));
        pillar.position.set(px, 1.7, 0);
        arch.add(pillar);
      }
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const x = L.LEVEL_2.domainStart + (L.LEVEL_2.domainEnd - L.LEVEL_2.domainStart) * (i / 32);
        pts.push(new THREE.Vector3((x - 14) * 1.6, 0.9 + L.f(x) * 0.75, 0));
      }
      const curveGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const curveLine = new THREE.Line(curveGeo, new THREE.LineBasicMaterial({ color: COL.arch }));
      arch.add(curveLine);
      const label = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), signMat);
      label.position.set(0, 3.6, 0);
      arch.add(label);
      arch.position.set(0, 0, L.LEVEL_LENGTH);
      scene.add(arch);
    }

    // ---- runner (simple 3D body: capsule + head) ----
    const runner = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.8, 4, 10), new THREE.MeshLambertMaterial({ color: COL.runner }));
    body.position.y = 0.86;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshLambertMaterial({ color: COL.runnerHead }));
    head.position.y = 1.62;
    runner.add(body, head);
    scene.add(runner);

    // ---- chunk recycling: six 24 m chunks of blocks/coins/candles ----
    const ROWS = level.rows;
    function populateChunk(chunkIndex) {
      const slot = ((chunkIndex % L.CHUNK_COUNT) + L.CHUNK_COUNT) % L.CHUNK_COUNT;
      const k0 = chunkIndex * L.ROWS_PER_CHUNK;
      const z0 = chunkIndex * L.CHUNK_LENGTH;
      let blockCount = 0, coinCount = 0, candleCount = 0;
      const bBase = slot * 24, cBase = slot * L.ROWS_PER_CHUNK * 2, candleBase = slot * 12;
      for (let k = k0; k < k0 + L.ROWS_PER_CHUNK; k++) {
        const row = ROWS[k];
        if (!row) continue;
        for (let o = 0; o < row.obstacles.length; o++) {
          const ob = row.obstacles[o];
          if (bBase + blockCount >= L.OBSTACLE_POOL) break;
          scratchPos.set(L.laneX(ob.lane), ob.top / 2, ob.z);
          scratchScale.set(1, Math.max(ob.top, 0.02), 1);
          scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
          blocks.setMatrixAt(bBase + blockCount, scratchMatrix);
          blockCount++;
        }
        for (let c = 0; c < row.coins.length; c++) {
          const coin = row.coins[c];
          scratchPos.set(L.laneX(coin.lane), coin.y + L.COIN_HOVER, coin.z);
          scratchScale.set(1, 1, 1);
          scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
          coins.setMatrixAt(cBase + coinCount, scratchMatrix);
          coinCount++;
        }
      }
      // hide unused slots of this chunk
      for (let i = blockCount; i < 24; i++) blocks.setMatrixAt(bBase + i, HIDE);
      for (let i = coinCount; i < L.ROWS_PER_CHUNK * 2; i++) coins.setMatrixAt(cBase + i, HIDE);
      // candles along both track sides (recycled scenery)
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        scratchPos.set(side * 4.3, 0.28, z0 + 1 + (i >> 1) * 4.4);
        scratchScale.set(1, 1, 1);
        scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
        candles.setMatrixAt(candleBase + i, scratchMatrix);
        candleCount++;
      }
      blocks.instanceMatrix.needsUpdate = true;
      coins.instanceMatrix.needsUpdate = true;
      candles.instanceMatrix.needsUpdate = true;
    }

    function populateTrains() {
      for (let i = 0; i < L.TRAIN_POOL; i++) trains.setMatrixAt(i, HIDE);
      for (let i = 0; i < L.WARNING_POOL; i++) warnings.setMatrixAt(i, HIDE);
      const z0 = Math.max(0, Math.floor(state.z / L.CHUNK_LENGTH) * L.CHUNK_LENGTH - 2 * L.CHUNK_LENGTH);
      const z1 = z0 + L.CHUNK_COUNT * L.CHUNK_LENGTH;
      let t = 0, w = 0;
      for (let i = 0; i < level.trains.length && t < L.TRAIN_POOL; i++) {
        const tr = level.trains[i];
        if (tr.zEnd < z0 || tr.zStart > z1) continue;
        scratchPos.set(L.laneX(tr.lane), L.TRAIN_HEIGHT / 2, (tr.zStart + tr.zEnd) / 2);
        scratchScale.set(1, 1, 1);
        scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
        trains.setMatrixAt(t++, scratchMatrix);
        if (w < L.WARNING_POOL) {
          scratchPos.set(L.laneX(tr.lane) + 2.9, 1.1, tr.zWarn);
          scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
          warnings.setMatrixAt(w++, scratchMatrix);
        }
      }
      trains.instanceMatrix.needsUpdate = true;
      warnings.instanceMatrix.needsUpdate = true;
    }

    let lastChunk = -999;
    function recycleWindow() {
      const current = Math.floor(state.z / L.CHUNK_LENGTH);
      if (current === lastChunk) return;
      lastChunk = current;
      for (let c = current - 2; c < current + 4; c++) {
        if (c >= 0 && c * L.CHUNK_LENGTH < L.LEVEL_LENGTH + L.CHUNK_LENGTH) populateChunk(c);
      }
      populateTrains();
    }
    recycleWindow();

    // warm materials before the run (binding: warm before countdown)
    renderer.compile(scene, camera);

    // ---- input (keyboard + swipe), cleared on blur; paused on tab hide ----
    const raw = { left: false, right: false, jumpPressed: false, jump: false, start: false };
    let leftHeld = false, rightHeld = false;
    function onKeyDown(e) {
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': if (!leftHeld) { raw.left = true; leftHeld = true; } break;
        case 'ArrowRight': case 'KeyD': if (!rightHeld) { raw.right = true; rightHeld = true; } break;
        case 'ArrowUp': case 'KeyW': case 'Space': raw.jumpPressed = true; raw.jump = true; break;
        default: return;
      }
      raw.start = true;
      e.preventDefault();
    }
    function onKeyUp(e) {
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': leftHeld = false; break;
        case 'ArrowRight': case 'KeyD': rightHeld = false; break;
        case 'ArrowUp': case 'KeyW': case 'Space': raw.jump = false; break;
        default:
      }
    }
    function clearInput() {
      leftHeld = rightHeld = false;
      raw.left = raw.right = raw.jumpPressed = raw.jump = false;
    }
    root.addEventListener('keydown', onKeyDown);
    root.addEventListener('keyup', onKeyUp);
    root.addEventListener('blur', clearInput);

    let touchX = 0, touchY = 0;
    function onPointerDown(e) { touchX = e.clientX; touchY = e.clientY; raw.start = true; }
    function onPointerUp(e) {
      const dx = e.clientX - touchX, dy = e.clientY - touchY;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 24) raw.right = true; else if (dx < -24) raw.left = true;
      } else if (dy < -24) {
        raw.jumpPressed = true; raw.jump = true;
      }
      clearTouch();
    }
    function clearTouch() { raw.jump = false; }
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    // ---- fixed-timestep loop: 120 Hz physics, max 4 catch-up steps ----
    let running = false, rafId = 0, lastTime = 0, acc = 0;
    let frameMs = 16.7;
    const camState = { x: 0, y: L.CAMERA_UP, z: -L.CAMERA_BACK };
    const followCamera = (root.PathModel && root.PathModel.followCamera) ||
      ((current, target, dt, rate) => target + (current - target) * Math.exp(-rate * dt));

    function frame(now) {
      rafId = root.requestAnimationFrame(frame);
      const dtReal = Math.max(0, Math.min(0.25, (now - lastTime) / 1000));
      lastTime = now;
      frameMs = frameMs * 0.95 + Math.min(dtReal * 1000, 100) * 0.05;

      RunnerState.applyInput(state, raw);
      raw.left = raw.right = false;
      raw.jumpPressed = false;
      raw.start = false;

      acc += dtReal;
      let steps = 0;
      while (acc >= L.FIXED_STEP && steps < L.MAX_CATCHUP_STEPS) {
        RunnerState.step(state, L.FIXED_STEP);
        acc -= L.FIXED_STEP;
        steps++;
      }
      if (steps === L.MAX_CATCHUP_STEPS && acc >= L.FIXED_STEP) acc = 0;  // drop backlog

      recycleWindow();

      // runner transform (no allocation: object3D setters only)
      runner.position.set(state.lat, state.footY, state.z);
      const tilt = (state.lane === 0 ? -1 : state.lane === 2 ? 1 : 0) * 0.08;
      runner.rotation.z += (tilt - runner.rotation.z) * 0.12;

      // chase camera: 5.5 m back, 3.0 m up, FOV 60, smooth follow, no roll, no bob
      const targetX = state.lat * 0.85;
      const targetY = state.footY * 0.7 + L.CAMERA_UP;
      const targetZ = state.z - L.CAMERA_BACK;
      camState.x = followCamera(camState.x, targetX, dtReal, 6);
      camState.y = followCamera(camState.y, targetY, dtReal, 5);
      camState.z = targetZ;
      camera.position.set(camState.x, camState.y, camState.z);
      camera.lookAt(state.lat * 0.5, 1.25 + state.footY * 0.4, state.z + 9);

      // ground follows the player so the track never ends visually
      ground.position.z = state.z;
      renderer.render(scene, camera);
    }

    function onVisibility() {
      if (root.document && root.document.hidden) {
        pause();
        clearInput();
      } else {
        resume();
      }
    }
    if (root.document && root.document.addEventListener) {
      root.document.addEventListener('visibilitychange', onVisibility);
    }

    // ---- HUD (DOM text is allowed for numbers and captions) ----
    let hud = null;
    if (root.document && root.document.getElementById) {
      hud = root.document.getElementById(options.hudId ?? 'runner-hud');
    }
    function updateHud() {
      if (!hud) return;
      hud.textContent = L.LEVEL_2.name + '  ' + L.LEVEL_2.equation + '  |  ' +
        L.LEVEL_2.domainStart + ' <= x <= ' + L.LEVEL_2.domainEnd + '  ' + L.LEVEL_2.aText +
        '  |  x = ' + (L.LEVEL_2.domainStart + state.z / L.FORWARD_SCALE).toFixed(2) +
        '  speed ' + L.speedAt(state.t).toFixed(1) + ' m/s' +
        '  coins ' + state.coins + '  score ' + state.score +
        (state.finished ? '  FINISH' : '');
    }
    const hudTimer = { id: 0 };

    function start() {
      if (running) return;
      running = true;
      lastTime = 0; acc = 0;
      rafId = root.requestAnimationFrame(frame);
      hudTimer.id = root.setInterval(updateHud, 120);
    }
    function pause() {
      if (!running) return;
      running = false;
      root.cancelAnimationFrame(rafId);
      root.clearInterval(hudTimer.id);
    }
    function resume() {
      if (running) return;
      start();
    }
    function reset() {
      const fresh = RunnerState.createState({ level, seed: state.seed });
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, fresh);
      lastChunk = -999;
      recycleWindow();
      updateHud();
    }
    function resize() {
      const w = canvas.clientWidth || 960, h = canvas.clientHeight || 540;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();

    function getStats() {
      return {
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        frameMs: Math.round(frameMs * 10) / 10,
        fpsEstimate: Math.round(1000 / Math.max(frameMs, 1)),
        z: Math.round(state.z * 10) / 10,
        t: Math.round(state.t * 10) / 10,
        finished: state.finished
      };
    }
    function dispose() {
      pause();
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('keyup', onKeyUp);
      root.removeEventListener('blur', clearInput);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    }

    return { state, level, renderer, scene, camera, start, pause, resume, reset, resize, getStats, dispose, updateHud };
  }

  return Object.freeze({ createRunnerScene, COL });
}));
