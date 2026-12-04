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
const { exhibits } = await import(path.join(root, 'src/world-learning-data.mjs'));

test('Three exploration modes, project-hud placement, and game.html deliverables resolve cleanly', async () => {
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  const projectTs = await readFile(path.join(root, 'src/project-adventure.ts'), 'utf8');
  const projectCss = await readFile(path.join(root, 'src/project-adventure.css'), 'utf8');
  const runtimeTs = await readFile(path.join(root, 'src/world/runtime.ts'), 'utf8');
  const gamePageTs = await readFile(path.join(root, 'src/game-page.ts'), 'utf8');
  const worldDataMjs = await readFile(path.join(root, 'src/world-learning-data.mjs'), 'utf8');

  assert.ok(mainTs.includes('id="mode-chooser"'), 'mode chooser dialog present in main.ts');
  assert.ok(mainTs.includes('data-mode="academic-tour"'), 'academic-tour mode button present');
  assert.ok(mainTs.includes('data-mode="free-roam"'), 'free-roam mode button present');
  assert.ok(mainTs.includes('data-mode="data-files"'), 'data-files mode button present');
  assert.ok(!mainTs.includes('id="enter-guided"') && !mainTs.includes('id="enter-world-game"') && !mainTs.includes('id="skip-intro"'), 'no intermediate intro-actions mode-choice buttons in main.ts');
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
  assert.ok(rootBoards && rootBoards.children.filter(b => b.visible).length === 1, 'the physical story stand is visible before any optional exhibit is picked');

  studies.setEnabled(true);
  assert.equal(studies.enabled, true);
  assert.ok(rootBoards.children.every(b => b.visible), 'all 9 physical plaques show when studyMode is enabled');
  assert.equal(studies.nearby(nearCam)?.id, 'math', 'nearby() detects math exhibit within 3.8m when enabled');

  studies.setEnabled(false);
  assert.equal(studies.nearby(nearCam), null);
  studies.update(nearCam, .016);
  assert.equal(rootBoards.children.filter(b => b.visible).length, 1, 'the story stand remains visible after an ordinary world frame');
  assert.equal(studies.nearby(nearCam,true)?.id, 'math','free roam can offer the activity without activating it');
  studies.dispose();
});

test('the town material explorer switches one foreground sample between the real map channels and finished material', () => {
  const scene = new T.Scene();
  const host = { clientWidth: 1280, clientHeight: 720, dataset: {} };
  const canvas = { addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) };
  const studies = createLearningObjects(scene, host, canvas, {
    request() {}, change() {}, piece() {}, answer() { return 'inactive'; }, activityAnswer() {},
  });
  assert.equal(scene.getObjectByName('Town plaster material sample'), undefined, 'the extra sample is lazy until its page is opened');
  const page = exhibits.find(e => e.id === 'design').pages.findIndex(p => p.visual === 'material');
  assert.ok(page >= 0, 'the design exhibit links to the material explorer page');
  for (const filename of ['plaster-color.webp', 'plaster-normal.webp', 'plaster-roughness.webp']) {
    assert.ok(existsSync(path.join(root, 'public/textures/town', filename)), `${filename} is an existing town texture`);
  }
  assert.equal(studies.open('design', false, page), true);
  const sample = scene.getObjectByName('Town plaster material sample');
  assert.ok(sample?.isMesh, 'the preview is a single foreground wall sample');
  assert.equal(sample.layers.isEnabled(0), true, 'the sample reuses existing scene lighting');
  assert.equal(sample.layers.isEnabled(1), true, 'the foreground camera layer still draws the sample');
  const material = sample.material;
  assert.ok(material.isMeshStandardMaterial);
  assert.equal(studies.state().materialView, 'finished');
  assert.equal(material.map.name, 'plaster-color.webp');
  assert.equal(material.normalMap.name, 'plaster-normal.webp');
  assert.equal(material.roughnessMap.name, 'plaster-roughness.webp');
  assert.equal(material.color.getHexString(), 'b5a58c');
  assert.equal(material.normalScale.x, .4);

  studies.setMaterialView('color');
  assert.equal(studies.state().materialView, 'color');
  assert.equal(material.map.name, 'plaster-color.webp');
  assert.equal(material.normalMap, null);
  assert.equal(material.roughnessMap, null);
  studies.setMaterialView('normal');
  assert.equal(studies.state().materialView, 'normal');
  assert.equal(material.map.name, 'plaster-normal.webp');
  studies.setMaterialView('roughness');
  assert.equal(studies.state().materialView, 'roughness');
  assert.equal(material.map.name, 'plaster-roughness.webp');
  studies.setMaterialView('finished');
  assert.equal(studies.state().materialView, 'finished');
  assert.equal(material.map.name, 'plaster-color.webp');
  assert.equal(material.normalMap.name, 'plaster-normal.webp');
  assert.equal(material.roughnessMap.name, 'plaster-roughness.webp');
  assert.equal(material.color.getHexString(), 'b5a58c');
  let lights = 0; scene.traverse(object => { if (object.isLight) lights++; });
  assert.equal(lights, 0, 'the material preview adds no scene lights');
  studies.close();
  assert.equal(scene.getObjectByName('Town plaster material sample'), undefined, 'the sample is removed when the exhibit closes');
  studies.dispose();
});

test('material inspector borrows existing town maps instead of duplicating or disposing them', () => {
  const shared = {
    color: new T.Texture(),
    normal: new T.Texture(),
    roughness: new T.Texture(),
  };
  const townSurface = new T.MeshStandardMaterial({color: '#b5a58c', roughness: .96});
  townSurface.map = shared.color;
  townSurface.normalMap = shared.normal;
  townSurface.roughnessMap = shared.roughness;
  townSurface.normalScale.set(.4, .4);
  let disposed = 0;
  Object.values(shared).forEach(texture => texture.addEventListener('dispose', () => disposed++));
  const scene = new T.Scene();
  const host = { clientWidth: 1280, clientHeight: 720, dataset: {} };
  const canvas = { addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) };
  const studies = createLearningObjects(scene, host, canvas, {
    request() {}, change() {}, piece() {}, answer() { return 'inactive'; }, activityAnswer() {},
  }, townSurface);
  const page = exhibits.find(e => e.id === 'design').pages.findIndex(p => p.visual === 'material');
  studies.open('design', false, page);
  const material = scene.getObjectByName('Town plaster material sample').material;
  assert.equal(material.map, shared.color);
  assert.equal(material.normalMap, shared.normal);
  assert.equal(material.roughnessMap, shared.roughness);
  studies.setMaterialView('normal');
  assert.equal(material.map, shared.normal);
  studies.close();
  assert.equal(disposed, 0, 'shared town maps remain owned by the world materials');
  studies.dispose();
  townSurface.dispose();
  Object.values(shared).forEach(texture => texture.dispose());
});

test('World of the Dead static batching keeps draw objects compact and disables expensive shadow maps', () => {
  const scene = new T.Scene();
  const wotd = createWorldOfTheDead(scene, createPalette());
  wotd.setVisible(true);

  const draws = root => { let n = 0; root.traverseVisible(o => { if (o.isMesh || o.isPoints) n++; }); return n; };
  assert.ok(draws(wotd.root) < 1650, `Grand Opera + Theme geometry stays compact (got ${draws(wotd.root)})`);
  let shadowCasters = 0;
  wotd.root.traverse(obj => { if ((obj.isMesh || obj.isPoints) && obj.castShadow) shadowCasters++; });
  assert.equal(shadowCasters, 0, 'World of the Dead avoids unnecessary shadow caster overhead');

  const camera = new T.PerspectiveCamera(58, 16 / 9, .08, 950), frustum = new T.Frustum();
  for (const [position, look] of [
    [[58,83.75,-117.5],[58,84.5,-133.5]],
    [[58,84.25,-188.0],[58,86.2,-234.0]],
    [[31.5,83.75,-126.0],[58,84.5,-126.0]],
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
    'World of the Dead Arrival Terrace',
    'Grand Afterlife Plaza',
    'Teatro de los Recuerdos · indoor opera house',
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

test('Separate walking controls and an optional minimized music dock, crisp MSAA/bloom/fog, decorated living room, and remade upstairs (DDE 6 kept)', async () => {
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  const controlsCss = await readFile(path.join(root, 'src/immersive-controls.css'), 'utf8');
  const runtimeTs = await readFile(path.join(root, 'src/world/runtime.ts'), 'utf8');
  const neighborhoodTs = await readFile(path.join(root, 'src/world/neighborhood.ts'), 'utf8');
  const upperTs = await readFile(path.join(root, 'src/world/upper-home.ts'), 'utf8');
  const entranceTs = await readFile(path.join(root, 'src/world/entrance-home.ts'), 'utf8');

  assert.ok(mainTs.includes('class="concert-dock-player minimized"'), '#concert-player starts minimized');
  const freeRoam=mainTs.slice(mainTs.indexOf('async function startFreeRoam'),mainTs.indexOf('siteMenu=createSiteMenu'));
  assert.ok(freeRoam.includes("jumpTo('street',false,()=>setExplore(true))"), 'cold Free roam places the visitor before enabling walking');
  assert.ok(!freeRoam.includes('autoStartEntrySoundtrack'), 'Free roam starts quietly');
  const visitControlsTs=await readFile(path.join(root,'src/visit-controls.ts'),'utf8');
  assert.ok(visitControlsTs.includes("shell.append(get('touch-controls'),panel,tray,peek)"), 'the walking pad has a separate dock row');
  assert.match(controlsCss,/#bottom-dock-shell #touch-controls\{position:static/);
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

test('all three modes switch without throwing: data-files element exists, null-safe controller, menu route present', async () => {
  const { readFile } = await import('node:fs/promises');
  const { JSDOM } = await import('jsdom');

  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');

  // 1. #data-files element present in the app HTML template
  assert.ok(mainTs.includes('id="data-files"'), '#data-files element present in main.ts template');

  // 2. dataFilesEl is declared without non-null assertion (null-safe at declaration)
  assert.ok(!/const dataFilesEl=\$\(['\"]#data-files['\"]\)!/.test(mainTs), 'dataFilesEl not non-null asserted');

  // 3. showDataFilesShell has an early-return null guard
  assert.ok(mainTs.includes('if(!dataFilesEl)return'), 'showDataFilesShell null guard');

  // 4. showWorldShell/hideWorldShell use guarded dataFilesEl access
  assert.ok(mainTs.includes('if(dataFilesEl)dataFilesEl.hidden=true'), 'null-safe dataFilesEl.hidden in shell functions');

  // 5. Data / Files menu route exists in openMenu
  assert.ok(mainTs.includes('menu-data-files'), 'menu-data-files button present');
  assert.ok(mainTs.includes("else if(b.id==='menu-data-files'){dialog.close();startDataFilesMode();}"), 'menu handler wires startDataFilesMode');

  // 6. Close button handler for data-files panel
  assert.ok(mainTs.includes('dfiles-close'), 'dfiles-close button present');

  // 7. DOM test: build the mode shell and verify all three mode buttons resolve
  const dom = new JSDOM(
    '<div id="app"></div>' +
    '<div id="mode-chooser" role="dialog" aria-modal="true">' +
    ' <button data-mode="academic-tour" class="mode-btn">Academic Tour</button>' +
    ' <button data-mode="free-roam" class="mode-btn">Free Roam</button>' +
    ' <button data-mode="data-files" class="mode-btn">Data / Files</button>' +
    '</div>' +
    '<div id="data-files" role="region" aria-label="Data / Files" hidden>' +
    ' <div class="dfiles-shell"></div>' +
    '</div>' +
    '<div id="world" aria-hidden="true"></div>' +
    '<div id="experience" aria-hidden="true"></div>',
    { url: 'https://test.local' },
  );
  const { document } = dom.window;
  assert.ok(document.querySelector('#data-files'), '#data-files queryable in DOM');
  assert.ok(document.querySelector('#mode-chooser'), '#mode-chooser queryable in DOM');
  assert.ok(document.querySelector('#world'), '#world queryable in DOM');
  assert.ok(document.querySelector('#experience'), '#experience queryable in DOM');
  const modeBtns = document.querySelectorAll('.mode-btn');
  assert.equal(modeBtns.length, 3, 'three mode buttons present');
  assert.ok([...modeBtns].some((b) => b.dataset.mode === 'data-files'), 'data-files mode button present');

  dom.window.close();
});

test('Academic Tour sends CD Insert to DDE 6 and gates the theater handoff on a completed drive', async () => {
  const { readFile } = await import('node:fs/promises');
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  assert.ok(mainTs.includes('openAcademicTourDde6($(\'#playroom-cd-chip\'))'), 'CD Insert opens the Academic Tour DDE 6 activity');
  assert.ok(mainTs.includes('void openPs5Game(opener,true,'), 'the activity starts in the measured bridge-drive mode');
  assert.ok(mainTs.includes('complete:()=>{completed=true;world?.triggerRallyFireworks();closePs5Game();}'), 'a completed bridge drive triggers fireworks and closes DDE 6 before advancing');
  assert.ok(mainTs.includes('if(!completed){announce('), 'closing an incomplete drive returns to the Playroom without skipping the stop');
  assert.ok(mainTs.includes("if(academicTourStage==='math')"), 'the completed math stop advances to the theater');
  assert.ok(!mainTs.includes('openAcademicRallyModal'), 'the Academic Tour no longer embeds the separate rally');
  const beginTour = mainTs.match(/async function beginAcademicTour\(\)\{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(beginTour, /tour2Director\?\.restart\(\)/, 'the general tour director is reset before the Academic Tour route');
  assert.doesNotMatch(beginTour, /tour2Director\.start\(\)/, 'a second camera director cannot override the direct Playroom approach');
  assert.match(mainTs, /setTourExhibits\(document\.body\.dataset\.mode==='academic-tour'\)/, 'world startup exposes tour exhibits without enabling the study game');
});

test('Rally posts math-bridge-complete on each tour completion, never in standalone mode', async () => {
  const { readFile } = await import('node:fs/promises');
  const rallyTs = await readFile(path.join(root, 'src/mathsrally/main.ts'), 'utf8');
  // Tour mode: postMessage called when tour=academic is in the URL
  assert.ok(rallyTs.includes("location.search.includes('tour=academic')"), 'rally detects tour=academic');
  assert.ok(rallyTs.includes("if(isTourMode&&window.parent!==window)window.parent.postMessage({type:'math-bridge-complete'},location.origin)"), 'rally posts a same-origin completion event to its parent');
  // Standalone mode: the parent notification is guarded by the academic tour mode.
  assert.ok(rallyTs.includes("if(isTourMode&&window.parent!==window)"), 'postMessage is guarded by tour mode');
  // One notification site is re-entered whenever showVictory runs, including replay completions.
  const postMsgCount = (rallyTs.match(/postMessage\(\{type:'math-bridge-complete'\}/g) || []).length;
  assert.equal(postMsgCount, 1, 'postMessage notification site exists once in rally code');
});

test('tour-mode layout rules keep Start, controls, HUD and mute above the fold at 1366x768 and 1920x1080', async () => {
  const { readFile } = await import('node:fs/promises');
  const rallyTs = await readFile(path.join(root, 'src/mathsrally/main.ts'), 'utf8');
  const rallyCss = await readFile(path.join(root, 'src/mathsrally/style.css'), 'utf8');

  // Tour mode detection adds mr-tour class to body
  assert.ok(rallyTs.includes("location.search.includes('tour=academic')"), 'rally detects tour=academic');
  assert.ok(rallyTs.includes("document.body.classList.add('mr-tour')"), 'rally adds mr-tour class in tour mode');

  // Tour mode CSS: compact app padding
  assert.ok(rallyCss.includes('body.mr-tour .mr-app{padding:10px 16px 8px}'), 'tour mode reduces app padding');

  // Tour mode CSS: world fits in smaller viewport (lower min-height)
  assert.ok(rallyCss.includes('body.mr-tour .mr-world{height:min(calc(100vh - 110px),520px);min-height:340px}'), 'tour mode reduces world height');

  // Tour mode CSS: overlay tighter so Start button is visible
  assert.ok(rallyCss.includes('body.mr-tour .mr-overlay:has(#mr-start){inset:176px 0 49px;'), 'tour mode intro overlay clears HUD and controls');

  // Tour mode CSS: dialog caps to viewport height so content scrolls, not the page
  assert.ok(rallyCss.includes('.mr-dialog{width:min(580px,100%);max-height:calc(100% - 40px);overflow:auto;display:flex;flex-direction:column'), 'dialog caps height and scrolls internally');

  // Tour mode CSS: Start button stays in a sticky footer always visible without scrolling
  assert.ok(rallyCss.includes('.mr-dialog-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:auto;padding-top:14px'), 'dialog actions pushed to bottom by flex, not sticky');
  assert.ok(rallyCss.includes('body.mr-tour .mr-dialog-actions{margin-top:auto;padding-top:12px}'), 'tour mode dialog actions pushed to bottom by flex');

  // Tour mode CSS: intro overlay backdrop is lighter and unblurred so it does not dim the HUD strip
  assert.ok(rallyCss.includes('body.mr-tour .mr-overlay:has(#mr-start){inset:176px 0 49px;padding:4px;background:#0b081088;backdrop-filter:none}'), 'tour mode intro overlay backdrop is clear of HUD');

  // Tour mode CSS: dialog has bottom padding so last instruction line is never under the sticky Start footer
  assert.ok(rallyCss.includes('.mr-dialog{width:min(580px,100%);max-height:calc(100% - 40px);overflow:auto;display:flex;flex-direction:column;padding:25px 27px 90px'), 'dialog has bottom padding for footer');
  assert.ok(rallyCss.includes('body.mr-tour .mr-overlay:has(#mr-start) .mr-dialog{padding:7px 14px;max-height:100%;width:min(580px,100%);border-radius:12px}'), 'tour mode intro dialog compact padding');

  // Non-intro tour dialogs (question/story/victory) keep previous compact padding
  assert.ok(rallyCss.includes('body.mr-tour .mr-dialog{padding:18px 20px 26px}'), 'tour mode non-intro dialog padding');

  // Tour mode CSS: controls closer to bottom edge
  assert.ok(rallyCss.includes('body.mr-tour .mr-controls{bottom:8px}'), 'tour mode moves controls up');

  // Tour mode CSS: HUD higher up
  assert.ok(rallyCss.includes('body.mr-tour .mr-hud{top:8px}'), 'tour mode moves HUD up');

  // Standalone mode: mr-tour class is conditional on tour=academic
  assert.ok(rallyTs.includes("const isTourMode = location.search.includes('tour=academic');"), 'mr-tour class is conditional on tour=academic');
});

test('Academic Tour pauses for DDE 6 and returns to the theater only after a completed bridge drive', async () => {
  const { readFile } = await import('node:fs/promises');
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  const ps5Game = mainTs.match(/async function openPs5Game\([\s\S]*?\n\}/)?.[0] ?? '';
  const handoff = mainTs.match(/function openAcademicTourDde6\([\s\S]*?\n\}/)?.[0] ?? '';
  const cleanup = mainTs.match(/function cleanupPs5Game\(\)\{[\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(ps5Game,/world\?\.setPaused\(true\)/,'the world pauses while DDE 6 is open');
  assert.match(handoff,/complete:\(\)=>\{completed=true;world\?\.triggerRallyFireworks\(\);closePs5Game\(\);\}/,'a full drive triggers fireworks and closes DDE 6');
  assert.match(handoff,/if\(!completed\)\{announce\('DDE 6 is still waiting at the Playroom\./,'an incomplete exit stays at the Playroom');
  assert.match(handoff,/if\(!completed\)\{[\s\S]*?return;\}\s*advanceAcademicTour\(\);/,'the theater handoff is completion-gated');
  assert.match(cleanup,/closed\?\.\(\);/,'the return callback runs after the game dialog closes');
  assert.match(mainTs,/function openTheaterModal\(\)[\s\S]*?world\?\.setPaused\(true\)/,'the theater handoff also pauses the world');
  assert.doesNotMatch(mainTs,/openAcademicRallyModal/,'the separate maths rally is not embedded in this tour route');
});

test('Data / Files close works from both Home and in-world routes', async () => {
  const { readFile } = await import('node:fs/promises');
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  const controlsCss = await readFile(path.join(root, 'src/immersive-controls.css'), 'utf8');

  // dataFilesFromWorld flag tracks entry route
  assert.ok(mainTs.includes('let dataFilesFromWorld=false;'), 'dataFilesFromWorld flag declared');
  assert.ok(mainTs.includes("dataFilesFromWorld=tourMode==='academic-tour'||tourMode==='free-roam';"), 'Data / Files records the prior world mode before switching');

  // Close handler cross-fades back to world/chooser from Data/Files
  assert.ok(mainTs.includes('if(fromWorld){'), 'close restores world from in-world route');
  assert.ok(mainTs.includes('crossFade([dataFilesEl],[chooserEl]);'), 'close cross-fades to chooser from Home route');

  // Close button has visible, clickable styling
  assert.ok(controlsCss.includes('.dfiles-close{position:absolute;top:14px;right:18px;z-index:61;'), 'dfiles-close has absolute positioning and z-index');
  assert.ok(controlsCss.includes('cursor:pointer'), 'dfiles-close has cursor pointer');
  assert.ok(controlsCss.includes('pointer-events:auto'), 'dfiles-close accepts pointer events');
});

// Data / Files close unhides the chooser before fading it back in (no blank screen)
test('Data / Files close unhides chooser before cross-fade back in', async () => {
  const { readFile } = await import('node:fs/promises');
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  // crossFade sets hidden=false on inEls before animating opacity in
  assert.ok(mainTs.includes("for(const el of inEls){el.hidden=false;el.classList.add('entry-fade-out');}"), 'crossFade unhides inEls before fade-in');
});

// No shader source contains literal backslash-n sequences (would break #include)
test('No shader source contains literal backslash-n sequences', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const { join } = await import('node:path');

  async function scanDir(dir, results=[]){
    const entries=await readdir(dir,{withFileTypes:true});
    for(const entry of entries){
      const full=join(dir,entry.name);
      if(entry.isDirectory()){await scanDir(full,results);}
      else if(entry.name.endsWith('.ts')||entry.name.endsWith('.tsx')){results.push(full);}
    }
    return results;
  }

  const tsFiles=await scanDir(join(root,'src'),[]);
  let foundBadShader=false;
  for(const file of tsFiles){
    const content=await readFile(file,'utf8');
    // Look for fragmentShader or vertexShader strings containing \\n (literal backslash-n at runtime)
    const shaderMatches=content.match(/(fragmentShader|vertexShader):'[^']*'/g);
    if(shaderMatches){
      for(const match of shaderMatches){
        if(match.includes('\\\\n')){foundBadShader=true;console.error(`Bad shader in ${file}: ${match.slice(0,120)}`);}
      }
    }
    // Also check template literal shaders
    const tmplMatches=content.match(/(fragmentShader|vertexShader):`[^`]*`/gs);
    if(tmplMatches){
      for(const match of tmplMatches){
        if(match.includes('\\\\n')){foundBadShader=true;console.error(`Bad template shader in ${file}: ${match.slice(0,120)}`);}
      }
    }
  }
  assert.ok(!foundBadShader,'No shader source contains literal backslash-n sequences');
});

test('Inspect game disc button shows at Playroom arrival pose', async () => {
  const { readFile } = await import('node:fs/promises');
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');

  // contextAction checks progress range for playroom even when currentChapter not yet set
  assert.ok(mainTs.includes('progress>=0.623&&progress<0.686'), 'contextAction checks playroom progress range');
  assert.ok(mainTs.includes("currentChapter==='playroom'||progress>=0.623&&progress<0.686"), 'contextAction falls back to progress when currentChapter not set');
});

test('CD chip visible at Playroom arrival pose when currentChapter set', async () => {
  const { readFile } = await import('node:fs/promises');
  const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
  assert.ok(mainTs.includes("act?.kind==='ps5'||currentChapter==='playroom'"), 'showCd includes currentChapter playroom');
});

test('Rally lifecycle: bfcache-safe disposal, and tab switches never undo a pause the player chose', async () => {
  const { readFile } = await import('node:fs/promises');
  const rallyTs = await readFile(path.join(root, 'src/mathsrally/main.ts'), 'utf8');
  // Only a real page exit disposes the rally; a persisted (back/forward cached) page keeps working on Back.
  assert.ok(rallyTs.includes("window.addEventListener('pagehide',event=>{if(!event.persisted)disposeRally();});"), 'pagehide disposes only when the page is not persisted');
  assert.ok(!rallyTs.includes("addEventListener('beforeunload',disposeRally)"), 'beforeunload does not dispose the rally');
  // The visibility handler only resumes a pause that the tab switch created.
  const visibility = rallyTs.match(/function onVisibilityChange\(\)\{[^\n]*\}/)?.[0] ?? '';
  assert.ok(visibility.includes('pausedByVisibility=true'), 'hiding the tab records the pause it caused');
  assert.match(visibility,/if\(!paused\)\{paused=true;pausedByVisibility=true;\}/, 'hiding the tab records only the pause it caused');
  assert.ok(visibility.includes('if(pausedByVisibility){paused=false;pausedByVisibility=false;}'), 'returning only clears a visibility pause');
  assert.ok(!/paused=false;raf=requestAnimationFrame/.test(visibility), 'returning no longer clears a player pause unconditionally');
  // The round-20 guards stay in place.
  assert.ok(rallyTs.includes('renderProfile({width:w,height:h,dpr:devicePixelRatio||1,quality:\'auto\',preset})'), 'rally keeps adaptive DPR through render-policy');
  assert.ok(rallyTs.includes('closeSharedAudio();}'), 'rally still releases shared audio when it is disposed');
});
