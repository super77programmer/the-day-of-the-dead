import * as T from 'three';
import type {Palette} from './materials';
import {createDomesticSurfaces} from './domestic-surfaces';

const cache=new WeakMap<Palette,ReturnType<typeof build>>(),pending:Promise<void>[]=[];
function surface(path:string,color:boolean,rx:number,ry:number){
 let finish:()=>void=()=>{};pending.push(new Promise<void>(resolve=>finish=resolve));
 const map=new T.TextureLoader().load('/textures/town/'+path,()=>finish(),undefined,()=>finish());
 map.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);map.anisotropy=4;return map;
}
function build(p:Palette){
 const domestic=createDomesticSurfaces(p),plaster=domestic.plaster.clone(),dado=p.terra.clone(),limestone=p.wall.clone(),roof=p.terra.clone(),wood=domestic.timber,iron=p.iron.clone(),leaf=p.leaf.clone();
 plaster.color.set('#f0e8d7');plaster.roughness=.97;dado.color.set('#8c3d32');dado.roughness=.95;
 limestone.color.set('#b5a58c');limestone.roughness=.96;roof.color.set('#9e5339');roof.roughness=.92;
 const paving=p.stone.clone();paving.color.set('#c4baaa');paving.roughness=.96;
 const window=new T.MeshStandardMaterial({color:'#b6a080',roughness:.30,metalness:.12,emissive:'#f7a94e',emissiveIntensity:.72});
 iron.color.set('#292c28');iron.roughness=.64;leaf.color.set('#536748');leaf.roughness=.95;
 if(typeof document!=='undefined'){
  const plasterColor=surface('plaster-color.webp',true,3,2),plasterNormal=surface('plaster-normal.webp',false,3,2),plasterRoughness=surface('plaster-roughness.webp',false,3,2);
  for(const material of [plaster,dado,limestone]){material.map=plasterColor;material.normalMap=plasterNormal;material.roughnessMap=plasterRoughness;material.normalScale.set(.4,.4);}
  paving.map=surface('paving-color.webp',true,18,18);paving.normalMap=surface('paving-normal.webp',false,18,18);paving.roughnessMap=surface('paving-roughness.webp',false,18,18);paving.normalScale.set(.65,.65);
  // Reuse authored timber grain as a very shallow relief, not a flat painted panel.
  wood.bumpMap=wood.map;wood.bumpScale=.006;
 }
 return {plaster,dado,limestone,roof,wood,paving,window,iron,leaf};
}
export function createTownMaterials(p:Palette){let value=cache.get(p);if(!value){value=build(p);cache.set(p,value);}return value;}
export function waitForTownTextures(){return Promise.all(pending);}
