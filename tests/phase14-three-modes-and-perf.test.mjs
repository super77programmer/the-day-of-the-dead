import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import * as T from 'three';

const root = path.resolve(import.meta.dirname, '..');
const urls = new Map();

async function sourceURL(file) {
  if (urls.has(file)) return urls.get(file);
  if (path.extname(file) === '.json') {
    const url = 'data:text/javascript;base64,' + Buffer.from('export default ' + await readFile(file, 'utf8')).toString('base64');
    urls.set(file, url);
    return url;
  }
  let code = ts.transpileModule(await readFile(file, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  for (const spec of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m => m[1]))) {
    const resolved = spec.startsWith('.')
      ? await sourceURL([
          path.resolve(path.dirname(file), spec),
          path.resolve(path.dirname(file), `${spec}.ts`),
          path.resolve(path.dirname(file), `${spec}.mjs`),
        ].find(f => existsSync(f)))
      : import.meta.resolve(spec);
    code = code.replaceAll(`'${spec}'`, `'${resolved}'`).replaceAll(`"${spec}"`, `"${resolved}"`);
  }
  const url = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  urls.set(file, url);
  return url;
}

const context = new Proxy(
  { createLinearGradient: () => ({ addColorStop() {} }), measureText: value => ({ width: String(value).length * 12 }) },
  { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => (o[k] = v, true) },
);
globalThis.document ??= {
  createElement: () => ({ width: 512, height: 512, getContext: () => context }),
  createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {} }),
};
globalThis.window ??= {
  addEventListener() {},
  removeEventListener() {},
};
T.TextureLoader.prototype.load = function () { return new T.Texture(); };

const { createPalette } = await import(await sourceURL(path.join(root, 'src/world/materials.ts')));
const { createWorldOfTheDead } = await import(await sourceURL(path.join(root, 'src/world/world-of-the-dead.ts')));
const { createLearningObjects } = await import(await sourceURL(path.join(root, 'src/world/learning-objects.ts')));
const { exhibitLocations } = await import(path.join(root, 'src/world/exhibit-model.mjs'));

test('Three exploration modes, project-hud placement, and game.html deliverables resolve cleanly', async () => {
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  const projectTs = await readFile(path.join(root, 'src/project-adventure.ts'), 'utf8');
  const projectCss = await readFile(path.join(root, 'src/project-adventure.css'), 'utf8');
  const runtimeTs = await readFile(path.join(root, 'src/world/runtime.ts'), 'utf8');
  const gamePageTs = await readFile(path.join(root, 'src/game-page.ts'), 'utf8');
  const worldDataMjs = await readFile(path.join(root, 'src/world-learning-data.mjs'), 'utf8');

  assert.ok(mainTs.includes('Guided journey') && mainTs.includes('id="enter-guided"'));
  assert.ok(mainTs.includes('Academic 3D Journey') && mainTs.includes('id="enter-world-game"'));
  assert.ok(mainTs.includes('Free exploration') && mainTs.includes('id="skip-intro"'));
  assert.ok(!projectTs.includes("document.querySelector('.intro-actions')!.prepend"), 'no duplicate button injected into .intro-actions');
  assert.ok(projectCss.includes('left:50%') && projectCss.includes('body:not(.study-game-mode) #project-hud{display:none}'), '#project-hud avoids top-right #concert-player and hides outside study-game-mode');
  assert.ok(runtimeTs.includes('prepareFirstView') && runtimeTs.includes('renderer.compileAsync(scene,camera)'), 'runtime warms the initial visible view before entry');
  assert.ok(runtimeTs.includes('lastGuideVis') && runtimeTs.includes('lastSpatialText'), 'runtime caches repeated dataset DOM writes');

  const refMatches = [...`${gamePageTs}\n${worldDataMjs}\n${projectTs}`.matchAll(/\/project\/([A-Za-z0-9_.-]+)/g)];
  assert.ok(refMatches.length >= 10);
  for (const [, relFile] of refMatches) {
    assert.ok(existsSync(path.join(root, 'public/project', relFile)), `public/project/${relFile} exists`);
  }
});

test('Learning exhibits toggle cleanly between world-only mode and world+game mode', () => {
  const scene = new T.Scene();
  const host = { clientWidth: 1280, clientHeight: 720, dataset: {} };
  const canvas = { addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) };
  const studies = createLearningObjects(scene, host, canvas, {
    request() {}, change() {}, piece() {}, answer() { return 'inactive'; }, activityAnswer() {},
  });

  const mathLoc = exhibitLocations.find(l => l.id === 'math');
  const nearCam = new T.PerspectiveCamera(50, 16 / 9, 0.1, 200);
  nearCam.position.set(mathLoc.position[0], mathLoc.position[1] + 1.5, mathLoc.position[2] + 1.5);

  assert.equal(studies.enabled, false, 'study exhibits start disabled for pure world modes');
  assert.equal(studies.nearby(nearCam), null, 'no inspect prompt appears while studyMode is off');
  const rootBoards = scene.getObjectByName('Town learning collection');
  assert.ok(rootBoards && rootBoards.children.every(b => !b.visible), 'all 9 physical plaques start hidden');

  studies.setEnabled(true);
  assert.equal(studies.enabled, true);
  assert.ok(rootBoards.children.every(b => b.visible), 'all 9 physical plaques show when studyMode is enabled');
  assert.equal(studies.nearby(nearCam)?.id, 'math', 'nearby() detects math exhibit within 3.8m when enabled');

  studies.setEnabled(false);
  assert.equal(studies.nearby(nearCam), null);
  assert.ok(rootBoards.children.every(b => !b.visible));
  studies.dispose();
});

test('World of the Dead static batching keeps draw objects compact and disables expensive shadow maps', () => {
  const scene = new T.Scene();
  const wotd = createWorldOfTheDead(scene, createPalette());
  wotd.setVisible(true);

  // Budget static scene growth per district, including its articulated keeper.
  // An expanded city cannot be fairly measured against the former five-shop
  // total, but each independently batched shop must stay bounded.
  const shops = wotd.root.children.filter(o => o.name.endsWith(' · open interior'));
  assert.equal(shops.length, 10);
  const draws = root => { let n = 0; root.traverseVisible(o => { if (o.isMesh || o.isPoints) n++; }); return n; };
  let shopDraws = 0;
  for (const shop of shops) {
    const count = draws(shop); shopDraws += count;
    assert.ok(count < 55, `${shop.name} exceeds its 55-object batch budget: ${count}`);
  }
  // The market hall is one more independently batched and culled building, with its own bound
  // (tests/gran-mercado.test.mjs also caps its triangles); the shared city keeps its old limit.
  const hall = wotd.root.children.find(o => o.name === 'Gran Mercado de las Ofrendas · market hall');
  assert.ok(hall, 'market hall exists');
  const hallDraws = draws(hall);
  assert.ok(hallDraws <= 80, `market hall exceeds its 80-object batch budget: ${hallDraws}`);
  // Measured on the reconciled world: 1221 shared draw objects, up from main's 1183 because this branch
  // adds the Gran Teatro's street front (10), the cross-street mariachi band (20), the opera drape and its
  // Día de Muertos dressing (7) and two new street facades. The bound keeps the same intent as before -
  // a regression guard with a few percent of headroom, not a number restated from measurement.
  const sharedDraws = draws(wotd.root) - shopDraws - hallDraws;
  assert.ok(sharedDraws < 1280, `shared city geometry remains bounded, got ${sharedDraws}`);
  let shadowCasters = 0;
  wotd.root.traverse(obj => { if ((obj.isMesh || obj.isPoints) && obj.castShadow) shadowCasters++; });
  assert.equal(shadowCasters, 0, 'World of the Dead avoids unnecessary shadow caster overhead');

  // Preserve the original draw budget for actual camera views, not the sum of
  // every mutually distant destination before the first culling update.
  const camera = new T.PerspectiveCamera(58, 16 / 9, .08, 950), frustum = new T.Frustum();
  for (const [position, look] of [
    [[58,83.75,-117.5],[58,84.5,-133.5]],
    [[86,83.75,-117],[86,85,-138]],
    [[76,83.75,-146],[76,83,-151]],
  ]) {
    camera.position.fromArray(position); camera.lookAt(...look); camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    wotd.update(1,true,1,1,0,1,camera.position,0,frustum); scene.updateMatrixWorld(true);
    let visibleDraws=0;
    wotd.root.traverseVisible(o=>{if((o.isMesh||o.isPoints)&&(!o.frustumCulled||frustum.intersectsObject(o)))visibleDraws++;});
    assert.ok(visibleDraws < 1320, `Expected < 1320 in-view draw objects, got ${visibleDraws}`);
  }
  for (const name of [
    'CalaveraThreshold',
    'Afterlife Sky Overlook',
    'World of the Dead Arrival Terrace',
    'Grand Afterlife Plaza',
    'Gran Alebrije Guardián',
    'Afterlife opera singer',
    'Afterlife lead guitarist',
    'Afterlife mariachi musician',
    'Afterlife marigold parade float',
  ]) {
  assert.ok(wotd.root.getObjectByName(name), `Required landmark '${name}' survives batching`);
  }
  wotd.dispose();
});

test('Living town trims off-frustum/tiny shadow casters and keeps desktop glow optional', async () => {
  const { renderProfile } = await import('../src/render-policy.mjs');
  assert.equal(renderProfile({ width: 1440, height: 900, dpr: 2, quality: 'auto' }).bloom, false, 'automatic profile prioritizes frame pacing without postprocessing');
  assert.equal(renderProfile({ width: 1440, height: 900, dpr: 2, quality: 'balanced' }).bloom, true, 'desktop balanced profile enables subtle glow');
  assert.equal(renderProfile({ width: 1440, height: 900, dpr: 2, quality: 'low' }).bloom, false, 'low quality disables bloom');
  assert.equal(renderProfile({ width: 390, height: 844, dpr: 3, coarse: true, quality: 'auto' }).bloom, false, 'coarse mobile skips postprocess bloom');

  const { createNeighborhood } = await import(await sourceURL(path.join(root, 'src/world/neighborhood.ts')));
  const scene = new T.Scene();
  createNeighborhood(scene);
  let shadowCasters = 0;
  let shadowTris = 0;
  scene.traverse(obj => {
    if ((obj.isMesh || obj.isInstancedMesh) && obj.castShadow) {
      shadowCasters++;
      const t = ((obj.geometry.index ? obj.geometry.index.count : obj.geometry.attributes.position.count) / 3);
      shadowTris += obj.isInstancedMesh ? t * obj.count : t;
    }
  });
  assert.ok(shadowCasters > 100 && shadowCasters < 750, `Expected bounded architectural shadow casters (100..750), got ${shadowCasters}`);
  assert.ok(shadowTris < 850000, `Expected trimmed shadow triangles (< 850k), got ${Math.round(shadowTris)}`);
});

test('Auto-started minimized non-overlapping music dock, crisp MSAA/bloom/fog, decorated living room, and remade upstairs (DDE 6 kept)', async () => {
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  const controlsCss = await readFile(path.join(root, 'src/immersive-controls.css'), 'utf8');
  const runtimeTs = await readFile(path.join(root, 'src/world/runtime.ts'), 'utf8');
  const neighborhoodTs = await readFile(path.join(root, 'src/world/neighborhood.ts'), 'utf8');
  const upperTs = await readFile(path.join(root, 'src/world/upper-home.ts'), 'utf8');
  const entranceTs = await readFile(path.join(root, 'src/world/entrance-home.ts'), 'utf8');

  assert.ok(mainTs.includes('class="concert-dock-player minimized"'), '#concert-player starts minimized');
  assert.ok(mainTs.includes("$('#skip-intro').onclick=")&&mainTs.includes('autoStartEntrySoundtrack();jumpTo'), 'music starts from an explicit entrance gesture');
  assert.ok(mainTs.includes('playConcertMusic(0,true)'), 'autoStartEntrySoundtrack launches minimized');
  assert.ok(mainTs.includes('createConcertPlayer'), 'one native media owner controls the soundtrack');
  assert.ok(controlsCss.includes('right:64px;transform:none'), '#concert-player moves clear of bottom-left #visit-dock inside town');
  assert.ok(runtimeTs.includes('samples:msaaSamples') && runtimeTs.includes('.62,.96') && runtimeTs.includes('.0038'), 'runtime uses MSAA composer, a bloom threshold just under white so flames and halos glow, and crisp fog density');
  assert.ok(runtimeTs.includes('probeGraphicsBackend')&&runtimeTs.includes('contextAntialias(graphicsBackend)')&&runtimeTs.includes('host.dataset.antialias'),
    'the runtime skips MSAA only after positively identifying a software renderer and exposes the decision for verification');
  assert.ok(neighborhoodTs.includes('camera.z>-26.5&&camera.z<-3.0'), 'inVilla lighting dynamically illuminates entrance, parlor, dining, and upstairs');
  for (const feature of ['Parlor wrought-iron chandelier', 'Parlor south credenza', 'Parlor corner bookcase', 'Entrance zaguan chandelier', 'Salon chandelier', 'Girl playing piano in music salon']) {
    assert.ok(entranceTs.includes(feature), `Entrance & living room retains ${feature}`);
  }
  for (const feature of ['Playroom architectural media feature wall', 'Playroom woven brass chandelier', 'Master bedroom colonial chandelier', 'Shared lounge stained-glass chandelier', 'Stairwell brass lantern chandelier', 'Upstairs west study and craft wing', 'DDE']) {
    assert.ok(upperTs.includes(feature), `Remade upstairs retains ${feature}`);
  }
});
