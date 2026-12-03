/**
 * Calle Taxi — Day of the Dead 3D taxi driving game.
 *
 * Wires together the pure model (car physics, roads, passengers, speed cameras)
 * with Three.js rendering: a third-person chase camera, a procedural city,
 * traffic, passenger pickup/dropoff, speed enforcement, and a procedural radio.
 *
 * Usage:
 *   const {dispose} = mountCalleTaxi(container, carMesh);
 *   // container is a DOM element; carMesh is a Three.js Mesh from createCarMesh().
 *
 * All gameplay logic is pure and testable; only this module touches Three.js /
 * the DOM / Web Audio.
 */

import * as T from 'three';
import { createCar, stepCar, carCollider } from './car.ts';
import { buildRoadNetwork, roadColliders, isOnRoad } from './road.ts';
import { buildCity, BUILDING_COLOURS } from './city.ts';
import { updateChaseCamera, createChaseCamera, type ChaseCameraConfig } from './camera.ts';
import { createCarMesh, type CarPaint, PAINTS } from './models.ts';
import { spawnTraffic, stepTraffic, trafficCollider, type TrafficCar } from './traffic.ts';
import {
  generatePassengers, tryPickup, pickupPassenger, tryDropoff,
  carriedPassenger, activeCount, carriedCount, type PassengerOptions,
  DEFAULT_PASSENGERS,
} from './passenger.ts';
import { generateSpeedCameras, checkSpeedCamera, type SpeedCamera } from './speed-camera.ts';
import { createRadio, STATIONS, type StationId } from './radio.ts';
import { overlaps } from './collider.ts';
import { evaluateDrift } from './drift.ts';
import type { CarState, CarControls, RoadSegment, Collider } from './types.ts';

export interface CalleTaxiOptions {
  paint?: CarPaint;
  camera?: ChaseCameraConfig;
  passengers?: PassengerOptions;
}

/** Mount the game into a DOM container. Returns a dispose function. */
export function mountCalleTaxi(
  container: HTMLElement,
  options: CalleTaxiOptions = {},
): { dispose: () => void } {
  const { paint = PAINTS.marigold, camera: cameraConfig, passengers: passengerOptions } = options;
  const passengerOpts: PassengerOptions = passengerOptions ?? DEFAULT_PASSENGERS;

  // ---------- Three.js setup ----------
  const width = Math.max(400, container.clientWidth || 960);
  const height = Math.max(300, container.clientHeight || 540);

  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const scene = new T.Scene();
  scene.background = new T.Color('#1b142a');
  scene.fog = new T.FogExp2('#2a1a45', 0.003);

  const hemi = new T.HemisphereLight('#ffe29a', '#2a1647', 0.9);
  scene.add(hemi);
  const sun = new T.DirectionalLight('#ffd8a8', 1.1);
  sun.position.set(60, 90, -40);
  sun.castShadow = true;
  scene.add(sun);

  const camera = new T.PerspectiveCamera(55, width / height, 0.1, 600);
  scene.add(camera);

  // ---------- World ----------
  const roads = buildRoadNetwork();
  const { meshes: buildingMeshes, colliders: buildingColliders } = buildCity(roads);
  buildingMeshes.forEach((m) => scene.add(m));

  const roadCollidersList = roadColliders(roads);

  // ---------- Car ----------
  const carMesh = createCarMesh(paint);
  carMesh.position.set(0, 0, 0);
  scene.add(carMesh);

  let car = createCar();
  let carYawTarget = car.yaw;

  // ---------- Chase camera ----------
  const chase = createChaseCamera(car, cameraConfig);

  // ---------- Traffic ----------
  const traffic = spawnTraffic(roads);
  const trafficMeshes = new Map<string, T.Mesh>();
  const trafficColour = BUILDING_COLOURS[Math.floor(Math.random() * BUILDING_COLOURS.length)];
  for (const t of traffic) {
    const m = createCarMesh({ body: trafficColour, roof: '#fff0cc', trim: '#8d929b', wheel: '#16181c', glass: '#16181c' });
    m.position.set(t.pos.x, 0, t.pos.z);
    m.rotation.y = t.road.axis === 'z' ? 0 : Math.PI / 2;
    scene.add(m);
    trafficMeshes.set(t.id, m);
  }

  // ---------- Passengers ----------
  const passengers = generatePassengers(passengerOpts);
  const passengerMeshes: T.Mesh[] = [];
  const passengerGeo = new T.OctahedronGeometry(0.7, 0);
  const passengerMat = new T.MeshBasicMaterial({ color: '#ffd966' });
  for (const p of passengers) {
    const m = new T.Mesh(passengerGeo, passengerMat);
    m.position.set(p.pos.x, 0.7, p.pos.z);
    m.name = `Passenger · ${p.id}`;
    scene.add(m);
    passengerMeshes.push(m);
  }
  // Destination markers (shown for carried passenger).
  const destGeo = new T.RingGeometry(1.2, 1.6, 12);
  const destMat = new T.MeshBasicMaterial({ color: '#46b5a4', transparent: true, opacity: 0.6 });
  const destMesh = new T.Mesh(destGeo, destMat);
  destMesh.rotation.x = -Math.PI / 2;
  destMesh.visible = false;
  scene.add(destMesh);

  // ---------- Speed cameras ----------
  const cameras = generateSpeedCameras();
  const cameraMeshes: T.Mesh[] = [];
  const camGeo = new T.ConeGeometry(0.6, 2, 4);
  const camMat = new T.MeshBasicMaterial({ color: '#ff4444' });
  for (const c of cameras) {
    const m = new T.Mesh(camGeo, camMat);
    m.position.set(c.pos.x, 1, c.pos.z);
    m.rotation.x = -Math.PI / 2;
    m.name = `SpeedCamera · ${c.id}`;
    scene.add(m);
    cameraMeshes.push(m);
  }

  // ---------- Radio ----------
  const radio = createRadio();

  // ---------- Game state ----------
  let score = 0;
  let time = 0;
  let speedingPenaltyCooldown = 0;
  let disposed = false;
  let lastNow: number | null = null;
  let rafId = 0;

  const controls: CarControls = { throttle: 0, brake: false, steer: 0, drift: false, boost: false };

  const setControl = (key: keyof CarControls, value: number | boolean) => {
    (controls as unknown as Record<string, number | boolean>)[key] = value;
  };

  // ---------- Input ----------
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'w') setControl('throttle', 1);
    else if (e.key === 'ArrowDown' || e.key === 's') setControl('brake', true);
    else if (e.key === 'ArrowLeft' || e.key === 'a') setControl('steer', -1);
    else if (e.key === 'ArrowRight' || e.key === 'd') setControl('steer', 1);
    else if (e.key === ' ') setControl('drift', true);
    else if (e.key === 'Shift' || e.key === 'Meta' || e.key === 'Control') setControl('boost', true);
    else if (e.key === '1') { radio.setStation('marigold'); radio.play(); }
    else if (e.key === '2') { radio.setStation('calavera'); radio.play(); }
    else if (e.key === '3') { radio.setStation('skeleton'); radio.play(); }
    else if (e.key === 'm') { radio.playing ? radio.pause() : radio.play(); }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'w') setControl('throttle', 0);
    else if (e.key === 'ArrowDown' || e.key === 's') setControl('brake', false);
    else if (e.key === 'ArrowLeft' || e.key === 'a') setControl('steer', 0);
    else if (e.key === 'ArrowRight' || e.key === 'd') setControl('steer', 0);
    else if (e.key === ' ') setControl('drift', false);
    else if (e.key === 'Shift' || e.key === 'Meta' || e.key === 'Control') setControl('boost', false);
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const releaseHeld = () => {
    controls.throttle = 0;
    controls.brake = false;
    controls.boost = false;
  };
  window.addEventListener('blur', releaseHeld);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseHeld();
  });

  // ---------- Game loop ----------
  const tick = (now: number) => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);

    const dt = lastNow === null ? 0.016 : Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    time += dt;

    // Step car physics.
    const nextCar = stepCar(car, controls, dt);

    // Collision with buildings: push back if overlapping.
    const carCol = carCollider(nextCar);
    let adjustedPos = { ...nextCar.pos };
    for (const b of buildingColliders) {
      if (overlaps(carCol, b)) {
        // Nudge car out along the largest overlap axis.
        const cx = (carCol.min.x + carCol.max.x) / 2;
        const cz = (carCol.min.z + carCol.max.z) / 2;
        const closestX = Math.max(b.min.x, Math.min(b.max.x, cx));
        const closestZ = Math.max(b.min.z, Math.min(b.max.z, cz));
        const dx = cx - closestX;
        const dz = cz - closestZ;
        const d = Math.sqrt(dx * dx + dz * dz) || 0.001;
        const push = 0.3;
        adjustedPos.x += (dx / d) * push;
        adjustedPos.z += (dz / d) * push;
      }
    }
    nextCar.pos.x = adjustedPos.x;
    nextCar.pos.z = adjustedPos.z;

    // Clamp to world.
    nextCar.pos.x = Math.max(-300, Math.min(300, nextCar.pos.x));
    nextCar.pos.z = Math.max(-300, Math.min(300, nextCar.pos.z));

    // Apply to mesh.
    carMesh.position.set(nextCar.pos.x, 0, nextCar.pos.z);
    carMesh.rotation.y = nextCar.yaw;
    // Lean into turns / drift.
    carMesh.rotation.z = -controls.steer * 0.25;

    // Step traffic.
    for (const t of traffic) {
      const nt = stepTraffic(t, dt);
      Object.assign(t, nt);
      const m = trafficMeshes.get(t.id);
      if (m) {
        m.position.set(t.pos.x, 0, t.pos.z);
        m.rotation.y = t.road.axis === 'z' ? 0 : Math.PI / 2;
      }
      // Collision with traffic.
      const tc = trafficCollider(t);
      if (overlaps(carCol, tc)) {
        // Gentle bounce back.
        nextCar.pos.x -= nextCar.vel.x * dt * 0.5;
        nextCar.pos.z -= nextCar.vel.z * dt * 0.5;
        carMesh.position.set(nextCar.pos.x, 0, nextCar.pos.z);
      }
    }

    // Passenger pickup/dropoff.
    const carX = nextCar.pos.x;
    const carZ = nextCar.pos.z;
    const pIndex = tryPickup(passengers, carX, carZ, passengerOpts);
    if (pIndex >= 0) {
      const updated = pickupPassenger(passengers, pIndex);
      passengers.splice(0, passengers.length, ...updated);
      score += 10;
      const carried = carriedPassenger(passengers);
      if (carried) {
        destMesh.position.set(carried.destination.x, 0, carried.destination.z);
        destMesh.visible = true;
      }
      // Hide picked-up passenger marker.
      passengerMeshes[pIndex].visible = false;
    }
    const { passengers: updatedPassengers, fare } = tryDropoff(passengers, carX, carZ, passengerOpts);
    passengers.splice(0, passengers.length, ...updatedPassengers);
    if (fare > 0) {
      score += fare;
      destMesh.visible = false;
    }

    // Speed camera check.
    if (speedingPenaltyCooldown > 0) speedingPenaltyCooldown -= dt;
    if (speedingPenaltyCooldown <= 0) {
      const result = checkSpeedCamera(cameras, carX, carZ, nextCar.speed);
      if (result.triggered) {
        score = Math.max(0, score - result.penalty);
        speedingPenaltyCooldown = 2.0;
      }
    }

    // Update chase camera.
    const camUpdate = updateChaseCamera(chase, nextCar, cameraConfig, dt);
    Object.assign(chase, camUpdate.camera);
    camera.position.set(chase.position.x, chase.position.y, chase.position.z);
    camera.lookAt(chase.target.x, chase.target.y, chase.target.z);

    // Drift evaluation (for HUD/audio later).
    evaluateDrift(nextCar, controls, dt);

    // Radio: slight engine rev pitch tied to speed (handled by createRadio oscillators; kept minimal).

    car = nextCar;
    renderer.render(scene, camera);
  };

  lastNow = performance.now();
  rafId = requestAnimationFrame(tick);

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(400, container.clientWidth || 960);
    const h = Math.max(300, container.clientHeight || 540);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  return {
    dispose: () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseHeld);
      document.removeEventListener('visibilitychange', releaseHeld);
      window.removeEventListener('resize', onResize);
      radio.dispose();
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      container.removeChild(renderer.domElement);
    },
  };
}

export type { CarState, CarControls, CarPaint, RoadSegment, SpeedCamera, StationId };
export { createCar, stepCar, PAINTS, STATIONS, buildRoadNetwork, buildCity, generatePassengers, generateSpeedCameras };
