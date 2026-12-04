/**
 * The 3D half of "The Night the Bridge Forgot".
 *
 * A marigold viaduct in a night valley. Every span is drawn from the player's
 * own numbers, so the bridge changes under your hands; the procession walks the
 * deck you actually built, and falls where it breaks.
 *
 * Returns null when WebGL is unavailable, which is the signal for the page to
 * use the 2D fallback instead.
 */
import * as THREE from 'three';
import {attachContextRecovery} from '../webgl-recovery.mjs';
import {SPAN_TARGETS,PIERS,TOTAL_SPAN,buildSpan,checkSpan,fitDistance} from './path.mjs';

export interface BridgeScene {
  kind: '3d';
  update(bridge: any, active: number): void;
  focus(index: number): void;
  resetCamera(): void;
  walk(path: number[][], ok: boolean, onDone?: (ok: boolean) => void): void;
  clearWalk(): void;
  setReducedMotion(value: boolean): void;
  setPlanOverlay(value: boolean): void;
  dispose(): void;
}

const SPAN_SAMPLES = 14;
const DECK_Z = 1.1;
const FLOOR_Y = -14;
const WALK_Z = [-0.36, -0.12, 0.12, 0.36, -0.24, 0, 0.24];

const wx = (x: number) => x - TOTAL_SPAN / 2;

function disposeTree(root: THREE.Object3D) {
  root.traverse((child: any) => {
    if (child.geometry) child.geometry.dispose?.();
    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      // Shared materials are tagged and left alone.
      materials.forEach((m: any) => { if (!m.userData?.shared) m.dispose?.(); });
    }
  });
}

function makeFigure(index: number) {
  const group = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({color: [0xd9542f, 0xe0873a, 0xc84d6a, 0xf0b64b][index % 4], roughness: 0.85});
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.86, 8), cloth);
  body.position.y = 0.43;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({color: 0xe9c9a8, roughness: 0.9}));
  head.position.y = 1.0;
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshStandardMaterial({color: 0xffd783, emissive: 0xffa83a, emissiveIntensity: 2.2}));
  lantern.position.set(0.2, 0.62, 0.14);
  group.add(body, head, lantern);
  group.userData.body = body;
  group.userData.lantern = lantern;
  group.scale.setScalar(0.86);
  return group;
}

export function createBridgeScene(canvas: HTMLCanvasElement): BridgeScene | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  } catch {
    return null;
  }
  if (!renderer.getContext()) return null;

  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#150f1f');
  scene.fog = new THREE.FogExp2('#150f1f', 0.017);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const camTarget = new THREE.Vector3(0, 2.2, 0);
  const camHome = new THREE.Vector3(-13.5, 11.5, 21);
  camera.position.copy(camHome);
  camera.lookAt(camTarget);

  let reducedMotion = false;
  let planOverlay = true;
  let disposed = false;

  // ---------------------------------------------------------------- palette
  const M = {
    plank: new THREE.MeshStandardMaterial({color: 0x9d6a3c, roughness: 0.82, metalness: 0.05}),
    plankActive: new THREE.MeshStandardMaterial({color: 0xc08a4c, roughness: 0.7, emissive: 0x5a2f0c, emissiveIntensity: 0.55}),
    ghost: new THREE.MeshStandardMaterial({color: 0x7d6a58, transparent: true, opacity: 0.32, roughness: 1}),
    warn: new THREE.MeshStandardMaterial({color: 0xb4453f, roughness: 0.8, emissive: 0x3d0808, emissiveIntensity: 0.6}),
    rope: new THREE.MeshStandardMaterial({color: 0x6b4a33, roughness: 1}),
    stone: new THREE.MeshStandardMaterial({color: 0x4b4356, roughness: 0.95}),
    stoneLit: new THREE.MeshStandardMaterial({color: 0x5d5269, roughness: 0.9}),
    rail: new THREE.MeshStandardMaterial({color: 0x3a3040, roughness: 0.6, metalness: 0.4}),
    gold: new THREE.MeshStandardMaterial({color: 0xf7c04a, emissive: 0xff9e2c, emissiveIntensity: 2.4}),
    plan: new THREE.MeshStandardMaterial({color: 0xf9d78a, transparent: true, opacity: 0.38, emissive: 0xffc14d, emissiveIntensity: 0.7, depthWrite: false}),
    petal: new THREE.PointsMaterial({color: 0xf6b93f, size: 0.16, transparent: true, opacity: 0.9, depthWrite: false}),
  };
  Object.values(M).forEach((material: any) => { material.userData.shared = true; });

  // ------------------------------------------------------------------ world
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({color: 0x1b1526, roughness: 1}));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = FLOOR_Y;
  scene.add(ground);

  const plateauMaterial = new THREE.MeshStandardMaterial({color: 0x33293f, roughness: 0.98});
  const nearCliff = new THREE.Mesh(new THREE.BoxGeometry(15, 18, 18), plateauMaterial);
  nearCliff.position.set(wx(0) - 7.5, -9, 0); // top at y = 0, where the path starts
  const farCliff = new THREE.Mesh(new THREE.BoxGeometry(15, 20, 18), plateauMaterial);
  farCliff.position.set(wx(TOTAL_SPAN) + 7.5, -8, 0); // top at y = 2, the far pier
  scene.add(nearCliff, farCliff);

  const mist = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 46),
    new THREE.MeshBasicMaterial({color: 0x3b3152, transparent: true, opacity: 0.28, depthWrite: false}),
  );
  mist.rotation.x = -Math.PI / 2;
  mist.position.y = FLOOR_Y + 5;
  scene.add(mist);

  // sky
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.MeshBasicMaterial({color: 0xf6e6c8, fog: false}));
  moon.position.set(-26, 24, -34);
  scene.add(moon);
  const starPositions = new Float32Array(720 * 3);
  for (let i = 0; i < 720; i++) {
    const radius = 46 + Math.random() * 26;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    starPositions[i * 3] = Math.cos(theta) * radius * Math.cos(phi);
    starPositions[i * 3 + 1] = Math.sin(phi) * radius + 4;
    starPositions[i * 3 + 2] = Math.sin(theta) * radius * Math.cos(phi) - 10;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({color: 0xd9d2f2, size: 0.22, transparent: true, opacity: 0.85, depthWrite: false, fog: false}));
  scene.add(stars);

  // petals
  const petalCount = 240;
  const petalPositions = new Float32Array(petalCount * 3);
  const petalSeeds: number[] = [];
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = (Math.random() - 0.5) * 44;
    petalPositions[i * 3 + 1] = Math.random() * 13;
    petalPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    petalSeeds.push(Math.random() * Math.PI * 2);
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  const petals = new THREE.Points(petalGeo, M.petal);
  scene.add(petals);

  // lights
  scene.add(new THREE.HemisphereLight(0x6d6ca8, 0x2a1c2c, 1.15));
  const key = new THREE.DirectionalLight(0xffd9a8, 1.25);
  key.position.set(-18, 26, 14);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7f7bd6, 0.7);
  rim.position.set(20, 12, -18);
  scene.add(rim);
  const warm = new THREE.PointLight(0xffa94d, 26, 34, 2);
  warm.position.set(0, 6, 4);
  scene.add(warm);

  // ------------------------------------------------------------- the bridge
  const bridgeGroup = new THREE.Group();
  scene.add(bridgeGroup);
  const spanGroups: THREE.Group[] = [];
  const spanSignatures: string[] = [];
  const pylonGroup = new THREE.Group();
  scene.add(pylonGroup);
  const planGroup = new THREE.Group();
  scene.add(planGroup);

  const lanterns: THREE.Mesh[] = [];
  const pylonBodies: THREE.Mesh[] = [];
  let pylonSignature = '';

  function buildPylons() {
    pylonGroup.clear();
    lanterns.length = 0;
    pylonBodies.length = 0;
    PIERS.forEach((pier) => {
      const height = pier.y - FLOOR_Y + 1.2;
      const body = new THREE.Mesh(boxGeo, M.stone);
      body.scale.set(0.85, height, 2.1);
      body.position.set(wx(pier.x), FLOOR_Y + height / 2, 0);
      pylonGroup.add(body);
      pylonBodies.push(body);
      const cap = new THREE.Mesh(boxGeo, M.stoneLit);
      cap.scale.set(1.15, 0.22, 2.4);
      cap.position.set(wx(pier.x), pier.y + 0.11, 0);
      pylonGroup.add(cap);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), M.gold.clone());
      lantern.material.userData = {};
      lantern.position.set(wx(pier.x), pier.y + 0.72, 1.05);
      pylonGroup.add(lantern);
      lanterns.push(lantern);
    });
  }
  buildPylons();

  function deckFor(span: any, active: boolean) {
    const curve = buildSpan(span);
    const group = new THREE.Group();
    const material = !span.sealed ? M.ghost : (span.sealedOk ? M.plank : M.warn);
    const plankMaterial = active && span.sealed ? M.plankActive : material;

    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= SPAN_SAMPLES; i++) {
      const x = curve.lo + (curve.hi - curve.lo) * (i / SPAN_SAMPLES);
      points.push(new THREE.Vector3(wx(x), curve.at(x), 0));
    }

    if (!span.sealed) {
      // A slack rope, sagging under the gap, plus the shape the plan wants.
      const sag = 1.1 + span.width * 0.1;
      const rope = new THREE.CatmullRomCurve3([
        new THREE.Vector3(wx(curve.lo), curve.at(curve.lo), 0),
        new THREE.Vector3(wx((curve.lo + curve.hi) / 2), (curve.at(curve.lo) + curve.at(curve.hi)) / 2 - sag, 0),
        new THREE.Vector3(wx(curve.hi), curve.at(curve.hi), 0),
      ]);
      const ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(rope, 24, 0.05, 5, false), M.rope);
      group.add(ropeMesh);
      const outline = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, 0.045, 5, false), M.plan);
      group.add(outline);
      return group;
    }

    for (let i = 0; i < SPAN_SAMPLES; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const length = a.distanceTo(b) * 1.04;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const plank = new THREE.Mesh(boxGeo, plankMaterial);
      plank.scale.set(length, 0.14, DECK_Z);
      plank.position.copy(mid);
      plank.rotation.z = angle;
      group.add(plank);
    }

    for (const side of [-1, 1]) {
      const railPoints = points.map((p) => new THREE.Vector3(p.x, p.y + 0.62, side * DECK_Z * 0.52));
      const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPoints), 36, 0.035, 5, false), M.rail);
      group.add(rail);
      for (let i = 0; i <= SPAN_SAMPLES; i += 3) {
        const post = new THREE.Mesh(boxGeo, M.rail);
        post.scale.set(0.06, 0.62, 0.06);
        post.position.set(points[i].x, points[i].y + 0.31, side * DECK_Z * 0.52);
        group.add(post);
      }
    }
    return group;
  }

  function planLineFor(index: number) {
    planGroup.traverse((child: any) => {
      if (child.geometry) child.geometry.dispose?.();
    });
    planGroup.clear();
    if (!planOverlay) return;
    const target = SPAN_TARGETS[index];
    if (!target) return;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = target.lo + (target.hi - target.lo) * (i / 40);
      points.push(new THREE.Vector3(wx(x), target.at(x) + 0.42, 0));
    }
    const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, 0.022, 4, false), M.plan);
    planGroup.add(line);
    for (const x of [target.lo, target.hi]) {
      const marker = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 18), M.plan);
      marker.position.set(wx(x), target.at(x) + 0.42, 0);
      marker.rotation.x = Math.PI / 2;
      planGroup.add(marker);
    }
  }

  // ------------------------------------------------------------ procession
  const procession = new THREE.Group();
  scene.add(procession);
  const figures: THREE.Group[] = [];
  for (let i = 0; i < WALK_Z.length; i++) {
    const figure = makeFigure(i);
    figure.visible = false;
    procession.add(figure);
    figures.push(figure);
  }
  const lanternLight = new THREE.PointLight(0xffb45a, 0, 12, 2);
  scene.add(lanternLight);

  type WalkState = {
    path: number[][]; ok: boolean; t: number; duration: number;
    falling: boolean; fall: number; done: boolean; onDone?: (ok: boolean) => void;
  };
  let walk: WalkState | null = null;

  // ------------------------------------------------------------------ loop
  let rafId = 0;
  let contextLost = false;
  let lastTime = performance.now();
  let elapsed = 0;

  function positionFigures(progress: number) {
    const index = Math.min(walk!.path.length - 1, Math.max(0, Math.round(progress * (walk!.path.length - 1))));
    const point = walk!.path[index];
    return {index, point};
  }

  function tick() {
    if (disposed || contextLost) return;
    rafId = requestAnimationFrame(tick);
    const now = performance.now();
    const dt = Math.min(0.06, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    if (!reducedMotion) {
      const positions = petalGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < petalCount; i++) {
        let y = positions.getY(i) - dt * (0.45 + (i % 5) * 0.09);
        if (y < -2) y = 13;
        positions.setY(i, y);
        positions.setX(i, positions.getX(i) + Math.sin(elapsed * 0.5 + petalSeeds[i]) * dt * 0.4);
      }
      positions.needsUpdate = true;
      stars.rotation.y = elapsed * 0.008;
    }

    if (walk && !walk.done) {
      if (!walk.falling) {
        walk.t = Math.min(1, walk.t + dt / walk.duration);
        const progress = walk.t;
        const {point, index} = positionFigures(progress);
        figures.forEach((figure, i) => {
          const previous = Math.max(0, Math.min(walk!.path.length - 1, index - Math.ceil(i / 2)));
          const seat = walk!.path[previous];
          figure.visible = true;
          figure.position.set(wx(seat[0]), seat[1] + 0.06 + Math.abs(Math.sin(elapsed * 5 + i)) * 0.045, WALK_Z[i]);
          figure.rotation.z = 0;
        });
        lanternLight.position.set(wx(point[0]), point[1] + 1, 0.8);
        lanternLight.intensity = 12;
        if (progress >= 1) {
          walk.done = true;
          if (!walk.ok) {
            walk.falling = true;
            walk.fall = 0;
          } else {
            figures.forEach((figure, i) => {
              figure.position.y += 0.1 + (i % 2) * 0.05;
            });
            walk.onDone?.(true);
          }
        }
      } else {
        walk.fall += dt;
        figures.forEach((figure, i) => {
          figure.position.y -= dt * (3.4 + i * 0.35) * Math.min(2.2, walk!.fall * 2 + 0.8);
          figure.position.x += dt * (Math.sin(i * 1.7) * 0.9);
          figure.rotation.z += dt * (1.4 + i * 0.12);
        });
        lanternLight.intensity = Math.max(0, 12 - walk.fall * 12);
        if (walk.fall > 1.5) {
          walk.done = true;
          figures.forEach((figure) => { figure.visible = false; });
          lanternLight.intensity = 0;
          walk.onDone?.(false);
        }
      }
    }

    // camera easing
    const smoothing = reducedMotion ? 1 : 1 - Math.pow(0.0018, dt);
    camera.position.lerp(camGoal, smoothing);
    camTarget.lerp(lookGoal, smoothing);
    camera.lookAt(camTarget);

    renderer.render(scene, camera);
  }

  const camGoal = camHome.clone();
  const lookGoal = camTarget.clone();
  const homeLook = camTarget.clone();
  const homeDirection = camHome.clone().sub(homeLook).normalize();
  const spanDirection = new THREE.Vector3(-4.4,3.6,8.6).normalize();
  let focusedSpan: number | undefined;

  function fitCamera() {
    const span = focusedSpan === undefined ? undefined : SPAN_TARGETS[focusedSpan] ?? SPAN_TARGETS[0];
    if (span) {
      const midX=(span.lo+span.hi)/2;
      const midY=(span.at(span.lo)+span.at(span.hi))/2;
      lookGoal.set(wx(midX),midY+.6,0);
    } else {
      lookGoal.copy(homeLook);
    }
    const distance=fitDistance({fov:camera.fov,aspect:camera.aspect,
      halfWidth:span?span.width/2+1:TOTAL_SPAN/2+1.4,
      halfHeight:span?2.6:5,margin:span?1.06:1.14});
    camGoal.copy(lookGoal).addScaledVector(span?spanDirection:homeDirection,distance);
  }

  function focus(index: number) {
    focusedSpan=index;
    fitCamera();
  }

  function resetCamera() {
    focusedSpan=undefined;
    fitCamera();
  }

  function resize() {
    const parent = canvas.parentElement;
    const width = Math.max(320, parent?.clientWidth || canvas.clientWidth || 960);
    const height = Math.max(240, parent?.clientHeight || canvas.clientHeight || 540);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    fitCamera();
  }

  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  observer?.observe(canvas.parentElement || canvas);
  window.addEventListener('resize', resize);
  resize();
  camera.position.copy(camGoal);
  camera.lookAt(lookGoal);

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!rafId && !disposed && !contextLost) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  rafId = requestAnimationFrame(tick);
  // Context loss stops the loop; a restored context restarts it with a clean time step.
  const detachRecovery = attachContextRecovery(renderer.domElement, {
    onLost() { contextLost = true; cancelAnimationFrame(rafId); rafId = 0; },
    onRestored() {
      if (disposed) return;
      contextLost = false;
      if (!document.hidden && !rafId) { lastTime = performance.now(); rafId = requestAnimationFrame(tick); }
    },
  });

  function update(bridge: any, active: number) {
    if (disposed) return;
    const report = buildSpansReport(bridge);
    bridge.spans.forEach((span: any, index: number) => {
      const check = report[index];
      const signature = [span.shape, span.width, span.slope, span.curve, span.apexOffset, span.sealed, check.ok, active === index].join('|');
      if (spanSignatures[index] === signature) return;
      spanSignatures[index] = signature;
      const previous = spanGroups[index];
      if (previous) {
        bridgeGroup.remove(previous);
        disposeTree(previous);
      }
      const group = deckFor({...span, sealedOk: check.ok}, active === index);
      spanGroups[index] = group;
      bridgeGroup.add(group);
    });

    const lit = bridge.spans.map((span: any, index: number) => span.sealed && report[index].ok);
    const pylonKey = lit.map((value: boolean) => (value ? 1 : 0)).join('') + `|${active}`;
    if (pylonKey !== pylonSignature) {
      pylonSignature = pylonKey;
      lanterns.forEach((lantern, index) => {
        const near = Math.max(lit[index - 1] ? 1 : 0, lit[index] ? 1 : 0);
        const material = lantern.material as THREE.MeshStandardMaterial;
        material.emissiveIntensity = near ? 2.6 : 0.5;
        material.emissive.setHex(near ? 0xffb43c : 0x7a5a2a);
        material.color.setHex(near ? 0xffd47a : 0x8a7a66);
      });
      pylonBodies.forEach((body, index) => {
        body.material = (lit[index - 1] || lit[index]) ? M.stoneLit : M.stone;
      });
    }
    planLineFor(active);
  }

  function buildSpansReport(bridge: any) {
    return bridge.spans.map((span: any) => ({ok: checkSpan(span).ok}));
  }

  function walkPath(path: number[][], ok: boolean, onDone?: (ok: boolean) => void) {
    if (!path.length) return;
    figures.forEach((figure) => { figure.visible = true; figure.rotation.z = 0; });
    const duration = Math.min(9, Math.max(2.4, path.length * 0.055));
    walk = {path, ok, t: 0, duration, falling: false, fall: 0, done: false, onDone};
    const start = path[0];
    figures.forEach((figure, i) => {
      figure.position.set(wx(start[0]), start[1] + 0.06, WALK_Z[i]);
    });
    lanternLight.position.set(wx(start[0]), start[1] + 1, 0.8);
    lanternLight.intensity = 12;
  }

  function clearWalk() {
    walk = null;
    figures.forEach((figure) => { figure.visible = false; });
    lanternLight.intensity = 0;
  }

  // Follow the walkers while they cross.
  const followTick = setInterval(() => {
    if (!walk || walk.done || walk.falling) return;
    const {point} = positionFigures(walk.t);
    lookGoal.set(wx(point[0]), point[1] + 1, 0);
    camGoal.set(wx(point[0]) - 6.2, point[1] + 5.4, 11.2);
  }, 120);

  return {
    kind: '3d',
    update,
    focus,
    resetCamera,
    walk: walkPath,
    clearWalk,
    setReducedMotion(value: boolean) { reducedMotion = value; },
    setPlanOverlay(value: boolean) { planOverlay = value; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearInterval(followTick);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      detachRecovery();
      spanGroups.forEach((group) => group && disposeTree(group));
      pylonGroup.clear();
      scene.traverse((object: any) => { if (object.isMesh || object.isPoints) object.geometry?.dispose?.(); });
      Object.values(M).forEach((material: any) => material.dispose?.());
      renderer.dispose();
    },
  };
}

export {SPAN_TARGETS, PIERS};
