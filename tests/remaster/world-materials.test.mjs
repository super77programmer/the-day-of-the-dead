// Full-world materials audit. Builds the real street, the World of the Dead and the home interiors
// headlessly, then fails on any defect. This is the proof for the materials set. Run: npm run audit:remaster
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildWorld, ROOT} from './lib/headless-world.mjs';
import {auditWorld, formatTable, TEXTURE_MEMORY_BUDGET_MIB} from './lib/material-audit.mjs';

let report;
test.before(async () => {
  report = auditWorld(await buildWorld(ROOT));
  console.log('\n' + formatTable(report));
});

test('no untextured wall, floor or large prop anywhere in the built world', () => {
  const surfaces = report.defects.filter(d => d.rule === 'untextured surface');
  const props = report.defects.filter(d => d.rule === 'untextured prop');
  assert.deepEqual(surfaces.slice(0, 10), [], `untextured surfaces: ${surfaces.length}`);
  assert.deepEqual(props.slice(0, 10), [], `untextured props: ${props.length}`);
});

test('every texture is power-of-two and mipmapped', () => {
  const pot = report.defects.filter(d => d.rule === 'texture not power of two');
  const mip = report.defects.filter(d => d.rule === 'texture without mipmaps');
  assert.deepEqual(pot.slice(0, 10), [], `non power-of-two textures: ${pot.length}`);
  assert.deepEqual(mip.slice(0, 10), [], `textures without mipmaps: ${mip.length}`);
});

test(`texture memory stays within the school-PC budget (${TEXTURE_MEMORY_BUDGET_MIB} MiB per realm)`, () => {
  const over = report.defects.filter(d => d.rule === 'texture memory over budget');
  assert.deepEqual(over.map(d => `${d.realm}: ${d.detail}`), []);
});
