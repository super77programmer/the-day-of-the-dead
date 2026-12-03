// Builds the real world (neighbourhood, World of the Dead and the home interiors) without a browser.
// Canvas and texture loads are stubbed, so texture pixels are not measured; texture metadata is.
import path from 'node:path';
import * as T from 'three';
import {fileURLToPath} from 'node:url';
import {sourceURL} from '../../helpers/source-loader.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

export function installDocumentStub() {
  if (globalThis.__remasterDocStub) return;
  globalThis.__remasterDocStub = true;
  const ctx = new Proxy({
    createLinearGradient: () => ({addColorStop() {}}),
    createRadialGradient: () => ({addColorStop() {}}),
    createPattern: () => null,
    measureText: v => ({width: String(v).length * 12}),
    getImageData: () => ({data: new Uint8ClampedArray(4)}),
  }, {get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => ((o[k] = v), true)});
  if (typeof globalThis.document === 'undefined') {
    globalThis.document = {
      createElement: () => ({width: 512, height: 512, getContext: () => ctx, style: {}, addEventListener() {}}),
      createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(_v) {}}),
    };
  }
  T.TextureLoader.prototype.load = function () { return new T.Texture(); };
}

/** Loads every world module through the same transpiler the other audits use. */
export async function loadWorldModules(root = ROOT) {
  installDocumentStub();
  const neighborhood = await import(await sourceURL(path.join(root, 'src/world/neighborhood.ts')));
  const dead = await import(await sourceURL(path.join(root, 'src/world/world-of-the-dead.ts')));
  const details = await import(await sourceURL(path.join(root, 'src/interiors/home/details.ts')));
  return {createNeighborhood: neighborhood.createNeighborhood, createWorldOfTheDead: dead.createWorldOfTheDead, buildHomeInteriorDetail: details.buildHomeInteriorDetail, HOME_KEYS: ['family-house', 'kitchen', 'ofrenda-room', 'bedroom', 'courtyard']};
}

/** Builds both realms plus every home interior. Returns the three scene roots. */
export async function buildWorld(root = ROOT) {
  const m = await loadWorldModules(root);
  const scene = new T.Scene();
  const world = m.createNeighborhood(scene);
  const afterlife = new T.Scene();
  const dead = m.createWorldOfTheDead(afterlife, world.p);
  const interiors = new T.Scene();
  for (const key of m.HOME_KEYS) m.buildHomeInteriorDetail(key, interiors);
  scene.updateMatrixWorld(true);
  afterlife.updateMatrixWorld(true);
  interiors.updateMatrixWorld(true);
  return {scene, afterlife, interiors, world, dead};
}

/** Loads one source module (TypeScript included) through the remaster loader, with the DOM stub installed. */
export async function loadSource(relativePath, root = ROOT) {
  installDocumentStub();
  return import(await sourceURL(path.join(root, relativePath)));
}
