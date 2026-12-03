// Unit tests for the lane 05 audit metrics: the audit must catch what the owner complained about.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from '../../helpers/source-loader.mjs';

const load = async (rel) => import(await sourceURL(new URL(`../../../${rel}`, import.meta.url).pathname));
const M = await load('src/remaster/rooms/13-15/audit-metrics.ts');

function owner(id, kind, size, at) {
  const g = new T.Group();
  g.name = id;
  g.userData = {objectId: id, kind};
  const m = new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial({color: '#884422'}));
  m.name = 'part';
  m.position.set(...at);
  g.add(m);
  return g;
}

function scene(root, view) {
  return {
    id: 't', label: 'test room', tier: 'low', root,
    footprint: {minX: -2, maxX: 2, minZ: -2, maxZ: 2},
    views: [view],
  };
}

test('a furniture block 0.5 m from the camera is a near-clearance defect', () => {
  const root = new T.Group();
  root.add(owner('near-block', 'furniture', [0.6, 0.6, 0.6], [0, 1.2, -0.7]));
  const r = M.auditScene(scene(root, {id: 'v', room: 'x', position: [0, 1.2, 0.2], target: [0, 1.2, -5], fov: 55}));
  const near = r.defects.filter(d => d.rule === 'no opaque mesh within 1 m of the camera');
  assert.ok(near.some(d => d.object === 'near-block'), 'near block flagged');
});

test('a furniture block filling the view is a 15% coverage defect; architecture is exempt from it', () => {
  const root = new T.Group();
  root.add(owner('wardrobe-like', 'furniture', [3, 3, 0.4], [0, 1.2, -2]));
  const r = M.auditScene(scene(root, {id: 'v', room: 'x', position: [0, 1.2, 0], target: [0, 1.2, -5], fov: 55}));
  const cov = r.defects.filter(d => d.rule === 'no object covers more than 15% of the viewport');
  assert.ok(cov.some(d => d.object === 'wardrobe-like'), 'large furniture flagged');
  const wall = owner('wall-left', 'wall', [3, 3, 0.4], [0, 1.2, -2]);
  const wallRoot = new T.Group();
  wallRoot.add(wall);
  const r2 = M.auditScene(scene(wallRoot, {id: 'v', room: 'x', position: [0, 1.2, 0], target: [0, 1.2, -5], fov: 55}));
  assert.ok(!r2.defects.some(d => d.rule === 'no object covers more than 15% of the viewport' && d.object === 'wall-left'), 'walls exempt from the object rule');
});

test('an untextured surface that fills the view is flagged by the flat-surface rule', () => {
  const root = new T.Group();
  root.add(owner('flat-panel', 'wall', [4, 3, 0.1], [0, 1.2, -2]));
  const r = M.auditScene(scene(root, {id: 'v', room: 'x', position: [0, 1.2, 0], target: [0, 1.2, -5], fov: 55}));
  assert.ok(r.defects.some(d => d.rule === 'untextured surfaces cover no more than 15% of the viewport'), 'flat rectangle flagged');
  assert.ok(r.defects.some(d => d.rule === 'architecture has a procedural texture' && d.object === 'flat-panel'), 'flat wall flagged');
});

test('an object hidden behind another contributes no visible coverage', () => {
  const root = new T.Group();
  root.add(owner('front', 'furniture', [4, 4, 0.2], [0, 1.2, -1.5]));
  root.add(owner('behind', 'furniture', [1, 1, 0.2], [0, 1.2, -3]));
  root.updateMatrixWorld(true);
  const records = M.collectObjects(root);
  const {byOwner} = M.visibleCoverage(root, {id: 'v', room: 'x', position: [0, 1.2, 0], target: [0, 1.2, -5], fov: 55}, {w: 1366, h: 768}, records);
  const behind = [...byOwner.entries()].find(([o]) => o.name === 'behind');
  assert.equal(behind, undefined, 'hidden object has no visible pixels');
  const front = [...byOwner.entries()].find(([o]) => o.name === 'front');
  assert.ok(front && front[1] > 0.3, 'front object covers much of the view');
});

test('characters need eyes, brows, nose, mouth, hair and clothing; the low-tier decal counts as the face', () => {
  const g = new T.Group();
  g.userData = {objectId: 'bare', kind: 'character'};
  g.name = 'bare';
  const part = (name) => {
    const m = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), new T.MeshStandardMaterial());
    m.name = name;
    g.add(m);
  };
  part('torso');
  const faceless = M.characterDefects(M.collectObjects(g).get(g));
  assert.ok(faceless.includes('no eyes') && faceless.includes('no hair'), `faceless flagged: ${faceless}`);
  const low = new T.Group();
  low.userData = {objectId: 'lo', kind: 'character'};
  low.name = 'lo';
  const card = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({map: new T.Texture()}));
  card.name = 'face-decal';
  low.add(card);
  const t = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), new T.MeshStandardMaterial());
  t.name = 'hair-cap';
  low.add(t);
  const u = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), new T.MeshStandardMaterial());
  u.name = 'torso';
  low.add(u);
  const l = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), new T.MeshStandardMaterial());
  l.name = 'leg-left';
  low.add(l);
  assert.deepEqual(M.characterDefects(M.collectObjects(low).get(low)), []);
});

test('the default viewports are 1366x768 and 1920x1080', () => {
  assert.deepEqual(M.VIEWPORTS.map(v => `${v.w}x${v.h}`), ['1366x768', '1920x1080']);
  assert.equal(M.LIMITS.coverage, 0.15);
  assert.equal(M.LIMITS.nearMetres, 1);
});
