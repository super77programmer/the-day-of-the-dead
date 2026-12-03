// Gate for Rooms 13-15 (lane 05): every default view on both tiers and both viewports has zero audit defects.
import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceURL} from '../../helpers/source-loader.mjs';

const load = async (rel) => import(await sourceURL(new URL(`../../../${rel}`, import.meta.url).pathname));
const M = await load('src/remaster/rooms/13-15/audit-metrics.ts');
const S = await load('src/remaster/rooms/13-15/scenes.ts');
const family = await load('src/remaster/rooms/13-15/family-room.ts');
const bedroom = await load('src/remaster/rooms/13-15/bedroom.ts');
const playroom = await load('src/remaster/rooms/13-15/playroom.ts');

const builders = [
  ['13 Family Room', family.buildFamilyRoom, 13],
  ['14 Upstairs family bedroom', bedroom.buildBedroom, 14],
  ['15 Upstairs playroom', playroom.buildPlayroom, 15],
];

for (const [name, build, number] of builders) {
  test(`${name}: every default view has zero audit defects on high and low tiers`, () => {
    for (const tier of ['high', 'low']) {
      const room = build(tier);
      assert.equal(room.number, number);
      const result = M.auditScene(S.roomScene(room, tier));
      assert.deepEqual(result.defects.map(d => `${d.view} ${d.viewport} ${d.rule} ${d.object} ${d.detail}`), [], `${tier} tier`);
      assert.ok(result.views.length === 2, 'both viewports measured');
      assert.ok(result.windows >= 1, 'has a window');
      assert.ok(result.characters >= 2, 'has at least two characters');
      assert.equal(result.contactObjects, result.contactRequired, 'every furniture item and character is grounded');
    }
  });

  test(`${name}: default camera keeps at least 1 m from every wall and uses a journey-stop lens`, () => {
    const room = build('high');
    const c = room.camera;
    const b = room.bounds;
    assert.ok(c.position[0] - b.minX >= 1 && b.maxX - c.position[0] >= 1, 'x clearance');
    assert.ok(c.position[2] - b.minZ >= 1 && b.maxZ - c.position[2] >= 1, 'z clearance');
    assert.ok([55, 58].includes(c.fov), `fov ${c.fov} comes from journeyPose (55 or 58)`);
  });

  test(`${name}: low tier has no shadows and stays under the draw-call budget`, () => {
    const result = M.auditScene(S.roomScene(build('low'), 'low'));
    assert.equal(result.shadowLights, 0);
    assert.ok(result.meshes <= M.LIMITS.drawCalls.low, `${result.meshes} meshes`);
  });

  test(`${name}: high tier casts one shadow and has every wall and floor textured`, () => {
    const result = M.auditScene(S.roomScene(build('high'), 'high'));
    assert.equal(result.shadowLights, 1);
    assert.equal(result.untexturedArch, 0);
    assert.ok(result.texturedArch > 0);
  });
}

test('rooms rebuild to the same scene size (deterministic)', () => {
  const a = M.auditScene(S.roomScene(bedroom.buildBedroom('high'), 'high'));
  const b = M.auditScene(S.roomScene(bedroom.buildBedroom('high'), 'high'));
  assert.equal(a.meshes, b.meshes);
  assert.equal(a.objects, b.objects);
});
