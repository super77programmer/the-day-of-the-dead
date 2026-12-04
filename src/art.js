/*
 * R3D Art & Polish - procedural 3D art for the Day of the Dead runner.
 * Role: Art (arena-api/r3d-art). Owner file: src/art.js ONLY.
 *
 * Contract (R3D_CONTRACT.md, binding):
 *   window.R3D.Art = { makeRunner(), makeCoin(), makeBarrier(), makeBanner(),
 *                      makeTrain(), makeCart(), makeScenery(seed), makeSky(),
 *                      makeRail(pointsFn), palette }
 *   Every make* returns a THREE.Object3D (or InstancedMesh) with documented unit
 *   sizes. 1 unit = 1 metre; lane width 2.2 m, lanes at -2.4, 0, +2.4 m.
 *   Marigold orange / papel picado pink / night-blue Day of the Dead look,
 *   dusk sky, night cemetery lane, candles, petals. All procedural: NO external
 *   assets, NO texture files (no .map on any material). Low draw calls via
 *   InstancedMesh and shared geometry/materials.
 *
 * Task additions (Art polish): curve-shaped obstacle blocks whose heights trace
 * y = f(x) with marigold and papel picado materials (makeCurveRow), a night
 * cemetery lane backdrop (makeScenery), lighting (makeLighting), fog (makeFog)
 * and emissive candles. Draw calls stay under the binding cap of 100 for the
 * runner; triangles under 150k.
 *
 * No Arabic anywhere. English only. Free tools only (three.js r149 UMD).
 */
(function () {
  'use strict';

  // THREE is provided by vendor/three.min.js (browser global) or required
  // directly in the headless Node test (same vendor file, unmodified).
  const THREE = (typeof window !== 'undefined' && window.THREE)
    || (typeof globalThis !== 'undefined' && globalThis.THREE)
    || (typeof require === 'function' ? require('../vendor/three.min.js') : null);
  if (!THREE) throw new Error('R3D.Art requires THREE (vendor/three.min.js)');

  /* ------------------------------------------------------------------ *
   * Palette - Marigold orange / papel picado pink / night-blue DoD look.
   * ------------------------------------------------------------------ */
  const palette = Object.freeze({
    nightBlue: 0x161a3a,        // deep night blue (fog / ground base)
    nightSkyTop: 0x070a1f,      // near-black indigo at the zenith
    nightSkyMid: 0x241a45,      // dusk purple band
    nightSkyLow: 0x5a2f5e,      // warm dusk glow near the horizon
    marigold: 0xff9a3c,         // marigold orange (main obstacle material)
    marigoldDark: 0xc25a12,     // marigold shade / emissive base
    marigoldGlow: 0xffd166,     // marigold highlight / coin glow
    papelPicado: 0xf472b6,      // papel picado pink (banner material)
    papelPicadoDark: 0x9c2f6e,  // papel picado shade
    candle: 0xffe6bf,           // candle wax
    candleGlow: 0xffb347,       // candle flame body
    candleEmissive: 0xff7a18,   // candle flame emissive core
    gold: 0xffc857,             // glowing rail / arch
    stone: 0x51566f,            // tombstone
    stoneDark: 0x2c2f44,        // tombstone shade
    ground: 0x10132b,           // cemetery ground
    moss: 0x2c3a26,             // mossy ground edge
    ink: 0x0c0a18,              // darkest shadow
    skin: 0xf2c79a,             // runner skin
    body: 0x2a3566              // runner night-blue body
  });

  /* ------------------------------------------------------------------ *
   * Shared materials (created once, reused to keep material count low).
   * No textures: every material has map === undefined (all procedural).
   * ------------------------------------------------------------------ */
  const mats = {};
  function mat(key, build) {
    if (!mats[key]) mats[key] = build();
    return mats[key];
  }
  const M = {
    marigold: () => mat('marigold', () => new THREE.MeshStandardMaterial({
      color: palette.marigold, emissive: palette.marigoldDark, emissiveIntensity: 0.18,
      roughness: 0.65, metalness: 0.0 })) ,
    marigoldGlow: () => mat('marigoldGlow', () => new THREE.MeshStandardMaterial({
      color: palette.marigoldGlow, emissive: palette.marigoldGlow, emissiveIntensity: 0.85,
      roughness: 0.4, metalness: 0.1 })) ,
    marigoldDark: () => mat('marigoldDark', () => new THREE.MeshStandardMaterial({
      color: palette.marigoldDark, emissive: palette.marigoldDark, emissiveIntensity: 0.22,
      roughness: 0.6, metalness: 0.0 })) ,
    papel: () => mat('papel', () => new THREE.MeshStandardMaterial({
      color: palette.papelPicado, emissive: palette.papelPicadoDark, emissiveIntensity: 0.12,
      roughness: 0.7, metalness: 0.0, side: THREE.DoubleSide })) ,
    candle: () => mat('candle', () => new THREE.MeshStandardMaterial({
      color: palette.candle, emissive: palette.candleGlow, emissiveIntensity: 0.35,
      roughness: 0.6, metalness: 0.0 })) ,
    flame: () => mat('flame', () => new THREE.MeshStandardMaterial({
      color: palette.candleGlow, emissive: palette.candleEmissive, emissiveIntensity: 1.4,
      roughness: 0.3, metalness: 0.0 })) ,
    stone: () => mat('stone', () => new THREE.MeshStandardMaterial({
      color: palette.stone, emissive: palette.stoneDark, emissiveIntensity: 0.06,
      roughness: 0.95, metalness: 0.0 })) ,
    ground: () => mat('ground', () => new THREE.MeshStandardMaterial({
      color: palette.ground, emissive: palette.nightBlue, emissiveIntensity: 0.05,
      roughness: 1.0, metalness: 0.0 })) ,
    moss: () => mat('moss', () => new THREE.MeshStandardMaterial({
      color: palette.moss, emissive: palette.ink, emissiveIntensity: 0.05,
      roughness: 1.0, metalness: 0.0 })) ,
    gold: () => mat('gold', () => new THREE.MeshStandardMaterial({
      color: palette.gold, emissive: palette.gold, emissiveIntensity: 1.1,
      roughness: 0.3, metalness: 0.2 })) ,
    body: () => mat('body', () => new THREE.MeshStandardMaterial({
      color: palette.body, emissive: palette.nightBlue, emissiveIntensity: 0.12,
      roughness: 0.6, metalness: 0.1 })) ,
    skin: () => mat('skin', () => new THREE.MeshStandardMaterial({
      color: palette.skin, emissive: palette.ink, emissiveIntensity: 0.05,
      roughness: 0.7, metalness: 0.0 })) ,
    trainBody: () => mat('trainBody', () => new THREE.MeshStandardMaterial({
      color: 0x39406e, emissive: palette.nightBlue, emissiveIntensity: 0.1,
      roughness: 0.5, metalness: 0.3 })) ,
    window: () => mat('window', () => new THREE.MeshStandardMaterial({
      color: palette.gold, emissive: palette.gold, emissiveIntensity: 1.0,
      roughness: 0.2, metalness: 0.4 })) ,
    post: () => mat('post', () => new THREE.MeshStandardMaterial({
      color: palette.stoneDark, emissive: palette.ink, emissiveIntensity: 0.05,
      roughness: 0.9, metalness: 0.0 })) ,
    sky: () => mat('sky', () => new THREE.MeshBasicMaterial({
      vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: true })) ,
    stars: () => mat('stars', () => new THREE.PointsMaterial({
      color: 0xfff2d6, size: 0.9, sizeAttenuation: true, transparent: true, opacity: 0.9, fog: false }))
  };

  /* ------------------------------------------------------------------ *
   * Geometry cache (shared so repeated make* calls reuse one geometry).
   * ------------------------------------------------------------------ */
  const geo = {};
  function geom(key, build) {
    if (!geo[key]) geo[key] = build();
    return geo[key];
  }
  const boxUnit = () => geom('boxUnit', () => new THREE.BoxGeometry(1, 1, 1));
  const candleGeo = () => geom('candle', () => {
    const g = new THREE.CylinderGeometry(0.10, 0.12, 0.62, 10);
    g.translate(0, 0.31, 0); // base on the ground
    return g;
  });
  const flameGeo = () => geom('flame', () => {
    const g = new THREE.SphereGeometry(0.13, 10, 8);
    g.scale(1, 1.5, 1);
    g.translate(0, 0.62 + 0.13, 0);
    return g;
  });
  const tombGeo = () => geom('tomb', () => {
    // A simple tombstone: a rounded-top slab built from a box + a half cylinder.
    const g = new THREE.BoxGeometry(0.7, 1.0, 0.22);
    g.translate(0, 0.5, 0);
    return g;
  });
  const coinGeo = () => geom('coin', () => new THREE.IcosahedronGeometry(0.3, 0));
  const moundGeo = () => geom('mound', () => {
    const g = new THREE.ConeGeometry(0.45, 0.5, 7);
    g.translate(0, 0.25, 0);
    return g;
  });
  const postGeo = () => geom('post', () => {
    const g = new THREE.CylinderGeometry(0.08, 0.09, 2.6, 8);
    g.translate(0, 1.3, 0);
    return g;
  });

  /* ------------------------------------------------------------------ *
   * Deterministic seeded RNG (mulberry32). Same seed -> same scenery.
   * ------------------------------------------------------------------ */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ *
   * Measurement helpers - count draw calls, triangles and unique materials
   * by traversing the object tree (no WebGL needed). Used by the tests.
   * ------------------------------------------------------------------ */
  function isRenderable(o) {
    return !!(o.isMesh || o.isInstancedMesh || o.isPoints || o.isLine
      || o.isLineSegments || o.isSprite);
  }
  function trianglesOf(o) {
    if (!(o.isMesh || o.isInstancedMesh)) return 0; // lines/points have no triangles
    const g = o.geometry;
    if (!g || !g.attributes || !g.attributes.position) return 0;
    const count = g.index ? g.index.count : g.attributes.position.count;
    const per = Math.floor(count / 3);
    const inst = o.isInstancedMesh ? (o.count || 1) : 1;
    return per * inst;
  }
  function measure(root) {
    let draws = 0, triangles = 0;
    const materials = new Set();
    root.traverse(o => {
      if (!isRenderable(o)) return;
      draws += 1;
      triangles += trianglesOf(o);
      const m = o.material;
      if (Array.isArray(m)) m.forEach(x => x && materials.add(x.uuid));
      else if (m) materials.add(m.uuid);
    });
    return { draws, triangles, materials: materials.size };
  }
  function describe(obj, kind, units) {
    const m = measure(obj);
    obj.userData.r3dArt = Object.freeze({
      kind, draws: m.draws, triangles: m.triangles, materials: m.materials, units
    });
    return obj;
  }

  /* ------------------------------------------------------------------ *
   * Shared unit documentation.
   * ------------------------------------------------------------------ */
  const UNITS = Object.freeze({
    metre: '1 unit = 1 metre',
    laneWidth: 'lane width 2.2 m; lane centres at x = -2.4, 0, +2.4 m',
    curveScale: 'block top height = 0.30 * f(x) metres (binding geometry)',
    repeat: 'one curve repeat spans 12 m = 4 x-units, 9 blocks 1.5 m apart, 0.60 m deep'
  });

  /* ================================================================== *
   * Public makers
   * ================================================================== */

  /**
   * makeRunner() - third-person runner character.
   * Units: stands ~1.6 m tall, half-width ~0.45 m, lane-centred.
   * Returns a THREE.Group (6 meshes, shared materials).
   */
  function makeRunner() {
    const g = new THREE.Group();
    g.name = 'r3d-runner';
    const bodyMat = M.body(), skinMat = M.skin(), marigoldMat = M.marigold();
    // torso
    const torso = new THREE.Mesh(geom('runnerTorso', () => new THREE.CylinderGeometry(0.34, 0.42, 0.7, 12)), bodyMat);
    torso.position.y = 0.95; g.add(torso);
    // head
    const head = new THREE.Mesh(geom('runnerHead', () => new THREE.SphereGeometry(0.26, 14, 12)), skinMat);
    head.position.y = 1.5; g.add(head);
    // marigold cap
    const cap = new THREE.Mesh(geom('runnerCap', () => new THREE.ConeGeometry(0.3, 0.28, 14)), marigoldMat);
    cap.position.y = 1.74; g.add(cap);
    // arms
    const armGeo = geom('runnerArm', () => new THREE.BoxGeometry(0.16, 0.5, 0.16));
    const armL = new THREE.Mesh(armGeo, bodyMat); armL.position.set(-0.46, 0.95, 0); g.add(armL);
    const armR = new THREE.Mesh(armGeo, bodyMat); armR.position.set(0.46, 0.95, 0); g.add(armR);
    // legs
    const legGeo = geom('runnerLeg', () => new THREE.BoxGeometry(0.2, 0.6, 0.2));
    const legL = new THREE.Mesh(legGeo, bodyMat); legL.position.set(-0.2, 0.3, 0); g.add(legL);
    const legR = new THREE.Mesh(legGeo, bodyMat); legR.position.set(0.2, 0.3, 0); g.add(legR);
    // marigold flower on the chest
    const flower = new THREE.Mesh(geom('runnerFlower', () => new THREE.IcosahedronGeometry(0.12, 0)), M.marigoldGlow());
    flower.position.set(0, 1.05, 0.36); g.add(flower);
    return describe(g, 'runner', 'runner ~1.6 m tall, half-width 0.45 m, lane-centred');
  }

  /**
   * makeCoin() - marigold flower coin to collect.
   * Units: radius 0.3 m; the scene floats it at f(x) + 0.68 m (matches pathmodel).
   * Returns a single THREE.Mesh so it can be instanced (1 draw call per row).
   */
  function makeCoin() {
    const coin = new THREE.Mesh(coinGeo(), M.marigoldGlow());
    coin.name = 'r3d-coin';
    return describe(coin, 'coin', 'coin radius 0.3 m, floats at f(x) + 0.68 m');
  }

  /**
   * makeBarrier(height = 0.9) - marigold jump-over obstacle block.
   * Units: width 1.2 m, depth 0.6 m, height default 0.9 m (clearable: jump apex 1.45 m).
   * Returns a single THREE.Mesh (1 draw call).
   */
  function makeBarrier(height = 0.9) {
    const h = Math.max(0.05, height);
    const block = new THREE.Mesh(
      geom('barrier', () => new THREE.BoxGeometry(1.2, 1, 0.6)), M.marigold());
    block.scale.set(1, h, 1);
    block.position.y = h / 2;
    block.name = 'r3d-barrier';
    return describe(block, 'barrier', `marigold block width 1.2 m, depth 0.6 m, height ${h} m`);
  }

  /**
   * makeBanner(height = 2.4, width = 2.0) - papel picado slide-under banner.
   * The plane has elliptical cut-outs (procedural holes, no texture) so it reads
   * as papel picado. Units: width 2.0 m, height 2.4 m, underside clearance 0.95 m.
   * Returns a single THREE.Mesh (1 draw call, DoubleSide).
   */
  function makeBanner(height = 2.4, width = 2.0) {
    const w = Math.max(0.2, width), h = Math.max(0.4, height);
    const shape = geom('bannerShape', () => {
      const s = new THREE.Shape();
      const hw = 1, hh = 1;
      s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.lineTo(-hw, -hh);
      // Papier picado cut-outs: a 3x2 grid of ellipses.
      const holes = [];
      for (let rx = -1; rx <= 1; rx++) {
        for (let ry = -1; ry <= 1; ry++) {
          if (rx === 0 && ry === 0) continue; // keep a centre flag hole-free
          const p = new THREE.Path();
          p.absellipse(rx * 0.5, ry * 0.5, 0.26, 0.26, 0, Math.PI * 2, true);
          holes.push(p);
        }
      }
      holes.forEach(p => s.holes.push(p));
      return s;
    });
    const banner = new THREE.Mesh(
      geom('bannerGeo', () => new THREE.ShapeGeometry(shape, 12)), M.papel());
    banner.scale.set(w / 2, h / 2, 1);
    banner.position.y = h / 2; // bottom sits at 0 (scene lifts underside to 0.95 m)
    banner.name = 'r3d-banner';
    return describe(banner, 'banner', `papel picado banner width ${w} m, height ${h} m, underside 0.95 m`);
  }

  /**
   * makeTrain() - a train car that fills one lane (must change lane).
   * Units: width 2.0 m, height 1.4 m, length 6 m (lane width 2.2 m).
   * Returns a THREE.Group (6 meshes, shared materials).
   */
  function makeTrain() {
    const g = new THREE.Group();
    g.name = 'r3d-train';
    const bodyMat = M.trainBody(), winMat = M.window(), marigoldMat = M.marigold();
    const body = new THREE.Mesh(geom('trainBody', () => new THREE.BoxGeometry(2.0, 1.1, 6)), bodyMat);
    body.position.y = 0.85; g.add(body);
    const roof = new THREE.Mesh(geom('trainRoof', () => new THREE.BoxGeometry(2.1, 0.3, 5.8)), bodyMat);
    roof.position.y = 1.55; g.add(roof);
    // glowing window strips along both sides
    const winGeo = geom('trainWin', () => new THREE.BoxGeometry(0.06, 0.4, 5.2));
    const winL = new THREE.Mesh(winGeo, winMat); winL.position.set(-1.01, 0.95, 0); g.add(winL);
    const winR = new THREE.Mesh(winGeo, winMat); winR.position.set(1.01, 0.95, 0); g.add(winR);
    // front marigold light
    const light = new THREE.Mesh(geom('trainLight', () => new THREE.CircleGeometry(0.3, 16)), marigoldMat);
    light.position.set(0, 0.9, 3.01); g.add(light);
    // wheels (two rows)
    const wheelGeo = geom('trainWheel', () => new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14));
    for (const z of [-2, 2]) {
      const wL = new THREE.Mesh(wheelGeo, M.stone()); wL.rotation.z = Math.PI / 2; wL.position.set(-1.0, 0.32, z); g.add(wL);
      const wR = new THREE.Mesh(wheelGeo, M.stone()); wR.rotation.z = Math.PI / 2; wR.position.set(1.0, 0.32, z); g.add(wR);
    }
    return describe(g, 'train', 'train car width 2.0 m, height 1.4 m, length 6 m (fills one lane)');
  }

  /**
   * makeCart() - a small marigold cart.
   * Units: width 1.6 m, height 0.8 m, length 1.6 m.
   * Returns a THREE.Group (4 meshes).
   */
  function makeCart() {
    const g = new THREE.Group();
    g.name = 'r3d-cart';
    const body = new THREE.Mesh(geom('cartBody', () => new THREE.BoxGeometry(1.6, 0.6, 1.6)), M.marigold());
    body.position.y = 0.6; g.add(body);
    const rim = new THREE.Mesh(geom('cartRim', () => new THREE.TorusGeometry(0.7, 0.07, 8, 18)), M.marigoldDark());
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.35; g.add(rim);
    const wheelGeo = geom('cartWheel', () => new THREE.CylinderGeometry(0.35, 0.35, 0.16, 14));
    for (const x of [-0.6, 0.6]) {
      const w = new THREE.Mesh(wheelGeo, M.stone()); w.rotation.z = Math.PI / 2; w.position.set(x, 0.35, 0); g.add(w);
    }
    return describe(g, 'cart', 'cart width 1.6 m, height 0.8 m, length 1.6 m');
  }

  /**
   * makeCurveRow(pointsFn, opts) - curve-shaped obstacle blocks whose heights
   * trace y = f(x). This is the Art-polish centrepiece: rows of marigold blocks
   * and papel picado banners shaped along the level's curve.
   *
   * Binding geometry: forward metres = 3 * (x - domain start); block top =
   * 0.30 * f(x) m; one repeat spans 12 m; 9 blocks 1.5 m apart; depth 0.60 m.
   * Lanes at -2.4, 0, +2.4 m.
   *
   * pointsFn: function x -> y (the curve). opts: { x0, x1, lanes, repeats,
   * kind ('marigold'|'papel'|'mixed'), heightScale, blockWidth, blockDepth }.
   * Returns a THREE.Group holding one InstancedMesh per material (2 draw calls
   * for 'mixed', 1 otherwise).
   */
  function makeCurveRow(pointsFn, opts = {}) {
    const x0 = opts.x0 !== undefined ? opts.x0 : 0;
    const x1 = opts.x1 !== undefined ? opts.x1 : 24;
    const lanes = opts.lanes || [-2.4, 0, 2.4];
    const repeats = Math.max(1, opts.repeats || 1);
    const kind = opts.kind || 'mixed';
    const heightScale = opts.heightScale !== undefined ? opts.heightScale : 0.30;
    const blockWidth = opts.blockWidth !== undefined ? opts.blockWidth : 1.2;
    const blockDepth = opts.blockDepth !== undefined ? opts.blockDepth : 0.6;
    const blocksPerLane = 9;            // binding: nine blocks per repeat
    const spacing = 1.5;                // binding: 1.5 m apart (forward metres)

    // Pre-size the instance buffers to the maximum possible count so
    // setMatrixAt has room to write (InstancedMesh allocates its
    // instanceMatrix Float32Array from the constructor count).
    const maxCount = lanes.length * blocksPerLane * repeats;
    const marigoldMesh = new THREE.InstancedMesh(boxUnit(), M.marigold(), maxCount);
    const papelMesh = new THREE.InstancedMesh(boxUnit(), M.papel(), maxCount);
    marigoldMesh.name = 'r3d-curve-marigold';
    papelMesh.name = 'r3d-curve-papel';

    const dummy = new THREE.Object3D();
    let mi = 0, pi = 0;
    const marigoldCount = [], papelCount = [];

    for (let rep = 0; rep < repeats; rep++) {
      const zBase = -rep * 12; // one repeat spans 12 m, laid back along -Z
      for (const lane of lanes) {
        for (let i = 0; i < blocksPerLane; i++) {
          const z = zBase - i * spacing;            // forward metres (negative Z)
          const x = x0 + (i / (blocksPerLane - 1)) * (x1 - x0);
          const y = typeof pointsFn === 'function' ? pointsFn(x) : 0;
          const h = Math.max(0.05, heightScale * y); // block top = 0.30 * f(x)
          // Alternate marigold / papel so the curve reads as both materials.
          const usePapel = kind === 'papel' || (kind === 'mixed' && (i + rep + (lane > 0 ? 1 : 0)) % 3 === 0);
          dummy.position.set(lane, h / 2, z);
          dummy.scale.set(blockWidth, h, blockDepth);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          if (usePapel) { papelMesh.setMatrixAt(pi++, dummy.matrix); }
          else { marigoldMesh.setMatrixAt(mi++, dummy.matrix); }
        }
      }
    }
    marigoldMesh.count = mi;
    papelMesh.count = pi;
    marigoldMesh.instanceMatrix.needsUpdate = true;
    papelMesh.instanceMatrix.needsUpdate = true;

    const g = new THREE.Group();
    g.name = 'r3d-curve-row';
    if (mi > 0) g.add(marigoldMesh);
    if (pi > 0) g.add(papelMesh);
    return describe(g, 'curveRow',
      `curve blocks: block top = ${heightScale} * f(x) m, ${blocksPerLane} blocks/lane/repeat, ${spacing} m apart, ${blockDepth} m deep; lanes ${lanes.join(', ')}`);
  }

  /**
   * makeScenery(seed) - night cemetery lane backdrop.
   * Tombstones, emissive candle rows, marigold mounds, papel picado strings,
   * a moon and a mossy ground edge. All procedural and instanced.
   * Units: ground strip 24 m long; tombstones ~1 m tall; candles 0.62 m tall.
   * Returns a THREE.Group (~8 draw calls). Deterministic per seed.
   */
  function makeScenery(seed = 1) {
    const g = new THREE.Group();
    g.name = 'r3d-scenery';
    const rand = mulberry32(seed >>> 0);

    // Ground strip along the lane (night blue) with a mossy edge.
    const ground = new THREE.Mesh(
      geom('sceneGround', () => new THREE.PlaneGeometry(12, 30)), M.ground());
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -15);
    g.add(ground);
    const moss = new THREE.Mesh(
      geom('sceneMoss', () => new THREE.PlaneGeometry(12, 30)), M.moss());
    moss.rotation.x = -Math.PI / 2;
    moss.position.set(0, 0.02, -15);
    moss.scale.set(1, 1, 0.06);
    g.add(moss);

    // Tombstones along both sides of the lane (instanced).
    const tombCount = 14;
    const tombs = new THREE.InstancedMesh(tombGeo(), M.stone(), tombCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tombCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      dummy.position.set(side * (3.6 + rand() * 0.8), 0, -i * 2.1 - 1);
      dummy.scale.set(0.8 + rand() * 0.5, 0.8 + rand() * 0.6, 1);
      dummy.rotation.y = (rand() - 0.5) * 0.4;
      dummy.updateMatrix();
      tombs.setMatrixAt(i, dummy.matrix);
    }
    tombs.instanceMatrix.needsUpdate = true;
    g.add(tombs);

    // Emissive candle rows (task: emissive candles). Instanced candle + flame.
    const candleCount = 16;
    const candles = new THREE.InstancedMesh(candleGeo(), M.candle(), candleCount);
    const flames = new THREE.InstancedMesh(flameGeo(), M.flame(), candleCount);
    for (let i = 0; i < candleCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -i * 1.8 - 0.5;
      dummy.position.set(side * 2.0, 0, z);
      dummy.scale.set(1, 0.9 + rand() * 0.4, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      candles.setMatrixAt(i, dummy.matrix);
      flames.setMatrixAt(i, dummy.matrix);
    }
    candles.instanceMatrix.needsUpdate = true;
    flames.instanceMatrix.needsUpdate = true;
    g.add(candles);
    g.add(flames);

    // Marigold mounds between some candles (instanced).
    const moundCount = 8;
    const mounds = new THREE.InstancedMesh(moundGeo(), M.marigold(), moundCount);
    for (let i = 0; i < moundCount; i++) {
      dummy.position.set((i % 2 ? 1 : -1) * 2.4, 0, -i * 3.6 - 2);
      dummy.scale.set(0.8 + rand() * 0.6, 0.7 + rand() * 0.5, 0.8 + rand() * 0.6);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mounds.setMatrixAt(i, dummy.matrix);
    }
    mounds.instanceMatrix.needsUpdate = true;
    g.add(mounds);

    // Papel picado strings hung between posts (a few planes).
    const postCount = 6;
    const posts = new THREE.InstancedMesh(postGeo(), M.post(), postCount);
    const bannerCount = postCount - 1;
    const banners = new THREE.InstancedMesh(
      geom('sceneBanner', () => new THREE.PlaneGeometry(2.4, 0.7)), M.papel(), bannerCount);
    for (let i = 0; i < postCount; i++) {
      dummy.position.set(i % 2 ? 3.2 : -3.2, 0, -i * 4 - 1);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      posts.setMatrixAt(i, dummy.matrix);
    }
    posts.instanceMatrix.needsUpdate = true;
    g.add(posts);
    for (let i = 0; i < bannerCount; i++) {
      dummy.position.set(0, 2.2, -i * 4 - 3);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      banners.setMatrixAt(i, dummy.matrix);
    }
    banners.instanceMatrix.needsUpdate = true;
    g.add(banners);

    // Moon (glowing sphere far up the lane).
    const moon = new THREE.Mesh(geom('moon', () => new THREE.SphereGeometry(6, 20, 16)),
      new THREE.MeshBasicMaterial({ color: 0xf6e2b8, fog: false }));
    moon.position.set(-40, 45, -120);
    g.add(moon);

    return describe(g, 'scenery',
      'night cemetery lane: ground 24 m, tombstones ~1 m, candles 0.62 m (emissive), moon 6 m radius');
  }

  /**
   * makeSky() - dusk/night sky dome with a vertex-colour gradient and stars.
   * Units: dome radius 400 m. Returns a THREE.Group (2 draw calls: dome + stars).
   */
  function makeSky() {
    const g = new THREE.Group();
    g.name = 'r3d-sky';
    const dome = geom('skyDome', () => {
      const s = new THREE.SphereGeometry(400, 24, 16);
      const n = s.attributes.position.count;
      const colors = new Float32Array(n * 3);
      const cTop = new THREE.Color(palette.nightSkyTop);
      const cMid = new THREE.Color(palette.nightSkyMid);
      const cLow = new THREE.Color(palette.nightSkyLow);
      const tmp = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const y = s.attributes.position.getY(i) / 400; // -1..1
        if (y > 0.2) tmp.copy(cTop).lerp(cMid, Math.min(1, (y - 0.2) / 0.8));
        else tmp.copy(cMid).lerp(cLow, Math.max(0, (0.2 - y) / 0.4));
        colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
      }
      s.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      return s;
    });
    const sky = new THREE.Mesh(dome, M.sky());
    g.add(sky);
    // Starfield (Points).
    const starCount = 220;
    const sgeo = new THREE.BufferGeometry();
    const pos = new Float32Array(starCount * 3);
    const rand = mulberry32(7);
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(0.2 + rand() * 0.8); // upper hemisphere band
      const r = 380;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    sgeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.add(new THREE.Points(sgeo, M.stars()));
    return describe(g, 'sky', 'night sky dome radius 400 m, 220 stars');
  }

  /**
   * makeRail(pointsFn) - the glowing graph rail the runner follows.
   * Samples pointsFn (x -> y) across the domain and builds a glowing gold tube
   * along the curve so the printed graph is the road.
   * Units: tube radius 0.08 m. Returns a THREE.Mesh (1 draw call).
   */
  function makeRail(pointsFn, opts = {}) {
    const x0 = opts.x0 !== undefined ? opts.x0 : 0;
    const x1 = opts.x1 !== undefined ? opts.x1 : 24;
    const samples = opts.samples || 120;
    const points = [];
    for (let i = 0; i < samples; i++) {
      const x = x0 + (i / (samples - 1)) * (x1 - x0);
      const y = typeof pointsFn === 'function' ? pointsFn(x) : 0;
      // Map the curve to world space: forward Z = -3 * x (1 x-unit = 3 m),
      // height Y = y, lane centre X = 0.
      points.push(new THREE.Vector3(0, y, -3 * x));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(
      geom('railTube', () => new THREE.TubeGeometry(curve, samples, 0.08, 6, false)), M.gold());
    tube.name = 'r3d-rail';
    return describe(tube, 'rail', 'glowing gold rail tube radius 0.08 m along y = f(x)');
  }

  /**
   * makeLighting() - night cemetery lighting. 3 lights, 0 draw calls.
   * A cool moon directional light, a dusk hemisphere light and a low ambient.
   * Returns a THREE.Group of lights.
   */
  function makeLighting() {
    const g = new THREE.Group();
    g.name = 'r3d-lighting';
    const moon = new THREE.DirectionalLight(0xbfd0ff, 0.9);
    moon.position.set(-30, 50, -40);
    g.add(moon);
    const hemi = new THREE.HemisphereLight(palette.nightSkyMid, palette.ground, 0.55);
    g.add(hemi);
    const amb = new THREE.AmbientLight(0x404a7a, 0.35);
    g.add(amb);
    return describe(g, 'lighting', 'moon directional + dusk hemisphere + low ambient (0 draw calls)');
  }

  /**
   * makeFog() - night cemetery fog. Returns a THREE.Fog (linear).
   * Near 20 m, far 130 m, colour = nightBlue. No draw calls.
   */
  function makeFog() {
    return new THREE.Fog(palette.nightBlue, 20, 130);
  }

  /* ------------------------------------------------------------------ *
   * Public API.
   * ------------------------------------------------------------------ */
  const Art = Object.freeze({
    palette,
    UNITS,
    makeRunner,
    makeCoin,
    makeBarrier,
    makeBanner,
    makeTrain,
    makeCart,
    makeCurveRow,
    makeScenery,
    makeSky,
    makeRail,
    makeLighting,
    makeFog,
    measure
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = Art;
  else {
    window.R3D = window.R3D || {};
    window.R3D.Art = Art;
  }
}());
