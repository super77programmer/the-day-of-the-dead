import test from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {underworldRecipientWalk,underworldEscortFrame} from '../src/world/celebration-motion.mjs';
import {afterlifeWalkable} from './helpers/afterlife-walkable.mjs';
import {exhibits as worldExhibits,boneFacts} from '../src/world-learning-data.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),urls=new Map();
async function sourceURL(file){
  if(urls.has(file))return urls.get(file);
  if(path.extname(file)==='.json'){
    const json=await readFile(file,'utf8');
    const url='data:text/javascript;base64,'+Buffer.from(`export default ${json};`).toString('base64');
    urls.set(file,url);return url;
  }
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
    let target;
    if(specifier.startsWith('.')){
      const resolved=path.resolve(path.dirname(file),specifier),ext=path.extname(resolved);
      if(ext==='.mjs'||ext==='.json')target=ext==='.json'?await sourceURL(resolved):pathToFileURL(resolved).href;
      else target=await sourceURL(ext?resolved:resolved+'.ts');
    }else target=import.meta.resolve(specifier);
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');
  urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

test('Elder memory keeper and Cemetery mourners are grounded and clear of static colliders',async()=>{
  const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
  const {buildCelebration}=await import(await sourceURL(path.join(root,'src/world/celebration.ts')));
  const {buildCityOfRemembrance}=await import(await sourceURL(path.join(root,'src/world/city-of-remembrance.ts')));
  const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));

  const p=createPalette();
  const staticRoot=new T.Group(),dynamic=new T.Group();
  buildCelebration(staticRoot,dynamic,p);
  const city=buildCityOfRemembrance(staticRoot,dynamic,p);

  const elder=dynamic.getObjectByName('Seated elder memory keeper');
  const portrait=dynamic.getObjectByName('Elder keepsake family portrait');
  assert.ok(elder,'Seated elder memory keeper exists in courtyard');
  assert.ok(portrait,'Elder keepsake family portrait exists');

  const scene=new T.Scene();
  const nb=createNeighborhood(scene);
  scene.updateMatrixWorld(true);

  const checkNames=[
    'Seated elder memory keeper',
    'Living memorial mourner 1',
    'Living memorial mourner 2',
    'Living memorial mourner 3',
    'Living memorial mourner 4',
  ];
  for(const name of checkNames){
    const obj=scene.getObjectByName(name);
    assert.ok(obj,`${name} present in full neighborhood scene`);
    const wp=new T.Vector3();obj.getWorldPosition(wp);
    const seated=name==='Seated elder memory keeper';
    assert.ok(seated?(wp.y>=-0.36&&wp.y<=-0.30):(wp.y>=-0.05&&wp.y<=0.35),`${name} grounded cleanly (y=${wp.y.toFixed(2)})`);
    for(const c of nb.colliders){
      if(c.name===name||(seated&&c.name==='patio timber chair'&&Math.hypot((c.minX+c.maxX)/2-wp.x,(c.minZ+c.maxZ)/2-wp.z)<0.45))continue;
      const hit=wp.x>c.minX-0.18&&wp.x<c.maxX+0.18&&wp.z>c.minZ-0.18&&wp.z<c.maxZ+0.18&&(c.minY??0)<1.8&&(c.maxY??2.5)>0.1;
      assert.equal(hit,false,`${name} at (${wp.x.toFixed(2)},${wp.z.toFixed(2)}) clears collider '${c.name}' [${c.minX},${c.maxX}]x[${c.minZ},${c.maxZ}]`);
    }
  }

  const cam=new T.Vector3(56,2,-6);
  const embers=dynamic.getObjectByName('Living world remembrance embers');
  assert.ok(embers,'Living world remembrance embers present in cemetery');
  city.update(0.5,true,cam);
  const posAttr=embers.geometry.attributes.position;
  const y0=posAttr.getY(0);
  city.update(1.4,false,cam);
  assert.equal(posAttr.getY(0),y0,'Embers freeze cleanly when motion is off');
  city.update(1.4,true,cam);
  assert.notEqual(posAttr.getY(0),y0,'Embers rise continuously when motion is on');
});

test('Focused World of the Dead overlook, lead guitarist, 5-piece band, and lantern escort stay clean & bounded',async()=>{
  const {createPalette}=await import(await sourceURL(path.join(root,'src/world/materials.ts')));
  const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));

  const scene=new T.Scene(),p=createPalette();
  const uwd=createWorldOfTheDead(scene,p);
  assert.deepEqual(uwd.places.slice(0,4).map(pl=>pl.id),['terrace','concert','overlook','waterfalls']);
  assert.equal(uwd.expandedPlaces.length,15);

  for(const name of ['Afterlife Sky Overlook','Grand Afterlife Plaza','Afterlife lead guitarist','Afterlife mariachi musician','Carried remembered lantern']){
    assert.ok(scene.getObjectByName(name),`${name} built inside World of the Dead`);
  }

  let lights=0;
  scene.traverse(o=>{if(o instanceof T.PointLight)lights++;});
  assert.ok(lights<=1,`World of the Dead keeps <= 1 PointLight (found ${lights})`);

  uwd.setVisible(true);
  uwd.setLanternName('Abuela Elena');
  uwd.setEscortProgress(0.5);
  uwd.update(1.0,true,1,1,0,1);
  const pos=uwd.recipientWorldPosition();
  // Halfway along the procession she is on the cross street, not on the promenade: the walk now goes
  // out through the entrance arch and along the Paseo de las Campanas before coming back.
  assert.ok(pos[2]<-103&&pos[2]>-109&&pos[0]>70&&pos[0]<101,
   `Carried lantern is halfway along the cross street (x=${pos[0].toFixed(2)}, z=${pos[2].toFixed(2)})`);
  uwd.setEscortProgress(0.9);uwd.update(1.0,true,1,1,0,1);
  const late=uwd.recipientWorldPosition();
  assert.ok(late[2]<-110&&late[2]>-126&&Math.abs(late[0]-58)<3.3,
   `Carried lantern progresses cleanly down the marigold promenade (x=${late[0].toFixed(2)}, z=${late[2].toFixed(2)})`);
  uwd.setEscortProgress(0.5);uwd.update(1.0,true,1,1,0,1);

  // Check zero handoff discontinuity at s = 28s
  const f28=underworldEscortFrame(28);
  const f28b=underworldEscortFrame(28.02);
  const dCam=Math.hypot(f28b.camera[0]-f28.camera[0],f28b.camera[1]-f28.camera[1],f28b.camera[2]-f28.camera[2]);
  const dLook=Math.hypot(f28b.look[0]-f28.look[0],f28b.look[1]-f28.look[1],f28b.look[2]-f28.look[2]);
  assert.ok(dCam<0.05,`Escort camera handoff at 28s is smooth (delta=${dCam.toFixed(4)})`);
  assert.ok(dLook<0.05,`Escort look handoff at 28s is smooth (delta=${dLook.toFixed(4)})`);

  // Every step is on ground the runtime accepts, and once she is inside the opera the ceremonial
  // approach stays in the clear central aisle. It no longer holds for the whole walk, because the
  // procession leaves the aisle to go through the arch and along the cross street.
  for(let pWalk=0;pWalk<=1;pWalk+=0.02){
    const w=underworldRecipientWalk(pWalk);
    assert.ok(afterlifeWalkable(w.x,w.z),`Escort walk steps off walkable ground at (${w.x.toFixed(2)},${w.z.toFixed(2)}) p=${pWalk}`);
    if(w.z<-114.5)assert.ok(w.x>=56.2&&w.x<=59.8,`Escort walk x=${w.x.toFixed(2)} leaves the clear center aisle inside the opera`);
  }
  const fEnd=underworldEscortFrame(46);
  assert.equal(fEnd.done,true);
  assert.ok(fEnd.camera[0]>50&&fEnd.camera[0]<60,`Final escort camera stays inside plaza (x=${fEnd.camera[0].toFixed(2)})`);
});

test('Dual-mode build ships game.html alongside three entrance modes and keeps presentation notes free of personal names',async()=>{
  const presTs=await readFile(path.join(root,'src/presentation-notes.ts'),'utf8');
  const mainTs=await readFile(path.join(root,'src/main.ts'),'utf8');
  const visitTs=await readFile(path.join(root,'src/visit-controls.ts'),'utf8');
  const viteTs=await readFile(path.join(root,'vite.config.ts'),'utf8');

  assert.equal(viteTs.includes('game.html'),true,'vite.config.ts bundles game.html alongside index.html');
  assert.equal(mainTs.includes('/game.html'),true,'main.ts exposes game.html in Journey drawer for World & Game mode');
  assert.ok(mainTs.includes('id="present-button"')&&mainTs.includes('id="presenter-panel"'));
  assert.ok(mainTs.includes('id="escort-tracker"')&&visitTs.includes("dock.id='visit-dock'")&&visitTs.includes("more.id='dock-more'"));
  assert.equal(worldExhibits.length,9);
  assert.equal(boneFacts.length,16);

  const joined=`${presTs}\n${JSON.stringify(worldExhibits)}`;
  for(const banned of ['Malak','Yassin','Aly','Mazen','Tarek','Part A']){
    assert.equal(joined.includes(banned),false,`Showcase & notes exclude '${banned}'`);
  }
  assert.ok(JSON.stringify(worldExhibits).includes('Malek Wessam')&&JSON.stringify(worldExhibits).includes('Kareem Mokhless'));
});
