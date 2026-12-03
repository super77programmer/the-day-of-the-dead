import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import ts from 'typescript';
import * as T from 'three';
import {scratchModuleURL} from './helpers/source-loader.mjs';

const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../',import.meta.url)),moduleURLs=new Map();
// Load the actual procedural room builder without a browser or a WebGL context.
async function sourceURL(file){
  if(moduleURLs.has(file))return moduleURLs.get(file);
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
    let target;
    if(specifier.startsWith('.')){
      const resolved=path.resolve(path.dirname(file),specifier),extension=path.extname(resolved);
      target=extension==='.mjs'?pathToFileURL(resolved).href:await sourceURL(extension?resolved:resolved+'.ts');
    }else target=pathToFileURL(require.resolve(specifier)).href;
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const result=scratchModuleURL(code);moduleURLs.set(file,result);return result;
}
const {buildLivingHomes}=await import(await sourceURL(path.join(root,'src/world/living-homes.ts')));
const {createDomesticSurfaces}=await import(await sourceURL(path.join(root,'src/world/domestic-surfaces.ts')));
const colors=['cream','ochre','rose','teal','blue','terra','wall','stone','floor','dark','wood','woodLight','gold','iron','green','leaf','orange','yellow','pink','purple','paperTeal','white','bread','icing','cloth','wax','flame','window','water'];
const palette=Object.fromEntries(colors.map(color=>[color,new T.MeshStandardMaterial()]));
function resident(){
  const group=new T.Group(),torso=new T.Group(),head=new T.Group();group.add(torso);torso.add(head);
  const arms=[new T.Group(),new T.Group()],elbows=[new T.Group(),new T.Group()],legs=[new T.Group(),new T.Group()],knees=[new T.Group(),new T.Group()];
  head.add(new T.Mesh(new T.BoxGeometry(.26,.38,.26),palette.wood));head.position.y=1.63;
  arms.forEach((arm,i)=>{torso.add(arm);arm.add(elbows[i]);});
  legs.forEach((leg,i)=>{group.add(leg);leg.add(new T.Mesh(new T.BoxGeometry(.1,.8,.1),palette.wood));leg.position.y=.42;leg.add(knees[i]);});
  return {group,torso,head,arms,elbows,legs,knees};
}
const staticRoot=new T.Group(),dynamic=new T.Group(),homes=buildLivingHomes(staticRoot,dynamic,palette,resident);
staticRoot.updateMatrixWorld(true);dynamic.updateMatrixWorld(true);
const roomNames=['Open paper flower workshop','Open bread and family kitchen','Open portrait and garland preparation home'];
const roomCenters=[-28.1,-21.4,-13.9];
const rooms=roomNames.map(name=>staticRoot.getObjectByName(name));
const solids=[];staticRoot.traverse(object=>{if(object.userData.solid)solids.push({...new T.Box3().setFromObject(object),name:object.userData.solid});});
function intersectsBody(x,z,radius=.3){return solids.filter(({min,max})=>max.y>.08&&min.y<2.2&&x+radius>min.x+1e-7&&x-radius<max.x-1e-7&&z+radius>min.z+1e-7&&z-radius<max.z-1e-7);}

test('each preparation home gains exactly 50 percent real floor area, anchored at the east entry',()=>{
  for(const room of rooms){
    assert.ok(room,'each original room remains present');
    const floor=new T.Box3().setFromObject(room.children[0]),size=floor.getSize(new T.Vector3());
    assert.ok(Math.abs(size.x-9.9)<1e-6,`physical room width must be 9.9m; received ${size.x}`);
    assert.ok(Math.abs(size.z-5.2)<1e-6);
    assert.ok(Math.abs(size.x*size.z/(6.6*5.2)-1.5)<1e-6);
    assert.ok(Math.abs(floor.min.x-19.7)<1e-6&&Math.abs(floor.max.x-29.6)<1e-6);
  }
});

test('shared layout exposes the supported footprint without moving the east entrance',async()=>{
  const file=path.join(root,'src/world/home-layout.mjs');
  assert.ok(await access(file).then(()=>true,()=>false),'the room builder and walking bounds need a shared home-layout.mjs');
  const {HOME_LAYOUT}=await import(pathToFileURL(file).href);
  assert.deepEqual(HOME_LAYOUT.centers,roomCenters);
  for(const [field,value] of Object.entries({oldWidth:6.6,width:9.9,depth:5.2,west:19.7,east:29.6,innerWest:20.1,innerEast:30.4,innerHalfDepth:2.3,stopX:25.8,textX:20.75}))assert.equal(HOME_LAYOUT[field],value,field);
});

test('a visitor body can cross every entry and central lane while the host has a clear place',()=>{
  for(const center of roomCenters){
    for(let x=24.8;x<=31;x+=.1)for(const dz of [-.35,0,.35])assert.deepEqual(intersectsBody(x,center+dz).map(object=>object.name),[],`blocked lane at ${x.toFixed(1)}, ${center+dz}`);
    assert.deepEqual(intersectsBody(23.6,center+.72,.45).map(object=>object.name),[],`host space at ${center}`);
    for(const collider of homes.colliders.filter(collider=>collider.name==='home preparer')){
      assert.ok(!(collider.minX<31.3&&collider.maxX>24.5&&collider.minZ<center+.65&&collider.maxZ>center-.65),'preparer torso clears the visitor lane');
      assert.ok(!(collider.minX<24.05&&collider.maxX>23.15&&collider.minZ<center+1.17&&collider.maxZ>center+.27),'preparer torso clears the host');
    }
  }
  assert.equal(homes.colliders.length,14,'all original preparation neighbors retain fixed body colliders');
  for(const collider of homes.colliders.filter(collider=>collider.name==='home preparer')){
    assert.deepEqual(intersectsBody((collider.minX+collider.maxX)/2,(collider.minZ+collider.maxZ)/2,.23).map(object=>object.name),[],'an indoor preparer stands clear of furniture and walls');
  }
});

test('the finished rooms have human-scale overhead clearance and isolated static batches',()=>{
  for(const [index,room] of rooms.entries()){
    const ceiling=room.children.find(object=>object.userData.solid==='finished preparation room ceiling');
    assert.ok(ceiling);const bounds=new T.Box3().setFromObject(ceiling);
    assert.ok(bounds.min.y>=3&&bounds.max.y<=3.3,`ceiling bounds ${bounds.min.y}..${bounds.max.y}`);
    room.traverse(object=>{if(object instanceof T.Mesh)assert.equal(object.userData.cityZone,['living-home-paper','living-home-kitchen','living-home-portrait'][index]);});
  }
  assert.equal(solids.filter(object=>object.name==='preparation doorway lintel').length,3);
  let lights=0;staticRoot.traverse(object=>{if(object instanceof T.PointLight)lights++;});assert.equal(lights,0);
});

test('domestic surfaces are shared per palette across the avenue and original family home',()=>{
  assert.equal(createDomesticSurfaces(palette),createDomesticSurfaces(palette));
  assert.notEqual(createDomesticSurfaces({...palette}),createDomesticSurfaces(palette),'a separately owned palette has its own material lifecycle');
});
