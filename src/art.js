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
    night: 0x14152b,
    fog: 0x222039,
    road: 0x29283c,
    lane: 0x343348,
    gold: 0xf4b942,
    orange: 0xe68a29,
    magenta: 0xd94a89,
    teal: 0x39c9bb,
    bone: 0xffefd2,
    violet: 0x654578,
    wood: 0x704653,
    dark: 0x191827,
    red: 0xcc4955,
    copper: 0xa76442
  });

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
    solid: new T.MeshLambertMaterial({ color: 0xffffff }),
    glow: new T.MeshBasicMaterial({ color: 0xffffff }),
    coin: new T.MeshLambertMaterial({ color: palette.gold })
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
        mesh.castShadow = false;
        mesh.receiveShadow = false;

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

  function addFlower(batch, x, y, z, radius, color = palette.gold) {
    batch.put('sphere', color, x, y, z, radius, radius, radius);

    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5;

      batch.put(
        'sphere',
        color,
        x + Math.cos(angle) * radius * 0.38,
        y + radius * 0.12,
        z + Math.sin(angle) * radius * 0.38,
        radius * 0.65,
        radius * 0.65,
        radius * 0.65
      );
    }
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

    const color = sample < 3
      ? palette.teal
      : sample < 6
        ? palette.gold
        : palette.orange;

    // The solid block has exactly the engine's width, depth and top height.
    batch.box(color, x, height * 0.5, z, WIDTH, height, DEPTH);

    const cap = Math.min(height * 0.22, 0.035);

    batch.glow(
      palette.bone,
      x,
      height - cap * 0.5,
      z + DEPTH * 0.48,
      WIDTH * 0.82,
      cap,
      0.012
    );
  }

  function addBanner(batch, x, z, underside = 0.95) {
    const thickness = 0.27;

    for (const side of [-1, 1]) {
      batch.box(
        palette.wood,
        x + side * 1.16,
        underside * 0.5,
        z,
        0.08,
        underside,
        DEPTH
      );
    }

    // Collision surface starts at the exact slide-bar underside.
    batch.box(
      palette.magenta,
      x, underside + thickness * 0.5, z,
      WIDTH, thickness, DEPTH
    );

    batch.glow(
      palette.bone,
      x, underside + thickness * 0.5, z + DEPTH * 0.5,
      WIDTH * 0.88, 0.035, 0.014
    );

    for (let i = -2; i <= 2; i++) {
      batch.put(
        'diamond',
        i % 2 === 0 ? palette.gold : palette.bone,
        x + i * 0.37,
        underside + 0.15,
        z + DEPTH * 0.51,
        0.13, 0.13, 0.035
      );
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
    const start = -12;
    const end = level.trackLength + 14;
    const length = end - start;
    const z = -(start + end) * 0.5;

    batch.box(palette.dark, 0, -0.24, z, 30, 0.35, length);
    batch.box(palette.road, 0, -0.055, z, 7.52, 0.11, length);

    for (const lane of level.laneOffsets) {
      batch.box(palette.lane, lane, -0.018, z, 2.34, 0.036, length);
    }

    for (const x of [-3.64, 3.64]) {
      batch.box(palette.teal, x, 0.014, z, 0.11, 0.028, length);
      batch.box(palette.wood, x * 1.20, -0.055, z, 1.30, 0.11, length);
    }

    for (let s = -9; s < end; s += 3) {
      for (const x of [-1.2, 1.2]) {
        batch.glow(palette.bone, x, 0.008, -s, 0.045, 0.016, 1.05);
      }

      for (const x of [-3.8, 3.8]) {
        batch.box(
          s % 6 === 0 ? palette.gold : palette.magenta,
          x, 0.027, -s,
          0.16, 0.054, 1.25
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
    const walls = [
      0x71495e,
      0x435b76,
      0x6e526f,
      0x82554d,
      0x37676c
    ];

    for (let s = -6; s <= level.trackLength + 12; s += 12) {
      const z = -s;

      for (const side of [-1, 1]) {
        const x = side * (7.5 + random() * 0.5);
        const h = 3.0 + random() * 2.1;
        const w = 3.45 + random() * 0.45;
        const d = 7.8 + random() * 1.5;
        const wall = walls[Math.floor(random() * walls.length)];

        batch.box(wall, x, h * 0.5, z, w, h, d);
        batch.box(palette.dark, x, h + 0.16, z, w + 0.34, 0.32, d + 0.34);
        batch.box(palette.copper, x, h + 0.44, z, w * 0.72, 0.28, d * 0.72);

        const facade = x - side * (w * 0.5 + 0.018);

        batch.box(
          palette.dark,
          facade, 0.95, z + 1.7,
          0.04, 1.90, 0.94
        );

        batch.box(
          palette.violet,
          facade - side * 0.025, 2.05, z + 1.7,
          0.07, 0.18, 1.15
        );

        for (const dz of [-2.5, 0.2, 2.9]) {
          batch.box(palette.dark, facade, 2.15, z + dz, 0.045, 0.82, 0.85);

          batch.glow(
            random() > 0.35 ? palette.gold : palette.magenta,
            facade - side * 0.035,
            2.15, z + dz,
            0.038, 0.57, 0.63
          );

          batch.box(
            palette.wood,
            facade - side * 0.06,
            2.15, z + dz,
            0.06, 0.57, 0.055
          );
        }

        const lampX = side * 4.55;

        batch.box(palette.wood, lampX, 1.32, z - 3, 0.095, 2.64, 0.095);
        addLantern(batch, lampX, 2.48, z - 3);

        batch.box(palette.dark, side * 4.65, 0.19, z + 3, 0.85, 0.38, 1.10);

        for (let i = 0; i < 3; i++) {
          addFlower(
            batch,
            side * 4.65,
            0.45,
            z + 2.68 + i * 0.32,
            0.28
          );
        }

        if (Math.round((s + 6) / 12) % 2 === 0) {
          addCandle(batch, side * 4.17, 0.05, z + 1.0, 0.24);
          addCandle(batch, side * 4.42, 0.05, z + 1.1, 0.32);
        }
      }

      // Elevated papel picado decorations never intersect the runner.
      if (Math.round((s + 6) / 12) % 2 === 0) {
        const colors = [palette.magenta, palette.teal, palette.gold, palette.violet];

        for (let i = 0; i < 10; i++) {
          const x = -4.5 + i;
          const y = 4.30 + Math.abs(x) * 0.045;

          batch.box(
            colors[i % colors.length],
            x, y, z,
            0.63, 0.33, 0.035,
            i % 2 === 0 ? 0.055 : -0.055
          );

          batch.put(
            'diamond', palette.bone,
            x, y - 0.03, z + 0.026,
            0.10, 0.10, 0.035
          );
        }
      }

      for (let i = 0; i < 3; i++) {
        batch.glow(
          palette.bone,
          (random() - 0.5) * 38,
          11 + random() * 8,
          z + random() * 8,
          0.05, 0.05, 0.05
        );
      }
    }
  }

  function makeSky(scene = new T.Scene()) {
    scene.background = new T.Color(palette.fog);
    scene.fog = new T.Fog(palette.fog, 28, 86);

    const hemisphere = new T.HemisphereLight(0xe6cde9, 0x524056, 1.42);
    const moon = new T.DirectionalLight(0xb9d7ff, 0.95);
    const warmth = new T.DirectionalLight(0xffbf7b, 0.58);

    moon.position.set(-8, 18, 9);
    warmth.position.set(9, 6, -5);

    scene.add(hemisphere, moon, warmth);

    return scene;
  }

  function makeRunner() {
    /*
     * Stylized calavera runner: 1.84 m tall, boxes and cones only.
     * No real person and no likeness: a sugar skull with a flower crown.
     * The four limb groups are pivoted at shoulder and hip so the scene can
     * swing them; nothing else about the figure moves.
     */
    const group = new T.Group();
    const limbs = {};

    function limb(name, x, y) {
      const g = new T.Group();
      g.position.set(x, y, 0);
      group.add(g);
      limbs[name] = g;
      return new Batch();
    }

    const body = new Batch();

    body.box(palette.dark, 0, 0.88, 0, 0.46, 0.16, 0.30);
    body.box(palette.teal, 0, 1.12, 0, 0.52, 0.42, 0.30);
    body.box(palette.gold, 0, 1.30, 0, 0.54, 0.06, 0.32);
    body.box(palette.teal, 0, 1.34, 0, 0.64, 0.12, 0.30);
    body.box(palette.bone, 0, 1.42, 0, 0.12, 0.10, 0.12);
    body.box(palette.bone, 0, 1.60, 0, 0.34, 0.32, 0.32);
    body.box(palette.bone, 0, 1.44, 0.02, 0.26, 0.10, 0.26);
    body.box(palette.dark, -0.09, 1.64, -0.17, 0.10, 0.11, 0.04);
    body.box(palette.dark, 0.09, 1.64, -0.17, 0.10, 0.11, 0.04);
    body.box(palette.gold, 0, 1.50, -0.16, 0.22, 0.05, 0.06);
    body.put('cone', palette.magenta, 0, 1.80, 0, 0.30, 0.16, 0.30);
    body.box(palette.gold, 0, 1.72, 0.17, 0.30, 0.04, 0.04);

    body.finish(group);

    const legL = limb('legL', -0.13, 0.88);
    legL.box(palette.bone, 0, -0.42, 0, 0.16, 0.84, 0.18);
    legL.box(palette.dark, 0, -0.88, -0.05, 0.18, 0.10, 0.28);
    legL.finish(limbs.legL);

    const legR = limb('legR', 0.13, 0.88);
    legR.box(palette.bone, 0, -0.42, 0, 0.16, 0.84, 0.18);
    legR.box(palette.dark, 0, -0.88, -0.05, 0.18, 0.10, 0.28);
    legR.finish(limbs.legR);

    const armL = limb('armL', -0.33, 1.30);
    armL.box(palette.teal, 0, -0.24, 0, 0.12, 0.48, 0.14);
    armL.box(palette.bone, 0, -0.52, 0, 0.13, 0.12, 0.15);
    armL.finish(limbs.armL);

    const armR = limb('armR', 0.33, 1.30);
    armR.box(palette.teal, 0, -0.24, 0, 0.12, 0.48, 0.14);
    armR.box(palette.bone, 0, -0.52, 0, 0.13, 0.12, 0.15);
    armR.finish(limbs.armR);

    group.userData.limbs = limbs;
    group.userData.height = 1.84;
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
