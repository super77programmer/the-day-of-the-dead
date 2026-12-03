import * as T from 'three';
import { sourceURL } from '../../helpers/source-loader.mjs';

/**
 * Lane 14 — Asset-gallery scene for Codex.
 *
 * Builds a headless T.Scene containing every props-catalogue asset arranged in
 * a navigable grid, with documented default camera positions for 1366x768 and
 * 1920x1080. Codex can render this scene to screenshot the full props library.
 *
 * Verified to construct without error under node (canvas stub for materials).
 */

// Minimal canvas stub so materials.ts can paint procedural textures under node.
const _ctx2d = new Proxy(
  { createLinearGradient: () => ({ addColorStop: () => {} }), measureText: (v) => ({ width: String(v).length * 12 }) },
  { get: (o, k) => o[k] ?? (() => {}) },
);
if (!globalThis.document) {
  globalThis.document = {
    hidden: false,
    createElement: () => ({ width: 512, height: 512, getContext: () => _ctx2d }),
    createElementNS: () => ({ addEventListener: () => {}, removeEventListener: () => {}, set src(v) {} }),
  };
}

const src = (file) => sourceURL(new URL(file, import.meta.url).pathname);

let _props, _materials;
async function loadModules(){
  if(_props)return;
  _props = await import(await src('../../../src/world/props.ts'));
  _materials = await import(await src('../../../src/world/materials.ts'));
}

/** Default gallery camera anchors (metric, world units = metres). */
export const GALLERY_CAMERAS = {
  '1366x768': { position: [-6, 2.6, 13], look: [0, 1.4, 0], fov: 60 },
  '1920x1080': { position: [-7, 2.8, 15], look: [0, 1.4, 0], fov: 60 },
};

/** Build a gallery scene with every catalogue asset arranged in a grid. */
export async function buildGalleryScene({seed=7283}={}){
  await loadModules();
  const {createPalette}=_materials;
  const {catalogue}=_props;
  const p=createPalette(seed);
  const cat=catalogue(p);
  const names=Object.keys(cat);

  const scene=new T.Scene();scene.name='Lane 14 props gallery';
  // Neutral plaster ground so every prop reads as floor-grounded.
  const ground=new T.Mesh(new T.PlaneGeometry(40,40),p.wall.clone());
  ground.rotation.x=-Math.PI/2;ground.name='gallery ground';scene.add(ground);

  const cols=5;const spacing=3.4;
  let i=0;
  for(const name of names){
    const prop=cat[name]();
    prop.name=name;
    const col=i%cols;const row=Math.floor(i/cols);
    prop.position.set((col-(cols-1)/2)*spacing,0,(row-2)*spacing);
    prop.updateMatrixWorld(true);
    scene.add(prop);
    i++;
  }

  // A single warm key light so materials and candle glow read clearly.
  const light=new T.PointLight('#ffd294',12,20,1.5);
  light.position.set(0,5,6);light.name='gallery key light';scene.add(light);

  return {scene,p,names};
}

if(process.argv.includes('--run')){
  (async()=>{
    const {scene,names}=await buildGalleryScene();
    scene.updateMatrixWorld(true);
    console.log(`Gallery scene built: ${names.length} props`);
    for(const n of names)console.log(' -',n);
    process.exit(0);
  })();
}
