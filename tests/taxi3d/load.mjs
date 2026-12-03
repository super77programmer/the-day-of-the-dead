/**
 * Loads one Calle Taxi 3D round-A module from TypeScript source, via the repo's source loader.
 * Kept out of the *.test.mjs glob so node --test only runs the test files.
 */
import path from 'node:path';
import {sourceURL} from '../helpers/source-loader.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../src/taxi3d/round-a');

export function load(name) {
  return sourceURL(path.join(ROOT, `${name}.ts`)).then((url) => import(url));
}
