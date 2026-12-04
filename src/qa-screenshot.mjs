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
import {box, candle} from './world/objects.ts';
import {buildEntranceHome} from './world/entrance-home.ts';
import {buildFamilyHome} from './world/family-home.ts';
import {buildUpperHome} from './world/upper-home.ts';
import {buildCelebration} from './world/celebration.ts';
import {buildPlazuela} from './world/plazuela.ts';
import {buildStreetNeighbors} from './world/street-neighbors.ts';
import {buildStreetFrontages} from './world/street-frontages.ts';
import {createTownMaterials} from './world/town-materials.ts';
import {buildLanternQuarter} from './world/lantern-quarter.ts';
import {buildLivingHomes} from './world/living-homes.ts';
import {buildArtisanQuarter} from './world/artisan-quarter.ts';
import {buildCityOfRemembrance} from './world/city-of-remembrance.ts';
import {buildCalaveraGate} from './world/calavera-gate.ts';
import {buildCityEnvelope} from './world/city-envelope.ts';
import {buildWelcomeProcession} from './world/procession.ts';
import {createEverydayResident} from './world/everyday-resident.ts';
import {stops, journeyPose} from './world/journey.mjs';
import {buildRemembranceGarden} from './world/remembrance-garden.ts';
import {createAfterlifeTheatre} from './world/afterlife-theatre.ts';
import {concertPosition, concertLook} from './world/afterlife-concert.mjs';
import {UNDERWORLD_Y} from './world/celebration-motion.mjs';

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

// Main street uses the same pavement footprint as the neighborhood.
const streetBuilder = (staticRoot, dynamicRoot, p) => {
  box(staticRoot,p.stone,-3.35,-.13,-32,35.7,.25,60);
  for (const side of [-1, 1]) {
    box(staticRoot,p.cream,side*3.7,.12,-18,1.05,.24,32);
  }
  buildStreetFrontages(staticRoot,p,createTownMaterials(p).plaster);
  buildStreetNeighbors(dynamicRoot,p);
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

// Family dining room
register('family', (staticRoot, dynamicRoot, p) => {
  buildFamilyHome(staticRoot,dynamicRoot,p);
});

// Upper home (covers playroom, west-study, overlook)
register('playroom', (staticRoot, dynamicRoot, p) => {
  buildUpperHome(staticRoot,dynamicRoot,p);
});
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

// The guided market is the Lantern Quarter. The separate remembrance store
// lies well east of this camera and isn't the scene at checkpoint 13.
register('market', buildLanternQuarter);

// Artisan quarter (covers artisan-courtyard, workshop)
register('artisan-courtyard', (staticRoot, dynamicRoot, p) => {
  buildArtisanQuarter(staticRoot,dynamicRoot,p,makeResident);
});
// These adjacent checkpoints face three different rooms in the same
// preparation-home row. Keep their production tour poses.
const preparationHomes = (staticRoot, dynamicRoot, p) =>
  buildLivingHomes(staticRoot,dynamicRoot,p,makeResident);
for (const room of ['workshop', 'kitchen', 'preparation']) {
  register(room, preparationHomes);
}

// These stops all belong to the authored City of Remembrance.
for (const room of ['avenue', 'cemetery', 'tomb', 'tombs', 'graves']) {
  register(room, buildCityOfRemembrance);
}

register('garden', (staticRoot, dynamicRoot, p) => {
  buildRemembranceGarden(staticRoot,dynamicRoot,p,(parent,x,y,z,h)=>candle(parent,p,x,y,z,h));
});

register('opera', (staticRoot, dynamicRoot, p) => {
  const plaza=new T.Group();
  plaza.position.set(58,UNDERWORLD_Y,-126);
  staticRoot.add(plaza);
  createAfterlifeTheatre(plaza,p);
});

register('street', streetBuilder);
register('threshold', streetBuilder);
register('crossing', buildLanternQuarter);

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
  if(ROOM_STOPS.includes(raw)||raw==='opera') return raw;
  return 'street';
}

/** Camera poses for each stop (default camera). */
export function defaultCamera(stopId){
  if(stopId==='opera') return {position:[...concertPosition],look:[...concertLook],fov:58};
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
  window.__qaReady = false;
  delete window.__qaInfo;
  delete window.__qaError;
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

  BUILDERS.get(resolvedRoom)(staticRoot, dynamicRoot, palette);

  staticRoot.updateMatrixWorld(true);
  dynamicRoot.updateMatrixWorld(true);

  // Use world bounds rather than mesh origins. Large paving parcels, floor
  // decks, and batched geometry can reach the camera from a distant origin.
  const camPosWorld = new T.Vector3(...camObj.position);
  const sphere = new T.Sphere();
  const radius = resolvedRoom==='opera' ? Math.max(roomRadius, 120) : roomRadius;
  const cullMeshes = (root) => {
    root.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      if (o instanceof T.InstancedMesh) {
        if (!o.boundingSphere) o.computeBoundingSphere();
        sphere.copy(o.boundingSphere);
      } else {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        sphere.copy(o.geometry.boundingSphere);
      }
      sphere.applyMatrix4(o.matrixWorld);
      if (sphere.center.distanceTo(camPosWorld) - sphere.radius > radius) o.visible = false;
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

  // A valid screenshot URL can still contain only the clear color.
  const sample = document.createElement('canvas');
  sample.width = 80;
  sample.height = 45;
  const context = sample.getContext('2d');
  if (context?.drawImage && context.getImageData) {
    context.drawImage(canvas, 0, 0, sample.width, sample.height);
    const pixels = context.getImageData(0, 0, sample.width, sample.height).data;
    const hasContent = pixels.some((value, index) => value !== pixels[index % 4]);
    if (!hasContent) throw new Error(`QA frame for ${resolvedRoom} contains only one color`);
  }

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
  try {
    runQA({room: ROOM, cam: CAM, quality: params.get('quality') ?? 'lowest', frame: FRAME});
  } catch (error) {
    window.__qaError = String(error);
    console.error('QA capture failed:', error);
  }
}
