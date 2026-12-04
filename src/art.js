/*
 * Runner3D art — procedural Day of the Dead meshes and materials.
 * Everything is generated in code: no external assets, no network.
 * 1 unit = 1 metre. Low draw calls: shared materials, merged static
 * geometry, InstancedMesh-friendly unit geometries.
 *
 * window.R3D.Art = { palette, makeRunner, makeCoin, makeBarrier, makeBanner,
 *   makeTrain, makeCart, makeScenery, makeSky, makeRail, makeSign,
 *   makeTitleCard, makeOfrendaGate, makeChunk, makeCanvasTexture, ... }
 */
(function (root) {
  'use strict';
  const THREE = root.THREE;
  if (!THREE) throw new Error('R3D.Art requires three.js');

  /* ------------------------------------------------------------------ */
  /* Palette — marigold orange / papel picado pink / night blue          */
  /* ------------------------------------------------------------------ */
  const palette = Object.freeze({
    night: 0x141a3c,
    nightSoft: 0x242a58,
    dusk: 0x7b3f7a,
    ember: 0xe07a3f,
    marigold: 0xf5a623,
    marigoldDeep: 0xd97f16,
    papelPink: 0xff5fa2,
    papelTeal: 0x2ec4b6,
    violet: 0x7b4fa0,
    bone: 0xf2ead8,
    boneShade: 0xcfc3a8,
    flame: 0xffd166,
    street: 0x3b2f55,
    streetDark: 0x2c2344,
    curb: 0x5a4a86,
    laneLine: 0x8f7fd4,
    railGlow: 0xffb347,
    trainRed: 0xb8433a,
    trainCream: 0xf0e6d2,
    wood: 0x9a6a42,
    woodDark: 0x6b4429,
    glass: 0x9fd8ff,
    candleWax: 0xf5efe0,
    tomb: 0x6a6f8c,
    tombDark: 0x565b78,
    townDark: 0x1b1f44,
    townWindow: 0xffcf7a,
    leaf: 0x2f7d54,
    coat: 0x3a2f66,
    hat: 0x2a2450
  });

  /* ------------------------------------------------------------------ */
  /* Shared materials (one per look — reused everywhere)                 */
  /* ------------------------------------------------------------------ */
  const materials = {
    lambert: new THREE.MeshLambertMaterial({ vertexColors: true }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    rail: new THREE.MeshBasicMaterial({ color: palette.railGlow }),
    flame: new THREE.MeshBasicMaterial({ color: palette.flame }),
    papel: null,     /* created lazily with its canvas texture */
    sky: null,
    sign: null
  };

  /* ------------------------------------------------------------------ */
  /* Geometry helpers                                                    */
  /* ------------------------------------------------------------------ */
  function paint(geo, hex) {
    const c = new THREE.Color(hex);
    const n = geo.getAttribute('position').count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo;
  }

  function tint(geo, hex, fn) {
    /* paint with a per-vertex modulation */
    const c = new THREE.Color(hex);
    const pos = geo.getAttribute('position');
    const arr = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const k = fn ? fn(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1;
      arr[i * 3] = c.r * k; arr[i * 3 + 1] = c.g * k; arr[i * 3 + 2] = c.b * k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo;
  }

  /** Concatenate non-indexed geometries that all carry position/normal/uv/color. */
  function mergeGeometries(list) {
    const geos = list.map(g => (g.index ? g.toNonIndexed() : g));
    const out = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv', 'color']) {
      if (!geos.every(g => g.getAttribute(name))) continue;
      const itemSize = geos[0].getAttribute(name).itemSize;
      let total = 0;
      for (const g of geos) total += g.getAttribute(name).count;
      const arr = new Float32Array(total * itemSize);
      let off = 0;
      for (const g of geos) {
        const a = g.getAttribute(name);
        arr.set(a.array, off);
        off += a.array.length;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
    }
    out.computeBoundingSphere();
    return out;
  }

  function box(w, h, d, hex, x = 0, y = 0, z = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    return paint(g, hex);
  }

  function sphere(r, hex, x = 0, y = 0, z = 0, seg = 10) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
    g.translate(x, y, z);
    return paint(g, hex);
  }

  function cylinder(rt, rb, h, hex, x = 0, y = 0, z = 0, seg = 10) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    g.translate(x, y, z);
    return paint(g, hex);
  }

  /* ------------------------------------------------------------------ */
  /* Canvas textures (small, procedural)                                  */
  /* ------------------------------------------------------------------ */
  function makeCanvasTexture(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function drawPapel(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ff5fa2';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    const step = 32;
    for (let x = 16; x < w; x += step) {
      for (let y = 16; y < h; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        const s = 7;
        ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  }

  function drawSky(ctx, w, h) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#0a0e2e');
    grad.addColorStop(0.42, '#1b1f52');
    grad.addColorStop(0.68, '#5b3170');
    grad.addColorStop(0.86, '#b75b46');
    grad.addColorStop(1.0, '#e08a45');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    /* stars in the upper half */
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h * 0.55;
      const r = Math.random() * 1.4 + 0.3;
      ctx.fillStyle = `rgba(255, 245, 220, ${0.25 + Math.random() * 0.6})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    /* soft dusk bands */
    ctx.fillStyle = 'rgba(255, 160, 90, 0.10)';
    ctx.fillRect(0, h * 0.8, w, h * 0.06);
    ctx.fillStyle = 'rgba(255, 95, 162, 0.08)';
    ctx.fillRect(0, h * 0.7, w, h * 0.05);
  }

  function drawSignBoard(lines) {
    return (ctx, w, h) => {
      ctx.fillStyle = '#241a3f';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f5a623';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.strokeStyle = '#ff5fa2';
      ctx.lineWidth = 3;
      ctx.strokeRect(22, 22, w - 44, h - 44);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const n = lines.length;
      for (let i = 0; i < n; i++) {
        const line = lines[i];
        ctx.fillStyle = i === 0 ? '#ffd166' : '#f2ead8';
        ctx.font = line.font || (i === 0 ? 'bold 64px Trebuchet MS, sans-serif' : '44px Trebuchet MS, sans-serif');
        ctx.fillText(line.text, w / 2, line.y !== undefined ? line.y : (h / (n + 1)) * (i + 1));
      }
    };
  }

  function drawTitleCard(meta) {
    return (ctx, w, h) => {
      ctx.fillStyle = '#1a1436';
      ctx.fillRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(245,166,35,0.25)');
      grad.addColorStop(0.5, 'rgba(255,95,162,0.18)');
      grad.addColorStop(1, 'rgba(46,196,182,0.20)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f5a623';
      ctx.lineWidth = 14;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 74px Trebuchet MS, sans-serif';
      ctx.fillText('LEVEL 2 — THE PARABOLA ARCH', w / 2, 96);
      ctx.fillStyle = '#f2ead8';
      ctx.font = 'bold 96px Trebuchet MS, sans-serif';
      ctx.fillText(meta.equation, w / 2, 230);
      ctx.font = '56px Trebuchet MS, sans-serif';
      ctx.fillStyle = '#8ef0e0';
      ctx.fillText(`domain: ${meta.domain}`, w / 2, 330);
      ctx.fillStyle = '#ff9fc6';
      ctx.font = '50px Trebuchet MS, sans-serif';
      ctx.fillText(`a = ${meta.a}   (vertex (${meta.vertex[0]}, ${meta.vertex[1]}))`, w / 2, 410);
      ctx.fillStyle = '#cfc3a8';
      ctx.font = '38px Trebuchet MS, sans-serif';
      ctx.fillText(meta.working, w / 2, 486);
      ctx.fillStyle = '#f5a623';
      ctx.font = '36px Trebuchet MS, sans-serif';
      ctx.fillText('obstacle height = 0.30 x f(x) — jump the arch, follow the coins', w / 2, 556);
    };
  }

  /* ------------------------------------------------------------------ */
  /* Runner — skull-painted tourist, about 1.75 m tall                   */
  /* ------------------------------------------------------------------ */
  function makeRunner() {
    const group = new THREE.Group();
    group.name = 'runner';

    /* torso + head + hat merged into one mesh (vertex colours) */
    const torso = mergeGeometries([
      box(0.44, 0.62, 0.28, palette.coat, 0, 1.16, 0),
      box(0.46, 0.1, 0.3, palette.marigold, 0, 0.9, 0),          /* sash */
      box(0.3, 0.16, 0.2, palette.bone, 0, 1.46, 0)               /* collar */
    ]);
    const head = mergeGeometries([
      sphere(0.17, palette.bone, 0, 1.66, 0, 12),
      sphere(0.05, 0x1a1430, -0.07, 1.69, 0.13, 8),               /* eye sockets */
      sphere(0.05, 0x1a1430, 0.07, 1.69, 0.13, 8),
      box(0.1, 0.03, 0.04, 0x1a1430, 0, 1.6, 0.16),               /* mouth line */
      cylinder(0.26, 0.26, 0.035, palette.hat, 0, 1.78, 0, 12),   /* hat brim */
      cylinder(0.16, 0.17, 0.17, palette.hat, 0, 1.87, 0, 12),     /* hat crown */
      cylinder(0.165, 0.165, 0.05, palette.marigold, 0, 1.8, 0, 12)/* hat band */
    ]);
    const body = new THREE.Mesh(mergeGeometries([torso, head]), materials.lambert);
    body.name = 'body';
    group.add(body);

    function limb(w, len, hex, px, py) {
      const g = box(w, len, w, hex, 0, -len / 2, 0);
      const mesh = new THREE.Mesh(g, materials.lambert);
      mesh.position.set(px, py, 0);
      return mesh;
    }
    const legL = limb(0.15, 0.86, palette.streetDark, -0.12, 0.9);
    const legR = limb(0.15, 0.86, palette.streetDark, 0.12, 0.9);
    const armL = limb(0.12, 0.58, palette.coat, -0.28, 1.44);
    const armR = limb(0.12, 0.58, palette.coat, 0.28, 1.44);
    legL.name = 'legL'; legR.name = 'legR'; armL.name = 'armL'; armR.name = 'armR';
    group.add(legL, legR, armL, armR);

    /* documented unit sizes: total height ~1.94 m with hat, shoulders at 1.44 m */
    group.userData.parts = { body, legL, legR, armL, armR };
    return group;
  }

  /* ------------------------------------------------------------------ */
  /* Coin — marigold flower token, 0.44 m across, 0.05 m thick           */
  /* ------------------------------------------------------------------ */
  function coinGeometry() {
    const disc = cylinder(0.2, 0.2, 0.05, palette.marigold, 0, 0, 0, 12);
    disc.rotateX(Math.PI / 2);                    /* faces +-Z, spins around Y */
    const core = cylinder(0.09, 0.09, 0.06, palette.marigoldDeep, 0, 0, 0, 10);
    core.rotateX(Math.PI / 2);
    const petal = cylinder(0.24, 0.24, 0.02, palette.papelPink, 0, 0, 0, 8);
    petal.rotateX(Math.PI / 2);
    return mergeGeometries([disc, core, petal]);
  }

  function makeCoin() {
    const mesh = new THREE.Mesh(coinGeometry(), materials.lambert);
    mesh.name = 'coin';
    return mesh;
  }

  /* ------------------------------------------------------------------ */
  /* Block / barrier — unit geometry (1 x 1 x 1, base at y = 0):         */
  /* scene scales instances to (1.6 m wide, blockTop tall, 0.6 m deep)   */
  /* ------------------------------------------------------------------ */
  function blockGeometry() {
    return mergeGeometries([
      box(1, 0.9, 1, palette.wood, 0, 0.45, 0),
      box(1.06, 0.1, 1.06, palette.woodDark, 0, 0.95, 0),
      box(0.16, 0.92, 1.02, palette.marigoldDeep, 0, 0.46, 0),   /* marigold strap */
      box(1.02, 0.92, 0.16, palette.marigoldDeep, 0, 0.46, 0)
    ]);
  }

  function makeBarrier(height = 0.7) {
    const mesh = new THREE.Mesh(blockGeometry(), materials.lambert);
    mesh.scale.set(1.6, height, 0.6);
    mesh.name = 'barrier';
    return mesh;
  }

  /* ------------------------------------------------------------------ */
  /* Banner — papel picado slide bar: underside exactly 0.95 m           */
  /* posts 1.70 m tall, cloth 2.0 x 0.65 hanging from 1.60 m             */
  /* ------------------------------------------------------------------ */
  function bannerClothGeometry() {
    const g = new THREE.PlaneGeometry(2.0, 0.65);
    g.translate(0, 1.6 - 0.325, 0);              /* bottom edge at y = 0.95 */
    return g;
  }

  function bannerPostsGeometry() {
    return mergeGeometries([
      box(0.09, 1.7, 0.09, palette.woodDark, -0.96, 0.85, 0),
      box(0.09, 1.7, 0.09, palette.woodDark, 0.96, 0.85, 0),
      box(0.06, 0.06, 0.06, palette.marigold, -0.96, 1.72, 0),
      box(0.06, 0.06, 0.06, palette.marigold, 0.96, 1.72, 0)
    ]);
  }

  function makeBanner() {
    if (!materials.papel) {
      const tex = makeCanvasTexture(256, 64, drawPapel);
      materials.papel = new THREE.MeshLambertMaterial({
        map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: false
      });
    }
    const group = new THREE.Group();
    const cloth = new THREE.Mesh(bannerClothGeometry(), materials.papel);
    const posts = new THREE.Mesh(bannerPostsGeometry(), materials.lambert);
    group.add(cloth, posts);
    group.name = 'banner';
    return group;
  }

  /* ------------------------------------------------------------------ */
  /* Train — one 4.0 x 2.0 m metro car, roof at 2.85 m (unjumpable)      */
  /* ------------------------------------------------------------------ */
  function trainGeometry() {
    const parts = [
      box(2.0, 2.4, 4.0, palette.trainRed, 0, 1.5, 0),
      box(1.94, 0.18, 3.9, palette.trainCream, 0, 2.76, 0),
      box(2.02, 0.34, 3.6, palette.trainCream, 0, 0.55, 0),          /* skirt stripe */
      box(1.7, 0.6, 0.06, palette.glass, 0, 2.0, -1.97),             /* front window */
      box(1.5, 0.4, 0.06, palette.trainCream, 0, 1.1, -1.97),
      box(0.28, 0.16, 0.06, palette.flame, -0.6, 0.72, -1.97),       /* headlights */
      box(0.28, 0.16, 0.06, palette.flame, 0.6, 0.72, -1.97)
    ];
    for (const sx of [-1.01, 1.01]) {
      for (const z of [-1.3, -0.1, 1.1]) {
        parts.push(box(0.05, 0.7, 0.9, palette.glass, sx, 1.95, z)); /* side windows */
      }
    }
    for (const sx of [-0.7, 0.7]) {
      for (const z of [-1.4, 1.4]) {
        parts.push(box(0.4, 0.3, 0.6, 0x241a3f, sx, 0.16, z));       /* bogies */
      }
    }
    return mergeGeometries(parts);
  }

  function makeTrain() {
    const mesh = new THREE.Mesh(trainGeometry(), materials.lambert);
    mesh.name = 'train';
    return mesh;
  }

  /* ------------------------------------------------------------------ */
  /* Cart — small market cart (2.0 x 1.2 x 1.4 m)                        */
  /* ------------------------------------------------------------------ */
  function cartGeometry() {
    return mergeGeometries([
      box(1.4, 0.8, 2.0, palette.wood, 0, 0.75, 0),
      box(1.5, 0.1, 2.1, palette.woodDark, 0, 1.18, 0),
      box(0.9, 0.5, 1.4, palette.marigoldDeep, 0, 1.4, 0),           /* flower load */
      cylinder(0.24, 0.24, 0.1, palette.hat, -0.7, 0.24, 0.7, 10),
      cylinder(0.24, 0.24, 0.1, palette.hat, 0.7, 0.24, 0.7, 10),
      cylinder(0.24, 0.24, 0.1, palette.hat, -0.7, 0.24, -0.7, 10),
      cylinder(0.24, 0.24, 0.1, palette.hat, 0.7, 0.24, -0.7, 10)
    ]);
  }

  function makeCart() {
    const mesh = new THREE.Mesh(cartGeometry(), materials.lambert);
    mesh.name = 'cart';
    return mesh;
  }

  /* ------------------------------------------------------------------ */
  /* Scenery — cemetery / street dressing as InstancedMesh sets          */
  /* ------------------------------------------------------------------ */
  function tombGeometry() {
    return mergeGeometries([
      box(0.6, 0.8, 0.16, palette.tomb, 0, 0.4, 0),
      sphere(0.3, palette.tomb, 0, 0.8, 0, 10),
      box(0.1, 0.3, 0.04, palette.tombDark, 0, 0.5, 0.1),
      box(0.3, 0.08, 0.04, palette.tombDark, 0, 0.56, 0.1)
    ]);
  }

  function bushGeometry() {
    return mergeGeometries([
      sphere(0.34, palette.marigold, 0, 0.3, 0, 8),
      sphere(0.24, palette.marigoldDeep, 0.26, 0.24, 0.1, 8),
      sphere(0.2, palette.papelPink, -0.22, 0.3, -0.08, 8),
      sphere(0.16, palette.leaf, 0, 0.1, 0.2, 8)
    ]);
  }

  function candleGeometry() {
    return mergeGeometries([
      cylinder(0.05, 0.06, 0.3, palette.candleWax, 0, 0.15, 0, 8),
      cylinder(0.07, 0.07, 0.04, palette.papelPink, 0, 0.03, 0, 8),
      paint(new THREE.ConeGeometry(0.045, 0.12, 6).translate(0, 0.36, 0), palette.flame)
    ]);
  }

  function townGeometry() {
    const parts = [
      box(6, 9, 6, palette.townDark, 0, 4.5, 0),
      box(4, 6, 4, palette.townDark, 4, 3, 2),
      box(5, 12, 5, palette.townDark, -4, 6, -2)
    ];
    /* lit windows on the near face */
    for (let fy = 0; fy < 4; fy++) {
      for (let fx = 0; fx < 3; fx++) {
        if ((fx + fy) % 2 === 0) {
          parts.push(box(0.7, 0.9, 0.1, palette.townWindow, -2 + fx * 1.8, 2 + fy * 1.9, 3.02));
        }
      }
    }
    parts.push(box(0.8, 1.0, 0.1, palette.townWindow, 4, 3.4, 4.02));
    return mergeGeometries(parts);
  }

  function papelStringGeometry() {
    const g = new THREE.PlaneGeometry(7.4, 0.5);
    return g;
  }

  function makeScenery(seed = 1) {
    const group = new THREE.Group();
    group.name = 'scenery';
    let a = (seed >>> 0) || 1;
    const rnd = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const spread = (count, fn) => {
      for (let i = 0; i < count; i++) fn(i, rnd);
    };

    const dummy = new THREE.Object3D();
    const levelLen = 560;

    function instanced(geo, count, place) {
      const mesh = new THREE.InstancedMesh(geo, materials.lambert, count);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      spread(count, (i, r) => {
        place(dummy, i, r);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
      group.add(mesh);
      return mesh;
    }

    /* tombstones down both sides */
    instanced(tombGeometry(), 150, (o, i, r) => {
      const side = i % 2 === 0 ? -1 : 1;
      o.position.set(side * (5.5 + r() * 16), 0, (i / 150) * levelLen + r() * 6);
      o.rotation.set(0, (r() - 0.5) * 0.8, 0);
      o.scale.setScalar(0.8 + r() * 0.7);
    });
    /* marigold bushes */
    instanced(bushGeometry(), 140, (o, i, r) => {
      const side = i % 2 === 0 ? -1 : 1;
      o.position.set(side * (4.6 + r() * 20), 0, (i / 140) * levelLen + r() * 8);
      o.rotation.set(0, r() * Math.PI * 2, 0);
      o.scale.setScalar(0.7 + r() * 1.1);
    });
    /* candles along the kerb */
    instanced(candleGeometry(), 220, (o, i, r) => {
      const side = i % 2 === 0 ? -1 : 1;
      o.position.set(side * (3.9 + r() * 1.4), 0, (i / 220) * levelLen + r() * 3);
      o.rotation.set(0, r() * Math.PI, 0);
      o.scale.setScalar(0.8 + r() * 0.8);
    });
    /* parallax town silhouettes far away */
    instanced(townGeometry(), 46, (o, i, r) => {
      const side = i % 2 === 0 ? -1 : 1;
      o.position.set(side * (46 + r() * 60), 0, (i / 46) * levelLen * 1.1 + r() * 20);
      o.rotation.set(0, side > 0 ? -Math.PI / 2 + (r() - 0.5) * 0.5 : Math.PI / 2 + (r() - 0.5) * 0.5, 0);
      o.scale.setScalar(0.8 + r() * 1.6);
    });

    /* papel picado strings across the street */
    if (!materials.papel) {
      const tex = makeCanvasTexture(256, 64, drawPapel);
      materials.papel = new THREE.MeshLambertMaterial({
        map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide
      });
    }
    const strings = new THREE.InstancedMesh(papelStringGeometry(), materials.papel, 14);
    strings.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const sd = new THREE.Object3D();
    spread(14, (i, r) => {
      sd.position.set(0, 4.4 + r() * 1.4, 18 + i * 38 + r() * 8);
      sd.rotation.set(0, (r() - 0.5) * 0.2, 0);
      sd.scale.set(1, 1, 1);
      sd.updateMatrix();
      strings.setMatrixAt(i, sd.matrix);
    });
    strings.instanceMatrix.needsUpdate = true;
    strings.frustumCulled = false;
    group.add(strings);

    group.userData.papelTexture = materials.papel.map;
    return group;
  }

  /* ------------------------------------------------------------------ */
  /* Sky dome + moon                                                      */
  /* ------------------------------------------------------------------ */
  function makeSky() {
    const group = new THREE.Group();
    group.name = 'sky';
    if (!materials.sky) {
      const tex = makeCanvasTexture(1024, 512, drawSky);
      tex.wrapS = THREE.RepeatWrapping;
      materials.sky = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
    }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 14), materials.sky);
    dome.rotation.y = Math.PI * 0.25;
    group.add(dome);

    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(9, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff2d0, fog: false })
    );
    moon.position.set(-90, 85, 220);
    moon.lookAt(0, 0, 0);
    group.add(moon);
    return group;
  }

  /* ------------------------------------------------------------------ */
  /* Glowing rail through the block tops of one repeat                    */
  /* ------------------------------------------------------------------ */
  function makeRail(points) {
    const pts = points.map(p => new THREE.Vector3(p.x, p.y, p.z));
    if (pts.length < 2) return new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
    const geo = new THREE.TubeGeometry(curve, Math.max(16, pts.length * 6), 0.055, 6, false);
    const mesh = new THREE.Mesh(geo, materials.rail);
    mesh.name = 'rail';
    return mesh;
  }

  /* ------------------------------------------------------------------ */
  /* Trackside sign — equation, domain and a on a 3D board                */
  /* ------------------------------------------------------------------ */
  function signGeometry() {
    return mergeGeometries([
      box(2.7, 1.5, 0.1, palette.woodDark, 0, 2.0, 0),               /* board backing */
      box(0.12, 2.7, 0.12, palette.wood, -1.1, 1.35, 0.06),
      box(0.12, 2.7, 0.12, palette.wood, 1.1, 1.35, 0.06),
      box(0.5, 0.2, 0.4, palette.woodDark, -1.1, 0.1, 0.06),
      box(0.5, 0.2, 0.4, palette.woodDark, 1.1, 0.1, 0.06)
    ]);
  }

  function signFaceGeometry() {
    const g = new THREE.PlaneGeometry(2.5, 1.32);
    g.translate(0, 2.0, 0.06);
    return g;
  }

  function signTexture(meta) {
    return makeCanvasTexture(768, 400, drawSignBoard([
      { text: meta.equation, font: 'bold 58px Trebuchet MS, sans-serif', y: 96 },
      { text: `domain  ${meta.domain}`, font: '44px Trebuchet MS, sans-serif', y: 196 },
      { text: `a = ${meta.a}`, font: 'bold 64px Trebuchet MS, sans-serif', y: 300 },
      { text: `vertex (${meta.vertex[0]}, ${meta.vertex[1]})`, font: '36px Trebuchet MS, sans-serif', y: 356 }
    ]));
  }

  function makeSign(meta) {
    if (!materials.sign) {
      materials.sign = new THREE.MeshLambertMaterial({ map: signTexture(meta) });
    }
    const group = new THREE.Group();
    group.add(new THREE.Mesh(signGeometry(), materials.lambert));
    group.add(new THREE.Mesh(signFaceGeometry(), materials.sign));
    group.name = 'sign';
    return group;
  }

  /* ------------------------------------------------------------------ */
  /* Title card — big 3D board with the equation and the working          */
  /* ------------------------------------------------------------------ */
  function makeTitleCard(meta) {
    const group = new THREE.Group();
    const frame = mergeGeometries([
      box(6.6, 3.6, 0.18, palette.woodDark, 0, 2.9, 0),
      box(0.24, 4.6, 0.24, palette.wood, -2.9, 2.3, 0.1),
      box(0.24, 4.6, 0.24, palette.wood, 2.9, 2.3, 0.1),
      box(7.0, 0.3, 0.5, palette.marigoldDeep, 0, 0.15, 0.1),
      sphere(0.22, palette.marigold, -3.1, 4.7, 0, 8),
      sphere(0.22, palette.papelPink, 3.1, 4.7, 0, 8)
    ]);
    group.add(new THREE.Mesh(frame, materials.lambert));
    const faceMat = new THREE.MeshBasicMaterial({ map: makeCanvasTexture(1024, 576, drawTitleCard(meta)) });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 3.3), faceMat);
    face.position.set(0, 2.9, 0.1);
    group.add(face);
    group.name = 'title-card';
    return group;
  }

  /* ------------------------------------------------------------------ */
  /* Ofrenda gate — marigold arch at the finish                           */
  /* ------------------------------------------------------------------ */
  function ofrendaGeometry() {
    const parts = [
      box(0.7, 4.4, 0.7, palette.woodDark, -4.2, 2.2, 0),
      box(0.7, 4.4, 0.7, palette.woodDark, 4.2, 2.2, 0),
      box(9.4, 0.55, 0.6, palette.wood, 0, 4.5, 0),
      box(8.6, 0.3, 0.5, palette.papelPink, 0, 4.15, 0)
    ];
    /* marigold garland along the arch */
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const x = -4.2 + u * 8.4;
      const y = 4.75 + Math.sin(u * Math.PI) * 0.55;
      parts.push(sphere(0.3, i % 2 ? palette.marigold : palette.marigoldDeep, x, y, 0, 8));
      if (i % 2 === 0) parts.push(sphere(0.16, palette.papelPink, x, y - 0.42, 0, 6));
    }
    /* candles at the pillars */
    for (const sx of [-4.2, 4.2]) {
      parts.push(cylinder(0.12, 0.14, 0.5, palette.candleWax, sx, 0.25, 0.6, 8));
      parts.push(paint(new THREE.ConeGeometry(0.09, 0.22, 6).translate(sx, 0.6, 0.6), palette.flame));
    }
    return mergeGeometries(parts);
  }

  function makeOfrendaGate() {
    const mesh = new THREE.Mesh(ofrendaGeometry(), materials.lambert);
    mesh.name = 'ofrenda-gate';
    return mesh;
  }

  /* ------------------------------------------------------------------ */
  /* Track chunk — one 24 m slab of street (ground + lane lines + curbs) */
  /* ------------------------------------------------------------------ */
  function chunkGeometry() {
    const parts = [
      box(15, 0.3, 24, palette.street, 0, -0.15, 12),                 /* road slab */
      box(2.4, 0.34, 24, palette.streetDark, -4.9, -0.13, 12),        /* left shoulder */
      box(2.4, 0.34, 24, palette.streetDark, 4.9, -0.13, 12),         /* right shoulder */
      box(0.5, 0.4, 24, palette.curb, -3.75, -0.1, 12),
      box(0.5, 0.4, 24, palette.curb, 3.75, -0.1, 12),
      box(0.08, 0.02, 24, palette.laneLine, -1.2, 0.012, 12),
      box(0.08, 0.02, 24, palette.laneLine, 1.2, 0.012, 12),
      box(0.1, 0.02, 24, palette.marigoldDeep, -3.4, 0.014, 12),
      box(0.1, 0.02, 24, palette.marigoldDeep, 3.4, 0.014, 12)
    ];
    /* marigold dots along both kerbs */
    for (let i = 0; i < 8; i++) {
      const z = 1.5 + i * 3;
      parts.push(sphere(0.12, palette.marigold, -3.55, 0.08, z, 6));
      parts.push(sphere(0.12, palette.papelPink, 3.55, 0.08, z, 6));
    }
    return mergeGeometries(parts);
  }

  function makeChunk() {
    const mesh = new THREE.Mesh(chunkGeometry(), materials.lambert);
    mesh.name = 'chunk';
    return mesh;
  }

  /* ------------------------------------------------------------------ */
  /* Petals — one small drifting petal geometry (instanced by scene)      */
  /* ------------------------------------------------------------------ */
  function petalGeometry() {
    const g = new THREE.PlaneGeometry(0.14, 0.09);
    return paint(g, palette.marigold);
  }

  /* ------------------------------------------------------------------ */
  root.R3D = root.R3D || {};
  root.R3D.Art = Object.freeze({
    palette,
    materials,
    makeRunner,
    makeCoin,
    coinGeometry,
    makeBarrier,
    blockGeometry,
    makeBanner,
    bannerClothGeometry,
    bannerPostsGeometry,
    makeTrain,
    trainGeometry,
    makeCart,
    makeScenery,
    makeSky,
    makeRail,
    makeSign,
    signGeometry,
    signFaceGeometry,
    signTexture,
    makeTitleCard,
    makeOfrendaGate,
    makeChunk,
    petalGeometry,
    makeCanvasTexture,
    mergeGeometries,
    paint
  });
}(window));
