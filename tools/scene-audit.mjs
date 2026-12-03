#!/usr/bin/env node
/** Reproducible CPU scene inventory. This is not a GPU benchmark or browser playthrough. */
import path from 'node:path';import * as T from 'three';import {pathToFileURL} from 'node:url';import {sourceURL} from '../tests/helpers/source-loader.mjs';
const breakdown=process.argv.includes('--breakdown');
const option=(name,fallback)=>{const match=process.argv.find(arg=>arg.startsWith(`--${name}=`));return match?Number(match.slice(name.length+3)):fallback;};
const width=option('width',1280),height=option('height',720),detail=option('detail',1);
const root=path.resolve(process.argv.slice(2).find(arg=>!arg.startsWith('--'))||'.'),ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};T.TextureLoader.prototype.load=function(){return new T.Texture();};
const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts'))),{createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts'))),{interiorViewDistance}=await import(pathToFileURL(path.join(root,'src/world/interior-view.mjs')).href);
const {createRealmThreshold}=await import(await sourceURL(path.join(root,'src/world/realm-threshold.ts')));
const {concertPosition,concertLook}=await import(pathToFileURL(path.join(root,'src/world/afterlife-concert.mjs')).href);
if(!(width>0&&height>0&&detail>0))throw new Error('width, height and detail must be positive');
const scene=new T.Scene(),world=createNeighborhood(scene),afterlifeScene=new T.Scene(),dead=createWorldOfTheDead(afterlifeScene,world.p),camera=new T.PerspectiveCamera(58,width/height,.08,950),frustum=new T.Frustum(),matrix=new T.Matrix4();createRealmThreshold(scene);dead.setDetail(detail);
const views=[['arrival',[0,2.65,7.9],[0,2.35,0],false],['street',[0,1.75,-9.5],[0,2.35,-23],false],['family-home',[-10.5,1.75,-13.8],[-10.5,1.35,-10.5],false],['living-concert',[0,1.75,-39],[0,2,-48],false],['cemetery',[54,1.75,-29],[54,1.8,-33],false],['tomb',[65.5,1.75,-21],[69,1.8,-21],false],['portal',[57.2,38.2,-28],[58,60,-60],true],['afterlife-arrival',[58,83.75,-98],[58,85,-110],true],['afterlife-concert',concertPosition,concertLook,true],['afterlife-shop',[76,83.75,-99],[73.05,83.6,-101.85],true]];
const progressByName={arrival:0,street:.27,'family-home':.54,'living-concert':.915,cemetery:.989,tomb:.9924,portal:1,'afterlife-arrival':1,'afterlife-concert':1,'afterlife-shop':1};
const modules={0:'street-neighbors.ts',1:'street-neighbors.ts / evening-walkers.mjs',2:'plazuela.ts',3:'procession.ts',4:'lantern-quarter.ts',5:'city-of-remembrance.ts / living-homes.ts / remembrance-hosts.ts',6:'artisan-quarter.ts',7:'evening-world.ts',8:'entrance-home.ts',9:'neighborhood.ts (plaza)',30:'family-home.ts',31:'celebration.ts',32:'upper-home.ts'};
// `root` is the active realm's scene. Walking ancestors to the module-level `scene` instead runs off
// the top of the graph for the Afterlife, whose root is a different Scene object, and then
// `node.parent.children` throws — which is why --breakdown crashed on every afterlife-* view.
function profileMesh(o,axes,count,root){
 const a=[];for(let n=o;n&&n!==root;n=n.parent)a.unshift(n);
 const branch=scene.children.indexOf(a[0]),index=a[0]?.children.indexOf(a[1]);
 const zone=branch===0?o.name:branch===1?`dynamic-${index}`:'afterlife';
 const source=branch===0?'neighborhood.ts static output (mixed source builders)':branch===1?(modules[index]||'neighborhood.ts effects/threshold'):'world-of-the-dead.ts';
 const interior=branch===1&&[8,30,32].includes(index)?'interior':branch===0?(/^(home|family|upper-home|stair-hall|living-home)/.test(zone)?'interior/mixed architecture':'exterior/mixed architecture'):'exterior/mixed';
 const categories={source,objectType:o.isInstancedMesh?'InstancedMesh':o.geometry.type,animation:branch===0?'static':'animated or effect',interior,cullingZone:zone};
 for(const [axis,key] of Object.entries(categories)){const rows=axes[axis]??=new Map();const row=rows.get(key)??{label:key,meshes:0,triangles:0};row.meshes++;row.triangles+=count;rows.set(key,row);}
 for(const m of Array.isArray(o.material)?o.material:[o.material]){const rows=axes.material??=new Map();const key=String(m.id),row=rows.get(key)??{label:`${m.type} #${m.color?.getHexString()||'none'} material-${m.id}`,meshes:0,triangles:0};row.meshes++;row.triangles+=count;rows.set(key,row);}
}
const results=[];for(const[name,position,look,inDead]of views){camera.position.fromArray(position);const direction=new T.Vector3(...look).sub(camera.position).normalize();camera.far=inDead?950:interiorViewDistance(position,direction.toArray(),camera.aspect,camera.fov);camera.lookAt(...look);camera.updateProjectionMatrix();camera.updateMatrixWorld();frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));dead.setVisible(inDead);if(!inDead)world.update(12,progressByName[name],true,true,camera.position,{frustum,far:camera.far,inRoom:camera.far<40,detail});if(inDead)dead.update(12,true,1,1,0,1,camera.position,1,frustum);
 const activeScene=inDead?afterlifeScene:scene;activeScene.updateMatrixWorld(true);let meshes=0,triangles=0;const contributors=new Map(),axes={};const geometries=new Set(),textures=new Set();function walk(o){if(!o.visible)return;if(o instanceof T.Mesh&&(!o.frustumCulled||frustum.intersectsObject(o))){meshes++;geometries.add(o.geometry);const count=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3*(o instanceof T.InstancedMesh?o.count:1);triangles+=count;
 if(breakdown){
  profileMesh(o,axes,count,activeScene);
  const ancestry=[];for(let node=o;node&&node!==activeScene;node=node.parent)ancestry.unshift(node);
  // Keep district/actor subtrees separate. Static batches have authored zone names.
  const owner=ancestry[Math.min(1,ancestry.length-1)]??o;
  const branch=scene.children.indexOf(ancestry[0]);
  // The root of the active realm has no parent, so index it as 0 rather than dereferencing null.
  const key=branch===0&&owner.name?'0/'+owner.name:ancestry.slice(0,2).map(node=>node.parent?node.parent.children.indexOf(node):0).join('/')+' '+(owner.name||owner.type);
  const row=contributors.get(key)||{subtree:key,meshSubmissions:0,triangles:0,shadowCastingMeshes:0,transparentMeshes:0,materialGroups:0,materials:new Set()};
  row.meshSubmissions++;row.triangles+=count;row.shadowCastingMeshes+=Number(o.castShadow);
  const materials=Array.isArray(o.material)?o.material:[o.material];
  row.transparentMeshes+=Number(materials.some(m=>m.transparent));
  row.materialGroups+=Array.isArray(o.material)?o.geometry.groups.filter(g=>o.material[g.materialIndex]?.visible).length:Number(o.material.visible);
  materials.forEach(m=>row.materials.add(m));contributors.set(key,row);
 }
for(const mat of Array.isArray(o.material)?o.material:[o.material])for(const value of Object.values(mat))if(value instanceof T.Texture)textures.add(value);}for(const child of o.children)walk(child);}walk(activeScene);results.push({name,meshSubmissions:meshes,triangles:Math.round(triangles),geometries:geometries.size,textures:textures.size,cameraFar:camera.far,...(breakdown?{profile:Object.fromEntries(Object.entries(axes).map(([axis,rows])=>[axis,[...rows.values()].map(r=>({...r,triangles:Math.round(r.triangles)})).sort((a,b)=>b.meshes-a.meshes)])),contributors:[...contributors.values()].map(row=>({...row,triangles:Math.round(row.triangles),materials:row.materials.size})).sort((a,b)=>b.meshSubmissions-a.meshSubmissions)}:{})});}
console.log(JSON.stringify({method:'CPU active-realm mesh inventory with frustum tests; dormant realm excluded; no sky/postprocessing/GPU timing; texture loads stubbed',viewport:[width,height],detail,fov:58,results},null,2));dead.dispose();
