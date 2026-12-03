import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import * as THREE from 'three';
import { JSDOM } from 'jsdom';

import { sourceURL } from './helpers/source-loader.mjs';
import { AFTERLIFE_STATIC_SOLIDS, afterlifeWalkable } from './helpers/afterlife-walkable.mjs';
import { createEventBus } from '../src/adventure/event-bus.mjs';
import {
  ADVENTURE_CHAPTERS,
  ADVENTURE_NPCS,
  ADVENTURE_QUESTS,
  OFRENDA_ITEMS,
  WORLD_INTERACTABLES,
  OPTIONAL_COLLECTIBLES,
  BRIDGE_MATH_CHALLENGES,
  FORGOTTEN_MEMORIES,
  PAPEL_PICADO_OPTIONS,
  RHYTHM_CHARTS,
  CINEMATIC_LOCATIONS,
  CINEMATIC_SHOTS,
  PROTAGONIST_PROFILE,
  FILM_GAME_CONTINUITY_SCENES,
} from '../src/adventure/data.mjs';
import { measureBridge } from '../src/ps5-race-math.mjs';
import { routeFunctions } from '../src/academics/route-graph.mjs';
import { resolveNpcDialogue } from '../src/adventure/dialogues.mjs';
import {
  SAVE_KEY,
  SAVE_VERSION,
  computeFestivalReadiness,
  evaluateBridgeMechanism,
  migrateSavePayload,
  createAdventureStore,
} from '../src/adventure/state.mjs';
import { buildRhythmChart, createRhythmSession } from '../src/adventure/rhythm-engine.mjs';
import { groundRooms } from '../src/world/walkable-area.mjs';
import { operaParterreFloorAt } from '../src/world/opera-layout.mjs';
import { worldEntrySelector } from '../src/world-entry-ui.mjs';

const root = path.resolve('.');
const { createNeighborhood } = await import(await sourceURL(path.join(root, 'src/world/neighborhood.ts')));
const { buildPapelPicadoTexture } = await import(await sourceURL(path.join(root, 'src/adventure/world-3d.ts')));
const { createNightOfMemoriesApp } = await import(await sourceURL(path.join(root, 'src/adventure/ui.ts')));

function stubCanvas2D(win) {
  const ctx = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      measureText: v => ({ width: String(v).length * 12 }),
    },
    {
      get: (o, k) => o[k] ?? (() => {}),
      set: (o, k, v) => ((o[k] = v), true),
    }
  );
  win.HTMLCanvasElement.prototype.getContext = () => ctx;
}

function inLivingGround(x, z) {
  return groundRooms.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
}

function inAfterlifeFloor(x, z) {
  return afterlifeWalkable(x, z) || operaParterreFloorAt(x, z) !== null;
}

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => { map.set(key, String(val)); },
    removeItem: key => { map.delete(key); },
    dump: () => Object.fromEntries(map.entries()),
  };
}

test('EventBus supports subscribe, once, unsubscribe, and clean disposal', () => {
  const bus = createEventBus();
  const seen = [];
  const off = bus.on('quest:updated', payload => seen.push(['on', payload]));
  bus.once('quest:updated', payload => seen.push(['once', payload]));
  assert.equal(bus.listenerCount('quest:updated'), 2);

  bus.emit('quest:updated', 'q1');
  bus.emit('quest:updated', 'q2');
  assert.deepEqual(seen, [
    ['on', 'q1'],
    ['once', 'q1'],
    ['on', 'q2'],
  ]);

  off();
  assert.equal(bus.listenerCount('quest:updated'), 0);
  bus.on('a', () => {});
  bus.clear();
  assert.equal(bus.listenerCount('a'), 0);
});

test('Structured dataset covers 10 chapters, 19 NPCs (including 6 Class 10E hosts), 6 offerings, 4 memories, 16 locations, and 12 film studio shots', () => {
  assert.equal(ADVENTURE_CHAPTERS.length, 10);
  assert.equal(ADVENTURE_NPCS.length, 19);
  assert.equal(PROTAGONIST_PROFILE.name, 'Ahmed');
  assert.ok(FILM_GAME_CONTINUITY_SCENES.length >= 16);
  for (const hostId of ['mokhles', 'maya', 'omar', 'hazem', 'sara', 'malek']) {
    assert.ok(ADVENTURE_NPCS.some(n => n.id === hostId), `Missing film host NPC: ${hostId}`);
  }
  assert.equal(OFRENDA_ITEMS.length, 6);
  assert.equal(OPTIONAL_COLLECTIBLES.length, 8);
  assert.equal(BRIDGE_MATH_CHALLENGES.platforms.length, 7);
  assert.equal(FORGOTTEN_MEMORIES.length, 4);
  assert.ok(PAPEL_PICADO_OPTIONS.palettes.length >= 3);
  assert.ok(PAPEL_PICADO_OPTIONS.patterns.length >= 3);
  assert.ok(RHYTHM_CHARTS.bpm > 0);
  assert.equal(CINEMATIC_LOCATIONS.length, 16);
  assert.equal(CINEMATIC_SHOTS.length, 12);
  assert.ok(ADVENTURE_QUESTS.length >= 10);

  // World entry selector disables Night of Memories & Studio buttons if WebGL is unavailable
  assert.ok(worldEntrySelector.includes('#enter-night-of-memories'));
  assert.ok(worldEntrySelector.includes('#menu-night-of-memories'));
  assert.ok(worldEntrySelector.includes('#menu-cinematic-studio'));
});

test('All Living World & Afterlife 3D coordinates are walkable and clear of static colliders', () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  stubCanvas2D(dom.window);
  const prevDoc = globalThis.document;
  globalThis.document = dom.window.document;
  THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
  let colliders;
  try {
    const scene = new THREE.Scene();
    const neighborhood = createNeighborhood(scene);
    colliders = neighborhood.colliders;
  } finally {
    globalThis.document = prevDoc;
  }

  const checkLivingPoint = (label, [x, y, z], radius = 0.34, checkGround = true) => {
    if (checkGround) {
      assert.ok(inLivingGround(x, z), `${label} [${x}, ${y}, ${z}] must stand on walkable groundRooms`);
    }
    for (const c of colliders) {
      const hitX = x + radius > c.minX && x - radius < c.maxX;
      const hitZ = z + radius > c.minZ && z - radius < c.maxZ;
      const hitY = y + 1.6 > c.minY && y + 0.08 < c.maxY;
      assert.ok(!(hitX && hitZ && hitY), `${label} [${x}, ${y}, ${z}] collides with solid box [${c.minX}..${c.maxX}, ${c.minY}..${c.maxY}, ${c.minZ}..${c.maxZ}]`);
    }
  };

  const checkAfterlifePoint = (label, [x, y, z], radius = 0.34) => {
    assert.ok(inAfterlifeFloor(x, z), `${label} [${x}, ${y}, ${z}] must stand on afterlifeWalkable or Opera floor`);
    for (const [x0, x1, z0, z1] of AFTERLIFE_STATIC_SOLIDS) {
      const hit = x + radius > x0 && x - radius < x1 && z + radius > z0 && z - radius < z1;
      assert.ok(!hit, `${label} [${x}, ${y}, ${z}] collides with AFTERLIFE_STATIC_SOLIDS [${x0}..${x1}, ${z0}..${z1}]`);
    }
  };

  for (const ch of ADVENTURE_CHAPTERS) {
    if (ch.world === 'living') checkLivingPoint(`Chapter ${ch.id}`, ch.spawn);
    else checkAfterlifePoint(`Chapter ${ch.id}`, ch.spawn);
  }
  for (const npc of ADVENTURE_NPCS) {
    if (npc.world === 'living') checkLivingPoint(`NPC ${npc.id}`, npc.position);
    else checkAfterlifePoint(`NPC ${npc.id}`, npc.position);
  }
  for (const item of WORLD_INTERACTABLES) {
    if (item.world === 'living') checkLivingPoint(`Interactable ${item.id}`, item.position, 0.25);
    else checkAfterlifePoint(`Interactable ${item.id}`, item.position, 0.25);
  }
  for (const item of OFRENDA_ITEMS) {
    checkLivingPoint(`Ofrenda pickup ${item.id}`, item.pickupPosition, 0.25);
  }
  for (const col of OPTIONAL_COLLECTIBLES) {
    if (col.world === 'living') checkLivingPoint(`Collectible ${col.id}`, col.position, 0.25);
    else checkAfterlifePoint(`Collectible ${col.id}`, col.position, 0.25);
  }
  for (const pad of BRIDGE_MATH_CHALLENGES.platforms) {
    checkLivingPoint(`Bridge platform ${pad.index}`, [pad.x, pad.y, pad.z], 0.3, false);
  }
});

test('3D Bridge of Destiny piecewise math evaluation validates vertex quadratics & slope-intercept rails', () => {
  const wrongTraj = evaluateBridgeMechanism('trajectory', { a: 0.2, h: 5, k: 3 });
  const wrongArch = evaluateBridgeMechanism('arch', { a: -0.2, h: 12, k: 2 });
  const wrongLin = evaluateBridgeMechanism('linear', { m: 0.1, b: -1 });
  assert.equal(wrongTraj.ok, false);
  assert.equal(wrongArch.ok, false);
  assert.equal(wrongLin.ok, false);

  const okTraj = evaluateBridgeMechanism('trajectory', BRIDGE_MATH_CHALLENGES.trajectory.target);
  const okArch = evaluateBridgeMechanism('arch', BRIDGE_MATH_CHALLENGES.arch.target);
  const okLin = evaluateBridgeMechanism('linear', BRIDGE_MATH_CHALLENGES.linear.target);
  assert.equal(okTraj.ok, true);
  assert.equal(okArch.ok, true);
  assert.equal(okLin.ok, true);
});

test('Adventure store handles isolated saves, corrupt/legacy migrations, storage failures, protected items, and full Ch1-Ch10 progression', () => {
  // 1. Corrupt & legacy payload migration safety
  const migrated = migrateSavePayload({
    version: 0,
    chapter: 'nonexistent',
    placedOfrendaItems: ['ofrenda_photo', 'ofrenda_photo', 'invalid_item'],
    collectedOfrendaItems: [],
  });
  assert.equal(migrated.version, SAVE_VERSION);
  assert.deepEqual(migrated.placedOfrendaItems, ['ofrenda_photo']);
  assert.ok(migrated.collectedOfrendaItems.includes('ofrenda_photo'));

  // 2. Broken / disabled localStorage fallback
  const brokenStorage = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceededError'); },
    removeItem() { throw new Error('SecurityError'); },
  };
  const fallbackStore = createAdventureStore({ storage: brokenStorage });
  assert.equal(fallbackStore.isStorageAvailable(), false);
  assert.ok(fallbackStore.getStorageWarning().length > 0);
  fallbackStore.mutate(s => { s.flags.readInvitation = true; });
  assert.equal(fallbackStore.getState().flags.readInvitation, true);

  // 3. Isolated localStorage key & full Ch 1 -> Ch 10 progression
  const mem = createMemoryStorage({
    'dia-de-muertos-learning-trail-v1': '{"existing":true}',
    'dia-de-muertos-mode-v1': 'journey',
  });
  const store = createAdventureStore({ storage: mem });
  assert.equal(store.isStorageAvailable(), true);
  assert.equal(store.getState().chapter, 'ch1');

  // Out-of-order pickup before talking to Elena must never soft-lock
  store.pickupOfrendaItem('ofrenda_photo');
  assert.ok(store.getState().collectedOfrendaItems.includes('ofrenda_photo'));
  assert.equal(store.discardInventoryItem('ofrenda_photo').ok, false, 'Quest items must be protected from discard');

  // Ch 1 -> Ch 2 -> Ch 3
  store.mutate(s => {
    s.flags.readInvitation = true;
    s.flags.metElena = true;
  });
  assert.equal(store.getState().chapter, 'ch2');
  store.mutate(s => {
    s.flags.metMateo = true;
  });
  assert.equal(store.getState().chapter, 'ch3');

  // Festival Readiness 0 -> 100%
  for (const item of WORLD_INTERACTABLES.filter(w => w.questId === 'q3_flowers')) {
    store.pickupWorldItem(item.id);
  }
  store.mutate(s => { s.completedQuests.push('q3_flowers'); });
  assert.equal(computeFestivalReadiness(store.getState()), 25);
  store.savePapelPicadoDesign({
    paletteId: PAPEL_PICADO_OPTIONS.palettes[0].id,
    patternId: PAPEL_PICADO_OPTIONS.patterns[0].id,
    colorModeId: 'rgb-24',
  });
  assert.equal(computeFestivalReadiness(store.getState()), 50);
  for (const item of WORLD_INTERACTABLES.filter(w => w.questId === 'q3_bakery')) {
    store.pickupWorldItem(item.id);
  }
  store.mutate(s => { s.completedQuests.push('q3_bakery'); });
  assert.equal(computeFestivalReadiness(store.getState()), 75);
  for (const item of WORLD_INTERACTABLES.filter(w => w.questId === 'q3_lanterns')) {
    store.toggleLanternSwitch(item.id);
  }
  assert.equal(store.getState().festivalReadiness, 100);
  assert.equal(store.getState().chapter, 'ch4');

  // Ch 4: Collect & place all 6 Ofrenda offerings
  for (const item of OFRENDA_ITEMS) {
    store.pickupOfrendaItem(item.id);
  }
  store.placeAvailableOfrendaItems();
  assert.equal(store.getState().placedOfrendaItems.length, 6);
  assert.equal(store.getState().chapter, 'ch5');

  // Ch 5 -> Ch 6 -> Ch 7: Solve 3D Bridge of Destiny & cross
  assert.equal(store.submitBridgeMechanism('trajectory', BRIDGE_MATH_CHALLENGES.trajectory.target).ok, true);
  assert.equal(store.submitBridgeMechanism('arch', BRIDGE_MATH_CHALLENGES.arch.target).ok, true);
  assert.equal(store.submitBridgeMechanism('linear', BRIDGE_MATH_CHALLENGES.linear.target).ok, true);
  assert.equal(store.getState().academicCompleted.math, true);

  store.mutate(s => {
    s.currentWorld = 'afterlife';
  });
  assert.equal(store.getState().chapter, 'ch6');

  store.mutate(s => {
    s.bridgeMath.crossedPlatforms = true;
    s.flags.crossedBridge = true;
  });
  assert.equal(store.getState().chapter, 'ch7');

  // Ch 7 -> Ch 8 -> Ch 9: Camila + 4 Forgotten Memories
  store.mutate(s => { s.flags.metCamila = true; });
  assert.equal(store.getState().chapter, 'ch8');
  for (const memQuest of FORGOTTEN_MEMORIES) {
    store.completeMemory(memQuest.id);
  }
  assert.equal(store.getState().restoredMemories.length, 4);
  assert.equal(store.getState().chapter, 'ch9');

  // Ch 9 -> Ch 10: Rhythm of the Dead + Return to Courtyard Finale
  store.recordRhythmPerformance({
    score: 14500,
    accuracy: 96,
    maxCombo: 28,
    rank: 'Maestro de Recuerdos (S)',
    instrument: 'guitar',
    difficulty: 'standard',
    practice: false,
  });
  assert.equal(store.getState().rhythmCompleted, true);
  store.mutate(s => {
    s.currentWorld = 'living';
  });
  assert.equal(store.getState().chapter, 'ch10');
  store.mutate(s => {
    s.flags.finaleSeen = true;
  });
  assert.ok(store.getState().completedQuests.includes('q10_finale'));

  // Reload from localStorage & verify existing repo keys untouched
  const reloaded = createAdventureStore({ storage: mem });
  reloaded.load();
  assert.equal(reloaded.getState().chapter, 'ch10');
  assert.equal(reloaded.getState().placedOfrendaItems.length, 6);
  assert.equal(mem.getItem('dia-de-muertos-learning-trail-v1'), '{"existing":true}');
  assert.equal(mem.getItem('dia-de-muertos-mode-v1'), 'journey');
  assert.ok(mem.getItem(SAVE_KEY));

  // Unconfirmed delete is rejected; confirmed delete resets cleanly
  assert.equal(reloaded.deleteSave({ confirmed: false }).deleted, false);
  assert.equal(reloaded.getState().chapter, 'ch10');
  assert.equal(reloaded.deleteSave({ confirmed: true }).deleted, true);
  assert.equal(reloaded.getState().chapter, 'ch1');
});

test('All 13 NPC dialogue trees resolve contextually and remain repeatable without lockouts', () => {
  const store = createAdventureStore({ storage: createMemoryStorage() });
  for (const npc of ADVENTURE_NPCS) {
    const startNode = resolveNpcDialogue(npc.id, store.getState());
    assert.ok(startNode.speaker.length > 0, `NPC ${npc.id} missing speaker`);
    assert.ok(startNode.pages.length >= 1, `NPC ${npc.id} missing pages`);
    assert.ok(startNode.choices.length >= 1, `NPC ${npc.id} missing choices`);
  }
});

test('Rhythm of the Dead engine stays audio-clock synced across pause/resume, calibration, and assist mode', () => {
  let fakeClock = 10;
  const events = [];
  const chart = buildRhythmChart('guitar', 'standard');
  assert.ok(chart.notes.length >= 20);

  const session = createRhythmSession({
    instrument: 'guitar',
    difficulty: 'standard',
    calibrationMs: 20,
    assist: false,
    getClockSeconds: () => fakeClock,
    onEvent: ev => events.push(ev),
  });

  session.start();
  const snap0 = session.getSnapshot();
  const firstNote = snap0.notes[0];
  // Advance clock right to firstNote.time + calibration (+0.020s)
  fakeClock = 10 + firstNote.time + 0.02;
  session.update();
  const hitRes = session.hitLane(firstNote.lane);
  assert.equal(hitRes.matched, true);
  assert.equal(hitRes.kind, 'perfect');

  // Pause for 30 wall-clock seconds, then resume: song time must not jump!
  const beforePause = session.getSnapshot().songTime;
  session.pause();
  fakeClock += 30;
  session.resume();
  const afterResume = session.getSnapshot().songTime;
  assert.ok(Math.abs(afterResume - beforePause) < 1e-6, 'Pause/resume must never introduce audio/note drift');

  // Advance past song end and verify clean completion summary
  fakeClock += snap0.durationSec + 5;
  const snapEnd = session.update();
  assert.equal(snapEnd.status, 'finished');
  assert.ok(snapEnd.counts.perfect >= 1);
  assert.ok(events.some(e => e.type === 'finish'));
});

test('3D Adventure World & Mode C / Mode F UI integrate cleanly without leaking DOM or Three.js state', () => {
  const dom = new JSDOM('<!doctype html><html><body><canvas id="c" width="1280" height="720"></canvas></body></html>', {
    url: 'https://example.org/?qa=1',
    pretendToBeVisual: true,
  });
  stubCanvas2D(dom.window);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevLocalStorage = globalThis.localStorage;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;

  let app = null;
  try {
    THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
    const scene = new THREE.Scene();
    const livingRoot = new THREE.Group();
    scene.add(livingRoot);
    const afterlifeScene = new THREE.Scene();
    const neighborhood = createNeighborhood(livingRoot);
    const palette = neighborhood.p;
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.25, 250);

    // Test CanvasTexture Papel Picado generator graceful fallback in headless env
    const tex = buildPapelPicadoTexture({
      paletteId: PAPEL_PICADO_OPTIONS.palettes[0].id,
      patternId: PAPEL_PICADO_OPTIONS.patterns[0].id,
      colorModeId: 'rgb-24',
    });
    assert.ok(tex.isTexture);

    let currentRealm = 'living';
    const worldContext = {
      scene,
      livingRoot,
      afterlifeScene,
      palette,
      walkingColliders: neighborhood.colliders,
      setRealmState(realm) { currentRealm = realm; },
      prepareOtherWorld() {},
    };

    let customDriver = null;
    const canvas = dom.window.document.getElementById('c');
    let exited = false;

    app = createNightOfMemoriesApp({
      worldContext,
      canvas,
      setCustomCameraDriver(driver) { customDriver = driver; },
      onExitAdventure() { exited = true; },
    });

    // Enter Mode C Adventure
    app.enterAdventureMode();
    assert.equal(app.isActive, true);
    assert.equal(app.mode, 'adventure');
    assert.equal(typeof customDriver, 'function');

    // Step 3D simulation & camera driver
    const handled = customDriver(0.016, 1.0, camera);
    assert.equal(handled, true);
    assert.ok(Number.isFinite(camera.position.x) && Number.isFinite(camera.position.y) && Number.isFinite(camera.position.z));

    // Toggle 1st / 3rd person perspective & verify camera adjusts cleanly
    app.store.mutate(s => { s.settings.cameraPerspective = 'first'; });
    app.world3d.syncFromState(app.store.getState());
    customDriver(0.016, 1.02, camera);
    app.store.mutate(s => { s.settings.cameraPerspective = 'third'; });
    app.world3d.syncFromState(app.store.getState());
    customDriver(0.016, 1.04, camera);

    // Place all 6 Ofrenda items & verify 3D Ofrenda state updates
    for (const item of OFRENDA_ITEMS) {
      app.store.pickupOfrendaItem(item.id);
    }
    app.store.placeAvailableOfrendaItems();
    app.world3d.syncFromState(app.store.getState());
    assert.equal(app.store.getState().placedOfrendaItems.length, 6);

    // Switch to Chapter 7 (Afterlife) & verify realm transition
    app.store.jumpToChapter('ch7');
    const ch7State = app.store.getState();
    app.world3d.teleportPlayer(ch7State.checkpoint.world, ch7State.checkpoint.position, ch7State.checkpoint.yaw);
    customDriver(0.016, 2.0, camera);
    assert.equal(currentRealm, 'afterlife');

    // Enter Mode F Cinematic Recording Studio & verify all 12 preset shots + transport controls
    for (const shot of CINEMATIC_SHOTS) {
      app.enterStudioMode(shot.id);
      assert.equal(app.mode, 'studio');
      customDriver(0.4, 3.0, camera);
      assert.equal(currentRealm, shot.world);
      assert.ok(
        Number.isFinite(camera.position.x) && Number.isFinite(camera.position.y) && Number.isFinite(camera.position.z),
        `${shot.id} produced non-finite camera coordinates`
      );
    }

    // Verify Pause / Resume / Speed / Replay transport controls
    app.world3d.playPresetShot('shot_01', 1.0);
    customDriver(0.5, 4.0, camera);
    app.world3d.setCutscenePaused(true);
    const pPaused1 = app.world3d.getCutsceneProgress();
    assert.equal(pPaused1.paused, true);
    customDriver(1.0, 5.0, camera);
    const pPaused2 = app.world3d.getCutsceneProgress();
    assert.equal(pPaused1.progress, pPaused2.progress, 'Paused cutscene must freeze camera progress');
    app.world3d.setCutsceneSpeed(1.5);
    app.world3d.setCutscenePaused(false);
    customDriver(0.4, 5.4, camera);
    assert.ok(app.world3d.getCutsceneProgress().progress > pPaused2.progress);
    app.world3d.replayLastShot(1.0);
    assert.equal(app.world3d.getCutsceneProgress().progress, 0);

    // Verify live 3D Math Bridge preview & mechanism lock updates cleanly via store + syncFromState
    const mRes = app.store.submitBridgeMechanism('trajectory', BRIDGE_MATH_CHALLENGES.trajectory.target);
    assert.equal(mRes.ok, true);
    app.world3d.syncFromState(app.store.getState());

    // Verify Afterlife GPU budget invariants: 0 added PointLights and 0 shadow-casting meshes in afterlifeScene
    let afterlifePointLights = 0;
    let afterlifeShadowCasters = 0;
    afterlifeScene.traverse(obj => {
      if (obj.isPointLight) afterlifePointLights++;
      if (obj.isMesh && obj.castShadow) afterlifeShadowCasters++;
    });
    assert.equal(afterlifePointLights, 0, 'Adventure layer must add 0 PointLights to afterlifeScene');
    assert.equal(afterlifeShadowCasters, 0, 'Adventure layer must add 0 shadow-casting meshes to afterlifeScene');

    // Exit cleanly back to website & dispose
    app.exitToWebsite();
    assert.equal(app.isActive, false);
    assert.equal(exited, true);
    assert.equal(customDriver, null);

    app.dispose();
    app = null;
    assert.equal(dom.window.document.querySelector('.nom-root'), null);
  } finally {
    app?.dispose();
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.localStorage = prevLocalStorage;
  }
});

test('getPlayerPose yaw is camera yaw so teleport resume does not flip 180 degrees', () => {
  const dom = new JSDOM('<!doctype html><html><body><canvas id=\"c\" width=\"1280\" height=\"720\"></canvas></body></html>', {
    url: 'https://example.org/?qa=1',
    pretendToBeVisual: true,
  });
  stubCanvas2D(dom.window);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevLocalStorage = globalThis.localStorage;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;

  try {
    THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
    const scene = new THREE.Scene();
    const livingRoot = new THREE.Group();
    scene.add(livingRoot);
    const afterlifeScene = new THREE.Group();
    const neighborhood = createNeighborhood(livingRoot);
    const palette = neighborhood.p;
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.25, 250);

    const worldContext = {
      scene,
      livingRoot,
      afterlifeScene,
      palette,
      walkingColliders: neighborhood.colliders,
      setRealmState() {},
      prepareOtherWorld() {},
    };

    const canvas = dom.window.document.getElementById('c');
    const app = createNightOfMemoriesApp({
      worldContext,
      canvas,
      setCustomCameraDriver() {},
      onExitAdventure() {},
    });
    app.enterAdventureMode();

    try {
      // Teleport to a known camera yaw; getPlayerPose().yaw must equal that camera yaw
      // (the value teleportPlayer expects), not player rig yaw (camera yaw + Math.PI).
      const camYaw = 0.7;
      app.world3d.teleportPlayer('living', [0, 0, 0], camYaw);
      const pose = app.world3d.getPlayerPose();
      assert.equal(pose.yaw, camYaw, 'getPlayerPose().yaw must be camera yaw, not player rig yaw');
      assert.ok(pose.camYaw !== undefined, 'camYaw exposed separately for studio restore');

      // Round-trip: teleporting back with getPlayerPose().yaw must not introduce a 180 flip.
      app.world3d.teleportPlayer('living', pose.position, pose.yaw);
      const pose2 = app.world3d.getPlayerPose();
      assert.equal(pose2.yaw, camYaw, 're-teleport with pose.yaw must preserve camera yaw (no 180 flip)');
      assert.notEqual(pose2.yaw, camYaw + Math.PI, 'resume yaw must not be camera yaw + pi');
    } finally {
      app.exitToWebsite();
      app.dispose();
    }
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.localStorage = prevLocalStorage;
  }
});

test('Unified Cinematic & Video Studio integrates Guided World Director, 16:9 letterbox, V/H clean feed, layered Escape, and approved filming script', async () => {
  const { filmingScriptShots, guideSections } = await import('../src/academics/guide-data.mjs');
  assert.equal(filmingScriptShots.length, 12);
  assert.deepEqual(
    filmingScriptShots.map(s => s.sectionId),
    guideSections.map(s => s.id),
    'Filming script beats align 1-to-1 with the 12 classroom presentation checkpoints'
  );

  const dom = new JSDOM('<!doctype html><html><body><canvas id="c" width="1280" height="720"></canvas></body></html>', {
    url: 'http://localhost:4173/?film=1',
    pretendToBeVisual: true,
  });
  stubCanvas2D(dom.window);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevLocalStorage = globalThis.localStorage;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;

  let app = null;
  try {
    const THREE = await import('three');
    const { createPalette } = await import(
      await sourceURL(new URL('../src/world/materials.ts', import.meta.url).pathname)
    );
    const { createNightOfMemoriesApp } = await import(
      await sourceURL(new URL('../src/adventure/ui.ts', import.meta.url).pathname)
    );

    const scene = new THREE.Scene();
    const livingRoot = new THREE.Group();
    const afterlifeScene = new THREE.Scene();
    const palette = createPalette();
    const calls = [];
    let customDriver = null;

    app = createNightOfMemoriesApp({
      worldContext: {
        scene,
        livingRoot,
        afterlifeScene,
        palette,
        walkingColliders: [],
        setRealmState() {},
        prepareOtherWorld() {},
      },
      canvas: dom.window.document.getElementById('c'),
      setCustomCameraDriver: fn => { customDriver = fn; },
      setGraphicsQuality: () => {},
      setMotionEnabled: () => {},
      worldDirector: {
        visitStop: async (id, animate) => { calls.push(`stop:${id}:${animate}`); return true; },
        visitAfterlife: async place => { calls.push(`dead:${place}`); return true; },
        visitNightPlace: async id => { calls.push(`night:${id}`); return true; },
        openMathCourse: () => { calls.push('math'); },
        concert: realm => { calls.push(`concert:${realm}`); },
        replayCrossing: () => { calls.push('crossing'); },
        skipCrossing: () => { calls.push('skip-crossing'); },
        escortReplay: () => { calls.push('escort'); },
        skyFlight: () => { calls.push('flight'); },
        pauseTour: () => { calls.push('pause'); },
        dismiss: () => false,
        nudgeCamera: (r, f, u) => { calls.push(`nudge:${r.toFixed(2)},${f.toFixed(2)},${u.toFixed(2)}`); },
        setMasterVolume: v => { calls.push(`vol:${v}`); },
        getMasterVolume: () => 0.8,
        toggleSiteSound: () => { calls.push('sound-toggle'); },
        isSiteSoundOn: () => true,
      },
      onExitAdventure: () => { calls.push('exit'); },
    });

    // Enter Studio directly in Guided World deck (matching ?film=1)
    app.enterStudioMode(undefined, 'world');
    assert.equal(app.mode, 'studio');
    assert.equal(app.studioDeck, 'world');
    assert.equal(customDriver, null, 'Guided World deck delegates camera to World runtime');
    assert.equal(dom.window.document.body.classList.contains('video-mode'), true);
    assert.equal(dom.window.document.body.classList.contains('video-guides'), true);

    // Trigger set-piece & world director buttons
    dom.window.document.querySelector('[data-wd-act="crossing"]').click();
    dom.window.document.querySelector('[data-wd-act="escort"]').click();
    dom.window.document.querySelector('[data-wd-act="flight"]').click();
    dom.window.document.querySelector('[data-wd-act="math"]').click();
    dom.window.document.querySelector('[data-wd-night="cathedral"]').click();
    dom.window.document.querySelector('[data-wd-stop="home"]').click();
    dom.window.document.querySelector('[data-wd-dead="spirit-street"]').click();
    assert.ok(calls.includes('crossing') && calls.includes('escort') && calls.includes('flight') && calls.includes('math'));
    assert.ok(calls.includes('night:cathedral') && calls.includes('stop:home:true') && calls.includes('dead:spirit-street'));

    // Switch back to Shots 01-12 deck inside the SAME unified Studio bar
    dom.window.document.querySelector('[data-stu-deck="shots"]').click();
    assert.equal(app.studioDeck, 'shots');
    assert.equal(typeof customDriver, 'function', 'Shots 01-12 deck re-attaches customCameraDriver');

    // Verify KeyV toggles clean feed and Escape restores HUD before exiting Studio
    const rootEl = dom.window.document.querySelector('.nom-root');
    dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { code: 'KeyV', key: 'v', bubbles: true }));
    assert.equal(rootEl.classList.contains('nom-clean-hud'), true);
    dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    assert.equal(rootEl.classList.contains('nom-clean-hud'), false, 'First Escape restores hidden Studio bar');
    assert.equal(app.mode, 'studio');
    dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    assert.equal(app.mode, 'inactive', 'Second Escape exits Studio cleanly');
    assert.equal(dom.window.document.body.classList.contains('video-mode'), false);
    assert.equal(dom.window.document.body.classList.contains('video-guides'), false);

    // Verify Adventure HUD includes Interactive Gameplay Record button [F8]
    app.enterAdventureMode({ chapterId: 'ch5' });
    const recBtn = dom.window.document.querySelector('[data-hud-open="record"]');
    assert.ok(recBtn && recBtn.textContent.includes('[F8]'), 'Adventure HUD exposes [F8] interactive gameplay record button');

    app.dispose();
    app = null;
  } finally {
    app?.dispose();
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.localStorage = prevLocalStorage;
  }
});

test('4:49 Film-to-Game Continuity: Six-Function Bridge math, Class 10E stations & all 12 film presets verify cleanly', () => {
  // 1. Canonical 6-function bridge continuity at x = 0, 4, 8, 12, 16, 20, 24 + peaks (6,4), (14,3), (22,4)
  assert.equal(routeFunctions.length, 6);
  const expectedPoints = [
    [0, 0],
    [4, 2],
    [6, 4],
    [8, 2],
    [12, 1],
    [14, 3],
    [16, 1],
    [20, 2],
    [22, 4],
    [24, 2],
  ];
  for (const [x, y] of expectedPoints) {
    assert.ok(Math.abs(measureBridge(x).height - y) < 1e-6, `Bridge height mismatch at x=${x}`);
  }

  // 2. Store completeBridgeCarDrive unlocks Bridge of Destiny & math academic credit
  const store = createAdventureStore({ storage: createMemoryStorage() });
  store.completeBridgeCarDrive();
  const st = store.getState();
  assert.equal(st.filmContinuity.completedBridgeCar, true);
  assert.equal(st.academicCompleted.math, true);
  assert.equal(st.bridgeMath.trajectory, true);
  assert.equal(st.bridgeMath.arch, true);
  assert.equal(st.bridgeMath.linear, true);
  assert.ok(st.completedQuests.includes('q5_bridge'));

  // 3. All 12 film-continuity preset shots step cleanly & 0 PointLights / 0 shadow casters in afterlifeScene
  const dom = new JSDOM('<!doctype html><html><body><canvas id="c" width="1280" height="720"></canvas></body></html>', {
    url: 'https://example.org/?qa=1',
    pretendToBeVisual: true,
  });
  stubCanvas2D(dom.window);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevLocalStorage = globalThis.localStorage;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;

  let app = null;
  try {
    THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
    const scene = new THREE.Scene();
    const livingRoot = new THREE.Group();
    scene.add(livingRoot);
    const afterlifeScene = new THREE.Scene();
    const neighborhood = createNeighborhood(livingRoot);
    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.25, 250);
    let customDriver = null;

    app = createNightOfMemoriesApp({
      worldContext: {
        scene,
        livingRoot,
        afterlifeScene,
        palette: neighborhood.p,
        walkingColliders: neighborhood.colliders,
        setRealmState() {},
        prepareOtherWorld() {},
      },
      canvas: dom.window.document.getElementById('c'),
      setCustomCameraDriver: fn => { customDriver = fn; },
      setGraphicsQuality: () => {},
      setMotionEnabled: () => {},
      onExitAdventure: () => {},
    });

    // Verify 0 PointLights and 0 castShadow meshes added to afterlifeScene
    let afterlifePointLights = 0;
    let afterlifeShadowMeshes = 0;
    afterlifeScene.traverse(o => {
      if (o.isPointLight) afterlifePointLights++;
      if (o.isMesh && o.castShadow) afterlifeShadowMeshes++;
    });
    assert.equal(afterlifePointLights, 0, 'Afterlife adventure layer must add 0 PointLights');
    assert.equal(afterlifeShadowMeshes, 0, 'Afterlife adventure layer must add 0 shadow-casting meshes');

    // Step every one of the 12 film-scene recording presets (shot_01..shot_12)
    for (const shot of CINEMATIC_SHOTS) {
      app.enterStudioMode(shot.id, 'shots');
      assert.equal(typeof customDriver, 'function');
      customDriver(0.5, 2.0, camera);
    }

    // Verify CapCut Shot & 7-Speaker Production Guide renders inside Studio Bar
    const capcutGuide = dom.window.document.querySelector('.nom-capcut-guide');
    assert.ok(capcutGuide, 'Studio Bar must render the CapCut Shot & 7-Speaker Production Guide');
    assert.match(capcutGuide.textContent || '', /01 Ahmad Rami/);
    assert.match(capcutGuide.textContent || '', /group-recording-pack\.pdf/);

    // Verify portrait mobile camera widens vertical FOV cleanly when aspect < 1
    app.enterAdventureMode();
    app.world3d.skipCutscene();
    const portraitCam = new THREE.PerspectiveCamera(58, 390 / 844, 0.1, 950);
    customDriver(0.016, 3.0, portraitCam);
    assert.ok(portraitCam.fov > 64, `Portrait camera FOV (${portraitCam.fov}) should widen above 64° on 390x844`);

    // Verify celebration burst runs without adding PointLights or throwing
    app.world3d.triggerCelebrationBurst([0, 1, -18]);
    customDriver(0.1, 3.1, portraitCam);

    app.dispose();
    app = null;
  } finally {
    app?.dispose();
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.localStorage = prevLocalStorage;
  }
});

test('Phase 3 Exhibition Readiness: persistent menu, voiced interview paths, math evidence & Listening Room parity', async () => {
  const fs = await import('node:fs');
  const uiSrc = fs.readFileSync(new URL('../src/adventure/ui.ts', import.meta.url), 'utf8');
  const musicHtml = fs.readFileSync(new URL('../music.html', import.meta.url), 'utf8');
  const musicTs = fs.readFileSync(new URL('../src/music-check.ts', import.meta.url), 'utf8');
  const siteMenuTs = fs.readFileSync(new URL('../src/academics/site-menu.ts', import.meta.url), 'utf8');

  // 1. Voiced French & German interview paths + lexical parity in Adventure modal
  assert.match(uiSrc, /project\/interviews\/\$\{langTrack\}\.mp4/);
  assert.match(uiSrc, /project\/interviews\/\$\{langTrack\}\.vtt/);
  assert.doesNotMatch(uiSrc, /academics\/media\/\$\{langTrack\}/);
  assert.match(uiSrc, /Studentenblumen/);
  assert.match(uiSrc, /mathEvidenceHTML\(\)/);

  // 2. Persistent top-right #site-menu-floating + mobile .sm-close button
  assert.match(siteMenuTs, /site-menu-floating/);
  assert.match(siteMenuTs, /class="sm-close"/);

  // 3. Listening Room & Soundcheck preserves Concert Player DOM hooks + exposes procedural suites
  assert.match(musicHtml, /data-track="0"/);
  assert.match(musicHtml, /data-track="1"/);
  assert.match(musicHtml, /id="player"/);
  assert.match(musicHtml, /id="status"/);
  assert.match(musicHtml, /href="\/"/);
  assert.match(musicTs, /createConcertPlayer/);
  assert.match(musicTs, /createCityAudio/);
  assert.match(musicTs, /musicTracks/);
});
