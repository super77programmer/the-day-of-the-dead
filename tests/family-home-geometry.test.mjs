import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {journeyPose,blockedAt,walkingEyeHeight} from '../src/world/journey.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),urls=new Map();
async function sourceURL(file){
  if(urls.has(file))return urls.get(file);
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
    let target;
    if(specifier.startsWith('.')){const resolved=path.resolve(path.dirname(file),specifier);target=path.extname(resolved)==='.mjs'?pathToFileURL(resolved).href:await sourceURL(path.extname(resolved)?resolved:resolved+'.ts');}
    else target=import.meta.resolve(specifier);
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(file,url);return url;
}
// The TV and small authored material maps need a canvas; geometry needs no renderer.
const context=new Proxy({measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};
const colors=['cream','ochre','rose','teal','blue','terra','wall','stone','floor','dark','wood','woodLight','gold','iron','green','leaf','orange','yellow','pink','purple','paperTeal','white','bread','icing','cloth','wax','flame','window','water'];
const p=Object.fromEntries(colors.map(color=>[color,new T.MeshStandardMaterial()]));
const {buildFamilyHome}=await import(await sourceURL(path.join(root,'src/world/family-home.ts')));
const {buildUpperHome}=await import(await sourceURL(path.join(root,'src/world/upper-home.ts')));
const entrancePath=path.join(root,'src/world/entrance-home.ts');
const entrance=await access(entrancePath).then(async()=>await import(await sourceURL(entrancePath)),()=>null);
const fixed=new T.Group(),dynamic=new T.Group();
if(entrance)entrance.buildEntranceHome(fixed,p);
const family=buildFamilyHome(fixed,dynamic,p),upper=buildUpperHome(fixed,dynamic,p);
fixed.updateMatrixWorld(true);dynamic.updateMatrixWorld(true);
const meshes=[],solids=[],supportBins=new Map();
fixed.traverse(object=>{
  if(object instanceof T.Mesh){
    meshes.push(object);
    const bounds=new T.Box3().setFromObject(object);
    for(let x=Math.floor(bounds.min.x);x<=Math.floor(bounds.max.x);x++)for(let z=Math.floor(bounds.min.z);z<=Math.floor(bounds.max.z);z++){
      const key=x+','+z,list=supportBins.get(key)??[];list.push({object,bounds});supportBins.set(key,list);
    }
  }
  if(object.userData.solid){const b=new T.Box3().setFromObject(object);solids.push({minX:b.min.x,maxX:b.max.x,minY:b.min.y,maxY:b.max.y,minZ:b.min.z,maxZ:b.max.z,name:object.userData.solid,object});}
});
const contains=(c,x,y,z)=>x>=c.minX-1e-6&&x<=c.maxX+1e-6&&y>=c.minY-1e-6&&y<=c.maxY+1e-6&&z>=c.minZ-1e-6&&z<=c.maxZ+1e-6;
function support(x,z,height,tolerance=.22){
  const ray=new T.Raycaster(new T.Vector3(x,height+tolerance+.001,z),new T.Vector3(0,-1,0),0,tolerance*2+.002);
  const candidates=(supportBins.get(Math.floor(x)+','+Math.floor(z))??[]).filter(({bounds})=>bounds.min.y<=height+tolerance&&bounds.max.y>=height-tolerance).map(({object})=>object);
  return ray.intersectObjects(candidates,false).find(hit=>Math.abs(hit.point.y-height)<=tolerance&&hit.face?.normal.y>.9);
}

test('the upstairs wing has an enclosed ground storey and real floor support',()=>{
  for(const [x,z] of [[-22.9,-12],[-20.4,-16.55],[-20.4,-7.9]])assert.ok(solids.some(c=>contains(c,x,1.5,z)),`missing lower-storey wall at ${x},${z}`);
  for(let x=-22.6;x<=-18.1;x+=.35)for(let z=-16.2;z<=-8.2;z+=.35)assert.ok(support(x,z,0,.04),`ground floor missing below ${x},${z}`);
});

test('the original entrance is a complete domestic-scale room',()=>{
  assert.equal(typeof entrance?.buildEntranceHome,'function','the old oversized inline shell needs its own complete builder');
  const ceilings=solids.filter(c=>c.minY>=3.2&&c.maxY<=3.6&&contains(c,-8,3.35,-21));
  assert.ok(ceilings.length,'entrance ceiling closes at about 3.35 m');
  for(const [x,z] of [[-12,-24.6],[-4.3,-24.6],[-12,-17.2],[-4.3,-17.2],[-8,-21]])assert.ok(support(x,z,0,.04),`entrance floor misses ${x},${z}`);
});

test('upstairs has a supported bedroom and lounge reached through real corridor doorways',()=>{
  for(const name of ['Upstairs family bedroom','Upstairs shared lounge','Family bedroom bed','Bedroom wardrobe','Upstairs writing desk'])assert.ok(fixed.getObjectByName(name),name);
  for(const [x,z] of [[-12,-15],[-10,-14],[-10,-10],[-12,-9],[-13.05,-14.7],[-13.05,-11.7]])assert.ok(support(x,z,3.3,.035),`upper room missing support at ${x},${z}`);
  for(const z of [-14.7,-11.7])for(let x=-13.8;x<=-12.2;x+=.1)assert.deepEqual(solids.filter(c=>blockedAt(x,z,[c],.24,5.05)).map(c=>c.name),[],`corridor doorway blocks ${x},${z}`);
  assert.ok(solids.some(c=>contains(c,-10.5,4.6,-12.5)&&/bedroom partition/.test(c.name)),'sleeping area has a real privacy partition');
  const bed=fixed.getObjectByName('Family bedroom bed');
  const bounds=new T.Box3().setFromObject(bed);
  assert.ok(Math.abs(bounds.min.y-3.3)<.015,'the bed legs stand on the actual upper floor');
  assert.ok(!fixed.getObjectByName('Dining room overlook gallery'),'the upstairs passage serves real rooms');
  const visitor=new T.Vector3(-13.65,5.05,-12.1),roomView=new T.Vector3(-10.2,4.5,-11.4),direction=roomView.clone().sub(visitor);
  const ray=new T.Raycaster(visitor,direction.clone().normalize(),0,direction.length());
  assert.deepEqual(ray.intersectObjects(solids.map(c=>c.object),true).map(hit=>hit.object.userData.solid),[],'the upstairs visitor stop sees into the shared lounge through its doorway');
});

test('actual transformed house solids leave every measured route body clear and supported',()=>{
  const collisions=[],unsupported=[];
  for(let i=0;i<=10000;i++){
    const progress=.34+i/10000*(.788-.34),position=journeyPose(progress).position;
    const hits=solids.filter(c=>blockedAt(position[0],position[2],[c],.24,position[1]));
    if(hits.length&&collisions.length<5)collisions.push({progress,position,names:hits.map(c=>c.name)});
    if(position[0]<-3.9)for(const [dx,dz] of [[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]]){
      const foot=walkingEyeHeight(position[0]+dx,position[2]+dz,position[1])-1.75;
      if(!support(position[0]+dx,position[2]+dz,foot)&&unsupported.length<5)unsupported.push({progress,position,offset:[dx,dz]});
    }
  }
  assert.deepEqual(collisions,[],'all doorways, stairs, landing, playroom and overlook retain body clearance');
  assert.deepEqual(unsupported,[],'all five body support probes stay on actual geometry');
});

test('house windows occupy actual openings instead of being pasted over a solid wall',()=>{
  const glass=solids.filter(c=>/window glass/.test(c.name));
  assert.ok(glass.length>=10,'the complete two-storey house has windowed exterior rooms');
  for(const window of glass){
    const x=(window.minX+window.maxX)/2,y=(window.minY+window.maxY)/2,z=(window.minZ+window.maxZ)/2;
    assert.deepEqual(solids.filter(c=>c!==window&&/wall|pier|lintel/.test(c.name)&&contains(c,x,y,z)).map(c=>c.name),[],`opaque wall occupies ${window.name}`);
  }
});

test('the shared dining-salon wall keeps its four windows without exterior planters or grilles',()=>{
  const facade=fixed.getObjectByName('family dining east wall');
  assert.ok(facade,'shared family wall exists');
  assert.equal(facade.children.filter(o=>o.userData.solid==='town recessed window glass').length,4);
  assert.deepEqual(facade.children.filter(o=>o instanceof T.Mesh&&o.position.z>.2).map(o=>o.position.toArray()),[],
    'street-side bars and flower boxes must not project into the adjoining salon or upstairs rooms');
});

test('music salon windows retain their openings and face their flower boxes toward the street',()=>{
  const facade=fixed.getObjectByName('villa music salon east wall');
  assert.ok(facade,'east salon frontage exists');
  const outward=new T.Vector3(0,0,1).transformDirection(facade.matrixWorld);
  assert.ok(outward.x>.999,'exterior window dressing faces east, away from the room');
  const windows=[];
  facade.traverse(object=>{if(object.userData.solid==='town recessed window glass')windows.push(object.getWorldPosition(new T.Vector3()));});
  assert.equal(windows.length,2);
  assert.deepEqual(windows.map(v=>Math.round(v.z*100)/100).sort((a,b)=>a-b),[-14.75,-10.95]);
});

test('original children, their held controllers and TV survive, with a frozen update contract',context=>{
  for(const name of ['Seated child 1 with controller','Seated child 2 with controller','Child 1 held game controller','Child 2 held game controller'])assert.ok(dynamic.getObjectByName(name),name);
  assert.ok(fixed.getObjectByName('Original sunset driving game on TV'));
  const before=dynamic.toJSON().object;
  family.update(40,false);upper.update(40,false);
  assert.deepEqual(dynamic.toJSON().object,before,'ambient motion off freezes the household');
  family.update(40,true);upper.update(40,true);
  dynamic.updateMatrixWorld(true);
  dynamic.traverse(object=>assert.ok(object.matrixWorld.elements.every(Number.isFinite),object.name));
  let lights=0;dynamic.traverse(object=>{if(object instanceof T.PointLight)lights++;});assert.equal(lights,2,'reuse the original two indoor lights');
  for(const object of meshes)assert.ok(['home','family','stair-hall','upper-home'].includes(object.userData.cityZone),`unassigned static batch in ${object.parent?.name}`);
  context.diagnostic(`${meshes.length} source static meshes; ${meshes.reduce((sum,object)=>sum+(object.geometry.index?.count??object.geometry.attributes.position.count)/3,0)} static triangles before material/zone batching; ${solids.length} real solid bounds; ${lights} existing indoor lights.`);
});

test('indoor relatives and children wear everyday clothes, with feet and pelvis on real supporting surfaces',()=>{
  const names=[...Array.from({length:4},(_,i)=>`Seated family member ${i+1}`),'Relative folding paper at pantry','Seated child 1 with controller','Seated child 2 with controller'];
  for(const name of names){
    const actor=dynamic.getObjectByName(name);assert.ok(actor,name);
    actor.traverse(object=>{if(object instanceof T.Mesh)assert.notEqual(object.material,p.icing,`${name} has an ordinary unpainted face`);});
    for(const side of ['Left','Right']){
      const shoe=actor.getObjectByName(side+' shoe');assert.ok(shoe,`${name} has a complete articulated ${side.toLowerCase()} leg`);
      const b=new T.Box3().setFromObject(shoe),x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2;
      assert.ok(support(x,z,b.min.y,.018),`${name}: ${side} sole at ${b.min.y} needs actual floor or footrest contact`);
    }
    if(name.startsWith('Seated')){
      const pelvis=actor.getObjectByName('Pelvis in everyday clothes');assert.ok(pelvis,name+' pelvis');
      const b=new T.Box3().setFromObject(pelvis),x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2;
      assert.ok(support(x,z,b.min.y,.022),`${name} rests on the actual chair or sofa cushion`);
    }
  }
});

test('both controllers, dinner spoons and folded paper stay in the actual hands through household motion',()=>{
  const position=new T.Vector3(),target=new T.Vector3();
  for(const time of [0,1.7,4.5,11.2,23.8,41.3]){
    family.update(time,true);upper.update(time,true);dynamic.updateMatrixWorld(true);
    for(let i=1;i<=4;i++){
      const actor=dynamic.getObjectByName(`Seated family member ${i}`),hand=actor.getObjectByName('Right hand contact'),spoon=actor.getObjectByName(`Dining spoon held by family member ${i}`);
      assert.ok(hand&&spoon,'the spoon has a real articulated hand');
      assert.ok(hand.getWorldPosition(position).distanceTo(spoon.getWorldPosition(target))<.004,`spoon ${i} drifts from the palm at ${time}`);
    }
    for(let i=1;i<=2;i++)for(const side of ['Left','Right']){
      const actor=dynamic.getObjectByName(`Seated child ${i} with controller`),hand=actor.getObjectByName(side+' hand contact'),grip=actor.getObjectByName(side+' controller grip contact');
      assert.ok(hand&&grip,'each controller has two actual hand contacts');
      assert.ok(hand.getWorldPosition(position).distanceTo(grip.getWorldPosition(target))<.004,`child ${i} ${side} hand misses its controller at ${time}`);
    }
    const relative=dynamic.getObjectByName('Relative folding paper at pantry');
    for(const side of ['Left','Right']){
      const hand=relative.getObjectByName(side+' hand contact'),edge=relative.getObjectByName(side+' held paper edge');assert.ok(hand&&edge);
      assert.ok(hand.getWorldPosition(position).distanceTo(edge.getWorldPosition(target))<.004,`folded paper loses its ${side} hand at ${time}`);
    }
  }
});

test('foyer decoration is cut paper held by cords above the visitor route',()=>{
  const flags=meshes.filter(o=>o.name==='Foyer cut-paper flag');
  const cords=meshes.filter(o=>o.name==='Foyer papel picado support cord');
  assert.equal(flags.length,22);assert.equal(cords.length,2);
  for(const flag of flags){
    assert.equal(flag.geometry.attributes.position.count,4,'paper is a thin sheet');
    assert.ok(flag.material.map&&flag.material.alphaTest>0,'cutouts reveal the room behind the paper');
    const top=flag.getWorldPosition(new T.Vector3());
    const ray=new T.Raycaster(top.clone().add(new T.Vector3(0,0,.06)),new T.Vector3(0,0,-1),0,.12);
    assert.ok(ray.intersectObjects(cords,false).length,'the paper upper edge meets its support cord');
    assert.ok(new T.Box3().setFromObject(flag).min.y>2.5,'paper keeps the walking view open');
  }
});

test('large home floors retain the authored floor texture density',()=>{
  let checked=0;
  for(const floor of meshes.filter(o=>o.userData.domesticFloorUV)){
    const uv=floor.geometry.attributes.uv,n=floor.geometry.attributes.normal,map=floor.material.map;
    const top=[];for(let i=0;i<n.count;i++)if(n.getY(i)>.9)top.push([uv.getX(i),uv.getY(i)]);
    const span=axis=>Math.max(...top.map(v=>v[axis]))-Math.min(...top.map(v=>v[axis]));
    assert.ok(Math.abs(span(0)*map.repeat.x/floor.scale.x-1/1.6)<1e-6);
    assert.ok(Math.abs(span(1)*map.repeat.y/floor.scale.z-1/1.6)<1e-6);
    checked++;
  }
  assert.ok(checked>=3,'entrance, parlor and salon floors are all corrected');
});

test('the bedroom stop frames the woman and real photograph together at desktop and phone widths',async()=>{
  await access(path.join(root,'public/assets/abuelita-portrait.jpg'));
  upper.update(1.2,true);dynamic.updateMatrixWorld(true);
  const woman=dynamic.getObjectByName('Woman crying at mother portrait');
  const tear=woman.getObjectByName('Glistening tear');
  const photoFrame=fixed.getObjectByName('Framed portrait of mother');
  const photo=photoFrame.children.find(o=>o.geometry?.type==='PlaneGeometry');
  assert.ok(photo?.material?.map);
  const pose=journeyPose(.674);
  const screenPoints=[
    tear.getWorldPosition(new T.Vector3()),
    ...[[0,0],[0,-.12],[-.14,.13],[.14,.13]].map(([x,y])=>photo.localToWorld(new T.Vector3(x,y,0))),
  ];
  const photoCenter=photo.getWorldPosition(new T.Vector3());
  const wick=photoFrame.parent.children.find(o=>o.isMesh&&Math.abs(o.position.x+.24)<1e-6&&o.scale.y===.088);
  assert.ok(wick);
  assert.ok(upper.portraitLightAnchor.distanceTo(wick.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,wick.scale.y*1.03,0)))<1e-6);
  for(const aspect of [1366/768,390/844]){
    const camera=new T.PerspectiveCamera(pose.fov+(aspect<.8?7:0),aspect,.08,20);
    camera.position.fromArray(pose.position);camera.lookAt(new T.Vector3().fromArray(pose.target));camera.updateMatrixWorld();
    for(const p of screenPoints){
      const ndc=p.clone().project(camera);
      assert.ok(Math.abs(ndc.x)<.92&&Math.abs(ndc.y)<.85,`both subjects belong inside the frame at ${aspect}: ${ndc.toArray()}`);
      const d=p.clone().sub(camera.position);
      const hits=new T.Raycaster(camera.position,d.clone().normalize(),.08,d.length()-.018).intersectObjects(meshes,false);
      assert.equal(hits.length,0,JSON.stringify({p:p.toArray(),hits:hits.map(h=>[h.object.name,h.object.parent.name,h.point.toArray()])}));
    }
    const normal=new T.Vector3(0,0,1).transformDirection(photo.matrixWorld);
    assert.ok(normal.dot(camera.position.clone().sub(photoCenter).normalize())>.45,'the photograph faces the visitor, it is not a back view');
  }
});
