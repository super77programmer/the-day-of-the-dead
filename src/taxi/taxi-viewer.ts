/**
 * Taxi map viewer — standalone preview for the Día de Muertos taxi maps.
 *
 * Loads a map from src/taxi/maps and renders it with a single instanced,
 * merged road mesh plus instanced spawn/stop markers. The player picks the
 * time of day (day, dusk, night) and it drives the sky, fog and lighting.
 * No textures, no point lights, no shadow casters: one draw call for the
 * whole road network and one per marker layer — desktop-first at
 * 1366×768 and 1920×1080.
 *
 * This page is intentionally not wired into src/main.ts (entry-flow is
 * integrator-only); it opens directly at /taxi.html like game.html and
 * pad.html.
 */

import '@fontsource/source-sans-3/latin-600.css';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {attachContextRecovery} from '../webgl-recovery.mjs';
import {getMap, listMaps} from './maps/index';
import type {MapDefinition, TimeOfDay} from './maps/types';
import {
  buildRoadTileGeometry,
  edgeMatrices,
  markerMatrix,
  roadTileMaterial,
  spawnMarkerMaterial,
  stopMarkerMaterial,
} from './maps/road-tile';

export interface TaxiViewerOptions {
  mapId?: string;
  timeOfDay?: TimeOfDay;
}

export interface TaxiSession {
  dispose(): void;
}

const MARKER_HEIGHT = 1.1;
const DEFAULT_MAP_ID = 'plaza-loop';
const DEFAULT_TIME_OF_DAY: TimeOfDay = 'day';
const DESKTOP_WIDTH = 1366;
const DESKTOP_HEIGHT = 768;

const TAXI_ROAD_WIDTH = 10.6;
const TAXI_ROAD_LANES = 3;
const TAXI_ROAD_TILE_LENGTH = 24;

const HUD_CSS = `
  .taxi-canvas{display:block;width:100%;height:100%;background:#0b0d28}
  .taxi-hud{position:absolute;top:16px;left:16px;z-index:10;display:flex;flex-direction:column;gap:10px;padding:14px 16px;border-radius:12px;background:rgba(8,6,18,0.75);backdrop-filter:blur(6px);color:#f5efe4;font:600 14px/1.4 'Source Sans 3',sans-serif;min-width:230px;user-select:none}
  .taxi-hud h2{margin:0 0 2px;font-size:16px;letter-spacing:0.04em;color:#f4b353}
  .taxi-hud p{margin:0;font-size:12px;color:#c9b8a0}
  .taxi-hud label{font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#a89888;display:block;margin-bottom:4px}
  .taxi-hud select,.taxi-hud button{width:100%;padding:6px 10px;border-radius:6px;border:1px solid #5a4a70;background:#1a142e;color:#f5efe4;font-size:13px;cursor:pointer;text-align:left}
  .taxi-hud select{appearance:none;background-image:linear-gradient(45deg,transparent 50%,#c9b8a0 50%),linear-gradient(135deg,#c9b8a0 50%,transparent 50%);background-position:calc(100% - 9px) 9px,calc(100% - 6px) 6px;background-size:5px 5px,5px 5px;background-repeat:no-repeat;padding-right:24px}
  .taxi-picker{display:flex;flex-direction:column;gap:4px}
  .taxi-tod{display:flex;gap:6px}
  .taxi-tod button{flex:1;padding:6px 8px;border-radius:6px;border:1px solid transparent;background:#1a142e;color:#c9b8a0;font-size:12px;cursor:pointer}
  .taxi-tod button[data-active="true"]{background:#f4b353;color:#130a1c;border-color:#f4b353}
  .taxi-hud .taxi-hint{margin-top:6px;font-size:11px;color:#8a7a90}
`;

function groundColorFor(timeOfDay: TimeOfDay): string {
  return timeOfDay === 'day' ? '#e8ddcc' : timeOfDay === 'dusk' ? '#5a4a70' : '#050712';
}

export function mountTaxiViewer(container: HTMLElement, options: TaxiViewerOptions = {}): TaxiSession {
  const style = document.createElement('style');
  style.textContent = HUD_CSS;
  document.head.appendChild(style);

  const width = Math.max(320, container.clientWidth || DESKTOP_WIDTH);
  const height = Math.max(240, container.clientHeight || DESKTOP_HEIGHT);

  const canvas = document.createElement('canvas');
  canvas.className = 'taxi-canvas';
  container.appendChild(canvas);

  const renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  renderer.outputColorSpace = T.SRGBColorSpace;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(55, width / height, 0.5, 4000);

  const hemi = new T.HemisphereLight('#ffffff', '#222233', 0.9);
  scene.add(hemi);
  const sun = new T.DirectionalLight('#ffffff', 1.0);
  sun.position.set(40, 60, -20);
  sun.castShadow = false;
  scene.add(sun);

  const roadGeometry = buildRoadTileGeometry({
    width: TAXI_ROAD_WIDTH,
    lanes: TAXI_ROAD_LANES,
    tileLength: TAXI_ROAD_TILE_LENGTH,
  });
  const roadMaterial = roadTileMaterial();
  const roadMesh = new T.InstancedMesh(roadGeometry, roadMaterial, 0);
  roadMesh.name = 'taxi-road';
  roadMesh.castShadow = false;
  roadMesh.receiveShadow = true;
  roadMesh.instanceMatrix.setUsage(T.StaticDrawUsage);
  scene.add(roadMesh);

  const spawnGeometry = new T.CylinderGeometry(0.45, 0.45, MARKER_HEIGHT, 12);
  const stopGeometry = new T.CylinderGeometry(0.4, 0.4, MARKER_HEIGHT, 12);
  const spawnMaterial = spawnMarkerMaterial();
  const stopMaterial = stopMarkerMaterial();
  const spawnMesh = new T.InstancedMesh(spawnGeometry, spawnMaterial, 0);
  const stopMesh = new T.InstancedMesh(stopGeometry, stopMaterial, 0);
  spawnMesh.name = 'taxi-spawns';
  stopMesh.name = 'taxi-stops';
  spawnMesh.castShadow = false;
  stopMesh.castShadow = false;
  scene.add(spawnMesh, stopMesh);

  const hud = document.createElement('div');
  hud.className = 'taxi-hud';
  hud.innerHTML = `
    <h2 class="taxi-title"></h2>
    <p class="taxi-summary"></p>
    <div class="taxi-picker">
      <label>Map</label>
      <select class="taxi-map-select"></select>
    </div>
    <div class="taxi-picker">
      <label>Time of day</label>
      <div class="taxi-tod">
        <button data-tod="day">Day · Día</button>
        <button data-tod="dusk">Dusk · Atardecer</button>
        <button data-tod="night">Night · Noche</button>
      </div>
    </div>
    <p class="taxi-hint">Drag to look around · Open /taxi.html directly · Not wired into the main tour</p>
  `;
  container.appendChild(hud);

  const titleEl = hud.querySelector<HTMLElement>('.taxi-title')!;
  const summaryEl = hud.querySelector<HTMLElement>('.taxi-summary')!;
  const mapSelect = hud.querySelector<HTMLSelectElement>('.taxi-map-select')!;
  const todButtons = Array.from(hud.querySelectorAll<HTMLButtonElement>('.taxi-tod button'));

  for (const m of listMaps()) {
    const option = document.createElement('option');
    option.value = m.id;
    option.textContent = `${m.title} — ${m.titleEs}`;
    mapSelect.add(option);
  }

  let map = getMap(options.mapId ?? DEFAULT_MAP_ID)!;
  let timeOfDay = options.timeOfDay ?? DEFAULT_TIME_OF_DAY;
  let disposed = false;
  let rafId = 0;

  function applySky(setting: TimeOfDay) {
    const preset = map.sky[setting];
    scene.background = new T.Color(preset.background);
    scene.fog = new T.FogExp2(preset.fog, preset.fogDensity);
    hemi.color.set(preset.background);
    hemi.groundColor.set(groundColorFor(setting));
    sun.color.set(preset.sun);
  }

  function boundsOf(map: MapDefinition) {
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const node of map.nodes) {
      minX = Math.min(minX, node.position[0]);
      minY = Math.min(minY, node.position[1]);
      minZ = Math.min(minZ, node.position[2]);
      maxX = Math.max(maxX, node.position[0]);
      maxY = Math.max(maxY, node.position[1]);
      maxZ = Math.max(maxZ, node.position[2]);
    }
    const center = new T.Vector3((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    const radius = Math.max(14, center.distanceTo(new T.Vector3(maxX, maxY, maxZ)));
    return {center, radius};
  }

  function rebuild() {
    titleEl.textContent = `${map.title} · ${map.titleEs}`;
    summaryEl.textContent = `${map.summary} — ${map.summaryEs}`;
    applySky(timeOfDay);

    const roadMatrices: T.Matrix4[] = [];
    for (const edge of map.edges) {
      for (const matrix of edgeMatrices(edge.centerline, map.tileLength)) {
        roadMatrices.push(matrix);
      }
    }
    roadMesh.count = roadMatrices.length;
    roadMatrices.forEach((matrix, i) => roadMesh.setMatrixAt(i, matrix));
    roadMesh.instanceMatrix.needsUpdate = true;

    const spawnMatrices: T.Matrix4[] = [];
    for (const spawn of map.spawns) {
      const edge = map.edges.find((e) => e.id === spawn.edge)!;
      spawnMatrices.push(markerMatrix(edge.centerline, spawn.distance, spawn.lane, edge.lanes, map.roadWidth, spawn.headingYaw));
    }
    spawnMesh.count = spawnMatrices.length;
    spawnMatrices.forEach((matrix, i) => spawnMesh.setMatrixAt(i, matrix));
    spawnMesh.instanceMatrix.needsUpdate = true;

    const stopMatrices: T.Matrix4[] = [];
    for (const stop of map.stops) {
      const edge = map.edges.find((e) => e.id === stop.edge)!;
      stopMatrices.push(markerMatrix(edge.centerline, stop.distance, stop.lane, edge.lanes, map.roadWidth));
    }
    stopMesh.count = stopMatrices.length;
    stopMatrices.forEach((matrix, i) => stopMesh.setMatrixAt(i, matrix));
    stopMesh.instanceMatrix.needsUpdate = true;

    const {center, radius} = boundsOf(map);
    controls.target.copy(center);
    controls.minDistance = radius * 0.25;
    controls.maxDistance = radius * 6;
    camera.position.fromArray(map.camera.position);
    camera.fov = map.camera.fov ?? 55;
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    controls.update();
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.autoRotate = false;

  mapSelect.value = map.id;
  todButtons.forEach((b) => b.setAttribute('data-active', b.dataset.tod === timeOfDay ? 'true' : 'false'));

  mapSelect.onchange = () => {
    const next = getMap(mapSelect.value);
    if (!next || disposed) return;
    map = next;
    mapSelect.value = map.id;
    rebuild();
  };
  todButtons.forEach((b) => {
    b.onclick = () => {
      timeOfDay = (b.dataset.tod ?? timeOfDay) as TimeOfDay;
      todButtons.forEach((x) => x.setAttribute('data-active', x.dataset.tod === timeOfDay ? 'true' : 'false'));
      applySky(timeOfDay);
    };
  });

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(320, container.clientWidth || DESKTOP_WIDTH);
    const h = Math.max(240, container.clientHeight || DESKTOP_HEIGHT);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  attachContextRecovery(canvas, {
    onLost() {
      cancelAnimationFrame(rafId);
    },
    onRestored() {
      if (disposed) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    },
  });

  const tick = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    controls.update();
    renderer.render(scene, camera);
  };
  rafId = requestAnimationFrame(tick);
  rebuild();

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      hud.remove();
      canvas.remove();
      style.remove();
      roadGeometry.dispose();
      roadMaterial.dispose();
      spawnGeometry.dispose();
      stopGeometry.dispose();
      spawnMaterial.dispose();
      stopMaterial.dispose();
      renderer.dispose();
    },
  };
}
