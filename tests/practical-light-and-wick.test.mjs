import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createPracticalLightHandoff} from '../src/world/practical-light.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

test('a reused practical light fades to zero before moving to a different fitting',()=>{
  const fixture=new T.PointLight('#ffe4ce',40,20,1.5);
  const {target,update}=createPracticalLightHandoff(fixture),camera=new T.Vector3();
  update(0,camera);
  target.position.set(20,4,6);target.intensity=50;target.distance=25;target.decay=1.6;target.color.set('#ffcc55');
  update(.04,camera);
  assert.deepEqual(fixture.position.toArray(),[0,0,0]);
  assert.ok(fixture.intensity>0&&fixture.intensity<40);
  assert.equal(fixture.distance,20);
  update(.08,camera);update(.12,camera);
  assert.deepEqual(fixture.position.toArray(),[20,4,6]);
  assert.equal(fixture.intensity,0);
  assert.equal(fixture.distance,25);
  assert.equal(fixture.decay,1.6);
  assert.ok(fixture.color.equals(target.color));
  update(.16,camera);
  assert.ok(fixture.intensity>0&&fixture.intensity<50);
  for(let i=5;i<12;i++)update(i*.04,camera);
  assert.equal(fixture.intensity,50);
});

test('a checkpoint jump lights the destination immediately and subsecond motion does not drag the light',()=>{
  const fixture=new T.PointLight('#ffe4ce',40);
  const {target,update}=createPracticalLightHandoff(fixture),camera=new T.Vector3();
  update(0,camera);
  target.position.set(30,4,6);target.intensity=50;
  camera.x=30;update(0,camera);
  assert.ok(fixture.position.equals(target.position));
  assert.equal(fixture.intensity,50);
  camera.x+=.1;update(.02,camera);
  assert.deepEqual(fixture.position.toArray(),[30,4,6]);
});

const {candle,isWickAnchoredFlame}=await import(await sourceURL(new URL('../src/world/objects.ts',import.meta.url).pathname));
test('candle flame and wax-cap share one root even when the flame flickers in a transformed fitting',()=>{
  const material=new T.MeshBasicMaterial();
  const palette={gold:material,terra:material,cream:material,wax:material,flame:material};
  const stand=new T.Group();stand.position.set(7,.85,2);stand.rotation.y=.75;
  const flame=candle(stand,palette,.3,1.05,-.8,.42);
  assert.equal(isWickAnchoredFlame(flame.geometry),true);
  const waxCap=stand.children.at(-2);
  flame.geometry.computeBoundingBox();
  for(const wobble of [.76,1,1.26]){
    flame.scale.y=.088*wobble;
    stand.updateMatrixWorld(true);
    const flameBottom=new T.Vector3(0,flame.geometry.boundingBox.min.y,0).applyMatrix4(flame.matrixWorld);
    const waxTop=new T.Vector3(0,.5,0).applyMatrix4(waxCap.matrixWorld);
    assert.ok(flameBottom.distanceTo(waxTop)<1e-6);
  }
});

test('town system keeps one anchored house fitting and matches the memorial point light to its flame', async()=>{
  const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
  T.TextureLoader.prototype.load=()=>new T.Texture();
  const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));
  const scene=new T.Scene(),world=createNeighborhood(scene);
  try{
    const fixture=scene.getObjectByName('Town practical fixture B');
    const candleLight=scene.getObjectByName('Remembrance candle light');
    const gateLight=scene.children.find(o=>o.isPointLight&&o.position.equals(new T.Vector3(-1.5,3.3,2.4)));
    const camera=new T.Vector3(-56,1.75,10);
    world.update(1,.5,false,false,camera);
    const mounted=fixture.position.clone();
    camera.x-=.2;
    world.update(1.05,.5,false,false,camera);
    assert.ok(mounted.equals(fixture.position),'light does not truck with camera X');
    assert.equal(candleLight.visible,false,'unlit remembrance candle');
    camera.set(55,1.75,-5);
    world.update(2,.5,true,true,camera);
    assert.equal(candleLight.visible,true);
    const litFlame=scene.getObjectsByProperty('material',world.p.flame)
      .find(o=>o.parent?.position.equals(new T.Vector3(56,1,-5))&&isWickAnchoredFlame(o.geometry));
    assert.ok(litFlame);
    const flameCenter=litFlame.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,litFlame.scale.y*1.03,0));
    assert.ok(flameCenter.distanceTo(candleLight.position)<1e-6);
    const view=new T.PerspectiveCamera(60,16/9,.08,80);
    view.position.set(-1.5,2,27);
    view.lookAt(gateLight.position);view.updateMatrixWorld(true);
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
    assert.ok(view.position.distanceTo(gateLight.position)>18);
    world.update(3,.5,false,true,view.position,{frustum,near:.08,far:80,detail:1,inRoom:false});
    assert.equal(gateLight.visible,true,'an already visible gate stays lit past the old camera radius');
    let count=0;scene.traverse(o=>{if(o.isPointLight)count++});
    assert.ok(count<=8);
  }finally{scene.clear();}
});
