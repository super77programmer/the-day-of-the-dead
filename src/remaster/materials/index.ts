// Public surface of the R3 materials lane.
export {MaterialLibrary, RoomScope, MAX_MATERIALS_PER_ROOM, MAX_TEXTURE_BYTES, ANISOTROPY} from './library';
export type {MaterialRequest, MaterialStats, RoomStats} from './library';
export {getMaterialLibrary, resetMaterialLibraryForTests} from './shared';
export {FAMILY_SPECS, FAMILY_NAMES, makeFamilyTextures, paintAlbedo, paintRoughness, seededRandom} from './textures';
export type {FamilyName, CanvasLike, Canvas2DLike, CanvasFactory, MappedTexture} from './textures';
export {TEXTURED_SLOTS, FLAT_HEX, nearestSlot, routeHex, materialForHex, roomScope} from './palette';
export type {SlotSpec, Route} from './palette';
export {materialQaInfo, publishMaterialQaInfo} from './qa';
export {configureMaterialLibrary} from './shared';
export type {MaterialLibraryOptions} from './library';
