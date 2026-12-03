// Process-wide material library. Created on first use; the canvas textures are built
// once and every room and street shares them.
import {MaterialLibrary, type MaterialLibraryOptions} from './library';

let library: MaterialLibrary | undefined;

export function getMaterialLibrary(): MaterialLibrary {
  if (!library) library = new MaterialLibrary();
  return library;
}

/**
 * Replaces the singleton before first use. The numeric audit uses this to supply a canvas
 * stub under Node. Browser code never calls it.
 */
export function configureMaterialLibrary(options: MaterialLibraryOptions): MaterialLibrary {
  library = new MaterialLibrary(options);
  return library;
}

/** Test hook: drop the singleton so a test can measure a fresh build. */
export function resetMaterialLibraryForTests(): void {
  library = undefined;
}
