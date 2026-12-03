// The shared human builder (src/characters/human.ts): face, hair, clothing, hands, shoes, contact
// shadow, the draw-call budget, the low-spec tier and the idle motion that the tier controls.
import test from 'node:test';
import assert from 'node:assert/strict';
import {load, T} from './remaster/lib/loader.mjs';

const human = await load('src/characters/human.ts');
const {createHuman, setCharacterQuality, characterQuality, characterQualityFor} = human;

test('a figure carries a sculpted face, hair, clothing, hands, shoes and a contact shadow', () => {
  const figure = createHuman({variant: 2, feminine: true, shirt: '#b5552c', trousers: '#485b91'});
  const audit = figure.audit();
  const roles = new Set(audit.head.map(part => part.role));
  assert.ok(roles.has('skin') && roles.has('hair') && roles.has('detail'), 'head has skin, hair and detail parts');
  assert.equal(audit.hands, 2);
  assert.equal(audit.shoes, 2);
  assert.equal(audit.contact, true);
  assert.ok(audit.clothing.includes('shirt') && audit.clothing.some(c => c === 'skirt' || c === 'trousers'));
  assert.ok(figure.group.getObjectByName('contact shadow'), 'contact shadow mesh is in the group');
  figure.dispose();
});

test('draw calls stay within the 14-per-figure budget, with and without a hat', () => {
  for (const spec of [{}, {hat: '#f2e6cf'}, {moustache: true, shawl: '#c8476d', apron: '#f4ead7'}]) {
    const figure = createHuman(spec);
    assert.ok(figure.audit().drawCalls <= 14, `${JSON.stringify(spec)} draws ${figure.audit().drawCalls}`);
    figure.dispose();
  }
});

test('the low-spec tier keeps the contact shadow and face but drops idle sway', () => {
  const before = characterQuality();
  try {
    setCharacterQuality('low');
    const figure = createHuman({variant: 1});
    assert.equal(figure.audit().contact, true, 'low tier still grounds the figure');
    assert.ok(figure.group.getObjectByName('contact shadow'));
    figure.update(1.3, true);
    assert.equal(figure.torso.position.y, 0, 'no breathing sway in the low tier');
    figure.dispose();
  } finally {
    setCharacterQuality(before);
  }
});

test('the high tier moves while idle; the tier maps from the render profile', () => {
  setCharacterQuality('high');
  const figure = createHuman({variant: 1});
  figure.update(1.3, true);
  assert.notEqual(figure.torso.position.y, 0, 'breathing sway in the high tier');
  figure.dispose();
  assert.equal(characterQualityFor({preset: 'low'}), 'low');
  assert.equal(characterQualityFor({preset: 'school'}), 'low');
  assert.equal(characterQualityFor({preset: 'adaptive'}), 'high');
  assert.equal(characterQualityFor({}), 'high');
});

test('figures that share a look share one baked head, and dispose() leaves it for the others', () => {
  const a = createHuman({variant: 3, feminine: false});
  const b = createHuman({variant: 3, feminine: false});
  const headA = a.face.children[0].geometry, headB = b.face.children[0].geometry;
  assert.ok(headA instanceof T.BufferGeometry && headB instanceof T.BufferGeometry);
  assert.equal(headA, headB, 'same look, same baked head');
  a.dispose();
  const c = createHuman({variant: 3, feminine: false});
  assert.equal(c.face.children[0].geometry, headA, 'a later figure still gets the shared head after another is disposed');
  c.dispose();
  b.dispose();
});

test('an indexed figure is far smaller than its expanded form, and keeps its triangles', () => {
  const figure = createHuman({variant: 1, feminine: true, skirt: true});
  let bytes = 0, triangles = 0;
  figure.group.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    const g = object.geometry;
    assert.ok(g.index, `${object.name || 'part'} is indexed`);
    triangles += g.index.count / 3;
    for (const key in g.attributes) bytes += g.attributes[key].array.byteLength;
    bytes += g.index.array.byteLength;
  });
  assert.ok(triangles > 6000, `a sculpted figure has its detail (${triangles} triangles)`);
  assert.ok(bytes < 700 * 1024, `figure geometry ${(bytes / 1024).toFixed(0)} KB`);
  figure.dispose();
});
