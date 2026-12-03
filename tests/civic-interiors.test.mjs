import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';

// Loads the TypeScript sources through the transpiler. Unlike the shared helper, this one also
// rewrites dynamic import('./x') calls, because index.ts lazy-loads each interior module.
const root = fileURLToPath(new URL('../', import.meta.url));
const urls = new Map();
async function sourceURL(file) {
  if (urls.has(file)) return urls.get(file);
  let code = ts.transpileModule(await readFile(file, 'utf8'), {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext}}).outputText;
  for (const specifier of new Set([...code.matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)].map(match => match[1]))) {
    let target;
    if (specifier.startsWith('.')) {
      const resolved = path.resolve(path.dirname(file), specifier);
      target = path.extname(resolved) === '.mjs' ? pathToFileURL(resolved).href : await sourceURL(path.extname(resolved) ? resolved : resolved + '.ts');
    } else target = import.meta.resolve(specifier);
    code = code.replaceAll(`'${specifier}'`, `'${target}'`).replaceAll(`"${specifier}"`, `"${target}"`);
  }
  const url = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  urls.set(file, url);
  return url;
}

const civicDir = path.join(root, 'src/interiors/civic');
const {loadCivicInterior, CIVIC_INTERIOR_IDS, isCivicInteriorId} = await import(await sourceURL(path.join(civicDir, 'index.ts')));

// The landmarks each room must make reachable from its door, and the props it must contain.
const REQUIRED = {
  plaza: {
    labels: ['well', 'stall', 'lantern', 'papel-picado', 'bench', 'marigold', 'half-woven-basket'],
    reach: [[0, 0.6], [-5.6, -1.4], [5.6, -1.4]],
  },
  artisans: {
    labels: ['loom', 'yarn-skein', 'potter-wheel', 'kiln', 'clay-pots', 'paint-table', 'easel', 'papel-picado', 'carving-bench', 'half-carved-alebrije', 'chisel', 'wood-block', 'warm-lamp'],
    reach: [[-8.5, -1.2], [-3.2, -0.2], [3.4, -0.6], [9.0, -0.8]],
  },
  'town-hall': {
    labels: ['dais', 'council-table', 'lectern', 'flag', 'bench', 'ballot-box', 'clock', 'clerk-desk', 'notice-board', 'chandelier', 'window'],
    reach: [[0, -3.6], [-5.0, -0.7], [5.0, -0.7], [-3.9, 2.8]],
  },
  church: {
    labels: ['chancel', 'altar', 'tabernacle', 'pew', 'stained-glass', 'candle', 'flower-arrangement', 'candle-stand', 'sexton-broom', 'bell-rope', 'marigold-garland'],
    reach: [[0, -7.9], [0, 0], [0, 9.5]],
  },
  'musicians-hall': {
    labels: ['stage', 'guitar', 'violin', 'drum-kit', 'music-stand', 'singer-microphone', 'repair-bench', 'trumpet', 'audience-chairs', 'poster'],
    reach: [[0, -3.0], [-5.0, 0.4], [6.0, 0.8], [0, 5.0]],
  },
};

const interiors = new Map();
for (const id of CIVIC_INTERIOR_IDS) interiors.set(id, await loadCivicInterior(id));

const inRect = (rect, x, z, margin = 0) => x >= rect[0] - margin && x <= rect[1] + margin && z >= rect[2] - margin && z <= rect[3] + margin;

test('the five civic interiors are the ones the brief names', () => {
  assert.deepEqual([...CIVIC_INTERIOR_IDS], ['plaza', 'artisans', 'town-hall', 'church', 'musicians-hall']);
  assert.ok(isCivicInteriorId('church'));
  assert.ok(!isCivicInteriorId('cathedral'));
  assert.rejects(() => loadCivicInterior('cathedral'), /unknown civic interior/);
});

test('each interior is merged and instanced, and stays inside its draw and light budget', () => {
  for (const [id, it] of interiors) {
    const s = it.stats();
    assert.equal(it.id, id);
    // Structure and props share a 75-mesh base. Each articulated figure adds its own 12-draw R1 budget.
    const meshBudget = 75 + 12 * it.humans.length;
    assert.ok(s.meshes <= meshBudget, `${id} has ${s.meshes} meshes (budget ${meshBudget})`);
    assert.ok(s.instances >= 30, `${id} should instance its repeated props, found ${s.instances}`);
    assert.ok(s.lights >= 2 && s.lights <= 4, `${id} has ${s.lights} point lights`);
    // A sculpted head is about 4.2k triangles and a figure about 7.3k in all. The base covers structure and props.
    const triangleBudget = 25000 + 7500 * it.humans.length;
    assert.ok(s.triangles <= triangleBudget, `${id} has ${s.triangles} triangles (budget ${triangleBudget})`);
    assert.ok(it.lights.length === s.lights);
    let instanced = 0;
    it.group.traverse(object => {
      if (object instanceof T.InstancedMesh) instanced++;
    });
    assert.ok(instanced >= 1, `${id} should have at least one instanced batch`);
  }
});

test('each interior carries the working props its brief names', () => {
  for (const [id, it] of interiors) {
    for (const label of REQUIRED[id].labels) assert.ok(it.labels.includes(label), `${id} is missing ${label}`);
  }
});

test('each interior has working people, both seated and standing, at their work', () => {
  for (const [id, it] of interiors) {
    assert.ok(it.people >= 4, `${id} has only ${it.people} people`);
    assert.equal(it.figures.length, it.people);
    assert.ok(it.figures.some(f => f.pose === 'sit'), `${id} has nobody seated`);
    assert.ok(it.figures.some(f => f.pose === 'stand'), `${id} has nobody standing`);
  }
});

test('the entry sits in a clear aisle, and every aisle is inside the walkable room', () => {
  for (const [id, it] of interiors) {
    assert.ok(it.aisles.some(aisle => inRect(aisle, it.entry.x, it.entry.z)), `${id} entry is not in an aisle`);
    for (const aisle of it.aisles) {
      assert.ok(aisle[0] >= it.walkable[0] && aisle[1] <= it.walkable[1] && aisle[2] >= it.walkable[2] && aisle[3] <= it.walkable[3], `${id} aisle leaves the room`);
    }
  }
});

test('no furniture overlaps an aisle, and every footprint sits inside the room', () => {
  for (const [id, it] of interiors) {
    // Furniture may stand against a wall, so the test uses the full room, not the walkable envelope.
    const hw = it.room.width / 2, hd = it.room.depth / 2;
    for (const solid of it.solids) {
      assert.ok(solid.x0 >= -hw - 0.01 && solid.x1 <= hw + 0.01 && solid.z0 >= -hd - 0.01 && solid.z1 <= hd + 0.01, `${id} solid outside room: ${JSON.stringify(solid)}`);
      for (const aisle of it.aisles) {
        const overlaps = solid.x0 < aisle[1] && solid.x1 > aisle[0] && solid.z0 < aisle[3] && solid.z1 > aisle[2];
        assert.ok(!overlaps, `${id} furniture ${JSON.stringify(solid)} blocks aisle ${JSON.stringify(aisle)}`);
      }
    }
  }
});

test('nobody stands in a clear aisle', () => {
  for (const [id, it] of interiors) {
    for (const figure of it.figures) {
      for (const aisle of it.aisles) {
        assert.ok(!inRect(aisle, figure.x, figure.z, 0.2), `${id} figure at ${figure.x},${figure.z} is in an aisle`);
      }
    }
  }
});

test('every landmark is reachable from the door on a grid that keeps a body width from furniture', () => {
  const STEP = 0.25, MARGIN = 0.3;
  for (const [id, it] of interiors) {
    const [x0, x1, z0, z1] = it.walkable;
    const cols = Math.round((x1 - x0) / STEP) + 1, rows = Math.round((z1 - z0) / STEP) + 1;
    const cell = (c, r) => [x0 + c * STEP, z0 + r * STEP];
    const blocked = (x, z) => it.solids.some(s => x > s.x0 - MARGIN && x < s.x1 + MARGIN && z > s.z0 - MARGIN && z < s.z1 + MARGIN);
    const open = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const [x, z] = cell(c, r);
      open[r * cols + c] = blocked(x, z) ? 0 : 1;
    }
    const start = [Math.round((it.entry.x - x0) / STEP), Math.round((it.entry.z - z0) / STEP)];
    const seen = new Uint8Array(cols * rows);
    const queue = [start[1] * cols + start[0]];
    seen[queue[0]] = 1;
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head], c = i % cols, r = (i - c) / cols;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const j = nr * cols + nc;
        if (!open[j] || seen[j]) continue;
        seen[j] = 1;
        queue.push(j);
      }
    }
    assert.ok(open[start[1] * cols + start[0]], `${id} entry is blocked`);
    for (const [x, z] of REQUIRED[id].reach) {
      const c = Math.round((x - x0) / STEP), r = Math.round((z - z0) / STEP);
      assert.ok(seen[r * cols + c], `${id} cannot walk from the door to ${x},${z}`);
    }
  }
});

test('every light is warm and sits inside the room', () => {
  for (const [id, it] of interiors) {
    for (const light of it.lights) {
      const c = light.color;
      assert.ok(c.r >= c.b, `${id} light is not warm`);
      assert.ok(light.intensity > 0);
      assert.ok(Math.abs(light.position.x) <= it.room.width / 2 && Math.abs(light.position.z) <= it.room.depth / 2, `${id} light outside the room`);
      assert.ok(light.position.y > 0 && light.position.y < it.room.height, `${id} light height ${light.position.y}`);
    }
  }
});

test('update animates the flicker and the cloth, and dispose frees everything it built', () => {
  for (const [id, it] of interiors) {
    const before = it.lights.map(l => l.intensity);
    it.update(0.7);
    const after = it.lights.map(l => l.intensity);
    assert.ok(after.some((v, i) => Math.abs(v - before[i]) > 1e-6), `${id} lights do not flicker`);
  }
  const plaza = interiors.get('plaza');
  const sways = plaza.group.children.filter(c => c instanceof T.Mesh && c.geometry.type === 'PlaneGeometry');
  const angles = () => sways.map(m => m.rotation.x);
  plaza.update(0.1);
  const first = angles();
  plaza.update(1.3);
  assert.notDeepEqual(angles(), first, 'papel picado does not sway');
});

test('dispose empties the group and is safe to repeat', async () => {
  const it = await loadCivicInterior('church');
  assert.ok(it.group.children.length > 0);
  it.dispose();
  assert.equal(it.group.children.length, 0);
  assert.doesNotThrow(() => {
    it.update(1);
    it.dispose();
  });
});

test('building the same room twice gives the same stats and props', async () => {
  for (const id of CIVIC_INTERIOR_IDS) {
    const a = await loadCivicInterior(id);
    const b = await loadCivicInterior(id);
    assert.deepEqual(a.stats(), b.stats(), `${id} stats differ between builds`);
    assert.deepEqual(a.labels, b.labels);
    a.dispose();
    b.dispose();
  }
});

test('the civic sources are original: self-contained, canvas-free and free of Arabic script', async () => {
  const files = (await readdir(civicDir)).filter(f => f.endsWith('.ts'));
  assert.ok(files.length >= 7, 'expected the kit, index and five room modules');
  for (const file of files) {
    const source = await readFile(path.join(civicDir, file), 'utf8');
    assert.doesNotMatch(source, /[\u0600-\u06FF]/, `${file} contains Arabic script`);
    assert.doesNotMatch(source, /document\.|getContext|new Image\(/, `${file} needs a canvas or DOM`);
    for (const [, specifier] of source.matchAll(/from\s+'([^']+)'/g)) {
      // The shared character builder and its anatomy parts are the only project modules a room may use.
      // R3 materials lane: civic rooms take their materials from the shared library (canvas-free source).
      const shared = specifier === '../../characters/human' || specifier === '../../world/anatomy' || specifier.startsWith('../../remaster/materials/');
      const ok = specifier === 'three' || specifier.startsWith('three/') || specifier.startsWith('./') || shared;
      assert.ok(ok, `${file} imports ${specifier}`);
    }
  }
});
