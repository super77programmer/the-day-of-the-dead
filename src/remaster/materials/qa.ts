// `?qa=1` hook for the R3 materials lane. `window.__qaInfo` is a live getter, so a QA script
// always reads the current per-room counts and texture stats. The snapshot itself is pure and
// runs under Node, which is how the numeric audit uses it.
import {ANISOTROPY, MAX_MATERIALS_PER_ROOM, MAX_TEXTURE_BYTES} from './library';
import {getMaterialLibrary} from './shared';

export function materialQaInfo() {
  const lib = getMaterialLibrary();
  const stats = lib.stats();
  return {
    lane: 'R3-materials',
    visual: 'PENDING_VISUAL_QA',
    limits: {maxTextureBytes: MAX_TEXTURE_BYTES, maxMaterialsPerRoom: MAX_MATERIALS_PER_ROOM, anisotropy: ANISOTROPY},
    stats,
    rooms: lib.roomStats(),
    textures: lib.allTextures().map(t => ({
      name: t.name || t.uuid,
      anisotropy: t.anisotropy,
      mipmaps: t.generateMipmaps,
      minFilter: t.minFilter,
      repeat: [t.repeat.x, t.repeat.y],
      colorSpace: t.colorSpace,
    })),
  };
}

/** Publishes `window.__qaInfo` only when the URL has `?qa=1`. Returns whether it did. */
export function publishMaterialQaInfo(search: string, target: {__qaInfo?: unknown}): boolean {
  if (new URLSearchParams(search).get('qa') !== '1') return false;
  Object.defineProperty(target, '__qaInfo', {configurable: true, enumerable: true, get: () => materialQaInfo()});
  return true;
}
