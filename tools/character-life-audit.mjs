#!/usr/bin/env node
/** Count actual changed face transforms; no renderer, GPU timing or FPS estimate. */
import path from 'node:path';import * as T from 'three';import {sourceURL} from '../tests/helpers/source-loader.mjs';
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
const output=[];for(const checkout of process.argv.slice(2).map(p=>path.resolve(p))){
 const load=f=>sourceURL(path.join(checkout,f)).then(u=>import(u));
 const {createNeighborhood}=await load('src/world/neighborhood.ts'),{createWorldOfTheDead}=await load('src/world/world-of-the-dead.ts'),{updateCharacterLife}=await load('src/world/anatomy.ts');
 const living=new T.Scene(),dead=new T.Scene(),world=createNeighborhood(living),afterlife=createWorldOfTheDead(dead,world.p),faces=root=>{const a=[];root.traverse(o=>{if(o.name==='face')a.push(o);});return a;},livingFaces=faces(living),deadFaces=faces(dead),all=[...livingFaces,...deadFaces];
 afterlife.setVisible(true);
 const rows=[];for(const [active,scene,time]of [['living',living,1],['afterlife',dead,2]]){living.visible=active==='living';dead.visible=active==='afterlife';const before=all.map(n=>n.rotation.toArray().join(','));updateCharacterLife(time,true,scene);const changed=new Set(all.filter((n,i)=>n.rotation.toArray().join(',')!==before[i]));rows.push({activeRealm:active,changedLivingHeads:livingFaces.filter(n=>changed.has(n)).length,changedAfterlifeHeads:deadFaces.filter(n=>changed.has(n)).length});}
 let totalAfterlifeDrawObjects=0,initialVisibleAfterlifeDrawObjects=0;afterlife.root.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points)totalAfterlifeDrawObjects++;});afterlife.root.traverseVisible(o=>{if(o instanceof T.Mesh||o instanceof T.Points)initialVisibleAfterlifeDrawObjects++;});output.push({checkout,totalAfterlifeDrawObjects,initialVisibleAfterlifeDrawObjects,livingFaces:livingFaces.length,afterlifeFaces:deadFaces.length,frames:rows});afterlife.dispose();
}
console.log(JSON.stringify({method:'CPU changed-face-transform inventory on the actual two authored scenes, at t=1/2; inactive scene hidden. Not a GPU or FPS measurement.',results:output},null,2));
