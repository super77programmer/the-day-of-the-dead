/**
 * LANE 12 — CONTACT SHADOWS (low-cost grounding).
 *
 * A soft, dark, transparent floor decal under furniture and characters. It is the
 * low-tier substitute for a shadow-casting light: one shared radial texture, one
 * transparent plane per object, no shadow map and no extra light. The decal sits a
 * few millimetres above the floor, never depth-writes, never casts, and is never a
 * physical collider.
 */
import * as T from 'three';

let texture: T.CanvasTexture | undefined;
let material: T.MeshBasicMaterial | undefined;

/** The shared soft-falloff texture (one allocation for the whole world). */
export function contactShadowTexture(): T.CanvasTexture {
  if (texture) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  const g = c.createRadialGradient ? c.createRadialGradient(32, 32, 2, 32, 32, 32) : null;
  if (g && typeof g.addColorStop === 'function') {
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(.55, 'rgba(0,0,0,.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
  } else {
    c.fillStyle = 'rgba(0,0,0,.6)';
  }
  c.fillRect(0, 0, 64, 64);
  texture = new T.CanvasTexture(canvas);
  texture.name = 'Lane 12 contact shadow';
  return texture;
}

function sharedMaterial(): T.MeshBasicMaterial {
  if (material) return material;
  material = new T.MeshBasicMaterial({
    map: contactShadowTexture(), color: '#1a0e08', transparent: true, opacity: .55,
    depthWrite: false, toneMapped: false, fog: false,
  });
  material.polygonOffset = true;
  material.polygonOffsetFactor = -2;
  return material;
}

/** Add a contact shadow under an object footprint of width `w` and depth `d` at (x, z). */
export function addContactShadow(parent: T.Object3D, x: number, z: number, w: number, d: number, name = 'Contact shadow'): T.Mesh {
  const m = new T.Mesh(new T.PlaneGeometry(w * 1.25, d * 1.25), sharedMaterial());
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, .006, z);
  m.name = name;
  m.renderOrder = 2;
  m.castShadow = false;
  m.receiveShadow = false;
  m.raycast = () => {}; // decal only: never a support or collider
  parent.add(m);
  return m;
}
