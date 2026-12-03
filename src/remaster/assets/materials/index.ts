export * from './factory.ts';
export {buildMaterialSwatchScene, swatchLayout, type SwatchEntry} from './swatch-scene.ts';
export {FAMILIES, familyById, samplePattern, type FamilyId, type FamilySpec, type MaterialClass, type Palette, type Variant} from '../textures/families.ts';
export {generateTexture, hashTexture, hashBuffers, estimateBytes, seedFor, textureSizeFor, allFamilyIds, type QualityTier, type TextureData} from '../textures/generate.ts';
