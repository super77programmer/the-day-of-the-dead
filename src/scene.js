/*
 * Runner3D scene — renderer, camera, pools, input, HUD and the game loop.
 * Pure logic lives in core.js; this file only draws and drives it.
 *   window.R3D.Scene.create(canvas, options) -> api
 *
 * Controls: A/D or <-/-> lane, W/Up/Space jump, S/Down slide,
 *   P pause, M mute, T recording auto-run, R restart, Esc title,
 *   Space/Enter start or confirm, touch swipe + tap.
 */
(function (root) {
  'use strict';
  const Core = root.R3D.Core;
  const Art = root.R3D.Art;
  const THREE = root.THREE;
  if (!Core || !Art || !THREE) throw new Error('R3D.Scene requires Core, Art and three.js');

  const LANE_X = [-2.4, 0, 2.4];
  const POOL = Object.freeze({ coin: 192, obstacle: 64, train: 8, banner: 64, petal: 64 });
  const VIEW = Object.freeze({ ahead: 110, behind: 16 });
  const CAM_BACK = 5.5;
  const CAM_UP = 3.0;
  const CAM_FOV = 60;
  const CHUNK_LEN = 24;
  const CHUNKS = 6;

  /* ------------------------------------------------------------------ */
  /* tiny DOM helper                                                     */
  /* ------------------------------------------------------------------ */
  function el(tag, cls, parent, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  /* ------------------------------------------------------------------ */
  /* Audio — tiny WebAudio blips, created on first gesture               */
  /* ------------------------------------------------------------------ */
  function createAudio() {
    let ctx = null;
    let muted = false;
    function ensure() {
      if (muted) return null;
      if (!ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function beep(freq, dur, type, vol, slideTo) {
      const c = ensure();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.1, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur + 0.03);
    }
    return {
      beep,
      unlock() { ensure(); },
      toggleMute() { muted = !muted; if (ctx && muted) ctx.suspend(); else if (ctx) ctx.resume(); return muted; },
      isMuted() { return muted; }
    };
  }

  /* ------------------------------------------------------------------ */
  /* HUD — all numbers are DOM text, styled by hud.css                   */
  /* ------------------------------------------------------------------ */
  function createHud(meta) {
    const host = el('div', 'r3d-hud');
    const math = el('div', 'r3d-panel r3d-math', host);
    el('div', 'r3d-kicker', math, 'LEVEL 2 · THE PARABOLA ARCH');
    el('div', 'r3d-eq', math, meta.equation);
    el('div', 'r3d-line', math, `domain: ${meta.domain}`);
    el('div', 'r3d-line', math, `a = ${meta.a} · vertex (${meta.vertex[0]}, ${meta.vertex[1]})`);
    const scaleLine = el('div', 'r3d-line', math, '');
    const xLine = el('div', 'r3d-line r3d-xline', math, '');

    const stats = el('div', 'r3d-panel r3d-stats', host);
    const s1 = el('div', 'r3d-line', stats, '');
    const s2 = el('div', 'r3d-line', stats, '');

    const caption = el('div', 'r3d-caption', host);
    const warn = el('div', 'r3d-caption r3d-warn', host);
    const rec = el('div', 'r3d-rec', host, 'REC · invincible auto-run');
    const keys = el('div', 'r3d-keys', host,
      'A/D or ←/→ lane · W/↑/Space jump · S/↓ slide · P pause · M mute · T recording · R restart');
    const overlay = el('div', 'r3d-overlay', host);
    overlay.hidden = true;

    const cache = new Map();
    function setText(node, key, text) {
      if (cache.get(key) !== text) {
        cache.set(key, text);
        node.textContent = text;
      }
    }

    function clearOverlay() {
      while (overlay.firstChild) overlay.removeChild(overlay.firstChild);
      overlay.hidden = true;
    }

    function card(children) {
      clearOverlay();
      overlay.hidden = false;
      const box = el('div', 'r3d-card', overlay);
      for (const c of children) {
        if (typeof c === 'string') el('div', 'r3d-card-line', box, c);
        else box.appendChild(c);
      }
      return box;
    }

    function button(label, onClick) {
      const b = el('button', 'r3d-btn', null, label);
      b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
      return b;
    }

    function showTitle(crashCount) {
      const lines = [];
      lines.push(el('div', 'r3d-card-title', null, 'DAY OF THE DEAD RUNNER'));
      lines.push(el('div', 'r3d-card-sub', null, 'LEVEL 2 — THE PARABOLA ARCH'));
      lines.push(el('div', 'r3d-eq-big', null, `${meta.equation}   ·   ${meta.domain}`));
      lines.push(el('div', 'r3d-working', null,
        `working: f(x) = -0.5(x-6)² + 4 on ${meta.domain}; block top = 0.30 × f(x) → 0.60 m … 1.20 m`));
      lines.push(el('div', 'r3d-working', null, '56 s timed route · 6 repeats · obstacles follow the curve'));
      const list = el('ul', 'r3d-controls', null);
      for (const item of [
        'A / D or ← / → — change lane (0.22 s)',
        'W / ↑ / Space — jump (apex 1.45 m, 0.72 s)',
        'S / ↓ — slide (0.70 s)',
        'P pause · M mute · R restart · Esc title',
        'T — recording auto-run (invincible) for the maths video'
      ]) el('li', null, list, item);
      lines.push(list);
      lines.push(button('PLAY  (Space / Enter)', () => root.dispatchEvent(new CustomEvent('r3d:play'))));
      if (crashCount >= 3) {
        lines.push(el('div', 'r3d-hint', null, 'Tip: press T for the invincible recording auto-run.'));
      }
      card(lines);
    }

    function showPaused() {
      card([
        el('div', 'r3d-card-title', null, 'PAUSED'),
        el('div', 'r3d-card-line', null, 'P or click to resume · Esc for title')
      ]);
    }

    function showCrash(state, crashCount) {
      const lines = [
        el('div', 'r3d-card-title r3d-pink', null, 'CRASHED'),
        el('div', 'r3d-card-line', null,
          `t = ${state.t.toFixed(1)} s · distance ${state.d.toFixed(1)} m`),
        el('div', 'r3d-card-line', null, `score ${state.score} · coins ${state.coins}`),
        el('div', 'r3d-card-line', null, 'R / Enter: restart · Esc: title')
      ];
      if (crashCount >= 3) {
        lines.push(el('div', 'r3d-hint', null, 'Tip: press T for the invincible recording auto-run.'));
      }
      lines.push(button('RESTART', () => root.dispatchEvent(new CustomEvent('r3d:restart'))));
      card(lines);
    }

    function showFinish(state) {
      card([
        el('div', 'r3d-card-title r3d-gold', null, 'LEVEL 2 COMPLETE!'),
        el('div', 'r3d-card-line', null, `time ${state.t.toFixed(1)} / 56 s · distance ${state.d.toFixed(1)} m`),
        el('div', 'r3d-card-line', null, `score ${state.score} · coins ${state.coins} · hits ${state.hits}`),
        el('div', 'r3d-working', null, `working: block top = 0.30 × f(x) → 0.60 m … 1.20 m (${meta.domain})`),
        el('div', 'r3d-card-line', null, 'R: play again · Esc: title'),
        button('PLAY AGAIN', () => root.dispatchEvent(new CustomEvent('r3d:restart')))
      ]);
    }

    return {
      host,
      overlay,
      caption,
      warn,
      rec,
      button,
      card,
      clearOverlay,
      showTitle,
      showPaused,
      showCrash,
      showFinish,
      update(state, info) {
        setText(scaleLine, 'scale', info.recording
          ? 'scale: block top = 0.30 × f(x)  ·  REC'
          : 'scale: block top = 0.30 × f(x)');
        setText(xLine, 'x', info.xText);
        setText(s1, 's1', `score ${state.score} · coins ${state.coins} · lives ${info.livesText}`);
        setText(s2, 's2',
          `t ${state.t.toFixed(1)} / 56 s · ${Core.speedAtTime(state.t).toFixed(1)} m/s · draws ${info.draws}/100`);
        setText(caption, 'caption', info.caption);
        setText(warn, 'warn', info.warn);
        rec.hidden = !info.recording;
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Scene                                                               */
  /* ------------------------------------------------------------------ */
  function create(canvas, options) {
    options = options || {};
    const level = Core.buildLevel();
    const meta = level.meta;

    /* renderer ------------------------------------------------------- */
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 1.5));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(new THREE.Color(Art.palette.night), 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(Art.palette.night, 45, 300);

    const camera = new THREE.PerspectiveCamera(CAM_FOV, 16 / 9, 0.1, 900);
    camera.position.set(0, 3.6, -8);
    camera.lookAt(0, 2.2, 12);

    /* lights — warm materials before the countdown (no shadows) ------ */
    scene.add(new THREE.HemisphereLight(0x9a8fe0, 0x2a2340, 0.8));
    const key = new THREE.DirectionalLight(0xffd9a0, 0.6);
    key.position.set(-24, 46, -18);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff8ec8, 0.25);
    rim.position.set(20, 18, 30);
    scene.add(rim);

    /* level visuals -------------------------------------------------- */
    scene.add(Art.makeSky());
    scene.add(Art.makeScenery(level.seed));

    const chunks = [];
    for (let i = 0; i < CHUNKS; i++) {
      const c = Art.makeChunk();
      c.position.z = i * CHUNK_LEN;
      scene.add(c);
      chunks.push(c);
    }

    const runner = Art.makeRunner();
    scene.add(runner);

    /* rails through every profile crown */
    const railParts = [];
    for (const row of level.rows) {
      if (row.kind !== 'profile') continue;
      const pts = row.obstacles.map(o => ({ x: LANE_X[o.lane], y: o.height + 0.07, z: row.d }));
      const tube = Art.makeRail(pts);
      if (tube.geometry) railParts.push(tube.geometry);
    }
    if (railParts.length) {
      const railGeo = Art.mergeGeometries(railParts);
      scene.add(new THREE.Mesh(railGeo, Art.materials.rail));
    }

    /* instanced pools */
    const coins = new THREE.InstancedMesh(Art.coinGeometry(), Art.materials.lambert, POOL.coin);
    const blocks = new THREE.InstancedMesh(Art.blockGeometry(), Art.materials.lambert, POOL.obstacle);
    const trains = new THREE.InstancedMesh(Art.trainGeometry(), Art.materials.lambert, POOL.train);
    const cloths = new THREE.InstancedMesh(Art.bannerClothGeometry(), Art.materials.papel || Art.materials.lambert, POOL.banner);
    const posts = new THREE.InstancedMesh(Art.bannerPostsGeometry(), Art.materials.lambert, POOL.banner);
    const petals = new THREE.InstancedMesh(
      Art.petalGeometry(),
      new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      POOL.petal
    );
    for (const m of [coins, blocks, trains, cloths, posts]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
    }
    petals.frustumCulled = false;
    scene.add(petals);

    /* signs: one instanced board + one instanced face (same texture) */
    const signTexMat = new THREE.MeshLambertMaterial({ map: Art.signTexture(meta) });
    const signBoards = new THREE.InstancedMesh(Art.signGeometry(), Art.materials.lambert, 6);
    const signFaces = new THREE.InstancedMesh(Art.signFaceGeometry(), signTexMat, 6);
    signBoards.frustumCulled = false;
    signFaces.frustumCulled = false;
    let signIdx = 0;
    const dummy = new THREE.Object3D();
    for (const row of level.rows) {
      if (row.kind !== 'profile' || signIdx >= 6) continue;
      const side = signIdx % 2 === 0 ? -1 : 1;
      dummy.position.set(side * 4.9, 0, row.d - 3.2);
      dummy.rotation.set(0, Math.PI + side * 0.55, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      signBoards.setMatrixAt(signIdx, dummy.matrix);
      signFaces.setMatrixAt(signIdx, dummy.matrix);
      signIdx++;
    }
    signBoards.count = signIdx;
    signFaces.count = signIdx;
    signBoards.instanceMatrix.needsUpdate = true;
    signFaces.instanceMatrix.needsUpdate = true;
    scene.add(signBoards, signFaces);

    /* title gantry + finish gate */
    const titleCard = Art.makeTitleCard(meta);
    titleCard.position.set(0, 0, 3);
    titleCard.rotation.y = Math.PI;
    scene.add(titleCard);
    const gate = Art.makeOfrendaGate();
    gate.position.set(0, 0, level.endDistance);
    scene.add(gate);

    /* petals: base data for drifting animation */
    const petalData = [];
    for (let i = 0; i < POOL.petal; i++) {
      petalData.push({
        x0: (i % 2 === 0 ? -1 : 1) * (0.8 + ((i * 37) % 100) / 100 * 5.5),
        z0: ((i * 53) % 100) / 100 * 90,
        y0: ((i * 29) % 100) / 100 * 5,
        phase: i * 0.61
      });
    }

    /* HUD ------------------------------------------------------------- */
    const hud = createHud(meta);
    (options.hudParent || document.body).appendChild(hud.host);

    /* input ----------------------------------------------------------- */
    const edges = { left: false, right: false, jump: false, slide: false };
    const audio = createAudio();
    let phase = 'title';            /* title | countdown | running | crashed | finished */
    let paused = false;
    let recording = false;
    let crashCount = 0;
    let countdownEnds = 0;
    let countdownStep = -1;
    let plan = null;
    let planIdx = 0;
    let warnedRows = new Set();
    let collectedCache = { arr: null, set: null };
    let lastX = 4;
    let lastRep = 0;
    let frameNo = 0;
    let lastDraws = 0;
    let captionText = '';
    let raf = 0;
    let disposed = false;

    let ticker = { state: Core.createGame(level), acc: 0 };

    function ensurePlan() {
      if (plan) return plan;
      plan = Core.planRoute(level);
      planIdx = 0;
      return plan;
    }

    /* phase transitions ---------------------------------------------- */
    function toTitle() {
      phase = 'title';
      paused = false;
      recording = false;
      ticker = { state: Core.createGame(level), acc: 0 };
      hud.showTitle(crashCount);
      hud.warn.textContent = '';
      camera.position.set(0, 3.6, -8);
      camera.lookAt(0, 2.2, 12);
    }

    function startRun(wantRecording) {
      audio.unlock();
      recording = !!wantRecording;
      let state;
      if (recording) {
        ensurePlan();
        state = Core.createGame(level, { lives: Number.MAX_SAFE_INTEGER });
        planIdx = 0;
      } else {
        state = Core.createGame(level);
      }
      ticker = { state, acc: 0 };
      warnedRows = new Set();
      collectedCache = { arr: null, set: null };
      hud.clearOverlay();
      captionText = '';
      phase = 'countdown';
      countdownEnds = performance.now() + 3000;
      countdownStep = -1;
      /* warm the pipeline before the countdown (one compile, then frames) */
      renderer.compile(scene, camera);
      renderer.render(scene, camera);
    }

    function showCrashCard() {
      phase = 'crashed';
      crashCount++;
      hud.showCrash(ticker.state, crashCount);
    }

    function showFinishCard() {
      phase = 'finished';
      hud.showFinish(ticker.state);
      audio.beep(523, 0.14, 'triangle', 0.12);
      setTimeout(() => audio.beep(659, 0.14, 'triangle', 0.12), 130);
      setTimeout(() => audio.beep(784, 0.28, 'triangle', 0.14), 260);
    }

    function togglePause() {
      if (phase !== 'running' && phase !== 'countdown') return;
      paused = !paused;
      if (paused) hud.showPaused();
      else hud.clearOverlay();
    }

    function toggleRecording() {
      if (recording && phase === 'running') { toTitle(); return; }
      startRun(true);
    }

    function playAgain() { startRun(recording); }

    /* key handling ---------------------------------------------------- */
    function onKey(e) {
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();
      if (e.repeat) return;
      audio.unlock();

      if (code === 'KeyM') { audio.toggleMute(); return; }
      if (code === 'Escape') { toTitle(); return; }
      if (code === 'KeyT') { toggleRecording(); return; }
      if (code === 'KeyP') { togglePause(); return; }
      if (code === 'KeyR') {
        if (phase === 'title') startRun(false); else startRun(recording);
        return;
      }

      const confirm = code === 'Space' || code === 'Enter' || code === 'NumpadEnter';
      if (confirm) {
        if (phase === 'title') { startRun(false); return; }
        if (phase === 'crashed' || phase === 'finished') { playAgain(); return; }
        if (paused) { togglePause(); return; }
      }

      if (phase !== 'running' || paused) return;
      if (code === 'ArrowLeft' || code === 'KeyA') edges.left = true;
      else if (code === 'ArrowRight' || code === 'KeyD') edges.right = true;
      else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') edges.jump = true;
      else if (code === 'ArrowDown' || code === 'KeyS') edges.slide = true;
    }

    function onBlur() {
      edges.left = edges.right = edges.jump = edges.slide = false;
    }

    function onVisibility() {
      if (document.hidden && phase === 'running' && !paused) togglePause();
    }

    /* touch: swipe + tap ---------------------------------------------- */
    let touch = null;
    function onTouchStart(e) {
      audio.unlock();
      const t = e.changedTouches[0];
      touch = { x: t.clientX, y: t.clientY, t: performance.now() };
    }
    function onTouchEnd(e) {
      if (!touch) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touch.x;
      const dy = t.clientY - touch.y;
      touch = null;
      const mag = Math.max(Math.abs(dx), Math.abs(dy));
      if (mag < 24) {
        /* tap: start / confirm, or jump during a run */
        if (phase === 'title') startRun(false);
        else if (phase === 'crashed' || phase === 'finished') playAgain();
        else if (paused) togglePause();
        else if (phase === 'running') edges.jump = true;
        return;
      }
      if (phase !== 'running' || paused) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) edges.right = true; else edges.left = true;
      } else if (dy < 0) edges.jump = true;
      else edges.slide = true;
    }

    function onDocClick(e) {
      if (paused && phase === 'running') { togglePause(); return; }
      if (phase === 'title' && e.target === canvas) startRun(false);
    }

    root.addEventListener('keydown', onKey);
    root.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('click', onDocClick);
    root.addEventListener('r3d:play', () => startRun(false));
    root.addEventListener('r3d:restart', () => startRun(recording));

    /* pool sync -------------------------------------------------------- */
    const blockColors = [
      new THREE.Color(Art.palette.wood),
      new THREE.Color(Art.palette.marigoldDeep),
      new THREE.Color(Art.palette.papelPink),
      new THREE.Color(Art.palette.woodDark)
    ];

    function syncPools(state, time) {
      const d = state.d;

      /* coins */
      if (collectedCache.arr !== state.coinsCollected) {
        collectedCache = { arr: state.coinsCollected, set: new Set(state.coinsCollected) };
      }
      const collected = collectedCache.set;
      let slot = 0;
      for (const c of level.coins) {
        if (slot >= POOL.coin) break;
        if (c.d < d - 8 || c.d > d + VIEW.ahead) continue;
        if (collected.has(c.id)) continue;
        dummy.position.set(LANE_X[c.lane], c.y, c.d);
        dummy.rotation.set(0, time * 2.1 + c.id * 0.7, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        coins.setMatrixAt(slot, dummy.matrix);
        slot++;
      }
      coins.count = slot;
      coins.instanceMatrix.needsUpdate = true;

      /* blocks: profile blocks + filler barriers (unit geometry scaled) */
      let bslot = 0;
      for (const row of level.rows) {
        if (row.d < d - VIEW.behind || row.d > d + VIEW.ahead) continue;
        if (row.kind !== 'profile' && row.kind !== 'barrier') continue;
        for (const obs of row.obstacles) {
          if (bslot >= POOL.obstacle) break;
          dummy.position.set(LANE_X[obs.lane], 0, row.d);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1.6, obs.height, row.half * 2);
          dummy.updateMatrix();
          blocks.setMatrixAt(bslot, dummy.matrix);
          blocks.setColorAt(bslot, blockColors[(row.id + obs.lane) % blockColors.length]);
          bslot++;
        }
      }
      blocks.count = bslot;
      blocks.instanceMatrix.needsUpdate = true;
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;

      /* trains */
      let tslot = 0;
      for (const row of level.rows) {
        if (row.kind !== 'train') continue;
        if (row.d < d - VIEW.behind || row.d > d + VIEW.ahead) continue;
        if (tslot >= POOL.train) break;
        dummy.position.set(LANE_X[row.obstacles[0].lane], 0, row.d);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trains.setMatrixAt(tslot++, dummy.matrix);
      }
      trains.count = tslot;
      trains.instanceMatrix.needsUpdate = true;

      /* banners */
      let cslot = 0;
      for (const row of level.rows) {
        if (row.kind !== 'banner') continue;
        if (row.d < d - VIEW.behind || row.d > d + VIEW.ahead) continue;
        for (const obs of row.obstacles) {
          if (cslot >= POOL.banner) break;
          dummy.position.set(LANE_X[obs.lane], 0, row.d);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          cloths.setMatrixAt(cslot, dummy.matrix);
          posts.setMatrixAt(cslot, dummy.matrix);
          cslot++;
        }
      }
      cloths.count = cslot;
      posts.count = cslot;
      cloths.instanceMatrix.needsUpdate = true;
      posts.instanceMatrix.needsUpdate = true;

      /* petals drift around the runner */
      for (let i = 0; i < POOL.petal; i++) {
        const p = petalData[i];
        const span = 90;
        const z = (((p.z0 + time * 0.7) % span) + span) % span + d - 24;
        const y = (((p.y0 - time * 0.45) % 5) + 5) % 5 + 0.25;
        const x = p.x0 + Math.sin(time * 0.9 + p.phase) * 0.8;
        dummy.position.set(x, y, z);
        dummy.rotation.set(time * 1.4 + p.phase, p.phase, time * 0.8);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;

      /* recycled ground chunks */
      const minZ = d - VIEW.behind;
      const maxZ = d + VIEW.ahead + CHUNK_LEN;
      for (const c of chunks) {
        while (c.position.z + CHUNK_LEN < minZ) c.position.z += CHUNKS * CHUNK_LEN;
        while (c.position.z > maxZ) c.position.z -= CHUNKS * CHUNK_LEN;
      }
    }

    /* runner pose ------------------------------------------------------ */
    let runPhase = 0;
    let squashT = 0;
    function updateRunner(dt, state, time) {
      const lat = Core.latAt(state);
      runner.position.set(lat, state.offset, state.d);
      const parts = runner.userData.parts;
      const sliding = state.slideT > 0;

      if (sliding) {
        runner.rotation.x = -1.12;
        runner.position.y = state.offset;
        parts.legL.rotation.x = 0.5;
        parts.legR.rotation.x = 0.2;
        parts.armL.rotation.x = -0.4;
        parts.armR.rotation.x = -0.6;
      } else {
        runner.rotation.x = 0;
        runner.position.y = state.offset;
        if (state.airborne) {
          parts.legL.rotation.x = -0.75;
          parts.legR.rotation.x = -0.35;
          parts.armL.rotation.x = -1.3;
          parts.armR.rotation.x = -1.0;
        } else if (phase === 'running' || phase === 'countdown') {
          runPhase += dt * (Core.speedAtTime(state.t) * 1.7);
          const s = Math.sin(runPhase);
          const s2 = Math.sin(runPhase + Math.PI);
          parts.legL.rotation.x = s * 0.85;
          parts.legR.rotation.x = s2 * 0.85;
          parts.armL.rotation.x = s2 * 0.7;
          parts.armR.rotation.x = s * 0.7;
        }
      }

      if (squashT > 0) {
        squashT = Math.max(0, squashT - dt);
        const k = squashT / 0.14;
        runner.scale.set(1 + 0.12 * k, 1 - 0.22 * k, 1 + 0.12 * k);
      } else {
        runner.scale.set(1, 1, 1);
      }
      runner.visible = phase !== 'title';
    }

    /* camera ------------------------------------------------------------ */
    let smoothX = 0;
    function updateCamera(dt, state) {
      if (phase === 'title') {
        camera.position.set(Math.sin(performance.now() * 0.00012) * 1.5, 3.6, -8);
        camera.lookAt(0, 2.4, 14);
        return;
      }
      const targetX = Core.latAt(state);
      smoothX += (targetX - smoothX) * Math.min(1, dt * 7);
      camera.position.set(smoothX, CAM_UP, state.d - CAM_BACK);
      camera.lookAt(smoothX, 1.35, state.d + 9);
    }

    /* events + warnings -------------------------------------------------- */
    function handleEvents(events) {
      for (const ev of events) {
        if (ev === 'jump') audio.beep(340, 0.12, 'square', 0.05, 640);
        else if (ev === 'land') { squashT = 0.14; audio.beep(90, 0.06, 'triangle', 0.06); }
        else if (ev === 'slide') audio.beep(220, 0.1, 'sawtooth', 0.03, 120);
        else if (ev === 'pickup') audio.beep(880, 0.07, 'sine', 0.07, 1320);
        else if (ev === 'hit' && !recording) audio.beep(160, 0.25, 'sawtooth', 0.12, 60);
      }
    }

    function trainWarning(state) {
      if (state.status !== 'running') return '';
      let show = false;
      for (const row of level.rows) {
        if (row.kind !== 'train') continue;
        const tEntry = Core.timeAtDistance(row.d - row.half);
        if (state.t >= tEntry - 1.2 && state.t < tEntry) {
          show = true;
          if (!warnedRows.has(row.id)) {
            warnedRows.add(row.id);
            audio.beep(660, 0.1, 'square', 0.07);
            setTimeout(() => audio.beep(660, 0.1, 'square', 0.07), 160);
          }
        }
      }
      return show ? 'TRAIN AHEAD — change lane!' : '';
    }

    /* maths readout ------------------------------------------------------ */
    function mathsReadout(d) {
      for (let k = 0; k < 6; k++) {
        const start = 40 + k * 86;
        if (d >= start && d <= start + 12) {
          lastX = 4 + (d - start) / 3;
          lastRep = k + 1;
          break;
        }
      }
      const repText = lastRep === 0 ? '–' : String(lastRep);
      return `x = ${lastX.toFixed(2)} · repeat ${repText}/6`;
    }

    /* main loop ---------------------------------------------------------- */
    let lastTime = performance.now();

    function planInputFor(state) {
      if (!recording || !plan || !plan.ok) return null;
      while (planIdx < plan.inputs.length && plan.inputs[planIdx].t < state.t - 1e-9) planIdx++;
      const inp = plan.inputs[planIdx];
      if (!inp) return {};
      /* fire on the step whose end reaches the input time (same rule as simulatePlan) */
      if (state.t + Core.FIXED_STEP >= inp.t - 1e-9) {
        planIdx++;
        if (inp.action === 'jump') return { jump: true };
        if (inp.action === 'slide') return { slide: true };
        if (/^lane[012]$/.test(inp.action)) {
          const target = Number(inp.action.slice(4));
          return target < state.lane ? { left: true } : { right: true };
        }
        return {};
      }
      return {};
    }

    function frame(now) {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      frameNo++;
      let dt = (now - lastTime) / 1000;
      lastTime = now;
      if (dt < 0) dt = 0;
      if (dt > 0.25) dt = 0.25;

      if (phase === 'countdown' && !paused) {
        const left = countdownEnds - now;
        const step = Math.ceil(left / 1000);
        if (step !== countdownStep && step > 0) {
          countdownStep = step;
          captionText = step > 3 ? '' : String(Math.min(3, step));
          if (step <= 3) audio.beep(500, 0.08, 'square', 0.08);
        }
        if (left <= 500 && captionText !== 'GO!') {
          captionText = 'GO!';
          audio.beep(760, 0.16, 'square', 0.1);
        }
        if (left <= 0) {
          phase = 'running';
          captionText = '';
        }
      }

      if (phase === 'running' && !paused) {
        const steps = Core.tick(ticker, dt);
        for (let i = 0; i < steps; i++) {
          const planInput = planInputFor(ticker.state);
          const input = planInput !== null
            ? planInput
            : { left: edges.left, right: edges.right, jump: edges.jump, slide: edges.slide };
          edges.left = edges.right = edges.jump = edges.slide = false;
          ticker.state = Core.step(ticker.state, input, Core.FIXED_STEP);
          handleEvents(ticker.state.events);
        }
        if (ticker.state.status === 'crashed') showCrashCard();
        else if (ticker.state.status === 'finished') showFinishCard();
      }

      const state = ticker.state;
      const warnText = (phase === 'running' && !paused) ? trainWarning(state) : '';

      updateCamera(dt, state);
      updateRunner(dt, state, now / 1000);
      syncPools(state, now / 1000);
      renderer.render(scene, camera);
      lastDraws = renderer.info.render.calls;

      hud.update(state, {
        caption: (phase === 'running' || phase === 'countdown') && !paused ? captionText : '',
        warn: warnText,
        xText: mathsReadout(state.d),
        livesText: recording ? '∞' : '♥'.repeat(Math.max(0, state.lives)),
        draws: lastDraws,
        recording
      });
    }

    /* resize -------------------------------------------------------------- */
    function resize() {
      const w = root.innerWidth || canvas.clientWidth || 960;
      const h = root.innerHeight || canvas.clientHeight || 540;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    root.addEventListener('resize', resize);
    resize();

    /* kick off (plan pre-compute for T-mode after first paint) ------------ */
    toTitle();
    setTimeout(() => { if (!disposed) ensurePlan(); }, 120);
    raf = requestAnimationFrame(frame);

    return {
      start: startRun,
      toTitle,
      togglePause,
      toggleRecording,
      getState: () => ticker.state,
      getPhase: () => phase,
      getDrawCalls: () => lastDraws,
      getRenderer: () => renderer,
      dispose() {
        disposed = true;
        cancelAnimationFrame(raf);
        root.removeEventListener('keydown', onKey);
        root.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('touchstart', onTouchStart);
        canvas.removeEventListener('touchend', onTouchEnd);
        document.removeEventListener('click', onDocClick);
        root.removeEventListener('resize', resize);
        hud.host.remove();
        renderer.dispose();
      }
    };
  }

  root.R3D = root.R3D || {};
  root.R3D.Scene = Object.freeze({ create, LANE_X, POOL, VIEW, CAM_BACK, CAM_UP, CAM_FOV });
}(window));
