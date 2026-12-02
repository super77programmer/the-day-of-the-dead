import * as T from 'three';
import type {ParticlePool} from './pool.ts';

/**
 * One instanced draw call per particle layer.
 *
 * The vertex shader does all billboarding: soft and petal sprites rotate in
 * screen space, and streaks stretch along their projected direction. The CPU
 * writes four small attributes per live particle and nothing else. The
 * geometry's instance count tracks the pool's alive count, so dead slots cost
 * nothing.
 */
export type ParticleShape = 'soft' | 'petal' | 'streak';

export interface ParticleLook {
  name: string;
  shape: ParticleShape;
  blending: 'normal' | 'additive';
  /** Overall opacity multiplier (0–1). */
  opacity: number;
  /** Fraction of life spent fading in (0 = none). */
  fadeIn: number;
  /** Exponent on (1 - t) for the fade out; larger dies faster. */
  fadeOutPower: number;
  /** Stretch from the live velocity (true) or the apparent spawn vector (false). */
  followVelocity: boolean;
  /** Seconds of motion the streak stretches over (streaks only). */
  stretch?: number;
  renderOrder?: number;
}

export interface ParticleLayer {
  readonly pool: ParticlePool;
  readonly mesh: T.Mesh;
  /** Live instances after the last sync. */
  readonly drawn: number;
  /** Write the pool into the instance buffers. Call once per frame after stepping. */
  sync(): void;
  dispose(): void;
}

const SHAPE_ID: Record<ParticleShape, number> = {soft: 0, petal: 1, streak: 2};

const VERTEX = `
attribute vec4 aPos;
attribute vec4 aVel;
attribute vec4 aCol;
attribute vec2 aAng;
varying vec4 vCol;
varying vec2 vUv;
void main() {
  vCol = aCol;
  vUv = uv;
  vec3 centre = (modelViewMatrix * vec4(aPos.xyz, 1.0)).xyz;
  vec2 corner = position.xy;
  vec2 offset;
  #if SHAPE == 2
    vec2 dir = (mat3(modelViewMatrix) * aVel.xyz).xy;
    float speed = length(dir);
    dir = speed > 1e-4 ? dir / speed : vec2(0.0, 1.0);
    vec2 across = vec2(-dir.y, dir.x);
    float trail = max(aPos.w * 2.0, speed * aVel.w);
    offset = dir * (corner.y * trail) + across * (corner.x * aPos.w);
  #else
    float ca = cos(aAng.x);
    float sa = sin(aAng.x);
    offset = vec2(ca * corner.x - sa * corner.y, sa * corner.x + ca * corner.y) * aPos.w;
  #endif
  gl_Position = projectionMatrix * vec4(centre + vec3(offset, 0.0), 1.0);
}`;

const FRAGMENT = `
uniform float uOpacity;
varying vec4 vCol;
varying vec2 vUv;
void main() {
  float a;
  #if SHAPE == 0
    float r = length(vUv - 0.5) * 2.0;
    a = 1.0 - smoothstep(0.25, 1.0, r);
  #elif SHAPE == 1
    vec2 q = (vUv - 0.5) * vec2(2.4, 2.0);
    a = 1.0 - smoothstep(0.85, 1.0, length(q));
  #else
    float across = abs(vUv.x - 0.5) * 2.0;
    a = (1.0 - smoothstep(0.2, 1.0, across)) * smoothstep(0.0, 0.25, vUv.y) * (0.45 + 0.55 * vUv.y);
  #endif
  float alpha = a * vCol.a * uOpacity;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(vCol.rgb, alpha);
}`;

export function createParticleLayer(parent: T.Object3D, pool: ParticlePool, look: ParticleLook): ParticleLayer {
  const capacity = pool.capacity;
  const plane = new T.PlaneGeometry(1, 1);
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('uv', plane.getAttribute('uv'));
  geometry.setIndex(plane.getIndex());

  const aPos = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const aVel = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const aCol = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  const aAng = new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2);
  for (const attribute of [aPos, aVel, aCol, aAng]) attribute.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('aPos', aPos);
  geometry.setAttribute('aVel', aVel);
  geometry.setAttribute('aCol', aCol);
  geometry.setAttribute('aAng', aAng);
  geometry.instanceCount = 0;

  const material = new T.ShaderMaterial({
    name: look.name,
    defines: {SHAPE: SHAPE_ID[look.shape]},
    uniforms: {uOpacity: {value: look.opacity}},
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: T.DoubleSide,
    blending: look.blending === 'additive' ? T.AdditiveBlending : T.NormalBlending,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = look.name;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = look.renderOrder ?? 4;
  parent.add(mesh);

  const stretch = look.stretch ?? 0.03;
  let drawn = 0;
  let wasDrawn = 0;

  return {
    pool,
    mesh,
    get drawn() {
      return drawn;
    },
    sync() {
      const n = pool.alive;
      const pos = aPos.array as Float32Array;
      const vel = aVel.array as Float32Array;
      const col = aCol.array as Float32Array;
      const ang = aAng.array as Float32Array;
      for (let i = 0; i < n; i++) {
        const t = pool.age[i] / pool.life[i];
        const fadeIn = look.fadeIn > 0 ? Math.min(1, t / look.fadeIn) : 1;
        const fadeOut = Math.pow(Math.max(0, 1 - t), look.fadeOutPower);
        const k4 = i * 4;
        pos[k4] = pool.px[i];
        pos[k4 + 1] = pool.py[i];
        pos[k4 + 2] = pool.pz[i];
        pos[k4 + 3] = pool.size0[i] + (pool.size1[i] - pool.size0[i]) * t;
        if (look.followVelocity) {
          vel[k4] = pool.vx[i];
          vel[k4 + 1] = pool.vy[i];
          vel[k4 + 2] = pool.vz[i];
        } else {
          vel[k4] = pool.sx[i];
          vel[k4 + 1] = pool.sy[i];
          vel[k4 + 2] = pool.sz[i];
        }
        vel[k4 + 3] = stretch;
        col[k4] = pool.cr[i];
        col[k4 + 1] = pool.cg[i];
        col[k4 + 2] = pool.cb[i];
        col[k4 + 3] = pool.alpha[i] * fadeIn * fadeOut;
        ang[i * 2] = pool.angle[i];
        ang[i * 2 + 1] = 0;
      }
      geometry.instanceCount = n;
      drawn = n;
      if (n > 0 || wasDrawn > 0) {
        aPos.needsUpdate = true;
        aVel.needsUpdate = true;
        aCol.needsUpdate = true;
        aAng.needsUpdate = true;
      }
      wasDrawn = n;
    },
    dispose() {
      parent.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
