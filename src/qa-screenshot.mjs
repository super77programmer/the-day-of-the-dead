/** QA screenshot hook — renders one frame per room for visual QA.
 *
 * Activated by ?qa=1 in the URL. Skips mode chooser, intro, tour, music, HUD.
 * Loads ONLY the requested room (no town, no Lantern Street unless room=street).
 * Renders ONE frame at ~640x360, shadows/post-processing off, then freezes.
 *
 * URL params:
 *   qa=1           enable QA mode
 *   quality=lowest force lowest quality preset
 *   room=<id>      room id (e.g. family, street, home) or index 0-23
 *   cam=default|corner|door|topdown  camera variant
 *   frame=1        render frame number (always 1 for now)
 *
 * Exposes:
 *   window.__qaReady = true          when the frame is ready
 *   window.__qaInfo = {room, cameraPos, drawCalls, triangles, meshCount,
 *                     frameTimeMs, fps, dataUrl, meshBreakdown}
 *   canvas.toDataURL() via an <img id="qa-screenshot"> or frozen canvas
 *
 * FPS measurement note: frameTimeMs/fps are measured by rendering 20 frames
 * and timing them. In this headless Node sandbox (SwiftShader/CPU software
 * rasterization) they reflect this environment, not a real RTX 5050 GPU.
 * Real-GPU fps must be measured on Ahmad's machine; treat these as relative
 * indicators only. PENDING_VISUAL_QA until real images are seen.
 */

import * as T from 'three';
import {createPalette} from './world/materials.ts';
import {createTownMaterials} from './world/town-materials.ts';
import {createTownBuilder} from './world/town-houses.ts';
import {box, cylinder} from './world/objects.ts';
import {buildEntranceHome} from './world/entrance-home.ts';
import {buildFamilyHome} from './world/family-home.ts';
import {buildUpperHome} from './world/upper-home.ts';
import {buildCelebration} from './world/celebration.ts';
import {buildPlazuela} from './world/plazuela.ts';
import {buildStreetNeighbors} from './world/street-neighbors.ts';
import {buildMemorialMarket} from './world/memorial-market.ts';
import {buildArtisanQuarter} from './world/artisan-quarter.ts';
import {buildCityOfRemembrance} from './world/city-of-remembrance.ts';
import {buildCalaveraGate} from './world/calavera-gate.ts';
import {buildCityEnvelope} from './world/city-envelope.ts';
import {buildWelcomeProcession} from './world/procession.ts';
import {createEverydayResident} from './world/everyday-resident.ts';
import {stops, journeyPose} from './world/journey.mjs';
import {buildRoom as buildRoom04} from './remaster/rooms/04-06/room-04.ts';
import {buildRoom as buildRoom05} from './remaster/rooms/04-06/room-05.ts';
import {buildRoom as buildRoom06} from './remaster/rooms/04-06/room-06.ts';

/** 24 room stop IDs in order, matching journey.mjs stops[0..23]. */
export const ROOM_STOPS = [
  'threshold', 'street', 'home', 'music-salon', 'hearth-parlor', 'family',
  'playroom', 'west-study', 'overlook', 'celebration', 'plazuela', 'plaza',
  'crossing', 'market', 'artisan-courtyard', 'workshop', 'kitchen',
  'preparation', 'avenue', 'cemetery', 'tomb', 'tombs', 'graves', 'garden',
];

/** Map stop id -> builder function. Each builder receives (staticRoot, dynamicRoot, p). */
const BUILDERS = new Map();

function register(stopId, fn){BUILDERS.set(stopId, fn);}

// Street / threshold / plaza / crossing / garden: street + envelope builders
const streetBuilder = (staticRoot, dynamicRoot, p) => {
  const {m,solid,frontage} = createTownBuilder(staticRoot,p);
  buildStreetNeighbors(staticRoot,p);
  buildCityEnvelope(staticRoot,p);
  buildCalaveraGate(staticRoot,p);
  buildWelcomeProcession(staticRoot,p);
};

// Home entrance (covers home, music-salon, hearth-parlor)
register('home', (staticRoot, dynamicRoot, p) => {
  buildEntranceHome(staticRoot,p,dynamicRoot);
});
register('music-salon', (staticRoot, dynamicRoot, p) => {
  buildEntranceHome(staticRoot,p,dynamicRoot);
});
register('hearth-parlor', (staticRoot, dynamicRoot, p) => {
  buildEntranceHome(staticRoot,p,dynamicRoot);
});

// Family dining room — remastered Room 6 (Family Room), positioned at checkpoint camera
register('family', (staticRoot, dynamicRoot, p) => {
  const room = buildRoom06({variant: 'after'});
  const [cx, cy, cz] = defaultCamera('family').position;
  const [lx, ly, lz] = defaultCamera('family').look;
  room.scene.position.set(cx + (lx - cx) * 0.3, cy + (ly - cy) * 0.3, cz + (lz - cz) * 0.3);
  staticRoot.add(room.scene);
});

// Upper home — playroom: remastered Room 4 (Bedroom), positioned at checkpoint camera
register('playroom', (staticRoot, dynamicRoot, p) => {
  const room = buildRoom04({variant: 'after'});
  const [cx, cy, cz] = defaultCamera('playroom').position;
  const [lx, ly, lz] = defaultCamera('playroom').look;
  room.scene.position.set(cx + (lx - cx) * 0.3, cy + (ly - cy) * 0.3, cz + (lz - cz) * 0.3);
  staticRoot.add(room.scene);
});
// Upper home (covers west-study, overlook)
register('west-study', (staticRoot, dynamicRoot, p) => {
  buildUpperHome(staticRoot,dynamicRoot,p);
});
register('overlook', (staticRoot, dynamicRoot, p) => {
  buildUpperHome(staticRoot,dynamicRoot,p);
});

// Celebration courtyard
register('celebration', (staticRoot, dynamicRoot, p) => {
  buildCelebration(staticRoot,dynamicRoot,p);
});

// Plazuela
register('plazuela', (staticRoot, dynamicRoot, p) => {
  buildPlazuela(staticRoot,dynamicRoot,p);
});

// Plaza — procession area at the checkpoint camera
register('plaza', (staticRoot, dynamicRoot, p) => {
  const [cx, cy, cz] = defaultCamera('plaza').position;
  box(staticRoot, p.stone, cx, 0, cz, 24, 0.1, 24);
  box(staticRoot, p.terra, cx, 0.2, cz - 10, 8, 0.4, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    box(staticRoot, p.gold, cx + Math.cos(a) * 5, 0.5, cz - 10 + Math.sin(a) * 5, 0.2, 2, 0.2);
  }
});

// Market
register('market', (staticRoot, dynamicRoot, p) => {
  buildMemorialMarket(staticRoot,dynamicRoot,p,makeResident);
});

// Artisan quarter (covers artisan-courtyard, workshop)
register('artisan-courtyard', (staticRoot, dynamicRoot, p) => {
  buildArtisanQuarter(staticRoot,dynamicRoot,p,makeResident);
});
register('workshop', (staticRoot, dynamicRoot, p) => {
  buildArtisanQuarter(staticRoot,dynamicRoot,p,makeResident);
});

// Kitchen — remastered Room 5 (Kitchen / bread preparation court), positioned at checkpoint camera
register('kitchen', (staticRoot, dynamicRoot, p) => {
  const room = buildRoom05({variant: 'after'});
  const [cx, cy, cz] = defaultCamera('kitchen').position;
  const [lx, ly, lz] = defaultCamera('kitchen').look;
  room.scene.position.set(cx + (lx - cx) * 0.3, cy + (ly - cy) * 0.3, cz + (lz - cz) * 0.3);
  staticRoot.add(room.scene);
});

// Preparation
register('preparation', (staticRoot, dynamicRoot, p) => {
  buildMemorialMarket(staticRoot,dynamicRoot,p,makeResident);
});

// Avenue / cemetery
register('avenue', (staticRoot, dynamicRoot, p) => {
  buildCityOfRemembrance(staticRoot,dynamicRoot,p);
});
register('cemetery', (staticRoot, dynamicRoot, p) => {
  buildCityOfRemembrance(staticRoot,dynamicRoot,p);
});

// Tomb / tombs / graves: minimal evening interior representation,
// positioned at each room's checkpoint camera so objects are in view.
function placeNearCamera(staticRoot, p, stopId, factory) {
  const [cx, cy, cz] = defaultCamera(stopId).position;
  const [lx, ly, lz] = defaultCamera(stopId).look;
  const mx = cx + (lx - cx) * 0.3;
  const my = cy + (ly - cy) * 0.3;
  const mz = cz + (lz - cz) * 0.3;
  factory(staticRoot, p, mx, my, mz);
}
register('tomb', (staticRoot, dynamicRoot, p) => {
  placeNearCamera(staticRoot, p, 'tomb', (root, pal, x, y, z) => {
    box(root, pal.stone, x, y + 1.5, z, 4, 0.1, 4);
    cylinder(root, pal.terra, x, y + 0.5, z, 0.6, 1);
    box(root, pal.gold, x, y + 1.2, z, 2.2, 0.08, 0.08);
  });
});
register('tombs', (staticRoot, dynamicRoot, p) => {
  placeNearCamera(staticRoot, p, 'tombs', (root, pal, x, y, z) => {
    box(root, pal.stone, x, y + 1.5, z, 4, 0.1, 4);
    for(let i=-1;i<=1;i++) box(root, pal.wood, x+i*1.2, y + 0.5, z, 0.4, 1, 0.4);
  });
});
register('graves', (staticRoot, dynamicRoot, p) => {
  placeNearCamera(staticRoot, p, 'graves', (root, pal, x, y, z) => {
    for(let i=0;i<5;i++){
      const wx = x + (i-2)*1.2;
      box(root, pal.stone, wx, y + 0.7, z, 0.35, 1.2, 0.05);
      box(root, pal.terra, wx, y + 1.4, z, 0.28, 0.6, 0.04);
    }
  });
});

// Street / garden / threshold / crossing: street scene
register('street', streetBuilder);
register('garden', streetBuilder);
register('threshold', streetBuilder);
register('crossing', streetBuilder);

// Simple resident factory for builders that need one
let palette;
function makeResident(color, variant, child){
  const resident = createEverydayResident(palette, color, variant, {skirt: variant % 2 === 0});
  return {
    group: resident.group,
    torso: resident.torso,
    head: resident.head,
    arms: resident.arms,
    elbows: resident.elbows,
    legs: resident.legs,
    knees: resident.knees,
  };
}

/** Resolve room id from raw param (id name or numeric index). */
export function resolveRoom(raw){
  const idx = Number(raw);
  if(Number.isFinite(idx) && idx >= 0 && idx < ROOM_STOPS.length) return ROOM_STOPS[idx];
  if(ROOM_STOPS.includes(raw)) return raw;
  if(raw === 'street') return 'street';
  return 'street';
}

/** Camera poses for each stop (default camera). */
export function defaultCamera(stopId){
  const stop = stops.find(s => s.id === stopId);
  if(!stop) return {position:[0,1.75,-9.5], look:[0,2.35,-23], fov:56};
  const pose = journeyPose(stop.progress);
  return {position: [...pose.position], look: [...pose.target], fov: pose.fov};
}

/** Camera variants for a given default pose. */
export function cameraVariant(base, variant){
  const [px,py,pz] = base.position;
  const [lx,ly,lz] = base.look;
  switch(variant){
    case 'corner':
      return {position:[px+3,py+1,pz+3], look:[lx,ly,lz], fov: base.fov};
    case 'door':
      return {position:[px,py,pz-2], look:[lx,ly,lz], fov: base.fov};
    case 'topdown':
      return {position:[px,py+6,pz], look:[px,py-1,pz], fov: base.fov};
    case 'default':
    default:
      return base;
  }
}

/** Run QA screenshot for a given room. Returns {ready, info}. */
export function runQA({room='street', cam='default', quality='lowest', frame=1, rendererCtor=T.WebGLRenderer, roomRadius=25} = {}){
  const resolvedRoom = resolveRoom(room);
  const baseCam = defaultCamera(resolvedRoom);
  const camObj = cameraVariant(baseCam, cam);

  // Create minimal canvas at ~640x360
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.zIndex = '2147483647';
  canvas.id = 'qa-screenshot-canvas';
  if (typeof document !== 'undefined' && document.body) {
    document.body.appendChild(canvas);
  }

  // Create Three.js renderer
  const renderer = new rendererCtor({canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true});
  renderer.setSize(640, 360);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = false;
  renderer.toneMapping = T.NoToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;

  // Scene
  const scene = new T.Scene();
  scene.background = new T.Color('#0a0e30');
  scene.fog = new T.FogExp2('#1c1b4a', .0038);

  // Camera
  const camera = new T.PerspectiveCamera(camObj.fov, 640/360, 0.045, 200);
  camera.position.set(...camObj.position);
  camera.lookAt(...camObj.look);
  camera.updateProjectionMatrix();

  // Lighting
  const ambient = new T.AmbientLight('#ffffff', 0.6);
  scene.add(ambient);
  const sun = new T.DirectionalLight('#ffd49a', 1.0);
  sun.position.set(-18, 26, -2);
  sun.castShadow = false;
  scene.add(sun, sun.target);

  // Build the requested room
  palette = createPalette();
  const staticRoot = new T.Group(); staticRoot.name = 'QA static';
  const dynamicRoot = new T.Group(); dynamicRoot.name = 'QA dynamic';
  scene.add(staticRoot, dynamicRoot);

  const builder = BUILDERS.get(resolvedRoom);
  if(builder){
    try {
      builder(staticRoot, dynamicRoot, palette);
    } catch(e){
      console.error('QA builder failed for room', resolvedRoom, e);
      box(scene, palette.wood, 0, 0.5, 0, 2, 1, 2);
    }
  } else {
    box(scene, palette.wood, 0, 0.5, 0, 2, 1, 2);
  }

  staticRoot.updateMatrixWorld(true);
  dynamicRoot.updateMatrixWorld(true);

  // Cull meshes beyond roomRadius from camera so district-wide builders
  // (street, market, artisan-quarter, city-of-remembrance) contribute only
  // the room slice near the checkpoint camera, keeping per-room numbers
  // meaningful instead of reporting whole-district counts.
  const camPosWorld = new T.Vector3(...camObj.position);
  const cullMeshes = (root) => {
    root.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      if (o instanceof T.InstancedMesh) {
        if (!o.boundingSphere) o.computeBoundingSphere();
        const sphere = o.boundingSphere.clone().applyMatrix4(o.matrixWorld);
        if (sphere.center.distanceTo(camPosWorld) - sphere.radius > roomRadius) {
          o.visible = false;
        }
      } else {
        const worldPos = new T.Vector3();
        o.getWorldPosition(worldPos);
        if (worldPos.distanceTo(camPosWorld) > roomRadius) {
          o.visible = false;
        }
      }
    });
  };
  cullMeshes(staticRoot);
  cullMeshes(dynamicRoot);

  // Render ONE frame (warmup)
  renderer.render(scene, camera);

  // Measure FPS: render multiple frames and time them.
  // Environment note: this runs headless under Node with SwiftShader/CPU
  // software rasterization in this sandbox, so numbers reflect this
  // environment, not a real RTX 5050 GPU. Real-GPU fps must be measured
  // on Ahmad's machine; this is a relative indicator only.
  const fpsFrameCount = 20;
  const t0 = performance.now();
  for (let i = 0; i < fpsFrameCount; i++) {
    renderer.render(scene, camera);
  }
  const t1 = performance.now();
  const frameTimeMs = (t1 - t0) / fpsFrameCount;
  const fps = frameTimeMs > 0 ? 1000 / frameTimeMs : 0;

  // Capture frame as data URL (preserveDrawingBuffer must be true above)
  const dataUrl = canvas.toDataURL ? canvas.toDataURL() : '';

  // Capture metrics
  const infoObj = renderer.info;
  const meshCount = (() => {
    let c = 0;
    scene.traverse(o => { if(o instanceof T.Mesh && o.visible) c++; });
    return c;
  })();

  // Per-room mesh breakdown by material/name for budget diagnostics.
  // Counts meshes (not instanced instances) grouped by material uuid + name.
  const meshBreakdown = {};
  scene.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    const key = (o.material && o.material.uuid ? o.material.uuid : 'nomat') + '|' + (o.name || 'unnamed');
    if (!meshBreakdown[key]) meshBreakdown[key] = { name: o.name || 'unnamed', count: 0, instances: 0, triangles: 0 };
    meshBreakdown[key].count += 1;
    if (o instanceof T.InstancedMesh) { meshBreakdown[key].instances = o.count; }
    if (o.geometry && o.geometry.attributes && o.geometry.attributes.position) {
      meshBreakdown[key].triangles += (o.geometry.attributes.position.count / 3) || 0;
    }
  });
  const breakdownSorted = Object.values(meshBreakdown).sort((a, b) => b.count - a.count);

  const info = {
    room: resolvedRoom,
    cameraPos: camObj.position,
    drawCalls: infoObj.render.calls,
    triangles: infoObj.render.triangles,
    meshCount,
    frameTimeMs,
    fps,
    dataUrl,
    meshBreakdown: breakdownSorted,
  };

  // Expose on window for browser QA
  window.__qaReady = true;
  window.__qaInfo = info;

  return {ready: true, info};
}

// ── URL param parsing for browser use ──
const params = new URLSearchParams(location.search);
export const QA = params.get('qa') === '1';
export const ROOM = resolveRoom(params.get('room') ?? 'street');
export const CAM = params.get('cam') ?? 'default';
export const FRAME = Number(params.get('frame') ?? '1');

// ── Auto-run QA when ?qa=1 ──
if(QA){
  runQA({room: ROOM, cam: CAM, quality: params.get('quality') ?? 'lowest', frame: FRAME});
}
