// Headless module loader for the remaster audit. TypeScript sources are transpiled and their
// imports (including dynamic import('./x') calls) are rewritten to data: URLs, so the real
// builders run in Node without a browser or WebGL. Canvas and texture calls are stubbed.
import ts from 'typescript';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import * as T from 'three';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const urls = new Map();

export async function sourceURL(file) {
  if (urls.has(file)) return urls.get(file);
  let code = ts.transpileModule(await readFile(file, 'utf8'), {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext}}).outputText;
  for (const specifier of new Set([...code.matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)].map(match => match[1]))) {
    let target;
    if (specifier.startsWith('.')) {
      const resolved = path.resolve(path.dirname(file), specifier);
      target = path.extname(resolved) === '.mjs' || path.extname(resolved) === '.js'
        ? pathToFileURL(resolved).href
        : await sourceURL(path.extname(resolved) ? resolved : resolved + '.ts');
    } else target = import.meta.resolve(specifier);
    code = code.replaceAll(`'${specifier}'`, `'${target}'`).replaceAll(`"${specifier}"`, `"${target}"`);
  }
  const url = 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
  urls.set(file, url);
  return url;
}

export async function load(relativePath) {
  return import(await sourceURL(path.join(ROOT, relativePath)));
}

// Canvas stub: builders call getContext/measureText for label and texture art. Geometry does not need pixels.
const context = new Proxy({measureText: value => ({width: String(value).length * 12}), createLinearGradient: () => ({addColorStop() {}})}, {
  get: (object, key) => object[key] ?? (() => {}),
  set: (object, key, value) => ((object[key] = value), true),
});
if (!globalThis.document) {
  globalThis.document = {
    createElement: () => ({width: 512, height: 512, getContext: () => context, style: {}}),
    createElementNS: () => ({addEventListener() {}, removeEventListener() {}, set src(value) {}}),
  };
}
T.TextureLoader.prototype.load = function () { return new T.Texture(); };
export {T};
