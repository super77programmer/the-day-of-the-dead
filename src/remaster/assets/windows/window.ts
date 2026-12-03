/**
 * LANE 12 — WINDOW FACTORY (frozen contract).
 *
 * Every window in the world is a construction, not a flat emissive rectangle:
 *   - architectural frame: stone jambs, sill and lintel with real depth (ONE merged mesh)
 *   - timber mullion cross (ONE merged mesh)
 *   - warm, slightly translucent flickering glazing (a thin box, so the light lane's
 *     lit-glass scan still detects it)
 *   - an outside view behind the glass: the shared procedural sky gradient
 *   - hanging cloth curtains on both sides with a rod (ONE merged cloth mesh + rod)
 *   - a light shaft proxy: an additive god-ray that pours the outside warmth into the
 *     room. Shafts of every window are merged into ONE shader mesh by the shaft field.
 *
 * Orientation: the window faces outward along local +z after `angle` rotation; the
 * room is on the -z side, so light shafts project toward -z.
 *
 * Quality tiers:
 *   high: 3 curtain folds per side, full shaft.
 *   low:  2 curtain folds per side, same meshes (so the draw count stays flat).
 *
 * Resource cost per window (headless audit enforces this):
 *   <= 8 meshes (draw calls), <= 1200 triangles, 0 image-texture bytes
 *   (the sky gradient is one shared canvas texture for the whole world).
 *
 * Disposal: `WindowHandle.dispose()` releases every geometry and material the
 * window owns. Shared textures (the sky gradient) are retained on purpose.
 */
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from '../../../world/materials';
import {softDot} from '../../../world/glow';
import {skyGradientTexture} from '../sky/sky';

export type WindowTier = 'high' | 'low';

export interface WindowSpec {
  /** Centre position in the parent's local space. */
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  /** Yaw of the window's outward face, radians. 0 = outward normal is +z. */
  angle: number;
  /** True when the window is lit from the room side (glowing at night). */
  lit: boolean;
  seed: number;
}

export interface WindowHandle {
  group: T.Group;
  glass: T.Mesh;
  outsideView: T.Mesh;
  curtains: T.Group;
  shaft: T.Mesh;
  /** Drive the flicker and the shaft; `glow` is the 0..1 night/light-up mix. */
  update(time: number, motion: boolean, glow: number): void;
  dispose(): void;
}

export interface WindowOptions {
  frame?: T.Material;
  glass?: T.MeshStandardMaterial;
  tier?: WindowTier;
}

const NO_RAYCAST = () => {}; // decorative: never a physical support or collider

/** Merge boxes [x,y,z,w,h,d] that share one material into a single mesh. */
function mergedBoxes(parent: T.Object3D, mat: T.Material, boxes: number[][], name: string): T.Mesh {
  const geos = boxes.map(([x, y, z, w, h, d]) => {
    const g = new T.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    return g;
  });
  const merged = mergeGeometries(geos, false) as T.BufferGeometry;
  for (const g of geos) g.dispose();
  const m = new T.Mesh(merged, mat);
  m.name = name;
  parent.add(m);
  return m;
}

// One outside-view material and one shaft material for the whole world. Sharing them keeps
// the material count flat no matter how many windows the town has.
let outsideViewMaterial: T.MeshBasicMaterial | undefined;
let shaftMaterial: T.ShaderMaterial | undefined;
function sharedOutsideViewMaterial(): T.MeshBasicMaterial {
  outsideViewMaterial ??= new T.MeshBasicMaterial({map: skyGradientTexture(), side: T.DoubleSide, toneMapped: false, fog: false, transparent: true, opacity: .92});
  return outsideViewMaterial;
}

/** Materials that must never cast shadows (the glow plane). Register them with the scene's no-shadow list. */
export function windowNoShadowMaterials(): T.Material[] {
  return [sharedOutsideViewMaterial()];
}

/** Shared outside view: the procedural sky gradient, seen through the glass. */
function buildOutsideView(parent: T.Object3D, width: number, height: number, z: number): T.Mesh {
  const mat = sharedOutsideViewMaterial();
  const m = new T.Mesh(new T.PlaneGeometry(width - .04, height - .04), mat);
  m.position.set(0, 0, z);
  m.name = 'Window outside view';
  m.userData.windowOutsideView = true;
  m.raycast = NO_RAYCAST;
  parent.add(m);
  return m;
}

/** Hanging cloth curtains on both sides, on a rod. One merged cloth mesh plus the rod. */
function buildCurtains(parent: T.Object3D, p: Palette, width: number, height: number, top: number, z: number, tier: WindowTier): T.Group {
  const group = new T.Group();
  group.name = 'Window curtains';
  group.raycast = NO_RAYCAST;
  parent.add(group);
  const rodY = top + .10;
  const rod = new T.Mesh(new T.BoxGeometry(width + .16, .04, .05), p.wood);
  rod.position.set(0, rodY, z);
  rod.raycast = NO_RAYCAST;
  rod.name = 'Window curtain rod';
  group.add(rod);

  const foldW = .16, folds = tier === 'high' ? Math.max(2, Math.round(width * 2.4)) : 2;
  const half = width / 2;
  const panelW = Math.max(.34, width * .20);
  const boxes: number[][] = [];
  for (const side of [-1, 1]) {
    const px = side * (half + panelW / 2 + .02);
    for (let i = 0; i < folds; i++) {
      const fx = px + (i - folds / 2) * foldW * .5;
      boxes.push([fx, rodY - height * .42, z, Math.max(.05, foldW * .7), height * .84, .04]);
    }
  }
  const cloth = mergedBoxes(group, p.cloth, boxes, 'Window curtain panels');
  cloth.raycast = NO_RAYCAST;
  return group;
}

/**
 * Light shaft for one window, projected into the room (local -z). Marked with
 * userData.windowShaft so the shaft field can collect it.
 */
function buildShaft(parent: T.Object3D, width: number, height: number, seed: number): T.Mesh {
  const shaftDepth = Math.max(2.2, height * 1.8), shaftTopY = height / 2, shaftBotY = -height / 2 - .1;
  const wTop = width * .9, wBot = width * 1.7;
  const geo = new T.BufferGeometry();
  const positions = new Float32Array([
    -wTop / 2, shaftTopY, 0, wTop / 2, shaftTopY, 0, wBot / 2, shaftBotY, -shaftDepth, -wBot / 2, shaftBotY, -shaftDepth,
    0, shaftTopY, -wTop / 2, 0, shaftTopY, wTop / 2, 0, shaftBotY, -shaftDepth - wBot / 2, 0, shaftBotY, -shaftDepth + wBot / 2,
  ]);
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('along', new T.Float32BufferAttribute(new Float32Array([0, 0, 1, 1, 0, 0, 1, 1]), 1));
  geo.setAttribute('across', new T.Float32BufferAttribute(new Float32Array([-1, 1, 1, -1, -1, 1, 1, -1]), 1));
  geo.setAttribute('seed', new T.Float32BufferAttribute(new Float32Array([seed, seed, seed, seed, seed + 1, seed + 1, seed + 1, seed + 1]), 1));
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  geo.computeBoundingSphere();
  if (!shaftMaterial) shaftMaterial = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    uniforms: {time: {value: 0}, strength: {value: .32}},
    vertexShader: 'attribute float along;attribute float across;attribute float seed;varying float vAlong;varying float vAcross;varying float vSeed;void main(){vAlong=along;vAcross=across;vSeed=seed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform float time;uniform float strength;varying float vAlong;varying float vAcross;varying float vSeed;void main(){float body=mix(1.0,.22,vAlong);float edge=1.0-vAcross*vAcross;edge*=edge;float flick=.8+.14*sin(time*2.9+vSeed*9.0)+.06*sin(time*7.1+vSeed*5.0);float a=body*edge*flick*strength;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.72,.38)*a,a);}',
  });
  const shaft = new T.Mesh(geo, shaftMaterial);
  shaft.name = 'Window light shaft';
  shaft.userData.windowShaft = true;
  shaft.userData.shaftSeed = seed;
  shaft.raycast = NO_RAYCAST;
  parent.add(shaft);
  return shaft;
}

/** Build one complete standalone window into `parent` (7 meshes at high and low tier). */
export function buildWindow(parent: T.Object3D, spec: WindowSpec, p: Palette, opts: WindowOptions = {}): WindowHandle {
  const {x, y, z, width, height, angle, lit, seed} = spec;
  const tier: WindowTier = opts.tier ?? 'high';
  const group = new T.Group();
  group.position.set(x, y, z);
  group.rotation.y = angle;
  group.name = 'Window';
  parent.add(group);
  const frame = opts.frame ?? p.wall, glass = (opts.glass ?? p.window) as T.MeshStandardMaterial;
  const half = width / 2, top = height / 2, bot = -top;
  const jambW = .10, sillD = .34;

  // Frame: stone jambs, sill and lintel with real depth (one merged mesh).
  mergedBoxes(group, frame, [
    [-half - jambW / 2, 0, sillD * .5, jambW, height + .10, .22],
    [half + jambW / 2, 0, sillD * .5, jambW, height + .10, .22],
    [0, bot - .06, sillD * .62, width + jambW * 2, .14, .40],
    [0, top + .05, sillD * .4, width + jambW * 2, .12, .30],
  ], 'Window stone frame');
  // Timber mullions (one merged mesh).
  const mullions = [[0, 0, sillD * .46, .045, height - .06, .07], [0, 0, sillD * .46, width - .06, .04, .07]];
  if (height > 1.6) mullions.push([0, 0, sillD * .46, .04, height - .06, .07]);
  mergedBoxes(group, p.woodLight, mullions, 'Window timber mullions');

  // Glass: a warm, slightly translucent, flickering pane.
  const glassMat = glass.clone();
  glassMat.transparent = true;glassMat.opacity = .66;glassMat.side = T.DoubleSide;
  glassMat.roughness = .32;glassMat.metalness = 0;
  glassMat.emissiveIntensity = lit ? .9 : .35;
  const glassMesh = new T.Mesh(new T.BoxGeometry(width - .10, height - .10, .03), glassMat);
  glassMesh.position.set(0, 0, sillD * .44);
  glassMesh.name = 'Window glass pane';glassMesh.userData.windowGlass = true;
  group.add(glassMesh);

  const outsideView = buildOutsideView(group, width, height, sillD * .50);
  const curtains = buildCurtains(group, p, width, height, top, sillD * .46, tier);
  const shaft = buildShaft(group, width, height, seed);

  const flickPhase = seed * 1.7;
  return {
    group, glass: glassMesh, outsideView, curtains, shaft,
    update(time, motion, glow) {
      const f = motion ? time : 0;
      const flick = lit ? (.82 + .12 * Math.sin(f * 7.3 + flickPhase) + .06 * Math.sin(f * 13.7 + flickPhase * 1.7)) : 1;
      glassMat.emissiveIntensity = (lit ? .9 : .35) * flick * (.55 + .45 * glow);
      (outsideView.material as T.MeshBasicMaterial).opacity = .8 + .2 * glow;
      (shaft.material as T.ShaderMaterial).uniforms.time.value = f;
      (shaft.material as T.ShaderMaterial).uniforms.strength.value = .32 * (.5 + .5 * glow) * (lit ? 1 : .6);
    },
    dispose() {
      group.removeFromParent();
      glassMesh.geometry.dispose();glassMat.dispose();
      outsideView.geometry.dispose();
      group.traverse(o => { if (o instanceof T.Mesh) (o.geometry as T.BufferGeometry).dispose(); });
      shaft.geometry.dispose();
    },
  };
}

/**
 * Dress an existing window opening (the town frontage already cut the opening and
 * built the stone frame, glass and mullions) with the outside view, curtains and
 * light shaft. `o` is in the facade's local space; the facade carries the outward
 * rotation, so the window faces outward (+z) and the shaft pours in (-z).
 */
export function dressWindowOpening(parent: T.Object3D, o: {x: number; bottom: number; top: number; width: number}, p: Palette, seed: number, tier: WindowTier = 'high'): {outsideView: T.Mesh; curtains: T.Group; shaft: T.Mesh} {
  const h = o.top - o.bottom, width = o.width;
  const z = .12; // just outside the glass plane, inside the opening
  const cy = (o.top + o.bottom) / 2;
  // Window-local geometry is centred on the opening; the facade is the parent, so offset x and y here.
  const outsideView = buildOutsideView(parent, width, h, z);
  outsideView.position.set(o.x, cy, z);
  const curtains = buildCurtains(parent, p, width, h, o.top, z, tier);
  curtains.position.x = o.x;
  const shaft = buildShaft(parent, width, h, seed);
  shaft.position.set(o.x, cy, 0);
  return {outsideView, curtains, shaft};
}

/* ------------------------------------------------------------------ shaft field */

export interface ShaftEntry {top: T.Vector3; bottom: T.Vector3; wTop: number; wBottom: number; seed: number; lit: boolean}
export interface WindowShaftField {
  group: T.Group;
  add(entry: ShaftEntry): void;
  /** Build the merged mesh from the collected entries (once). */
  build(): void;
  update(time: number, motion: boolean, glow: number): void;
  readonly count: number;
  dispose(): void;
}

/**
 * WINDOW SHAFT FIELD — the light shafts of every window in one shader mesh, the same
 * pattern as the hero god-rays. A street of windows costs a single draw.
 */
export function createWindowShaftField(): WindowShaftField {
  const group = new T.Group();
  group.name = 'Window light shaft field';
  const entries: ShaftEntry[] = [];
  let mesh: T.Mesh | undefined, mat: T.ShaderMaterial | undefined, geo: T.BufferGeometry | undefined;
  let built = false;

  function build() {
    if (built) return;
    built = true;
    if (!entries.length) return;
    const pos: number[] = [], along: number[] = [], across: number[] = [], seed: number[] = [], litArr: number[] = [];
    const axis = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3();
    for (const e of entries) {
      axis.copy(e.bottom).sub(e.top).normalize();
      p1.set(0, 1, 0).cross(axis);if (p1.lengthSq() < .01) p1.set(1, 0, 0);p1.normalize();
      p2.copy(axis).cross(p1).normalize();
      for (let q = 0; q < 2; q++) { // crossed pair for a soft cone
        const perp = q === 0 ? p1 : p2;
        const corners: [T.Vector3, number, number][] = [
          [e.top.clone().addScaledVector(perp, -e.wTop / 2), 0, -1],
          [e.top.clone().addScaledVector(perp, e.wTop / 2), 0, 1],
          [e.bottom.clone().addScaledVector(perp, e.wBottom / 2), 1, 1],
          [e.bottom.clone().addScaledVector(perp, -e.wBottom / 2), 1, -1],
        ];
        for (const [v, a, ac] of corners) { pos.push(v.x, v.y, v.z); along.push(a); across.push(ac); seed.push(e.seed); litArr.push(e.lit ? 1 : 0); }
      }
    }
    const count = pos.length / 3;
    const indices: number[] = [];
    for (let q = 0; q < count / 4; q++) { const b = q * 4; indices.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('along', new T.Float32BufferAttribute(along, 1));
    geo.setAttribute('across', new T.Float32BufferAttribute(across, 1));
    geo.setAttribute('seed', new T.Float32BufferAttribute(seed, 1));
    geo.setAttribute('lit', new T.Float32BufferAttribute(litArr, 1));
    geo.setIndex(indices);geo.computeBoundingSphere();
    mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      uniforms: {time: {value: 0}, strength: {value: .32}},
      vertexShader: 'attribute float along;attribute float across;attribute float seed;attribute float lit;varying float vAlong;varying float vAcross;varying float vSeed;varying float vLit;void main(){vAlong=along;vAcross=across;vSeed=seed;vLit=lit;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'uniform float time;uniform float strength;varying float vAlong;varying float vAcross;varying float vSeed;varying float vLit;void main(){float body=mix(1.0,.22,vAlong);float edge=1.0-vAcross*vAcross;edge*=edge;float flick=.8+.14*sin(time*2.9+vSeed*9.0)+.06*sin(time*7.1+vSeed*5.0);float a=body*edge*flick*vLit*strength;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.72,.38)*a,a);}',
    });
    mesh = new T.Mesh(geo, mat);
    mesh.name = 'Merged window light shafts';mesh.castShadow = false;mesh.renderOrder = 6;
    mesh.raycast = NO_RAYCAST;
    group.add(mesh);
  }

  return {
    group,
    add(entry) { entries.push(entry); },
    build,
    update(time, motion, glow) {
      if (!mesh) return;
      mat!.uniforms.time.value = motion ? time : 0;
      mat!.uniforms.strength.value = .32 * (.5 + .5 * glow);
    },
    get count() { return entries.length; },
    dispose() {
      built = false;
      if (mesh) { group.remove(mesh); geo?.dispose(); mat?.dispose(); mesh = undefined; geo = undefined; mat = undefined; }
      group.removeFromParent();
      entries.length = 0;
    },
  };
}

/**
 * Collect every window shaft under `root` into `field`. Shaft meshes are gathered
 * first and detached after the walk (removing during traverse corrupts the children
 * array). Each shaft's world-space corners are baked into the merged field.
 */
export function collectWindowShafts(root: T.Object3D, field: WindowShaftField): WindowShaftField {
  root.updateMatrixWorld(true);
  const found: T.Mesh[] = [];
  root.traverse(o => { if (o instanceof T.Mesh && o.userData.windowShaft) found.push(o); });
  for (const o of found) {
    const g = o.geometry as T.BufferGeometry;
    const p = g.getAttribute('position') as T.BufferAttribute;
    const tp = new T.Vector3().fromBufferAttribute(p, 0).applyMatrix4(o.matrixWorld);
    const tp2 = new T.Vector3().fromBufferAttribute(p, 1).applyMatrix4(o.matrixWorld);
    const bp = new T.Vector3().fromBufferAttribute(p, 2).applyMatrix4(o.matrixWorld);
    const bp2 = new T.Vector3().fromBufferAttribute(p, 3).applyMatrix4(o.matrixWorld);
    field.add({
      top: tp.clone().add(tp2).multiplyScalar(.5), bottom: bp.clone().add(bp2).multiplyScalar(.5),
      wTop: tp.distanceTo(tp2), wBottom: bp.distanceTo(bp2), seed: o.userData.shaftSeed ?? 0, lit: true,
    });
    g.dispose(); // the shared shaft material stays alive for the rest of the world
    o.parent?.remove(o);
  }
  field.build();
  return field;
}

/** Soft round sprite reused for window glow halos (one texture for the whole world). */
export {softDot};
