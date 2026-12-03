import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';

const {VEHICLE_KINDS,vehicleGeometry,wheelGeometry}=await import(await sourceURL(new URL('../src/vehicles/vehicle-geometry.ts',import.meta.url).pathname));
const {createTraffic}=await import(await sourceURL(new URL('../src/vehicles/traffic.ts',import.meta.url).pathname));
const {trafficHorn,resetTrafficHornThrottle}=await import(await sourceURL(new URL('../src/vehicles/traffic-audio.ts',import.meta.url).pathname));

test('the fleet covers five original Mexico-style vehicle kinds with real proportions',()=>{
  assert.deepEqual([...VEHICLE_KINDS].sort(),['beetle','bus','delivery','pickup','taxi']);
  for(const kind of VEHICLE_KINDS){
    const geo=vehicleGeometry(kind);
    for(const part of ['body','glass','detail','light','signal']){
      assert.ok(geo[part].attributes.position.count>20,`${kind} ${part} geometry is non-trivial`);
      assert.ok(geo[part].index,`${kind} ${part} geometry is indexed for merging`);
    }
    assert.ok(geo.length>3.5&&geo.length<9.5,`${kind} length is car-scale (${geo.length})`);
    assert.ok(geo.width>1.3&&geo.width<2.6,`${kind} width is car-scale (${geo.width})`);
    assert.ok(geo.height>1.3&&geo.height<3.2,`${kind} height is car-scale (${geo.height})`);
    assert.ok(geo.wheelRadius>.25&&geo.wheelRadius<.55,`${kind} wheels are car-scale`);
    assert.ok(geo.paints.length>=2,`${kind} offers paint variety`);
  }
  const wheel=wheelGeometry();
  assert.ok(wheel.attributes.position.count>40,'shared wheel geometry carries tire, rim and spokes');
  assert.equal(wheelGeometry(),wheel,'wheel geometry is built once and shared');
});

test('traffic is fully instanced: one mesh per part per kind plus one shared wheel mesh',()=>{
  const parent=new T.Group();
  const traffic=createTraffic(parent);
  const meshes=traffic.root.children.filter(o=>o instanceof T.InstancedMesh);
  // 5 kinds x 5 parts + 1 wheel mesh; every kind is represented in the fleet.
  assert.equal(meshes.length,26,'draw calls stay bounded: 25 part meshes + 1 wheel mesh');
  for(const mesh of meshes){
    assert.equal(mesh.castShadow,false,'instanced traffic never casts shadows');
    assert.equal(mesh.frustumCulled,false,'traffic does its own distance gating');
  }
  const kinds=new Set(traffic.cars.map(c=>c.kind));
  assert.deepEqual([...kinds].sort(),['beetle','bus','delivery','pickup','taxi']);
  assert.equal(traffic.cars.length,8,'three parked cars plus five moving cars');
  assert.equal(traffic.moving.length,5);
  assert.equal(traffic.cars.filter(c=>c.parked).length,3);
  // No lights of any kind: headlights are emissive geometry, not PointLights.
  let lights=0;
  traffic.root.traverse(o=>{if(o instanceof T.Light)lights++;});
  assert.equal(lights,0,'traffic adds no dynamic lights');
  traffic.dispose();
  assert.equal(parent.children.length,0,'dispose removes the traffic root');
});

test('parked cars sit along the south kerb, clear of the driving lane',()=>{
  const traffic=createTraffic(new T.Group());
  for(const car of traffic.cars.filter(c=>c.parked)){
    assert.ok(Math.abs(car.z-(-46.8))<.01,`${car.kind} parked at the kerb line`);
    assert.ok(car.x>-47&&car.x<-27,'parked car is on the everyday-street segment');
    assert.ok(Number.isFinite(car.yaw));
  }
  traffic.dispose();
});

test('moving cars follow the block loop and stay on the street',()=>{
  const traffic=createTraffic(new T.Group());
  const camera=new T.Vector3(-38,2,-42);
  for(let frame=1;frame<=600;frame++){
    traffic.update(frame/30,true,camera);
    for(const car of traffic.moving){
      assert.ok(car.x>-47.5&&car.x<-28.5,`car x ${car.x} stays on the loop`);
      assert.ok(car.z>-46.5&&car.z<-38.5,`car z ${car.z} stays on the loop`);
      assert.ok(Number.isFinite(car.x)&&Number.isFinite(car.z)&&Number.isFinite(car.yaw));
    }
  }
  traffic.dispose();
});

test('cars advance, stop at the cross streets, and freeze when motion is paused',()=>{
  const traffic=createTraffic(new T.Group());
  const camera=new T.Vector3(-38,2,-42);
  const start=traffic.moving.map(c=>[c.x,c.z]);
  for(let frame=1;frame<=90;frame++)traffic.update(frame/30,true,camera);
  assert.ok(traffic.moving.some((c,i)=>Math.hypot(c.x-start[i][0],c.z-start[i][1])>1),'traffic flows when motion is on');
  const moving=traffic.moving.map(c=>[c.x,c.z]);
  for(let frame=91;frame<=150;frame++)traffic.update(frame/30,false,camera);
  assert.deepEqual(traffic.moving.map(c=>[c.x,c.z]),moving,'paused motion freezes every car');
  // Over a long run every car must stop at least once (speed reaches zero).
  let stopped=false;
  for(let frame=151;frame<=1800;frame++){
    traffic.update(frame/30,true,camera);
    if(traffic.moving.some(c=>c.speed===0))stopped=true;
  }
  assert.ok(stopped,'cars pause at the cross streets');
  traffic.dispose();
});

test('cars keep a safe gap: the follow logic never lets them overlap',()=>{
  const traffic=createTraffic(new T.Group());
  const camera=new T.Vector3(-38,2,-42);
  const L=traffic.loopLength;
  for(let frame=1;frame<=2400;frame++){
    traffic.update(frame/30,true,camera);
    for(const a of traffic.moving){
      for(const b of traffic.moving){
        if(a===b)continue;
        const gap=((b.dist-a.dist)%L+L)%L-(a.geo.length+b.geo.length)/2;
        assert.ok(gap>-.01,`gap ${gap} between ${a.kind} and ${b.kind} never closes`);
      }
    }
  }
  traffic.dispose();
});

test('wheels spin with speed and turn signals blink',()=>{
  const traffic=createTraffic(new T.Group());
  const camera=new T.Vector3(-38,2,-42);
  const wheelMesh=traffic.root.children.find(o=>o.name==='Traffic wheels');
  const signalMesh=traffic.root.children.find(o=>o.name==='Traffic Beetle turn signals');
  assert.ok(wheelMesh&&signalMesh,'wheel and signal meshes exist');
  // The moving beetle is the second beetle (index 1); its four signals start at float 12.
  const movingBeetle=traffic.moving.find(c=>c.kind==='beetle');
  const sigStart=movingBeetle.index*4*3;
  const wheelBefore=wheelMesh.instanceMatrix.array.slice();
  const signalBefore=signalMesh.instanceColor.array.slice(sigStart,sigStart+12);
  let signalChanged=false;
  for(let frame=1;frame<=900;frame++){
    traffic.update(frame/30,true,camera);
    if(!signalChanged){
      const now=signalMesh.instanceColor.array.slice(sigStart,sigStart+12);
      if(now.some((v,i)=>Math.abs(v-signalBefore[i])>1e-6))signalChanged=true;
    }
  }
  const wheelAfter=wheelMesh.instanceMatrix.array.slice();
  assert.ok(wheelAfter.some((v,i)=>Math.abs(v-wheelBefore[i])>1e-6),'wheel instances rotate as cars drive');
  assert.ok(signalChanged,'turn-signal instance colours blink as cars approach corners');
  traffic.dispose();
});

test('far cars are hidden by zero-scaled instances, near cars are posed',()=>{
  const traffic=createTraffic(new T.Group());
  const near=new T.Vector3(-41,2,-46.8);
  traffic.update(0,true,near);
  const bodyMesh=traffic.root.children.find(o=>o.name==='Traffic Beetle bodies');
  const beetleParked=traffic.cars.find(c=>c.kind==='beetle'&&c.parked);
  const m=new T.Matrix4();
  bodyMesh.getMatrixAt(beetleParked.index,m);
  assert.ok(Math.abs(m.elements[12]-beetleParked.x)<1e-6,'near parked car is posed at its kerb spot');
  const far=new T.Vector3(60,2,-20);
  traffic.update(1,true,far);
  bodyMesh.getMatrixAt(beetleParked.index,m);
  assert.equal(m.elements[0],0,'far car instance is scaled to zero (hidden)');
  traffic.dispose();
});

test('horns are lazy and silent without a running AudioContext',()=>{
  resetTrafficHornThrottle();
  assert.equal(trafficHorn(100,1),false,'no AudioContext in the test runtime means no horn and no crash');
  assert.equal(trafficHorn(100,0),false,'zero level never honks');
});
