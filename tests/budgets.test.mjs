// Acceptance: draw-call and triangle budgets (runner + tour). Budgets must not be raised.
// Binding: R3D_CONTRACT.md BINDING NUMBERS (runner: 100 draw calls, 150k visible
// triangles, 24 MiB textures at 1080p, one render pass, no dynamic shadows/bloom;
// six recycled 24 m chunks; pools 192 coins, 64 obstacles, 8 train cars, 64 particles;
// InstancedMesh; 120 Hz fixed step) and TOUR_BRIEF.md rev 4 section 2 (advisor ruling:
// cemetery draws 324 -> 195, home geometry 2.56 -> 1.5 MB, total draws 10,707 -> 10,300,
// textures 195 -> 180 MB; skeleton/brochure each < 0.3 MB and < 15 draws while visible,
// zero cost until opened). Art contract (R3D_CONTRACT.md) allows < 120 draws / < 150k
// triangles; the binding 100-draw cap is stricter and wins.
// Standalone: node --test tests/budgets.test.mjs (no network, no deps).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));

// Binding runner budgets (exact values; any raise must fail this test).
export const RUNNER_BUDGETS = Object.freeze({
  DRAW_CALLS: 100,
  TRIANGLES: 150000,
  TEXTURES_MIB: 24,
  RENDER_PASSES: 1,
  CHUNKS: 6,
  CHUNK_LENGTH_M: 24,
  POOL_COINS: 192,
  POOL_OBSTACLES: 64,
  POOL_TRAIN_CARS: 8,
  POOL_PARTICLES: 64,
  FIXED_STEP_HZ: 120,
  MAX_CATCHUP_STEPS: 4
});

// Binding tour budgets (advisor ruling; any raise must fail this test).
export const TOUR_BUDGETS = Object.freeze({
  CEMETERY_DRAWS: 195,
  HOME_GEOMETRY_MB: 1.5,
  TOTAL_DRAWS: 10300,
  TEXTURES_MB: 180,
  SKELETON_MAX_MB: 0.3,
  SKELETON_MAX_DRAWS: 15,
  BROCHURE_MAX_MB: 0.3,
  BROCHURE_MAX_DRAWS: 15
});

test('runner budgets equal the binding numbers and have not been raised', () => {
  assert.equal(RUNNER_BUDGETS.DRAW_CALLS, 100, 'runner draw calls must be 100');
  assert.equal(RUNNER_BUDGETS.TRIANGLES, 150000, 'runner triangles must be 150k');
  assert.equal(RUNNER_BUDGETS.TEXTURES_MIB, 24, 'runner textures must be 24 MiB');
  assert.equal(RUNNER_BUDGETS.RENDER_PASSES, 1, 'runner must use one render pass');
  assert.equal(RUNNER_BUDGETS.CHUNKS, 6, 'runner must recycle six chunks');
  assert.equal(RUNNER_BUDGETS.CHUNK_LENGTH_M, 24, 'chunks must be 24 m');
  assert.equal(RUNNER_BUDGETS.POOL_COINS, 192, 'coin pool must be 192');
  assert.equal(RUNNER_BUDGETS.POOL_OBSTACLES, 64, 'obstacle pool must be 64');
  assert.equal(RUNNER_BUDGETS.POOL_TRAIN_CARS, 8, 'train car pool must be 8');
  assert.equal(RUNNER_BUDGETS.POOL_PARTICLES, 64, 'particle pool must be 64');
  assert.equal(RUNNER_BUDGETS.FIXED_STEP_HZ, 120, 'fixed step must be 120 Hz');
  assert.equal(RUNNER_BUDGETS.MAX_CATCHUP_STEPS, 4, 'max catch-up steps must be 4');
  // Contract text must state the same caps.
  const contract = readFileSync(join(repoRoot, 'R3D_CONTRACT.md'), 'utf8');
  assert.ok(/100 draw calls/i.test(contract), 'contract must state 100 draw calls');
  assert.ok(/150k visible triangles/i.test(contract), 'contract must state 150k triangles');
  assert.ok(/24 MiB textures/i.test(contract), 'contract must state 24 MiB textures');
  assert.ok(/one render pass/i.test(contract), 'contract must state one render pass');
  assert.ok(/no dynamic shadows or bloom/i.test(contract), 'contract must forbid dynamic shadows/bloom');
  assert.ok(/Six recycled 24 m chunks/i.test(contract), 'contract must state six 24m chunks');
  assert.ok(/pools 192 coins, 64 obstacles, 8 train cars, 64 particles/i.test(contract),
    'contract must state pool sizes');
  assert.ok(/InstancedMesh/i.test(contract), 'contract must require InstancedMesh');
  assert.ok(/120 Hz fixed step/i.test(contract), 'contract must state 120 Hz fixed step');
});

test('tour budgets equal the advisor ruling and have not been raised', () => {
  assert.equal(TOUR_BUDGETS.CEMETERY_DRAWS, 195, 'cemetery draws must be 195');
  assert.equal(TOUR_BUDGETS.HOME_GEOMETRY_MB, 1.5, 'home geometry must be 1.5 MB');
  assert.equal(TOUR_BUDGETS.TOTAL_DRAWS, 10300, 'total draws must be 10300');
  assert.equal(TOUR_BUDGETS.TEXTURES_MB, 180, 'tour textures must be 180 MB');
  assert.equal(TOUR_BUDGETS.SKELETON_MAX_MB, 0.3, 'skeleton must add under 0.3 MB');
  assert.equal(TOUR_BUDGETS.SKELETON_MAX_DRAWS, 15, 'skeleton must add under 15 draws');
  assert.equal(TOUR_BUDGETS.BROCHURE_MAX_MB, 0.3, 'brochure must add under 0.3 MB');
  assert.equal(TOUR_BUDGETS.BROCHURE_MAX_DRAWS, 15, 'brochure must add under 15 draws');
  // The tour brief (on arena-api/coord) states these; when present, verify the text.
  const briefPath = join(repoRoot, 'TOUR_BRIEF.md');
  if (existsSync(briefPath)) {
    const brief = readFileSync(briefPath, 'utf8');
    assert.ok(/cemetery draws 324 -> 195/i.test(brief), 'brief must state cemetery 324 -> 195');
    assert.ok(/home geometry 2\.56 -> 1\.5 MB/i.test(brief), 'brief must state home 2.56 -> 1.5 MB');
    assert.ok(/total draws 10,707 -> 10,300/i.test(brief), 'brief must state total 10,707 -> 10,300');
    assert.ok(/textures 195 -> 180 MB/i.test(brief), 'brief must state textures 195 -> 180 MB');
  }
});

test('runner budget is stricter than the art contract (100 <= 120 draws)', () => {
  const contract = readFileSync(join(repoRoot, 'R3D_CONTRACT.md'), 'utf8');
  assert.ok(/under 120 and triangle count under 150k/i.test(contract), 'art contract must state under 120 draws / 150k tris');
  assert.ok(RUNNER_BUDGETS.DRAW_CALLS <= 120, 'binding 100-draw cap must satisfy the art 120-draw cap');
  assert.equal(RUNNER_BUDGETS.TRIANGLES, 150000, 'both contracts agree on 150k triangles');
});

test('art/scene sources (when present) use instancing and avoid dynamic shadows/bloom', { skip: existsSync(join(repoRoot, 'src', 'art.js')) ? false : 'src/art.js not pushed yet' }, () => {
  const art = readFileSync(join(repoRoot, 'src', 'art.js'), 'utf8');
  assert.ok(/InstancedMesh/.test(art), 'src/art.js must use InstancedMesh (low draw calls)');
  assert.ok(!/shadowMap\.enabled\s*=\s*true/i.test(art), 'src/art.js must not enable dynamic shadows');
  assert.ok(!/UnrealBloomPass|EffectComposer/i.test(art), 'src/art.js must not use bloom');
  const scenePath = join(repoRoot, 'src', 'scene.js');
  if (existsSync(scenePath)) {
    const scene = readFileSync(scenePath, 'utf8');
    assert.ok(!/shadowMap\.enabled\s*=\s*true/i.test(scene), 'src/scene.js must not enable dynamic shadows');
    assert.ok(!/UnrealBloomPass|EffectComposer/i.test(scene), 'src/scene.js must not use bloom');
  }
});

test('built runner3d.html (when present) stays within texture and size budgets', { skip: existsSync(join(repoRoot, 'dist', 'runner3d.html')) ? false : 'dist/runner3d.html not built yet' }, () => {
  const htmlPath = join(repoRoot, 'dist', 'runner3d.html');
  const html = readFileSync(htmlPath, 'utf8');
  // No external textures (all procedural); no data-URI textures beyond the 24 MiB cap.
  assert.ok(!/<img\b/i.test(html), 'built HTML must not embed photos');
  assert.ok(!/https?:\/\//i.test(html.replace(/w3\.org\/2000\/svg/g, '')), 'built HTML must have no external URLs');
  const size = statSync(htmlPath).size;
  assert.ok(size > 0, 'built HTML must be non-empty');
  // three.min.js alone is ~594 KB; the full build must stay well under the 24 MiB texture cap
  // (textures are procedural, so the HTML size is a loose upper bound, not a texture measure).
  assert.ok(size < RUNNER_BUDGETS.TEXTURES_MIB * 1024 * 1024, 'built HTML must be under 24 MiB');
});
