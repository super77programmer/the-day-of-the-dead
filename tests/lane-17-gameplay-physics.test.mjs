/**
 * Lane 17 — gameplay and physics regression coverage.
 *
 * Guards the driving games and the living-world traversal against the frame-rate
 * and input-lifecycle defects found in the Lane 17 audit:
 *   - the maths rally latched steering/throttle/brake after a key release;
 *   - the maths rally drove a different distance at 30 Hz than at 240 Hz;
 *   - the DDE 6 graph-drive module could not be parsed at all and carried two
 *     shadowed copies of its render loop;
 *   - the graph-drive steering blend was a fixed per-frame lerp.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import ts from 'typescript';
import {controlForKey, createHeldInputs, keySourceId, steerFromHeld} from '../src/input-lifecycle.mjs';
import {clampFrameDelta, MAX_FRAME_DELTA} from '../src/frame-delta.mjs';
import {RALLY_STEP, createRallyCar, stepRallyCar} from '../src/mathsrally/model.mjs';
import {resolveWalk, walkingEyeHeight} from '../src/world/journey.mjs';
import {walkSubsteps} from '../src/world/walk-motion.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFile(path.isAbsolute(file) ? file : path.join(root, file), 'utf8');

// Transpile a TypeScript module and import it, so the real game code is exercised.
const urls = new Map();
async function sourceURL(file) {
  if (urls.has(file)) return urls.get(file);
  let code = ts.transpileModule(await read(file), {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext}}).outputText;
  for (const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match => match[1]))) {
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

const FPS = [20, 30, 60, 72, 144, 240];

function drive(fps, controls, seconds, mutate) {
  const car = createRallyCar();
  const dt = 1 / fps;
  const frames = Math.round(seconds * fps);
  for (let i = 0; i < frames; i++) {
    stepRallyCar(car, typeof controls === 'function' ? controls(car, i) : controls, dt);
    if (mutate) mutate(car, i);
  }
  return car;
}

// ---------------------------------------------------------------------------
// 1. Held-input lifecycle
// ---------------------------------------------------------------------------

test('a released key clears the rally control it pressed', () => {
  const held = createHeldInputs();
  const press = key => held.set(keySourceId(key), controlForKey(key), true);
  const release = key => held.set(keySourceId(key), controlForKey(key), false);

  press('ArrowLeft');
  assert.equal(steerFromHeld(held), -1, 'holding ArrowLeft steers left');
  release('ArrowLeft');
  assert.equal(steerFromHeld(held), 0, 'releasing ArrowLeft must stop the steering');

  press('w');
  assert.equal(held.active('gas'), true, 'holding W drives');
  release('w');
  assert.equal(held.active('gas'), false, 'releasing W must release the throttle');

  press('s');
  assert.equal(held.active('brake'), true, 'holding S brakes');
  release('s');
  assert.equal(held.active('brake'), false, 'releasing S must release the brake');
});

test('a release never steals a control another source still holds', () => {
  const held = createHeldInputs();
  held.set(keySourceId('ArrowLeft'), 'left', true);
  held.set('pad:left', 'left', true);
  held.set(keySourceId('ArrowLeft'), 'left', false);
  assert.equal(held.active('left'), true, 'the on-screen pad still holds the steering');
  held.set('pad:left', 'left', false);
  assert.equal(held.active('left'), false);
});

test('the rally releases every held control on key release, not just the first key', () => {
  const held = createHeldInputs();
  for (const key of ['ArrowLeft', 'ArrowRight', 'w', 's']) held.set(keySourceId(key), controlForKey(key), true);
  for (const key of ['ArrowLeft', 'ArrowRight', 'w', 's']) held.set(keySourceId(key), controlForKey(key), false);
  assert.equal(held.size, 0, 'no source may stay latched after its key is released');
  assert.equal(steerFromHeld(held), 0);
});

test('the rally keyboard handlers press and release the very same source id', async () => {
  const source = await read('src/mathsrally/main.ts');
  const keydown = source.match(/function onKeyDown\([\s\S]*?\n\}/)?.[0] ?? '';
  const keyup = source.match(/function onKeyUp\([\s\S]*?\n\}/)?.[0] ?? '';
  assert.ok(keydown && keyup, 'the rally keeps a keydown and a keyup handler');
  assert.ok(keydown.includes('keySourceId(e.key)'), 'the press registers the shared key source id');
  assert.ok(keyup.includes('keySourceId(e.key)'), 'the release must register the same source id as the press');
  // The old handler released fixed ids such as "left" or "gas" that no press had
  // ever registered, so the control stayed latched after the key came up.
  assert.ok(!/setControl\('(left|right|gas|brake)'/.test(source), 'no handler may release a control by a fixed id');
});

// ---------------------------------------------------------------------------
// 2. Rally frame-rate independence
// ---------------------------------------------------------------------------

test('the rally drives the same distance and steers the same way at every frame rate', () => {
  const runs = FPS.map(fps => drive(fps, {throttle: 1, brake: false, steer: 1}, 2));
  for (const [index, fps] of FPS.entries()) {
    assert.ok(Math.abs(runs[index].x - runs[0].x) < 1e-9, `travel differs at ${fps} Hz`);
    assert.ok(Math.abs(runs[index].lateral - runs[0].lateral) < 1e-9, `steering differs at ${fps} Hz`);
    assert.ok(Math.abs(runs[index].speed - runs[0].speed) < 1e-9, `speed differs at ${fps} Hz`);
  }
});

test('the rally coasts and brakes the same distance at every frame rate', () => {
  const coast = FPS.map(fps => {
    const car = createRallyCar();
    car.speed = 4;
    const dt = 1 / fps;
    for (let i = 0; i < Math.round(3 * fps); i++) stepRallyCar(car, {throttle: 0, brake: false, steer: 0}, dt);
    return car.x;
  });
  for (const [index, fps] of FPS.entries()) {
    assert.ok(Math.abs(coast[index] - coast[0]) < 1e-9, `coast distance differs at ${fps} Hz`);
  }
  const brake = FPS.map(fps => {
    const car = createRallyCar();
    const dt = 1 / fps;
    for (let i = 0; i < Math.round(2 * fps); i++) stepRallyCar(car, {throttle: 1, brake: false, steer: 0}, dt);
    const before = car.x;
    for (let i = 0; i < Math.round(1 * fps); i++) stepRallyCar(car, {throttle: 0, brake: true, steer: 0}, dt);
    return car.x - before;
  });
  for (const [index, fps] of FPS.entries()) {
    assert.ok(Math.abs(brake[index] - brake[0]) < 1e-9, `braking distance differs at ${fps} Hz`);
  }
});

test('the rally integrates in a fixed step and keeps the leftover time', () => {
  assert.ok(RALLY_STEP > 0 && RALLY_STEP < 0.05, 'the fixed step is shorter than the frame clamp');
  const car = createRallyCar();
  // Two frames of half a step each must add up to exactly one fixed step.
  stepRallyCar(car, {throttle: 1}, RALLY_STEP / 2);
  assert.equal(car.remainder, RALLY_STEP / 2, 'a partial step is carried, not dropped');
  stepRallyCar(car, {throttle: 1}, RALLY_STEP / 2);
  assert.ok(car.remainder < RALLY_STEP, 'the carry never grows past one step');
  const full = createRallyCar();
  stepRallyCar(full, {throttle: 1}, RALLY_STEP);
  assert.ok(Math.abs(full.speed - car.speed) < 1e-12, 'a carried half step and one whole step agree');
});

test('a long frame cannot teleport the rally car', () => {
  const car = createRallyCar();
  stepRallyCar(car, {throttle: 1}, 10);
  assert.ok(car.speed <= 5.4, 'the speed stays inside the handling limit');
  assert.ok(car.x <= 24, 'the car stays on the road');
});

// ---------------------------------------------------------------------------
// 3. Frame-delta clamp
// ---------------------------------------------------------------------------

test('a long animation frame is clamped before it reaches the physics', () => {
  assert.equal(clampFrameDelta(0.5), MAX_FRAME_DELTA);
  assert.equal(clampFrameDelta(10), MAX_FRAME_DELTA);
  assert.equal(clampFrameDelta(0.016), 0.016);
  assert.equal(clampFrameDelta(-1), 0);
  assert.equal(clampFrameDelta(Number.NaN), 0);
  assert.equal(clampFrameDelta(0.5, {max: 0.04, min: 0.001}), 0.04);
});

// ---------------------------------------------------------------------------
// 4. The DDE 6 graph-drive module
// ---------------------------------------------------------------------------

test('the graph-drive world and controller parse and declare no binding twice', async () => {
  for (const file of ['src/mathsdrive/world.ts', 'src/mathsdrive/game.ts']) {
    const absolute = path.join(root, file);
    const source = await read(absolute);
    const output = ts.transpileModule(source, {
      compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext},
      reportDiagnostics: true,
    });
    const fatal = (output.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error);
    assert.deepEqual(fatal.map(d => ts.flattenDiagnosticMessageText(d.messageText, ' ')), [], `${file} must parse cleanly`);
    assert.deepEqual(duplicateDeclarations(absolute), [], `${file} must not declare the same name twice`);
  }
});

/**
 * Names declared more than once in the same block scope, reported by the
 * TypeScript checker (2451 redeclared variable, 2393 duplicate implementation,
 * 2300 duplicate identifier).
 */
function duplicateDeclarations(absolute) {
  const program = ts.createProgram([absolute], {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    allowJs: true,
    noResolve: true,
    skipLibCheck: true,
    noEmit: true,
  });
  const source = program.getSourceFile(absolute);
  if (!source) return [`${absolute} could not be read`];
  const found = [];
  for (const diagnostic of program.getSemanticDiagnostics(source)) {
    if ([2300, 2393, 2451].includes(diagnostic.code)) {
      found.push(ts.flattenDiagnosticMessageText(diagnostic.messageText, ' '));
    }
  }
  return found;
}

test('the graph-drive keeps exactly one render loop', async () => {
  const source = await read('src/mathsdrive/game.ts');
  const loops = [...source.matchAll(/function\s+(renderLoop|tick)\s*\(/g)].map(match => match[1]);
  const ticks = loops.filter(name => name === 'tick').length;
  const renders = loops.filter(name => name === 'renderLoop').length;
  assert.equal(ticks, 1, 'the drive has a single live loop');
  assert.equal(renders, 0, 'the shadowed renderLoop copies must be gone');
});

test('the graph-drive steering blend is scaled by the frame time', async () => {
  const {frameSmoothing} = await import(await sourceURL(path.join(root, 'src/mathsdrive/world.ts')));
  // A rate expressed per second must reach the same place after the same
  // elapsed time, however many frames that time was split into.
  const blend = (rate, dt, steps) => {
    let value = 0;
    for (let i = 0; i < steps; i++) value += (1 - value) * frameSmoothing(rate, dt);
    return value;
  };
  const slow = blend(14, 1 / 30, 30);
  const fast = blend(14, 1 / 240, 240);
  assert.ok(Math.abs(slow - fast) < 1e-6, `steering blend differs by frame rate: ${slow} vs ${fast}`);
  // The old fixed per-frame weight reached half of the steering in a fraction
  // of the time on a fast screen: the same weight, applied more often.
  const secondsToHalf = (weight, fps) => (Math.log(0.5) / Math.log(1 - weight)) / fps;
  const legacy = Math.abs(secondsToHalf(0.1, 30) - secondsToHalf(0.1, 240));
  assert.ok(legacy > 0.1, 'the legacy fixed weight really was frame-rate bound');
  const scaled = Math.abs(secondsToHalf(frameSmoothing(14, 1 / 30), 30) - secondsToHalf(frameSmoothing(14, 1 / 240), 240));
  assert.ok(scaled < 1e-6, `the scaled blend reaches half of the steering in the same time at any frame rate (${scaled})`);
});

test('the graph-drive world module loads without a duplicate declaration', async () => {
  const module = await import(await sourceURL(path.join(root, 'src/mathsdrive/world.ts')));
  assert.equal(typeof module.frameSmoothing, 'function');
  assert.equal(typeof module.createDriveWorld, 'function');
});

// ---------------------------------------------------------------------------
// 5. Living-world traversal
// ---------------------------------------------------------------------------

test('a long walk step cannot pass through a thin wall', () => {
  const wall = [{minX: -5, maxX: 5, minZ: -13, maxZ: -12.9, minY: 0, maxY: 3, name: 'thin wall'}];
  let position = [0, 1.75, -11];
  for (let i = 0; i < 20; i++) {
    position = resolveWalk([0, 1.75, -14], position, wall);
    assert.ok(position[2] > -13, 'the player never ends up behind the wall');
  }
  assert.ok(position[2] >= -12.66 - 1e-3, 'the player rests against the expanded wall face');
});

test('the living walk splits a long frame into pieces that cannot skip a wall', () => {
  // 3.6 m/s at the 0.05 s frame clamp is 0.18 m of travel per frame.
  const travel = 3.6 * 0.05;
  assert.ok(walkSubsteps(travel) >= 2, 'a low frame rate must be split into several pieces');
  assert.ok(walkSubsteps(travel / 2) >= 1);
});

// ---------------------------------------------------------------------------
// 6. Upper-home stair collision
// ---------------------------------------------------------------------------

test('the drawn 18-step stair flight matches the collision ramp', async () => {
  const source = await read('src/world/upper-home.ts');
  const upper = Number(source.match(/upper=([\d.]+)/)?.[1]);
  const steps = Number(source.match(/rise=upper\/(\d+)/)?.[1]);
  const run = Number(source.match(/run=([\d.]+)/)?.[1]);
  const rise = upper / steps;
  assert.equal(upper, 3.3);
  assert.equal(steps, 18);
  assert.ok(Math.abs(rise * steps - upper) < 1e-9, 'the treads reach the upper floor exactly');
  assert.ok(Math.abs(run * steps - 5.4) < 1e-9, 'the flight runs 5.4 m');

  // The ramp in journey.mjs must start at the foot of the flight and reach the
  // upper floor at its nose.
  const atFoot = walkingEyeHeight(-16.2, -14.2, 1.75);
  assert.ok(Math.abs(atFoot - 1.75) < 1e-9, 'the ramp starts on the ground floor');
  const atNose = walkingEyeHeight(-16.2, -14.2 + run * steps, 1.75);
  assert.ok(Math.abs(atNose - (1.75 + upper)) < 1e-9, 'the ramp reaches the upper floor at the last tread');
  // Half way up the flight the ramp is half way up the storey.
  const mid = walkingEyeHeight(-16.2, -14.2 + run * steps / 2, 1.75);
  assert.ok(Math.abs(mid - (1.75 + upper / 2)) < 1e-9);
  // The ramp never sinks below the drawn tread surface by more than one rise.
  for (let i = 0; i < steps; i++) {
    const treadZ = -14.2 + (i + 0.5) * run;
    const drawn = (i + 1) * rise;
    const collision = walkingEyeHeight(-16.2, treadZ, 1.75) - 1.75;
    assert.ok(collision <= drawn + 1e-9, `tread ${i + 1} must not float above the ramp`);
    assert.ok(drawn - collision <= rise + 1e-9, `tread ${i + 1} must not sink more than one riser`);
  }
});
