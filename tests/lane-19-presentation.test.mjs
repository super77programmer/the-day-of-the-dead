// Lane 19: entrance copy, Phone pad scope, Data/Files honesty, and the graded-deliverable audit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(path.join(root, file), 'utf8');

const main = read('src/main.ts');
const runtime = read('src/world/runtime.ts');
const classroomCss = read('src/academics/classroom.css');

test('entrance names the class and group and keeps the existing title', () => {
  const entrance = main.match(/<section class="entry-welcome"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.ok(entrance.includes('Class 10E'), 'entrance names Class 10E');
  assert.ok(entrance.includes('Group 2'), 'entrance names Group 2');
  assert.ok(entrance.includes('Paths of'), 'existing heading kept (spelling to be confirmed by the teacher)');
});

test('entrance artwork is the existing project key art and the file exists', () => {
  assert.ok(classroomCss.includes('/academics/key-art.jpg'), 'entrance background uses key-art.jpg');
  assert.ok(existsSync(path.join(root, 'public/academics/key-art.jpg')), 'key-art.jpg is in public/');
});

test('the Phone pad is not mounted by the non-game 3D world runtime', () => {
  assert.ok(!runtime.includes("import('../pad')"), 'no lazy pad import in runtime');
  assert.ok(!runtime.includes('attachPadHost('), 'no pad host mount in runtime');
  assert.ok(!runtime.includes('padHost'), 'no pad host state left in runtime');
});

test('the Phone pad remains available as a built game controller page', () => {
  assert.ok(existsSync(path.join(root, 'pad.html')), 'pad.html exists');
  assert.ok(read('vite.config.ts').includes("pad:resolve(__dirname,'pad.html')"), 'pad.html is a build entry');
});

test('the build label displays the integrator build id and is not generated here', () => {
  assert.ok(main.includes('id="build-id"') && main.includes('${__APP_BUILD__}'), 'build label renders __APP_BUILD__');
  const vite = read('vite.config.ts');
  assert.ok(vite.includes("define:{__APP_BUILD__:JSON.stringify(buildId)}"), 'vite defines __APP_BUILD__');
});

test('Data / Files shows unsupplied files as notes, not dead Download or Watch links', () => {
  assert.ok(main.includes("pending:'english-chapters.pdf',type:'pdf',missing:true"), 'chapter index has no URL and is flagged');
  assert.ok(main.includes("pending:'class-video.mp4',type:'video',missing:true"), 'class video has no URL and is flagged');
  assert.ok(!main.includes('/project/class-video.mp4') && !main.includes('/project/english-chapters.pdf'), 'no dead link to an unsupplied file in source');
  assert.ok(main.includes('Not yet supplied'), 'visible not-supplied note');
  assert.ok(main.includes("subj.id==='ict'&&/cd|presentation/.test(l)"), 'presentation PDF is listed under ICT');
});

test('lane 19 audit runs, passes its automated invariants and covers every requirement step', () => {
  execFileSync('node', ['--experimental-strip-types', 'scripts/recovery/audit-lane-19.ts'], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000,
  });
  const report = JSON.parse(read('reports/recovery/graded-deliverables.json'));
  assert.equal(report.summary.fail, 0, 'no automated failures');
  const byId = Object.fromEntries(report.checks.map(c => [c.id, c]));
  for (const id of ['build-id-display', 'phone-pad-not-in-world', 'arabic-sources', 'arabic-documents', 'french-german-retained', 'entrance-class-group']) {
    assert.equal(byId[id]?.status, 'pass', `${id} passes`);
  }
  const steps = report.inventory.filter(r => r.id.startsWith('step-'));
  assert.equal(steps.length, 10, 'all ten requirement steps are mapped');
  for (const step of steps) {
    assert.ok(step.responsible_owner && step.status, `${step.requirement} has an owner and status`);
  }
  assert.equal(steps.find(s => s.id.endsWith('group-video'))?.status, 'missing', 'final group video stays explicitly missing');
  assert.ok(existsSync(path.join(root, 'reports/recovery/lane-19.md')), 'markdown report written');
});
