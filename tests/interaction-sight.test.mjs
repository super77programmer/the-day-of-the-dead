import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {canUsePlayroom,interactionVisible} from '../src/world/interaction-sight.mjs';
import {journeyPose} from '../src/world/journey.mjs';
const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
T.TextureLoader.prototype.load=()=>new T.Texture();
const {createNeighborhood}=await import(await sourceURL(new URL('../src/world/neighborhood.ts',import.meta.url).pathname));
const world=createNeighborhood(new T.Group());

test('the Living World altar labels can be reached from the room but not from the street',()=>{
 const eye=p=>new T.Vector3().fromArray(journeyPose(p).position);
 for(const id of ['bread','portrait','candles']){
  const anchor=world.hotspots.find(h=>h.id===id).position;
  assert.equal(interactionVisible(eye(.42),anchor,world.colliders),true,id);
  assert.equal(interactionVisible(eye(.31),anchor,world.colliders),false,id);
 }
});

test('the Playroom console can be used upstairs and stays out of reach downstairs',()=>{
 const upstairs=new T.Vector3().fromArray(journeyPose(.64).position);
 assert.equal(canUsePlayroom(upstairs,world.colliders),true);
 assert.equal(canUsePlayroom({x:upstairs.x,y:1.75,z:upstairs.z},world.colliders),false);
 assert.equal(canUsePlayroom({x:upstairs.x,y:upstairs.y,z:upstairs.z+8},world.colliders),false);
});

test('the sight check follows the current door collider and ignores a label surface',()=>{
 const from={x:0,y:1.75,z:0},to={x:0,y:1.75,z:5};
 const door={minX:-.4,maxX:.4,minY:0,maxY:2.3,minZ:2,maxZ:2.13};
 const sign={...door,minZ:4.96,maxZ:5.1};
 assert.equal(interactionVisible(from,to,[door,sign]),false);
 door.minX=1;door.maxX=1.8;
 assert.equal(interactionVisible(from,to,[door,sign]),true);
 const closerWall={...sign,minZ:4.8};
 assert.equal(interactionVisible(from,to,[closerWall]),false);
});
