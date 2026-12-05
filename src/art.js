(function () {
  'use strict';

  if (!window.THREE) throw new Error('Missing global: THREE');
  if (!window.PathModel || typeof window.PathModel.f !== 'function') {
    throw new Error('Missing global: PathModel');
  }

  const T = window.THREE;
  const model = window.PathModel;

  window.R3D = window.R3D || {};

  const palette = Object.freeze({
    night: 0x07080f,
    fog: 0x1b1630,
    horizon: 0x5a2b46,
    skyTop: 0x070713,
    skyMid: 0x1e1536,
    road: 0x0f0c19,
    lane: 0x171324,
    stone: 0x272034,
    stoneLight: 0x352c44,
    plaster: 0x6a4640,
    gold: 0xffae3c,
    marigold: 0xf59320,
    orange: 0xe2602f,
    magenta: 0xd93a72,
    teal: 0x22b3a6,
    bone: 0xf0e0c2,
    violet: 0x5f3f8c,
    plum: 0x2e1b3c,
    wood: 0x5a3a28,
    dark: 0x0d0b15,
    red: 0xc03048,
    copper: 0xb06a3c,
    jade: 0x17806f,
    cream: 0xf0dcb8,
    shadow: 0x08060f
  });

  // Shadow detail is picked by the scene: phones cast from gameplay pieces only.
  let shadowQuality = 'high';

  function setShadowQuality(level) {
    shadowQuality = level === 'low' ? 'low' : 'high';
  }

  const DEPTH = 0.60;
  const WIDTH = 2.40;

  // Shared low-poly geometry. All scenery is built with instance batches.
  const geometries = {
    box: new T.BoxGeometry(1, 1, 1),
    glow: new T.BoxGeometry(1, 1, 1),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 12, 1),
    cone: new T.ConeGeometry(0.5, 1, 8, 1),
    sphere: new T.SphereGeometry(0.5, 8, 6),
    diamond: new T.OctahedronGeometry(0.5, 0)
  };

  const materials = {
    solid: new T.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.74,
      metalness: 0.06
    }),
    glow: new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    coin: new T.MeshStandardMaterial({
      color: palette.gold,
      roughness: 0.32,
      metalness: 0.55,
      emissive: 0x2a1700
    })
  };

  class Batch {
    constructor() {
      this.items = new Map();
      this.dummy = new T.Object3D();
      this.color = new T.Color();
    }

    put(kind, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
      if (sx <= 0 || sy <= 0 || sz <= 0) return;

      let list = this.items.get(kind);

      if (!list) {
        list = [];
        this.items.set(kind, list);
      }

      list.push([color, x, y, z, sx, sy, sz, rx, ry, rz]);
    }

    box(color, x, y, z, sx, sy, sz, rz = 0) {
      this.put('box', color, x, y, z, sx, sy, sz, 0, 0, rz);
    }

    glow(color, x, y, z, sx, sy, sz, rz = 0) {
      this.put('glow', color, x, y, z, sx, sy, sz, 0, 0, rz);
    }

    finish(parent) {
      for (const [kind, list] of this.items) {
        if (!list.length) continue;

        const mesh = new T.InstancedMesh(
          geometries[kind],
          kind === 'glow' ? materials.glow : materials.solid,
          list.length
        );

        for (let i = 0; i < list.length; i++) {
          const v = list[i];

          this.dummy.position.set(v[1], v[2], v[3]);
          this.dummy.scale.set(v[4], v[5], v[6]);
          this.dummy.rotation.set(v[7], v[8], v[9]);
          this.dummy.updateMatrix();

          mesh.setMatrixAt(i, this.dummy.matrix);
          mesh.setColorAt(i, this.color.setHex(v[0]));
        }

        mesh.instanceMatrix.needsUpdate = true;

        if (mesh.instanceColor) {
          mesh.instanceColor.needsUpdate = true;
        }

        // Static corridor-wide batches avoid per-instance culling overhead.
        mesh.frustumCulled = false;
        mesh.castShadow = kind !== 'glow' && (shadowQuality === 'high' || mesh.count <= 160);
        mesh.receiveShadow = kind !== 'glow';

        parent.add(mesh);
      }

      return parent;
    }
  }

  function randomGenerator(seed) {
    let n = seed >>> 0;

    return function () {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }

  function beam(batch, kind, color, ax, ay, az, bx, by, bz, thickness) {
    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (length < 1e-8) return;

    const horizontal = Math.sqrt(dx * dx + dz * dz);
    const ry = Math.atan2(-dz, dx);
    const rz = Math.atan2(dy, horizontal);

    // Use a quaternion-generated matrix for arbitrary beam orientation.
    const dummy = batch.dummy;

    dummy.position.set(
      (ax + bx) * 0.5,
      (ay + by) * 0.5,
      (az + bz) * 0.5
    );

    dummy.scale.set(length, thickness, thickness);
    dummy.rotation.set(0, ry, rz, 'YXZ');

    // Euler angles are in YXZ order for the construction above.
    let list = batch.items.get(kind);

    if (!list) {
      list = [];
      batch.items.set(kind, list);
    }

    // Batch.put uses XYZ rotation order. Convert the orientation once.
    const e = new T.Euler().setFromQuaternion(dummy.quaternion, 'XYZ');

    list.push([
      color,
      dummy.position.x,
      dummy.position.y,
      dummy.position.z,
      length,
      thickness,
      thickness,
      e.x,
      e.y,
      e.z
    ]);

    dummy.rotation.order = 'XYZ';
  }

  // Geometric lettering constructed entirely from solid rectangular strokes.
  // No font files, canvas textures, images or external resources are used.
  const glyphs = {
    'B': [[0,0,0,1],[0,1,0.65,1],[0.65,1,0.65,0.55],[0.65,0.55,0,0.55],[0,0.55,0.80,0.55],[0.80,0.55,0.80,0],[0.80,0,0,0]],
    'C': [[1,1,0,1],[0,1,0,0],[0,0,1,0]],
    'H': [[0,0,0,1],[1,0,1,1],[0,0.5,1,0.5]],
    'J': [[1,1,1,0],[1,0,0,0],[0,0,0,0.35]],
    'K': [[0,0,0,1],[1,1,0,0.5],[0,0.5,1,0]],
    'Q': [[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0],[0.6,0.35,1,0]],
    'Z': [[0,1,1,1],[1,1,0,0],[0,0,1,0]],
    '0': [[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0]],
    '1': [[0.5,0,0.5,1],[0.2,0.75,0.5,1],[0.15,0,0.85,0]],
    '2': [[0,1,1,1],[1,1,1,0.5],[1,0.5,0,0.5],[0,0.5,0,0],[0,0,1,0]],
    '3': [[0,1,1,1],[1,1,1,0],[1,0,0,0],[0.25,0.5,1,0.5]],
    '4': [[0,1,0,0.5],[0,0.5,1,0.5],[1,0,1,1]],
    '5': [[1,1,0,1],[0,1,0,0.5],[0,0.5,1,0.5],[1,0.5,1,0],[1,0,0,0]],
    '6': [[1,1,0,1],[0,1,0,0],[0,0,1,0],[1,0,1,0.5],[1,0.5,0,0.5]],
    '7': [[0,1,1,1],[1,1,0.2,0]],
    '8': [[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0],[0,0.5,1,0.5]],
    '9': [[1,0,1,1],[1,1,0,1],[0,1,0,0.5],[0,0.5,1,0.5]],
    'A': [[0,0,0.5,1],[0.5,1,1,0],[0.2,0.4,0.8,0.4]],
    'D': [[0,0,0,1],[0,1,0.6,1],[0.6,1,1,0.75],[1,0.75,1,0.25],[1,0.25,0.6,0],[0.6,0,0,0]],
    'E': [[0,0,0,1],[0,1,1,1],[0,0.5,0.8,0.5],[0,0,1,0]],
    'F': [[0,0,0,1],[0,1,1,1],[0,0.5,0.8,0.5]],
    'G': [[1,1,0,1],[0,1,0,0],[0,0,1,0],[1,0,1,0.5],[1,0.5,0.5,0.5]],
    'I': [[0,1,1,1],[0.5,1,0.5,0],[0,0,1,0]],
    'L': [[0,1,0,0],[0,0,1,0]],
    'M': [[0,0,0,1],[0,1,0.5,0.4],[0.5,0.4,1,1],[1,1,1,0]],
    'N': [[0,0,0,1],[0,1,1,0],[1,0,1,1]],
    'O': [[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0]],
    'P': [[0,0,0,1],[0,1,1,1],[1,1,1,0.5],[1,0.5,0,0.5]],
    'R': [[0,0,0,1],[0,1,1,1],[1,1,1,0.5],[1,0.5,0,0.5],[0,0.5,1,0]],
    'S': [[1,1,0,1],[0,1,0,0.5],[0,0.5,1,0.5],[1,0.5,1,0],[1,0,0,0]],
    'T': [[0,1,1,1],[0.5,1,0.5,0]],
    'U': [[0,1,0,0],[0,0,1,0],[1,0,1,1]],
    'V': [[0,1,0.5,0],[0.5,0,1,1]],
    'W': [[0,1,0.2,0],[0.2,0,0.5,0.6],[0.5,0.6,0.8,0],[0.8,0,1,1]],
    'X': [[0,0,1,1],[0,1,1,0]],
    'Y': [[0,1,0.5,0.5],[1,1,0.5,0.5],[0.5,0.5,0.5,0]],
    '=': [[0,0.33,1,0.33],[0,0.67,1,0.67]],
    '<': [[1,0.15,0,0.5],[0,0.5,1,0.85]],
    '>': [[0,0.15,1,0.5],[1,0.5,0,0.85]],
    '-': [[0,0.5,1,0.5]],
    '.': [[0.42,0.02,0.58,0.02]],
    '/': [[0,0,1,1]]
  };

  function lettering(batch, text, x, y, z, size, color) {
    const value = String(text)
      .toUpperCase()
      .replace(/\u2264/g, '<=')
      .replace(/\u2265/g, '>=')
      .replace(/\u2212/g, '-');

    const width = size * 0.62;
    const advance = size * 0.83;
    const start = x - ((value.length - 1) * advance + width) * 0.5;
    const thickness = size * 0.075;

    for (let i = 0; i < value.length; i++) {
      const strokes = glyphs[value[i]];

      if (!strokes) continue;

      const origin = start + i * advance;

      for (const s of strokes) {
        const ax = origin + s[0] * width;
        const ay = y + s[1] * size;
        const bx = origin + s[2] * width;
        const by = y + s[3] * size;

        const dx = bx - ax;
        const dy = by - ay;

        batch.glow(
          color,
          (ax + bx) * 0.5,
          (ay + by) * 0.5,
          z,
          Math.sqrt(dx * dx + dy * dy) + thickness,
          thickness,
          thickness,
          Math.atan2(dy, dx)
        );
      }
    }
  }

  function addFlower(batch, x, y, z, radius, color = palette.marigold) {
    batch.put('sphere', color, x, y, z, radius * 1.1, radius * 0.72, radius * 1.1);

    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI * 2 / 6;

      batch.put(
        'sphere',
        color,
        x + Math.cos(angle) * radius * 0.55,
        y + radius * 0.05,
        z + Math.sin(angle) * radius * 0.55,
        radius * 0.62,
        radius * 0.42,
        radius * 0.62
      );
    }

    batch.put('sphere', palette.copper, x, y + radius * 0.30, z, radius * 0.30, radius * 0.22, radius * 0.30);
  }

  function addCandle(batch, x, y, z, height = 0.30) {
    batch.put(
      'cylinder', palette.bone,
      x, y + height * 0.5, z,
      0.10, height, 0.10
    );

    batch.put(
      'diamond', palette.gold,
      x, y + height + 0.075, z,
      0.085, 0.15, 0.085
    );
  }

  function addLantern(batch, x, y, z, color = palette.gold) {
    batch.box(palette.dark, x, y + 0.25, z, 0.26, 0.08, 0.26);
    batch.glow(color, x, y, z, 0.19, 0.42, 0.19);
    batch.box(palette.copper, x, y - 0.24, z, 0.27, 0.07, 0.27);

    for (const dx of [-0.11, 0.11]) {
      for (const dz of [-0.11, 0.11]) {
        batch.box(palette.wood, x + dx, y, z + dz, 0.035, 0.46, 0.035);
      }
    }
  }

  function addBarrier(batch, x, z, height, sample = 0) {
    if (height <= 0) {
      batch.glow(palette.gold, x, 0.004, z, WIDTH - 0.09, 0.008, DEPTH);
      return;
    }

    const baseH = Math.min(0.14, height * 0.22);
    const bodyH = Math.max(0.06, height - baseH);
    const face = z + DEPTH * 0.5 + 0.012;
    const accent = [0x1f7a6e, 0xb5651d, 0xa8324a][sample % 3];

    // Dark stone plinth, still inside the engine's collision footprint.
    batch.box(palette.stone, x, baseH * 0.5, z, WIDTH, baseH, DEPTH);

    // Stone body with one painted band across it.
    batch.box(palette.stoneLight, x, baseH + bodyH * 0.5, z, WIDTH * 0.99, bodyH, DEPTH * 0.96);
    batch.box(accent, x, baseH + bodyH * 0.52, z, WIDTH * 0.99, bodyH * 0.44, DEPTH * 0.98);

    batch.glow(palette.gold, x, baseH + bodyH * 0.76, z, WIDTH * 0.92, 0.018, DEPTH * 0.99);
    batch.glow(palette.gold, x, baseH + bodyH * 0.28, z, WIDTH * 0.92, 0.018, DEPTH * 0.99);

    // Papel picado skirt on the face that the runner sees.
    for (let i = 0; i < 7; i++) {
      const sx = x - WIDTH * 0.42 + i * (WIDTH * 0.84) / 6;

      batch.box(i % 2 === 0 ? palette.magenta : palette.teal, sx, baseH + bodyH * 0.14, face, 0.26, 0.15, 0.02);
      batch.put('diamond', palette.cream, sx, baseH + bodyH * 0.14, face + 0.014, 0.045, 0.045, 0.02);
    }

    // Cap: dark side band under a bright top plane and a gold inlay, so the
    // block reads as a solid jump target with depth from the chase camera.
    batch.box(palette.stoneLight, x, height - 0.145, z, WIDTH * 0.995, 0.06, DEPTH * 0.995);
    batch.box(palette.dark, x, height - 0.085, z, WIDTH, 0.05, DEPTH);
    batch.box(palette.cream, x, height - 0.028, z, WIDTH * 0.995, 0.056, DEPTH * 0.995);
    batch.glow(palette.gold, x, height + 0.004, z, WIDTH * 0.90, 0.012, DEPTH * 0.90);
    batch.box(palette.cream, x, height - 0.055, face, WIDTH * 0.985, 0.05, 0.02);

    const candle = Math.min(0.24, Math.max(0.12, height * 0.42));

    for (let i = -1; i <= 1; i++) {
      addCandle(batch, x + i * 0.58, height, z - 0.03, candle);
    }

    addFlower(batch, x - 0.94, height + 0.03, z + 0.12, Math.min(0.17, height * 0.34));
    addFlower(batch, x + 0.94, height + 0.03, z + 0.12, Math.min(0.17, height * 0.34));

    // Side warning chevrons so the block reads at speed.
    for (const side of [-1, 1]) {
      batch.box(
        palette.cream,
        x + side * (WIDTH * 0.5 + 0.008), baseH + bodyH * 0.55, z,
        0.02, bodyH * 0.46, DEPTH * 0.46,
        side * 0.42
      );
    }
  }

  function addBanner(batch, x, z, underside = 0.95) {
    const thickness = 0.27;

    for (const side of [-1, 1]) {
      const poleX = x + side * 1.16;

      batch.box(0x3a2418, poleX, underside * 0.5, z, 0.09, underside, DEPTH * 0.9);
      batch.box(palette.stoneLight, poleX, 0.05, z, 0.24, 0.1, DEPTH);
      batch.put('sphere', palette.copper, poleX, underside + 0.06, z, 0.13, 0.13, 0.13);
    }

    // Cloth band: its underside is exactly the slide-bar collision height.
    batch.box(
      palette.magenta,
      x, underside + thickness * 0.5, z,
      WIDTH, thickness, DEPTH
    );

    batch.box(
      palette.plum,
      x, underside + thickness * 0.5, z + DEPTH * 0.5,
      WIDTH * 0.98, thickness * 0.9, 0.02
    );

    batch.glow(
      palette.bone,
      x, underside + 0.045, z + DEPTH * 0.52,
      WIDTH * 0.9, 0.035, 0.014
    );

    batch.glow(
      palette.gold,
      x, underside + thickness - 0.03, z + DEPTH * 0.52,
      WIDTH * 0.9, 0.022, 0.014
    );

    lettering(batch, 'SLIDE', x, underside + thickness * 0.5, z + DEPTH * 0.53, 0.13, palette.cream);

    // Papel picado flags on a rope above the band, clear of the slide gap.
    const ropeY = underside + thickness + 0.30;
    const flags = 7;

    batch.box(palette.cream, x, ropeY, z, WIDTH * 1.02, 0.022, 0.022);

    for (let i = 0; i < flags; i++) {
      const fx = x - WIDTH * 0.45 + i * (WIDTH * 0.9) / (flags - 1);
      const color = i % 3 === 0 ? palette.teal : i % 3 === 1 ? palette.gold : palette.magenta;

      batch.box(color, fx, ropeY - 0.16, z + 0.01, 0.26, 0.26, 0.016, i % 2 === 0 ? 0.06 : -0.06);
      batch.put('diamond', palette.plum, fx, ropeY - 0.16, z + 0.022, 0.08, 0.08, 0.02);
    }

    // Tassels hanging from the band corners.
    for (const side of [-1, 1]) {
      batch.box(palette.gold, x + side * (WIDTH * 0.44), underside - 0.09, z + DEPTH * 0.5, 0.05, 0.18, 0.05);
      batch.put('sphere', palette.gold, x + side * (WIDTH * 0.44), underside - 0.19, z + DEPTH * 0.5, 0.09, 0.09, 0.09);
    }
  }

  function addTrain(batch, x, z, length = 3.60, height = 2.70) {
    const bodyHeight = height - 0.32;

    batch.box(palette.dark, x, 0.18, z, WIDTH, 0.36, length);

    batch.box(
      palette.teal,
      x, 0.32 + bodyHeight * 0.5, z,
      WIDTH, bodyHeight, length
    );

    batch.box(
      palette.dark,
      x, height - 0.09, z,
      WIDTH, 0.18, length
    );

    batch.box(
      palette.gold,
      x, 0.72, z,
      WIDTH + 0.008, 0.12, length
    );

    for (const side of [-1, 1]) {
      const sx = x + side * (WIDTH * 0.5 + 0.005);

      for (let i = 0; i < 3; i++) {
        batch.box(
          palette.dark,
          sx, height * 0.70,
          z - length * 0.29 + i * length * 0.29,
          0.014, 0.62, length * 0.20
        );
      }

      for (const dz of [-length * 0.34, length * 0.34]) {
        batch.put(
          'cylinder', palette.dark,
          x + side * 0.94, 0.24, z + dz,
          0.55, 0.17, 0.55,
          0, 0, Math.PI * 0.5
        );
      }
    }

    const front = z + length * 0.5;

    batch.box(
      palette.dark,
      x, height * 0.73, front + 0.005,
      WIDTH * 0.70, 0.67, 0.018
    );

    for (const side of [-1, 1]) {
      batch.glow(
        palette.gold,
        x + side * 0.78, 0.62, front + 0.018,
        0.28, 0.23, 0.025
      );
    }

    lettering(batch, 'TRAIN', x, 1.12, front + 0.028, 0.24, palette.bone);
  }

  function addCart(batch, x, z, length = 1.20, height = 1.75) {
    batch.box(palette.wood, x, 0.38, z, WIDTH, 0.55, length);

    batch.box(
      palette.copper,
      x, (0.65 + height) * 0.5, z,
      WIDTH, height - 0.65, length
    );

    batch.box(
      palette.dark,
      x, height - 0.06, z,
      WIDTH, 0.12, length
    );

    for (const side of [-1, 1]) {
      batch.put(
        'cylinder', palette.dark,
        x + side * 1.05, 0.23, z,
        0.46, 0.15, 0.46,
        0, 0, Math.PI * 0.5
      );
    }

    const front = z + length * 0.5 + 0.008;

    for (let i = -1; i <= 1; i++) {
      batch.box(
        palette.bone,
        x + i * 0.72, 1.13, front,
        0.075, 0.90, 0.016,
        (i === 0 ? 0 : i * 0.38)
      );
    }

    batch.glow(
      palette.gold,
      x, 0.69, front + 0.012,
      WIDTH * 0.85, 0.08, 0.012
    );
  }

  function addRoad(batch, level) {
    const start = -14;
    const end = level.trackLength + 16;
    const length = end - start;
    const z = -(start + end) * 0.5;
    const random = randomGenerator(9173);

    // Earth bed under everything, so the horizon never shows a floating road.
    batch.box(palette.dark, 0, -0.34, z, 40, 0.52, length);

    // Plaza stone that carries the three lanes.
    batch.box(palette.road, 0, -0.10, z, 8.8, 0.16, length);

    for (const lane of level.laneOffsets) {
      batch.box(palette.lane, lane, -0.062, z, 2.38, 0.05, length);
    }

    // Paving: warm stone tiles with a deterministic mix of two shades.
    for (let s = start; s < end; s += 1.2) {
      for (let i = 0; i < 6; i++) {
        const x = -3.0 + i * 1.2;
        const shade = random();
        const color = shade > 0.74 ? palette.stoneLight : palette.stone;

        batch.box(
          color,
          x, -0.008, -(s + 0.6),
          1.14, 0.022, 1.14
        );
      }
    }

    // Painted lane dashes.
    for (let s = -9; s < end; s += 3.6) {
      for (const x of [-1.2, 1.2]) {
        batch.glow(palette.gold, x, 0.006, -s, 0.10, 0.014, 1.35);
      }
    }

    // Crosswalks, one every 72 m, so the street reads as a city block.
    for (let s = 40; s < level.trackLength; s += 72) {
      for (let i = 0; i < 7; i++) {
        batch.glow(palette.cream, -3.0 + i * 1.0, 0.008, -s, 0.44, 0.012, 2.1);
      }
    }

    // Curbs and the two sidewalks, with a teal light strip along the edge.
    for (const side of [-1, 1]) {
      const curbX = side * 3.80;

      batch.box(palette.stoneLight, curbX, 0.055, z, 0.36, 0.20, length);
      batch.glow(palette.teal, side * 3.62, 0.155, z, 0.045, 0.035, length);

      batch.box(palette.stone, side * 5.75, 0.10, z, 3.60, 0.22, length);

      for (let s = start; s < end; s += 1.7) {
        for (let i = 0; i < 2; i++) {
          const x = side * (4.45 + i * 1.95);
          const tone = random() > 0.62 ? palette.stoneLight : palette.stone;

          batch.box(tone, x, 0.215, -(s + 0.85), 1.78, 0.02, 1.6);
        }
      }
    }

    // Fallen marigold petals, the small thing that makes the street feel lived in.
    for (let s = -8; s < end; s += 4.5) {
      for (let i = 0; i < 3; i++) {
        const x = (random() - 0.5) * 6.9;
        const petal = random() > 0.45 ? palette.marigold : palette.gold;

        batch.put(
          'diamond', petal,
          x, 0.008, -(s + random() * 4),
          0.13, 0.02, 0.13
        );
      }
    }

    // Non-colliding graph ticks along the lane edges show all nine samples
    // in each lane. The actual full-width blocks follow engine row occupancy.
    for (let repeat = 0; repeat < level.repeatCount; repeat++) {
      const base = repeat * level.repeatPitch;

      for (let j = 0; j < 9; j++) {
        const x = level.domain[0] + j * 0.5;
        const s = base + j * 1.5;
        const height = level.verticalScale * model.f(x);

        if (s > level.trackLength + 1e-8) break;

        for (const lane of level.laneOffsets) {
          const railX = lane + 1.08;

          if (height <= 0) {
            batch.glow(palette.teal, railX, 0.006, -s, 0.075, 0.012, DEPTH);
          } else {
            batch.box(
              palette.teal,
              railX,
              height * 0.5,
              -s,
              0.055,
              height,
              DEPTH
            );
          }
        }
      }
    }

    for (const row of level.rows) {
      if (row.traffic || row.forward > level.trackLength + 1e-8) continue;

      addBarrier(
        batch,
        level.laneOffsets[row.lane],
        -row.forward,
        Math.max(0, row.height),
        row.sample
      );
    }

    for (const bar of level.slideBars) {
      if (bar.forward > level.trackLength) continue;

      addBanner(
        batch,
        level.laneOffsets[bar.lane],
        -bar.forward,
        bar.underside
      );
    }

    for (const traffic of level.traffic || []) {
      const x = level.laneOffsets[traffic.lane];

      if (traffic.type === 'train') {
        addTrain(batch, x, -traffic.forward, traffic.length, traffic.height);
      } else {
        addCart(batch, x, -traffic.forward, traffic.length, traffic.height);
      }

      // Advance warning visible in the affected lane.
      const warningZ = -(traffic.forward - traffic.length * 0.5 - 12);

      for (let side = -1; side <= 1; side += 2) {
        batch.glow(
          palette.gold,
          x + side * 0.63,
          0.018,
          warningZ,
          0.11, 0.035, 0.85,
          side * 0.30
        );
      }
    }
  }

  function addArch(batch, level, forward, index, finish) {
    const z = -forward;
    const baseline = 3.65;
    const span = (level.domain[1] - level.domain[0]) * level.forwardScale;
    const left = -span * 0.5;
    const right = span * 0.5;

    for (const x of [left, right]) {
      batch.box(palette.violet, x, 1.75, z, 0.42, 3.50, 0.65);
      batch.box(palette.gold, x, 0.18, z, 0.65, 0.36, 0.84);
      batch.box(palette.bone, x, 3.48, z, 0.55, 0.16, 0.72);

      addLantern(batch, x * 0.88, 2.35, z + 0.40, palette.gold);
    }

    // Exact mathematical profile, elevated above the playable clearance.
    let px = left;
    let py = baseline + level.verticalScale * model.f(level.domain[0]);

    for (let j = 0; j < 9; j++) {
      const domainX = level.domain[0] + j * 0.5;
      const x = left + (domainX - level.domain[0]) * level.forwardScale;
      const y = baseline + level.verticalScale * model.f(domainX);

      if (j > 0) {
        beam(
          batch, 'glow', palette.gold,
          px, py, z,
          x, y, z,
          0.10
        );
      }

      batch.put('sphere', palette.bone, x, y, z, 0.15, 0.15, 0.15);

      if (j % 2 === 0) {
        beam(
          batch, 'box', palette.violet,
          x, baseline - 0.10, z,
          x, y, z,
          0.065
        );
      }

      px = x;
      py = y;
    }

    beam(
      batch, 'box', palette.violet,
      left, baseline - 0.10, z,
      right, baseline - 0.10, z,
      0.075
    );

    const signY = 4.05;

    batch.box(palette.dark, 0, signY, z, 4.75, 1.18, 0.22);
    batch.box(palette.gold, 0, signY + 0.60, z, 4.95, 0.08, 0.29);
    batch.box(palette.teal, 0, signY - 0.60, z, 4.95, 0.08, 0.29);

    lettering(
      batch, level.sign.equation,
      0, signY + 0.11, z + 0.13, 0.36, palette.gold
    );

    lettering(
      batch, level.sign.domain,
      0, signY - 0.25, z + 0.13, 0.23, palette.bone
    );

    const slope = (model.f(level.domain[1]) - model.f(level.domain[0])) /
      (level.domain[1] - level.domain[0]);

    const value = level.type === 'parabola'
      ? 'A=' + level.a
      : 'M=' + slope;

    lettering(
      batch, value,
      0, signY - 0.49, z + 0.13, 0.19, palette.teal
    );

    if (finish) {
      lettering(batch, 'OFRENDA', 0, 4.82, z + 0.16, 0.39, palette.gold);
    } else {
      lettering(
        batch, 'CURVE ' + (index + 1),
        0, 4.75, z + 0.16, 0.25, palette.bone
      );
    }

    for (let i = 0; i < 11; i++) {
      const x = left + i * span / 10;

      addFlower(
        batch,
        x,
        baseline - 0.21,
        z + 0.06,
        0.20,
        i % 3 === 0 ? palette.magenta : palette.gold
      );
    }
  }

  function addOfrenda(batch, level) {
    const z = -level.trackLength;

    batch.glow(palette.gold, 0, 0.018, z, 7.2, 0.035, 0.24);

    for (const side of [-1, 1]) {
      const x = side * 4.9;

      batch.box(palette.violet, x, 0.20, z, 2.08, 0.40, 2.20);
      batch.box(palette.wood, x, 0.56, z, 1.70, 0.32, 1.65);
      batch.box(palette.teal, x, 0.91, z - 0.22, 1.30, 0.38, 1.10);

      for (let i = 0; i < 5; i++) {
        addCandle(batch, x - 0.58 + i * 0.29, 1.10, z - 0.21, 0.30);
        addFlower(batch, x - 0.68 + i * 0.34, 0.80, z + 0.64, 0.24);
      }

      addLantern(batch, x, 2.10, z - 0.22, palette.gold);
    }
  }

  function addScenery(batch, level, seed = 7531) {
    const random = randomGenerator(seed);
    const walls = [0x6b3f3a, 0x4a3357, 0x2f4f57, 0x5c3a2e, 0x3d3a5c, 0x6a4a35];
    const trims = [palette.cream, palette.gold, palette.teal, palette.magenta];
    const pick = list => list[Math.floor(random() * list.length) % list.length];
    const end = level.trackLength + 12;

    for (let s = -6; s <= end; s += 12) {
      const z = -s;

      for (const side of [-1, 1]) {
        const bx = side * (7.4 + random() * 0.8);
        const h = 3.4 + random() * 2.6;
        const w = 3.8 + random() * 0.6;
        const d = 8.4 + random() * 1.6;
        const wall = pick(walls);
        const trim = pick(trims);
        const facade = bx - side * (w * 0.5 + 0.012);

        // Body, plinth and cornice.
        batch.box(palette.dark, bx, 0.22, z, w + 0.14, 0.44, d + 0.14);
        batch.box(wall, bx, 0.44 + (h - 0.44) * 0.5, z, w, h - 0.44, d);
        batch.box(palette.dark, bx, h + 0.10, z, w + 0.32, 0.20, d + 0.32);
        batch.box(wall, bx, h + 0.26, z, w + 0.14, 0.14, d + 0.14);
        batch.box(trim, facade, h + 0.02, z, 0.10, 0.10, d * 0.9);

        // Pilasters at the facade edges and a floor band above the shopfront.
        for (const dz of [-d * 0.47, d * 0.47]) {
          batch.box(palette.stoneLight, facade - side * 0.02, (h - 0.44) * 0.5 + 0.44, z + dz, 0.10, h - 0.44, 0.30);
        }

        batch.box(palette.stoneLight, facade - side * 0.02, 1.52, z, 0.08, 0.16, d * 0.98);
        batch.box(palette.dark, facade - side * 0.04, 0.44, z, 0.08, 0.10, d * 0.98);

        // Rooftop clutter: water tank and aerial.
        if (random() > 0.35) {
          batch.put('cylinder', palette.copper, bx + side * 0.6, h + 0.72, z - 1.2, 0.9, 0.8, 0.9);
          batch.box(palette.dark, bx + side * 0.6, h + 1.14, z - 1.2, 0.96, 0.06, 0.96);
        }

        if (random() > 0.5) {
          batch.box(palette.dark, bx - side * 0.8, h + 1.0, z + 1.6, 0.05, 1.6, 0.05);
          batch.box(palette.dark, bx - side * 0.8, h + 1.7, z + 1.6, 0.5, 0.04, 0.04);
        }

        // Window grid with warm glass, sills and shutters.
        const rows = h > 4.6 ? 3 : 2;

        for (let r = 0; r < rows; r++) {
          const wy = 1.85 + r * 1.35;

          if (wy > h - 0.5) break;

          for (const dz of [-2.6, 0, 2.6]) {
            const lit = random() > 0.55;
            const glass = random() > 0.78 ? 0xbf3f74 : 0xd9a63e;

            // Recessed frame, then glass, then mullions.
            batch.box(palette.dark, facade, wy, z + dz, 0.07, 0.72, 0.56);
            batch.box(palette.wood, facade - side * 0.03, wy, z + dz, 0.05, 0.62, 0.46);

            if (lit) {
              batch.glow(glass, facade - side * 0.045, wy, z + dz, 0.02, 0.54, 0.40);
            } else {
              batch.box(0x1a1526, facade - side * 0.045, wy, z + dz, 0.02, 0.54, 0.40);
            }

            batch.box(palette.dark, facade - side * 0.055, wy, z + dz, 0.03, 0.60, 0.035);
            batch.box(palette.dark, facade - side * 0.055, wy, z + dz, 0.03, 0.035, 0.44);
            batch.box(palette.cream, facade - side * 0.06, wy - 0.40, z + dz, 0.12, 0.06, 0.62);
          }
        }

        // Balcony on the middle bay of taller houses.
        if (h > 4.2 && random() > 0.4) {
          const by = 2.55;

          batch.box(palette.stoneLight, facade - side * 0.34, by, z, 0.72, 0.10, 2.2);
          batch.box(trim, facade - side * 0.70, by + 0.34, z, 0.07, 0.07, 2.2);

          for (const dz of [-1.0, -0.34, 0.34, 1.0]) {
            batch.box(palette.dark, facade - side * 0.70, by + 0.17, z + dz, 0.05, 0.34, 0.05);
          }

          for (let i = 0; i < 3; i++) {
            addFlower(batch, facade - side * 0.55, by + 0.14, z - 0.7 + i * 0.7, 0.10, palette.magenta);
          }
        }

        // Doorway, awning and lantern at street level.
        batch.box(palette.dark, facade, 0.95, z + 1.9, 0.10, 1.90, 1.20);
        batch.box(palette.wood, facade - side * 0.03, 0.92, z + 1.9, 0.06, 1.74, 1.04);

        for (const dz of [-0.34, 0.34]) {
          batch.box(palette.copper, facade - side * 0.06, 0.92, z + 1.9 + dz, 0.03, 1.66, 0.26);
        }

        batch.glow(palette.gold, facade - side * 0.07, 1.02, z + 1.9, 0.02, 0.10, 0.10);

        batch.box(trim, facade - side * 0.30, 2.00, z + 1.9, 0.70, 0.10, 1.40, side * 0.10);
        batch.box(palette.dark, facade - side * 0.62, 1.93, z + 1.9, 0.06, 0.16, 1.40);

        addLantern(batch, facade - side * 0.26, 2.30, z + 0.55, palette.gold);

        // Planters and candles along the wall.
        for (let i = 0; i < 3; i++) {
          addFlower(batch, facade - side * 0.30, 0.30, z - 2.4 + i * 0.42, 0.20);
        }

        addCandle(batch, facade - side * 0.30, 0.12, z + 0.2, 0.26);
        addCandle(batch, facade - side * 0.44, 0.12, z + 0.32, 0.18);

        // Street lamp with a pool of light on the pavement.
        const lampX = side * 4.45;

        batch.box(palette.dark, lampX, 1.35, z - 3, 0.10, 2.70, 0.10);
        batch.box(palette.dark, lampX - side * 0.18, 2.66, z - 3, 0.44, 0.08, 0.08);
        addLantern(batch, lampX - side * 0.36, 2.42, z - 3, palette.gold);
        batch.glow(palette.gold, lampX, 0.238, z - 3, 1.5, 0.01, 1.5);

        // Marigold bed by the kerb.
        batch.box(palette.dark, side * 4.55, 0.20, z + 3, 0.9, 0.18, 1.4);

        for (let i = 0; i < 4; i++) {
          addFlower(batch, side * 4.55, 0.36, z + 2.5 + i * 0.34, 0.24);
        }
      }

      // Papel picado strung across the street.
      if (Math.round((s + 6) / 12) % 2 === 0) {
        const colors = [palette.magenta, palette.teal, palette.gold, palette.violet];

        batch.box(palette.cream, 0, 4.9, z, 15.0, 0.03, 0.03);

        for (let i = 0; i < 14; i++) {
          const x = -6.5 + i;
          const y = 4.78 + Math.abs(x) * 0.012;

          batch.box(colors[i % colors.length], x, y, z, 0.62, 0.34, 0.035);
          batch.put('diamond', palette.cream, x, y - 0.03, z + 0.026, 0.10, 0.10, 0.03);
          batch.box(colors[(i + 2) % colors.length], x, y - 0.20, z, 0.16, 0.10, 0.03);
        }
      }

      // Distant skyline: dark silhouettes with a scatter of lit windows.
      for (const side of [-1, 1]) {
        const far = side * (22 + random() * 16);
        const fh = 7 + random() * 12;
        const fw = 6 + random() * 6;
        const fz = z + random() * 6 - 3;

        batch.box(palette.dark, far, fh * 0.5, fz, fw, fh, 8 + random() * 6);

        for (let i = 0; i < 5; i++) {
          batch.glow(
            random() > 0.5 ? palette.gold : palette.marigold,
            far + (random() - 0.5) * fw * 0.7,
            1.6 + random() * (fh - 2),
            fz + (random() - 0.5) * 5,
            0.6, 0.5, 0.1
          );
        }
      }

      // Fireflies and stars above the street.
      for (let i = 0; i < 2; i++) {
        batch.glow(
          palette.marigold,
          (random() - 0.5) * 26,
          2.5 + random() * 3.5,
          z + random() * 8,
          0.07, 0.07, 0.07
        );
      }
    }
  }

  function makeSky(scene = new T.Scene()) {
    scene.background = new T.Color(palette.skyTop);
    scene.fog = new T.Fog(palette.fog, 22, 96);

    const sky = new T.Group();
    sky.name = 'sky';

    // Gradient dome: vertex colours, no texture, follows the camera.
    const radius = 260;
    const domeGeometry = new T.SphereGeometry(radius, 28, 18);
    const position = domeGeometry.attributes.position;
    const colors = new Float32Array(position.count * 3);
    const top = new T.Color(palette.skyTop);
    const mid = new T.Color(palette.skyMid);
    const horizon = new T.Color(palette.horizon);
    const mixed = new T.Color();

    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i) / radius;

      if (y >= 0) {
        mixed.copy(mid).lerp(top, Math.min(1, y / 0.62));
      } else {
        mixed.copy(horizon).lerp(mid, Math.min(1, -y / 0.42));
      }

      colors[i * 3] = mixed.r;
      colors[i * 3 + 1] = mixed.g;
      colors[i * 3 + 2] = mixed.b;
    }

    domeGeometry.setAttribute('color', new T.BufferAttribute(colors, 3));

    const dome = new T.Mesh(
      domeGeometry,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.BackSide,
        fog: false,
        depthWrite: false,
        toneMapped: false
      })
    );

    dome.position.y = 12;
    sky.add(dome);

    // Stars.
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    const random = randomGenerator(4471);

    for (let i = 0; i < starCount; i++) {
      const angle = random() * Math.PI * 2;
      const height = 0.16 + random() * 0.8;
      const ring = Math.sqrt(1 - height * height) * radius * 0.94;

      starPositions[i * 3] = Math.cos(angle) * ring;
      starPositions[i * 3 + 1] = height * radius + 8;
      starPositions[i * 3 + 2] = Math.sin(angle) * ring;
    }

    const starGeometry = new T.BufferGeometry();
    starGeometry.setAttribute('position', new T.BufferAttribute(starPositions, 3));

    sky.add(new T.Points(
      starGeometry,
      new T.PointsMaterial({
        color: 0xfff4d8,
        size: 1.5,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.85,
        fog: false,
        toneMapped: false
      })
    ));

    // Low moon with a soft halo.
    const moon = new T.Group();

    moon.add(new T.Mesh(
      new T.SphereGeometry(11, 20, 14),
      new T.MeshBasicMaterial({ color: 0xfff0cf, fog: false, toneMapped: false })
    ));

    moon.add(new T.Mesh(
      new T.SphereGeometry(17, 20, 14),
      new T.MeshBasicMaterial({
        color: 0xffd9a0,
        transparent: true,
        opacity: 0.16,
        fog: false,
        depthWrite: false,
        toneMapped: false
      })
    ));

    moon.position.set(-96, 74, -150);
    sky.add(moon);

    scene.add(sky);

    const hemisphere = new T.HemisphereLight(0x93a4dd, 0x2b1d2c, 0.18);
    const key = new T.DirectionalLight(0xffc487, 1.0);
    const rim = new T.DirectionalLight(0x7f9cff, 0.38);
    const fill = new T.DirectionalLight(0xff8a52, 0.14);

    key.position.set(10, 18, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -18;
    key.shadow.camera.right = 18;
    key.shadow.camera.top = 22;
    key.shadow.camera.bottom = -18;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 70;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;

    rim.position.set(-14, 11, -18);
    fill.position.set(4, 5, -12);

    scene.add(hemisphere, key, key.target, rim, rim.target, fill);

    scene.userData = scene.userData || {};
    scene.userData.sky = sky;
    scene.userData.keyLight = key;

    return scene;
  }

  function makeRunner() {
    /*
     * Calavera runner, 1.98 m tall.
     * Dark charcoal-plum silhouette with tapered torso, separated limbs,
     * compact sombrero and restrained sugar-skull accents.
     */
    const group = new T.Group();
    const limbs = {};
    const ink = 0x201A2C;

    function limb(name, x, y) {
      const g = new T.Group();
      g.position.set(x, y, 0);
      group.add(g);
      limbs[name] = g;
      return new Batch();
    }

    const body = new Batch();

    // Hips and tapered waist.
    body.box(palette.dark, 0, 1.00, 0, 0.40, 0.23, 0.27);
    body.box(ink, 0, 1.13, 0, 0.34, 0.19, 0.27);

    // Fitted jacket: broad chest, narrow waist, distinct shoulders.
    body.box(ink, 0, 1.26, 0, 0.40, 0.25, 0.28);
    body.box(ink, 0, 1.40, 0, 0.48, 0.20, 0.30);
    body.box(ink, 0, 1.49, 0, 0.40, 0.07, 0.27);

    // Shoulder connections without concealing the arm gaps.
    for (const side of [-1, 1]) {
      body.put('sphere', ink,
        side * 0.235, 1.425, 0,
        0.19, 0.17, 0.25);
    }

    // Belt and front buckle.
    body.box(palette.dark, 0, 1.075, 0, 0.405, 0.06, 0.29);
    body.box(palette.gold, 0, 1.075, -0.155, 0.09, 0.045, 0.025);

    // Restrained embroidered jacket details.
    for (const side of [-1, 1]) {
      body.box(palette.magenta,
        side * 0.155, 1.435, 0.155,
        0.075, 0.045, 0.015);

      body.box(palette.gold,
        side * 0.07, 1.36, -0.148,
        0.025, 0.16, 0.015, side * 0.22);
    }

    // Compact Day of the Dead emblem on the upper back.
    body.put('diamond', palette.magenta,
      0, 1.325, 0.148,
      0.115, 0.135, 0.025);

    body.put('sphere', palette.marigold,
      0, 1.325, 0.168,
      0.055, 0.055, 0.025);

    for (const side of [-1, 1]) {
      body.put('diamond', palette.teal,
        side * 0.075, 1.325, 0.158,
        0.045, 0.055, 0.018);
    }

    // Narrow neck creates a clear break between head and shoulders.
    body.box(palette.dark, 0, 1.535, 0, 0.115, 0.12, 0.12);

    // Dark skull with distinct cranium and jaw.
    body.put('sphere', ink,
      0, 1.675, 0,
      0.33, 0.31, 0.30);

    body.box(ink, 0, 1.565, -0.025, 0.23, 0.135, 0.23);

    // Small facial bone accents, restricted to the front.
    for (const side of [-1, 1]) {
      body.put('sphere', palette.cream,
        side * 0.082, 1.685, -0.132,
        0.093, 0.100, 0.045);

      body.put('sphere', palette.dark,
        side * 0.082, 1.685, -0.155,
        0.062, 0.068, 0.025);

      body.put('sphere', palette.gold,
        side * 0.082, 1.685, -0.172,
        0.024, 0.024, 0.012);

      body.put('diamond', palette.magenta,
        side * 0.13, 1.625, -0.105,
        0.045, 0.05, 0.025);
    }

    body.put('diamond', palette.bone,
      0, 1.615, -0.145,
      0.035, 0.045, 0.025);

    // Small calavera teeth, not a solid pale jaw.
    for (let i = 0; i < 5; i++) {
      body.box(palette.bone,
        -0.052 + i * 0.026, 1.565, -0.146,
        0.016, 0.028, 0.014);
    }

    // Sugar-skull rosette on the rear of the cranium.
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;

      body.put('sphere', palette.magenta,
        Math.cos(angle) * 0.043,
        1.675 + Math.sin(angle) * 0.043,
        0.148,
        0.045, 0.045, 0.026);
    }

    body.put('sphere', palette.marigold,
      0, 1.675, 0.168,
      0.045, 0.045, 0.022);

    // Compact dark sombrero: narrower than the full shoulder span.
    body.put('cylinder', palette.dark,
      0, 1.815, 0,
      0.52, 0.045, 0.49);

    body.put('cylinder', ink,
      0, 1.900, 0,
      0.30, 0.160, 0.29);

    // Narrow saturated hat ribbon; maximum height remains 1.98 m.
    body.put('cylinder', palette.magenta,
      0, 1.857, 0,
      0.312, 0.027, 0.302);

    body.put('sphere', palette.marigold,
      0.13, 1.865, 0.09,
      0.065, 0.065, 0.065);

    body.finish(group);

    // Full-length dark trousers with a persistent central leg gap.
    for (const side of [-1, 1]) {
      const name = side < 0 ? 'legL' : 'legR';
      const leg = limb(name, side * 0.128, 0.98);

      // Thigh.
      leg.box(palette.dark,
        0, -0.195, 0,
        0.185, 0.43, 0.205);

      // Knee.
      leg.put('sphere', palette.dark,
        0, -0.425, 0,
        0.165, 0.18, 0.175);

      // Tapered trouser leg.
      leg.box(ink,
        0, -0.605, 0,
        0.145, 0.36, 0.16);

      // Dark ankle and boot.
      leg.box(palette.dark,
        0, -0.795, 0,
        0.155, 0.15, 0.18);

      leg.box(palette.dark,
        0, -0.895, -0.035,
        0.185, 0.14, 0.275);

      leg.box(palette.dark,
        0, -0.960, -0.035,
        0.195, 0.040, 0.285);

      // Tiny heel accent visible during the running cycle.
      leg.box(palette.gold,
        0, -0.92, 0.105,
        0.075, 0.025, 0.015);

      leg.finish(limbs[name]);
    }

    // Arms widen progressively below the shoulders.
    // Local X offsets preserve the silhouette gap during rotation.x.
    for (const side of [-1, 1]) {
      const name = side < 0 ? 'armL' : 'armR';
      const arm = limb(name, side * 0.325, 1.425);

      // Rounded shoulder.
      arm.put('sphere', ink,
        0, -0.015, 0,
        0.19, 0.20, 0.215);

      // Upper arm.
      arm.box(ink,
        side * 0.035, -0.175, 0,
        0.165, 0.34, 0.175);

      // Elbow.
      arm.put('sphere', palette.dark,
        side * 0.065, -0.345, -0.015,
        0.15, 0.16, 0.16);

      // Slightly forward-set forearm.
      arm.box(ink,
        side * 0.085, -0.465, -0.045,
        0.145, 0.26, 0.155);

      // Thin decorative cuff.
      arm.box(palette.gold,
        side * 0.085, -0.600, -0.045,
        0.15, 0.028, 0.16);

      // Dark glove with small bone knuckle accents.
      arm.put('sphere', palette.dark,
        side * 0.085, -0.665, -0.055,
        0.15, 0.145, 0.16);

      for (let i = 0; i < 3; i++) {
        arm.box(palette.bone,
          side * 0.085 - 0.038 + i * 0.038,
          -0.685, 0.019,
          0.022, 0.035, 0.015);
      }

      arm.finish(limbs[name]);
    }

    group.userData.limbs = limbs;
    group.userData.height = 1.98;
    return group;
  }

  const coinGeometry = new T.CylinderGeometry(0.20, 0.20, 0.075, 12, 1);
  coinGeometry.rotateX(Math.PI * 0.5);

  function makeCoin() {
    return new T.Mesh(coinGeometry, materials.coin);
  }

  function buildCoins(level, parent) {
    const count = level.coins.length;
    const mesh = new T.InstancedMesh(coinGeometry, materials.coin, count);
    const matrices = new Array(count);
    const dummy = new T.Object3D();

    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const coin = level.coins[i];

      dummy.position.set(
        level.laneOffsets[coin.lane],
        level.verticalScale * model.f(coin.x) + 0.56,
        -coin.forward
      );

      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();

      matrices[i] = dummy.matrix.clone();
      mesh.setMatrixAt(i, matrices[i]);
    }

    dummy.position.set(0, -100, 0);
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();

    const hiddenMatrix = dummy.matrix.clone();
    let cursor = 0;

    mesh.instanceMatrix.needsUpdate = true;
    parent.add(mesh);

    return {
      mesh,

      setCursor(next) {
        const end = Math.min(count, Math.max(cursor, next | 0));

        if (end === cursor) return;

        while (cursor < end) {
          mesh.setMatrixAt(cursor++, hiddenMatrix);
        }

        mesh.instanceMatrix.needsUpdate = true;
      },

      reset() {
        for (let i = 0; i < count; i++) {
          mesh.setMatrixAt(i, matrices[i]);
        }

        cursor = 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
  }

  function single(builder, ...args) {
    const batch = new Batch();
    builder(batch, ...args);
    return batch.finish(new T.Group());
  }

  function makeRail(pointsFn) {
    if (typeof pointsFn !== 'function') {
      throw new Error('R3D.Art.makeRail requires a points function');
    }

    const points = [];

    for (let i = 0; i <= 64; i++) {
      const p = pointsFn(i / 64);

      if (p && p.isVector3) {
        points.push(p.clone());
      } else if (Array.isArray(p)) {
        points.push(new T.Vector3(p[0], p[1], p[2] || 0));
      } else if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
        points.push(new T.Vector3(p.x, p.y, p.z || 0));
      }
    }

    return new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: palette.gold })
    );
  }

  // Six static team figures stand at the roadside, one per subject, each with
  // its own prop and a name label. They are deliberately not animated: six
  // moving characters is the largest frame-rate cost this build could add.
  const teamCast = Object.freeze([
    { name: 'MALEK', side: -1, coat: palette.teal },
    { name: 'KARIM', side: 1, coat: palette.gold },
    { name: 'SARA', side: -1, coat: 0xe84f8a },
    { name: 'OMAR', side: 1, coat: 0x2fae95 },
    { name: 'MAYA', side: -1, coat: palette.marigold },
    { name: 'MOKHLESS', side: 1, coat: 0x8a6bc4 }
  ]);

  function addTeamFigure(batch, person, x, z, face) {
    const coat = person.coat;
    const px = x + face * 0.74;
    const H = 1.15;

    function box(color, dx, dy, dz, sx, sy, sz) {
      batch.box(color, x + dx, dy * H, z + dz, sx * H, sy * H, sz * H);
    }

    function put(kind, color, dx, dy, dz, sx, sy, sz) {
      batch.put(kind, color, x + dx, dy * H, z + dz, sx * H, sy * H, sz * H);
    }

    // Legs, boots and arms held clear of the body.
    box(palette.dark, -0.11, 0.34, 0, 0.15, 0.68, 0.17);
    box(palette.dark, 0.11, 0.34, 0, 0.15, 0.68, 0.17);
    box(palette.dark, -0.11, 0.04, face * 0.03, 0.17, 0.08, 0.24);
    box(palette.dark, 0.11, 0.04, face * 0.03, 0.17, 0.08, 0.24);

    // Torso, a pale collar band and arms clear of the body.
    box(coat, 0, 1.02, 0, 0.42, 0.62, 0.26);
    box(palette.bone, 0, 1.34, 0, 0.47, 0.10, 0.28);
    box(coat, -0.27, 1.02, 0, 0.12, 0.56, 0.14);
    box(coat, 0.27, 1.02, 0, 0.12, 0.56, 0.14);
    box(palette.bone, -0.27, 0.71, face * 0.02, 0.11, 0.11, 0.13);
    box(palette.bone, 0.27, 0.71, face * 0.02, 0.11, 0.11, 0.13);

    // Neck, skull and a dark cap so the head still reads at distance.
    box(palette.bone, 0, 1.45, 0, 0.12, 0.10, 0.12);
    put('sphere', palette.bone, 0, 1.60, 0, 0.26, 0.29, 0.26);
    box(palette.dark, 0, 1.73, 0, 0.25, 0.07, 0.25);

    // Name plate: a dark backing plate so the letters hold against the bright
    // skyline and the shopfronts, sized to the name and facing the camera.
    const size = 0.40;
    const wide = size * 0.83 * (person.name.length - 1) + size * 0.62 + 0.22;

    batch.box(palette.night, x, 2.34, z - 0.06, wide, 0.54, 0.06);
    lettering(batch, person.name, x, 2.34, z, size, palette.cream);

    if (person.name === 'MALEK') {
      // German: signpost with a black, red and gold band.
      box(palette.dark, face * 0.74, 0.62, 0, 0.07, 1.24, 0.07);
      box(palette.cream, face * 0.74, 1.34, 0, 0.54, 0.34, 0.05);
      box(palette.dark, face * 0.74, 1.44, 0.035, 0.50, 0.09, 0.02);
      box(palette.red, face * 0.74, 1.34, 0.035, 0.50, 0.09, 0.02);
      box(palette.gold, face * 0.74, 1.24, 0.035, 0.50, 0.09, 0.02);
    } else if (person.name === 'KARIM') {
      // Maths: blackboard on two legs with a plus and an equals in gold.
      box(palette.dark, face * 0.74 - 0.28, 0.45, 0, 0.06, 0.90, 0.06);
      box(palette.dark, face * 0.74 + 0.28, 0.45, 0, 0.06, 0.90, 0.06);
      box(palette.dark, face * 0.74, 1.12, 0, 0.72, 0.52, 0.05);
      box(palette.gold, face * 0.74 - 0.14, 1.12, 0.035, 0.20, 0.03, 0.02);
      box(palette.gold, face * 0.74 - 0.14, 1.12, 0.035, 0.03, 0.20, 0.02);
      box(palette.gold, face * 0.74 + 0.16, 1.20, 0.035, 0.20, 0.03, 0.02);
      box(palette.gold, face * 0.74 + 0.16, 1.04, 0.035, 0.20, 0.03, 0.02);
    } else if (person.name === 'SARA') {
      // French: tricolour banner on a pole.
      box(palette.dark, face * 0.74, 0.70, 0, 0.06, 1.40, 0.06);
      box(0x2a3f8f, face * 0.74 - 0.17, 1.36, 0.035, 0.17, 0.36, 0.02);
      box(palette.cream, face * 0.74, 1.36, 0.035, 0.17, 0.36, 0.02);
      box(palette.red, face * 0.74 + 0.17, 1.36, 0.035, 0.17, 0.36, 0.02);
    } else if (person.name === 'OMAR') {
      // Biology and chemistry: bench, microscope and a leaf.
      box(palette.dark, face * 0.74, 0.86, 0, 0.64, 0.06, 0.36);
      box(palette.dark, face * 0.74 - 0.26, 0.43, 0, 0.06, 0.86, 0.06);
      box(palette.dark, face * 0.74 + 0.26, 0.43, 0, 0.06, 0.86, 0.06);
      box(palette.jade, face * 0.74 - 0.12, 0.92, 0, 0.18, 0.06, 0.14);
      put('cylinder', palette.jade, face * 0.74 - 0.12, 1.06, 0, 0.10, 0.24, 0.10);
      put('cylinder', palette.cream, face * 0.74 - 0.12, 1.24, 0, 0.07, 0.16, 0.07);
      put('diamond', palette.jade, face * 0.74 + 0.17, 1.02, 0, 0.16, 0.22, 0.05);
    } else if (person.name === 'MAYA') {
      // Ofrendas: a small altar with candles and marigolds.
      box(palette.wood, face * 0.74, 0.72, 0, 0.62, 0.06, 0.34);
      box(palette.wood, face * 0.74 - 0.25, 0.36, 0, 0.06, 0.72, 0.06);
      box(palette.wood, face * 0.74 + 0.25, 0.36, 0, 0.06, 0.72, 0.06);
      for (let i = 0; i < 3; i++) {
        box(palette.cream, face * 0.74 - 0.18 + i * 0.18, 0.84, 0.06 - i * 0.06, 0.05, 0.18, 0.05);
        box(palette.marigold, face * 0.74 - 0.18 + i * 0.18, 0.95, 0.06 - i * 0.06, 0.05, 0.04, 0.05);
      }
      put('diamond', palette.marigold, face * 0.74, 1.00, -0.06, 0.16, 0.16, 0.16);
    } else {
      // Social studies: a map board with a small pyramid marker.
      box(palette.dark, face * 0.74 - 0.30, 0.48, 0, 0.06, 0.96, 0.06);
      box(palette.dark, face * 0.74 + 0.30, 0.48, 0, 0.06, 0.96, 0.06);
      box(palette.cream, face * 0.74, 1.18, 0, 0.78, 0.56, 0.05);
      box(palette.jade, face * 0.74 - 0.10, 1.18, 0.035, 0.34, 0.26, 0.02);
      box(palette.jade, face * 0.74 + 0.24, 1.08, 0.035, 0.18, 0.14, 0.02);
      put('diamond', palette.gold, face * 0.74 + 0.18, 1.34, 0.04, 0.11, 0.13, 0.04);
    }
  }

  function addTeam(batch, level) {
    // The team lines the first stretch of the track, one figure every 12 m, so
    // a player meets all six inside the first 12 seconds of the run.
    for (let i = 0; i < teamCast.length; i++) {
      const person = teamCast[i];
      const forward = 18 + i * 12;

      addTeamFigure(batch, person, person.side * 3.30, -forward, -person.side);
    }

    return level;
  }

  function build(level) {
    if (!level || !Array.isArray(level.rows)) {
      throw new Error('R3D.Art.build requires an engine level');
    }

    const scene = makeSky();
    const batch = new Batch();

    addRoad(batch, level);
    addScenery(batch, level);

    // Five readable curve arches, evenly distributed. The final structure
    // is exactly on the true finish line, not the last profile repeat.
    for (let i = 0; i < level.repeats; i++) {
      const finish = i === level.repeats - 1;
      const forward = finish
        ? level.trackLength
        : 12 + (level.trackLength - 12) * i / (level.repeats - 1);

      addArch(batch, level, forward, i, finish);
    }

    addOfrenda(batch, level);

    const scenery = batch.finish(new T.Group());
    scene.add(scenery);

    // The team stands at the roadside in its own batch, so the six figures stay
    // out of the shadow pass and cost three extra draw calls at most.
    const teamBatch = new Batch();
    addTeam(teamBatch, level);
    const teamGroup = teamBatch.finish(new T.Group());

    for (let i = 0; i < teamGroup.children.length; i++) {
      teamGroup.children[i].castShadow = false;
    }

    scene.add(teamGroup);

    const coins = buildCoins(level, scene);

    const runner = makeRunner();
    scene.add(runner);

    const shadow = new T.Mesh(
      new T.CircleGeometry(0.40, 16),
      new T.MeshBasicMaterial({
        color: 0x10101c,
        transparent: true,
        opacity: 0.52,
        depthWrite: false
      })
    );

    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.012;
    shadow.scale.set(1, 0.75, 1);
    scene.add(shadow);

    return {
      scene,
      scenery,
      runner,
      shadow,

      setCoinCursor(cursor) {
        coins.setCursor(cursor);
      },

      resetCoins() {
        coins.reset();
      }
    };
  }

  window.R3D.Art = Object.freeze({
    palette,
    build,
    setShadowQuality,
    makeRunner,
    makeCoin,
    makeSky,
    makeRail,

    makeBarrier(height = 0.80) {
      return single(addBarrier, 0, 0, height, 4);
    },

    makeBanner() {
      return single(addBanner, 0, 0, 0.95);
    },

    makeTrain() {
      return single(addTrain, 0, 0, 3.60, 2.70);
    },

    makeCart() {
      return single(addCart, 0, 0, 1.20, 1.75);
    },

    makeScenery(level, seed = 7531) {
      const batch = new Batch();
      addScenery(batch, level, seed);
      return batch.finish(new T.Group());
    }
  });
}());
