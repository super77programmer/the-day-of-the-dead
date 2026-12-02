import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {sourceURL} from './helpers/source-loader.mjs';
import {resolveWalk} from '../src/world/journey.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const {buildCempasuchilBridge}=await import(await sourceURL(`${root}/src/world/cempasuchil-bridge.ts`));
const {createOfrendaCandleController}=await import(await sourceURL(`${root}/src/world/ofrenda-candles.ts`));

const canvasContext=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*8})},{get:(target,key)=>target[key]??(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
const previousDocument=globalThis.document;
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>canvasContext})};

function matrixAt(mesh,index=0){const matrix=new T.Matrix4();mesh.getMatrixAt(index,matrix);return matrix;}
function sameMatrix(a,b,epsilon=1e-7){return a.elements.every((value,index)=>Math.abs(value-b.elements[index])<epsilon);}

test('the main Ofrenda Plaza bridge is a textured, walk-through carpet with instanced flower borders',()=>{
  const root=new T.Group();
  const palette={
    stone:new T.MeshStandardMaterial({color:'#948777'}),
    orange:new T.MeshStandardMaterial({color:'#f29821'}),
    yellow:new T.MeshStandardMaterial({color:'#ffc852'}),
  };
  const {deck,flowerBatches,flowerCount}=buildCempasuchilBridge(root,palette);
  root.updateMatrixWorld(true);
  assert.match(deck.name,/carpet bridge to the main plaza/i);
  assert.ok(deck.material.map?.isCanvasTexture,'the carpet has its local cobble-and-marigold texture');
  assert.equal(deck.castShadow,false);
  assert.equal(deck.receiveShadow,false);
  const bounds=new T.Box3().setFromObject(deck);
  assert.ok(bounds.min.x<=44.01&&bounds.max.x>=54.99,'the landing crosses the gate path and turns into the plaza aisle');
  assert.ok(bounds.min.z<=-29.49&&bounds.max.z>=-22.19,'the southbound deck reaches the Ofrenda Plaza approach');
  assert.equal(flowerBatches.length,2,'two material batches keep the flower border to two draws');
  assert.ok(flowerCount>=50,'both sides of the L-shaped path are lined with blooms');
  assert.equal(flowerBatches.reduce((sum,batch)=>sum+batch.count,0),flowerCount);
  assert.ok(flowerBatches.every(batch=>batch.isInstancedMesh&&!batch.castShadow&&!batch.receiveShadow));
});

test('one nearby E/tap interaction lights all altar candles through a single shared-flicker instance batch',()=>{
  const scene=new T.Scene(),staticRoot=new T.Group(),dynamicRoot=new T.Group(),altar=new T.Group();
  scene.add(staticRoot,dynamicRoot);staticRoot.add(altar);altar.position.set(54,0,-33.2);
  const geometry=new T.SphereGeometry(1,6,4),material=new T.MeshBasicMaterial({color:'#ffe29a',toneMapped:false});
  const sources=[];
  for(let i=0;i<8;i++){
    const flame=new T.Mesh(geometry,material);flame.position.set(-.8+i*.22,.76+(i%2)*.2,.12);flame.scale.set(.038,.088,.038);altar.add(flame);sources.push(flame);
  }
  const system=createOfrendaCandleController(dynamicRoot,altar,sources,new T.Vector3(0,1,0),4.7);
  scene.updateMatrixWorld(true);
  const near=new T.Vector3(52.6,1.75,-29.5),far=new T.Vector3(46,1.75,-29.5);
  assert.equal(system.count,8);
  assert.equal(system.flames.isInstancedMesh,true);
  assert.equal(system.flames.visible,false,'candles begin with unlit wicks');
  assert.equal(system.status(far),'away');
  assert.equal(system.status(near),'ready');
  assert.equal(system.lightAt(far),null,'pressing E outside the interaction radius has no effect');
  assert.equal(system.lightAt(near),'lit');
  assert.equal(system.status(near),'lit');
  assert.equal(system.flames.visible,true);
  assert.ok(sources.every(flame=>flame.parent===null),'the original always-on flame meshes were replaced');
  const base=matrixAt(system.flames);
  system.update(1.2,true);
  const flickered=matrixAt(system.flames);
  assert.ok(!sameMatrix(base,flickered),'the shared time step animates the instanced flame bank');
  system.update(1.2,false);
  assert.ok(sameMatrix(base,matrixAt(system.flames)),'reduced motion restores steady candle flames');
  assert.equal(system.lightAt(near),'already-lit','the one-shot lighting state is stable');
});

test('the neighborhood exposes the altar interaction and runtime binds E with an accessible prompt',async()=>{
  const previousTextureLoad=T.TextureLoader.prototype.load;
  T.TextureLoader.prototype.load=function(){return new T.Texture();};
  try{
    const {createNeighborhood}=await import(await sourceURL(`${root}/src/world/neighborhood.ts`));
    const scene=new T.Scene(),world=createNeighborhood(scene),near=new T.Vector3(54,1.75,-29.5);
    let bridge,altarFlames;
    scene.traverse(object=>{
      const materials=Array.isArray(object.material)?object.material:object.material?[object.material]:[];
      if(object.name==='Cempasúchil carpet bridge to the main plaza'||materials.some(material=>material.name==='Cempasúchil carpet bridge · marigold and cobblestone'))bridge=object;
      if(object.name==='Interactive ofrenda · shared-flicker candle instances')altarFlames=object;
    });
    assert.ok(bridge,'the new bridge is part of the living neighborhood');
    assert.ok(altarFlames,'the community ofrenda exposes one shared flame batch');
    const altarFlamePosition=new T.Vector3(),altarFlameMatrix=new T.Matrix4();altarFlames.getMatrixAt(0,altarFlameMatrix);altarFlamePosition.setFromMatrixPosition(altarFlameMatrix);altarFlames.localToWorld(altarFlamePosition);
    assert.ok(altarFlamePosition.distanceTo(new T.Vector3(53.04,.805,-33.08))<.01,`instanced flame retains its altar world transform, received ${altarFlamePosition.toArray()}`);
    let at=[44,1.75,-21];
    for(const target of [[54,1.75,-21],[54,1.75,-29.5]]){
      const start=[...at];
      for(let step=1;step<=100;step++)at=resolveWalk(start.map((value,index)=>value+(target[index]-value)*step/100),at,world.colliders);
      assert.ok(Math.hypot(at[0]-target[0],at[2]-target[2])<.18,`walk stays clear along carpet bridge toward ${target}; stopped at ${at}`);
    }
    assert.equal(world.ofrendaStatus(near),'ready');
    assert.equal(world.lightOfrenda(near),'lit');
    assert.equal(world.ofrendaStatus(near),'lit');
    assert.equal(altarFlames.visible,true);
    const runtime=await readFile(`${root}/src/world/runtime.ts`,'utf8');
    assert.match(runtime,/e\.key\.toLowerCase\(\)==='e'/,'E is the exploration interaction key');
    assert.match(runtime,/world\.lightOfrenda\(camera\.position\)/,'the key only lights the nearby altar');
    assert.match(runtime,/aria-keyshortcuts','E'/,'the hint advertises its keyboard shortcut');
  }finally{
    T.TextureLoader.prototype.load=previousTextureLoad;
    if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
  }
});
