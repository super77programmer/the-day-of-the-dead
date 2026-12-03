import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {loadSource} from './lib/headless-world.mjs';

const lib = await loadSource('src/world/texture-library.ts');
const isPow2 = n => Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;

test('every texture kind is declared and has a world size', () => {
  for (const kind of ['plaster', 'adobe', 'terracotta', 'talavera', 'hydraulic', 'wood', 'wainscot', 'rug', 'wallpaper', 'stone', 'cobble', 'asphalt', 'fabric', 'metal']) {
    assert.ok(lib.TEXTURE_SPECS[kind], kind);
    assert.ok(lib.TEXTURE_SPECS[kind].worldSize > 0, kind);
  }
  assert.equal(lib.TEXTURE_KINDS.length, 14);
});

test('texture maps are power-of-two, sRGB, repeating and mipmapped', () => {
  for (const kind of lib.TEXTURE_KINDS) {
    const set = lib.textureSet(kind);
    assert.ok(isPow2(set.map.image.width) && isPow2(set.map.image.height), `${kind} ${set.map.image.width}x${set.map.image.height}`);
    assert.equal(set.map.colorSpace, T.SRGBColorSpace, kind);
    assert.equal(set.map.wrapS, T.RepeatWrapping, kind);
    assert.equal(set.map.generateMipmaps, true, kind);
    assert.equal(set.map.minFilter, T.LinearMipmapLinearFilter, kind);
  }
});

test('bump maps, when present, are power-of-two and linear data (not sRGB)', () => {
  for (const kind of lib.TEXTURE_KINDS) {
    const set = lib.textureSet(kind);
    if (!set.bumpMap) continue;
    assert.ok(isPow2(set.bumpMap.image.width), kind);
    assert.equal(set.bumpMap.colorSpace, T.NoColorSpace, kind);
  }
});

test('one shared set per kind, and tiled clones share one image source', () => {
  assert.equal(lib.textureSet('wood'), lib.textureSet('wood'));
  const a = lib.tiledMap('wood', 2, 3), b = lib.tiledMap('wood', 1, 1);
  assert.equal(a.source, b.source, 'clones share the GPU upload');
  assert.deepEqual([a.repeat.x, a.repeat.y], [2, 3]);
  assert.deepEqual([b.repeat.x, b.repeat.y], [1, 1]);
});

test('neutral kinds are tintable; authored kinds carry their own colour', () => {
  for (const kind of ['plaster', 'adobe', 'terracotta', 'wood', 'stone', 'cobble', 'asphalt', 'fabric', 'metal']) assert.equal(lib.TEXTURE_SPECS[kind].tintable, true, kind);
  for (const kind of ['rug', 'wallpaper', 'talavera', 'hydraulic', 'wainscot']) assert.equal(lib.TEXTURE_SPECS[kind].tintable, false, kind);
});

test('power-of-two helpers and logical-canvas cropping keep the authored aspect', () => {
  assert.equal(lib.ceilPowerOfTwo(340), 512);
  assert.equal(lib.ceilPowerOfTwo(256), 256);
  assert.equal(lib.ceilPowerOfTwo(1), 1);
  const canvas = lib.logicalCanvas(768, 180);
  assert.deepEqual([canvas.width, canvas.height], [1024, 256]);
  const tex = new T.CanvasTexture(canvas);
  lib.cropToLogical(tex, 768, 180);
  assert.equal(tex.repeat.x, 768 / 1024);
  assert.equal(tex.repeat.y, 180 / 256);
  assert.equal(tex.offset.y, 1 - 180 / 256);
  assert.equal(tex.wrapS, T.ClampToEdgeWrapping);
});
