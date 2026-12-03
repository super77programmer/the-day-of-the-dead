// Writes tests/remaster/materials/AFTER.json and AFTER.txt from the same measurement the tests use.
// Run: node tests/remaster/materials/lib/report.mjs
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {configureLibrary, libraryReport, measureRooms} from './measure.mjs';

const dir = new URL('../', import.meta.url);
const MAX_MATERIALS_PER_ROOM = 12;
const BEFORE = JSON.parse(await readFile(new URL('BEFORE.json', dir), 'utf8')).rooms;

await configureLibrary({roomBudget: MAX_MATERIALS_PER_ROOM});
const after = await measureRooms();
const report = await libraryReport();
const beforeById = Object.fromEntries(BEFORE.map(room => [room.id, room]));

const rooms = after.map(room => {
  const b = beforeById[room.id];
  return {
    id: room.id,
    label: room.label,
    draws: {before: b.draws, after: room.draws},
    materials: {before: b.materials, after: room.materials},
    flat: {before: b.flat, after: room.flat},
    textured: {before: b.textured, after: room.textured},
    uniqueTextures: {before: b.uniqueTextures, after: room.uniqueTextures},
    overBudget: room.materials > MAX_MATERIALS_PER_ROOM,
  };
});

const out = {
  lane: 'R3-materials',
  visual: 'PENDING_VISUAL_QA',
  measuredBy: 'tests/remaster/materials/lib/measure.mjs (headless, R1 loader, scene-graph scan)',
  budget: {maxTextureBytes: 64 * 1024 * 1024, maxMaterialsPerRoom: MAX_MATERIALS_PER_ROOM, anisotropy: 8},
  library: {
    textures: report.textures.length,
    textureBytes: report.stats.textureBytes,
    textureBytesMiB: Math.round((report.stats.textureBytes / 1048576) * 100) / 100,
    families: report.stats.families,
    sharedMaterials: report.stats.materials,
  },
  rooms,
  overBudgetRooms: rooms.filter(r => r.overBudget).map(r => r.id),
};
await writeFile(new URL('AFTER.json', dir), JSON.stringify(out, null, 2) + '\n');

const pad = (s, n) => String(s).padEnd(n);
const lines = [
  `R3 materials · visual ${out.visual}`,
  `library: ${out.library.textures} shared textures, ${out.library.textureBytesMiB} MiB (budget 64 MiB), ${out.library.sharedMaterials} shared materials, anisotropy 8, mipmaps on`,
  '',
  `${pad('room', 30)} ${pad('draws b→a', 12)} ${pad('materials b→a', 16)} ${pad('flat b→a', 11)} ${pad('textured b→a', 14)} ${pad('unique tex', 11)} cap12`,
  ...rooms.map(r => `${pad(r.id, 30)} ${pad(`${r.draws.before}→${r.draws.after}`, 12)} ${pad(`${r.materials.before}→${r.materials.after}`, 16)} ${pad(`${r.flat.before}→${r.flat.after}`, 11)} ${pad(`${r.textured.before}→${r.textured.after}`, 14)} ${pad(r.uniqueTextures.after, 11)} ${r.overBudget ? 'OVER' : 'ok'}`),
  '',
  `over the 12-material cap: ${out.overBudgetRooms.length} of ${rooms.length} rooms (${out.overBudgetRooms.join(', ')})`,
];
await writeFile(new URL('AFTER.txt', dir), lines.join('\n') + '\n');
console.log(lines.join('\n'));
