import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {blockedAt} from '../src/world/journey.mjs';
import {groundRooms,marketShopGroundRooms} from '../src/world/walkable-area.mjs';
import {interiorViewDistance} from '../src/world/interior-view.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const source=file=>path.join(root,'src',file);
const {MARKET_INTERIOR_SITES,MARKET_INTERIOR_BY_HOUSE_VARIANT,marketInteriorAt,marketInteriorColliders}=await import(await sourceURL(source('interiors/market/catalog.ts')));
const {buildMarketInterior,MARKET_INTERIOR_DRAW_BUDGET}=await import(await sourceURL(source('interiors/market/build.ts')));
const {createMarketInteriorLoader}=await import(await sourceURL(source('interiors/market/loader.ts')));

const materialNames=['cream','ochre','rose','teal','blue','terra','wall','stone','floor','dark','wood','woodLight','gold','iron','green','leaf','orange','yellow','pink','purple','paperTeal','white','bread','icing','cloth','wax','flame','window','water'];
const palette=Object.fromEntries(materialNames.map((name,index)=>[name,new T.MeshStandardMaterial({color:new T.Color().setHSL(index/materialNames.length,.34,.62)})]));
const byId=new Map(MARKET_INTERIOR_SITES.map(site=>[site.id,site]));

function localToWorld(site,x,z){
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
  return {x:site.x+c*x+s*z,z:site.z-s*x+c*z};
}
function roomPoint(site){return localToWorld(site,0,-site.depth*.55);}
function rectangleContains(rectangles,x,z){return rectangles.some(([minX,maxX,minZ,maxZ])=>x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ);}
function bounds(object){return new T.Box3().setFromObject(object);}

const canvasContext=new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),
  measureText:value=>({width:String(value).length*12}),
},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={
  createElement:()=>({width:768,height:512,getContext:()=>canvasContext}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}}),
};
T.TextureLoader.prototype.load=function(_url,onLoad){const texture=new T.Texture();if(onLoad)onLoad(texture);return texture;};

const {buildLanternQuarter}=await import(await sourceURL(source('world/lantern-quarter.ts')));
const quarterStatic=new T.Group(),quarterDynamic=new T.Group();
buildLanternQuarter(quarterStatic,quarterDynamic,palette);
quarterStatic.updateMatrixWorld(true);quarterDynamic.updateMatrixWorld(true);
const marketHomes=[];
quarterStatic.traverse(object=>{if(object.userData.marketInteriorVariant)marketHomes.push(object);});
const quarterColliders=[];
quarterStatic.traverse(object=>{
  if(!object.userData.solid)return;
  const b=bounds(object);
  quarterColliders.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,minY:b.min.y,maxY:b.max.y,name:object.userData.solid});
});


test('the five storefronts are registered, keyed to their existing houses, and on walkable ground',()=>{
  assert.deepEqual(MARKET_INTERIOR_SITES.map(site=>site.id),['sugar-skull-workshop','lantern-shop','panaderia','fonda-kitchen','flower-stall']);
  assert.deepEqual(MARKET_INTERIOR_SITES.map(site=>site.houseVariant),[2,3,4,7,8]);
  assert.deepEqual(Object.values(MARKET_INTERIOR_BY_HOUSE_VARIANT),MARKET_INTERIOR_SITES.map(site=>site.id));
  assert.equal(marketShopGroundRooms.length,2);
  assert.equal(marketInteriorColliders().length,MARKET_INTERIOR_SITES.length*2);

  for(const site of MARKET_INTERIOR_SITES){
    const center=roomPoint(site);
    assert.equal(marketInteriorAt({...center,y:1.75})?.id,site.id,`${site.id} is detected after entering`);
    assert.equal(marketInteriorAt({...center,y:4.5}),undefined,`${site.id} does not activate above its room`);
    const threshold=localToWorld(site,0,.22);
    assert.equal(marketInteriorAt({...threshold,y:1.75})?.id,site.id,`${site.id} doorway threshold is included`);
    const exteriorWall=localToWorld(site,site.width/2-.06,-site.depth*.5);
    assert.equal(marketInteriorAt({...exteriorWall,y:1.75}),undefined,`${site.id} does not activate through a solid side wall`);
    for(const x of [-site.width*.40,0,site.width*.40])for(const z of [-site.depth*.18,-site.depth*.50,-site.depth*.80]){
      const point=localToWorld(site,x,z);
      assert.ok(rectangleContains(groundRooms,point.x,point.z),`${site.id} room point (${point.x.toFixed(2)},${point.z.toFixed(2)}) is outside walkable-area.mjs`);
    }
  }
  assert.equal(marketInteriorAt({x:10,y:1.75,z:10}),undefined);
});

test('Lantern Quarter houses expose real, collision-clear doorways into all five shops',()=>{
  assert.equal(marketHomes.length,MARKET_INTERIOR_SITES.length);
  for(const site of MARKET_INTERIOR_SITES){
    const home=marketHomes.find(object=>object.userData.marketInteriorVariant===site.houseVariant);
    assert.ok(home,`house variant ${site.houseVariant} has no market doorway`);
    const path=[];
    if(Math.abs(site.yaw+Math.PI/2)<.01){
      for(let x=site.x-.32;x<=site.x+1.2;x+=.08)path.push([x,site.z]);
    }else{
      for(let z=site.z+.32;z>=site.z-1.2;z-=.08)path.push([site.x,z]);
    }
    for(const [x,z] of path)assert.equal(blockedAt(x,z,quarterColliders,.24,1.75),false,`${site.id} doorway is blocked at ${x.toFixed(2)},${z.toFixed(2)}`);
    const room=roomPoint(site);
    assert.equal(blockedAt(room.x,room.z,quarterColliders,.24,1.75),false,`${site.id} center is blocked`);
    let doorwayWalls=0;
    home.traverse(object=>{if(typeof object.userData.solid==='string'&&/market shop entrance (pier|lintel)/.test(object.userData.solid))doorwayWalls++;});
    assert.equal(doorwayWalls,3,`${site.id} keeps two entrance piers and an overhead lintel without filling the doorway`);
  }
});

test('view distance keeps each open doorway and clips only the shop-facing interior view',()=>{
  for(const site of MARKET_INTERIOR_SITES){
    const point=roomPoint(site);
    const eastOriented=Math.abs(site.yaw+Math.PI/2)<.01;
    const away=eastOriented?[1,0,0]:[0,0,-1];
    const toward=eastOriented?[-1,0,0]:[0,0,1];
    assert.equal(interiorViewDistance([point.x,1.75,point.z],away,1.7,60),22,`${site.id} away from its opening`);
    assert.equal(interiorViewDistance([point.x,1.75,point.z],toward,1.7,60),950,`${site.id} facing its open doorway`);
  }
});

test('every shop builds original stocked interiors, animated workers, customers, signs, and its trade effects',()=>{
  const rootGroup=new T.Group(),built=[];
  for(const site of MARKET_INTERIOR_SITES)built.push({site,...buildMarketInterior(rootGroup,palette,site)});
  rootGroup.updateMatrixWorld(true);

  for(const {site,group,update} of built){
    const nodes=[];group.traverse(object=>nodes.push(object));
    const meshes=nodes.filter(object=>object.isMesh);
    assert.ok(meshes.length>=20,`${site.id} should have substantial original room geometry`);
    assert.ok(nodes.some(object=>object.name===`Market interior signboard · ${site.id}`&&object.userData.text===site.exteriorSign),`${site.id} is missing its named sign`);
    assert.ok(nodes.some(object=>object.isInstancedMesh&&/Market interior shelves/.test(object.name)),`${site.id} shelves are not stocked`);
    assert.ok(nodes.some(object=>object.isInstancedMesh&&/Market interior vendors and customers · clothing/.test(object.name)),`${site.id} needs its working vendor and customers`);
    assert.ok(nodes.some(object=>object.isInstancedMesh&&/Market interior vendors at work · animated arms/.test(object.name)),`${site.id} vendor arms are not articulated`);
    assert.ok(nodes.some(object=>object.isInstancedMesh&&/Market interior hanging lanterns/.test(object.name)),`${site.id} is missing hanging lanterns`);
    assert.ok(nodes.some(object=>object.isPoints&&object.name===`Market interior steam · ${site.id}`)===(site.trade==='bread'||site.trade==='fonda'),`${site.id} steam should match its hot kitchen/bakery`);
    assert.ok(meshes.every(object=>!object.castShadow),`${site.id} added shadow-casting meshes`);
    const bounds3=bounds(group);
    assert.ok(Number.isFinite(bounds3.min.x)&&Number.isFinite(bounds3.max.z),`${site.id} has invalid world bounds`);
    update(2.4,true);
    update(2.8,false);
  }
  assert.deepEqual(MARKET_INTERIOR_DRAW_BUDGET,{visibleRooms:1,maximumPeople:3,lights:0,shadowCastingMeshes:0});
});

test('interior chunks build only on entry and only the active shop remains visible',async()=>{
  const scene=new T.Group();let builderLoads=0;
  const loader=createMarketInteriorLoader(scene,palette,async()=>{builderLoads++;return {buildMarketInterior};});
  assert.equal(loader.loadedCount,0);
  loader.update(new T.Vector3(10,1.75,10),0,true);
  assert.equal(loader.loadedCount,0,'the route does not pay for rooms it has not entered');

  for(const site of MARKET_INTERIOR_SITES){
    const point=roomPoint(site);
    loader.update(new T.Vector3(point.x,1.75,point.z),builderLoads+1,true);
    await loader.whenIdle();
    assert.equal(loader.activeId,site.id);
    assert.ok(loader.root.children.some(group=>group.userData.marketInteriorId===site.id&&group.visible),`${site.id} did not become visible after entry`);
    assert.equal(loader.root.children.filter(group=>group.visible).length,1,'only the active shop is visible');
  }
  assert.equal(loader.loadedCount,MARKET_INTERIOR_SITES.length);
  assert.equal(builderLoads,MARKET_INTERIOR_SITES.length);
  loader.update(new T.Vector3(10,1.75,10),9,true);
  assert.equal(loader.activeId,null);
  assert.equal(loader.root.children.filter(group=>group.visible).length,0);
});
