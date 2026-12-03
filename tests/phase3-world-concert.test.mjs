import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';
import * as T from 'three';
import {concertSongs,concertEmbedUrl} from '../src/music-scores.mjs';
import {underworldBridgePoint,underworldFinaleFrame} from '../src/world/celebration-motion.mjs';
import {MEMORIAL} from '../src/world/memorial-location.mjs';
import {journeyPose,stops} from '../src/world/journey.mjs';
import {scratchModuleURL} from './helpers/source-loader.mjs';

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
  const url=scratchModuleURL(code);urls.set(file,url);return url;
}
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:value=>({width:String(value).length*12})},{get:(object,key)=>object[key]??(()=>{}),set:(object,key,value)=>(object[key]=value,true)});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(value){}})};
T.TextureLoader.prototype.load=function(){return new T.Texture();};

const {createNeighborhood}=await import(await sourceURL(path.join(root,'src/world/neighborhood.ts')));
const {createWorldOfTheDead}=await import(await sourceURL(path.join(root,'src/world/world-of-the-dead.ts')));
const {createNightSky}=await import(await sourceURL(path.join(root,'src/world/night-sky.ts')));
const scene=new T.Scene(),world=createNeighborhood(scene);

test('central plaza bandstand features a female singer, concert hotspot, and Coco plaza warmth',()=>{
  const singer=scene.getObjectByName('Plaza concert female singer');
  assert.ok(singer,'female singer performer exists on the plaza bandstand');
  assert.ok(Math.abs(singer.position.x)<.2&&Math.abs(singer.position.y-.41)<.05&&singer.position.z<-46.5,'female singer stands on center plaza stage');
  const hotspot=world.hotspots.find(h=>h.id==='concert');
  assert.ok(hotspot&&hotspot.chapter==='plaza','concert hotspot belongs to the plaza stop');
  const plazaStop=stops.find(s=>s.id==='plaza');
  const cam=journeyPose(plazaStop.progress).position;
  assert.ok(Math.hypot(hotspot.position.x-cam[0],hotspot.position.y-cam[1],hotspot.position.z-cam[2])<9,'concert hotspot is within 9m of the plaza stop');
});

test('requested YouTube concert songs are registered and queued in exact requested order',()=>{
  assert.deepEqual(concertSongs.map(s=>s.id),['S2eXKEOw1BU','OnFEO6_OrYc']);
  const first=new URL(concertEmbedUrl(0));
  assert.equal(first.pathname,'/embed/S2eXKEOw1BU');
  assert.equal(first.searchParams.get('playlist'),null,'the owned controller advances tracks without an iframe playlist');
  assert.equal(first.searchParams.get('enablejsapi'),'1');
  const second=new URL(concertEmbedUrl(1));
  assert.equal(second.pathname,'/embed/OnFEO6_OrYc');
});

test('distant illuminated skyline city and expanded horizon fireworks exist within draw-call budget',()=>{
  const skyline=scene.children[0].children.filter(c=>c.name==='city-far-skyline');
  assert.equal(skyline.length,6,'far-away city adds exactly 6 instanced batches to staticRoot');
  assert.ok(skyline.every(m=>m instanceof T.InstancedMesh&&m.frustumCulled),'distant city instances preserve native frustum culling');
  const skyScene=new T.Scene(),sky=createNightSky(skyScene);
  sky.update(12,true,1);
  const fireworks=skyScene.getObjectByName('Moon stars and celebration fireworks');
  const burstClouds=fireworks.children.filter(c=>c instanceof T.Points);
  assert.ok(burstClouds.length>=19,'stars + bright stars + 7 town fireworks + 10 distant horizon city fireworks');
  sky.dispose();
});

test('underworld finale curve launches from memorial, crosses sky-bridge, and delivers lantern into loved one hands',()=>{
  const start=underworldFinaleFrame(0);
  assert.deepEqual(start.lantern,MEMORIAL.launch);
  assert.equal(start.receive,0);assert.equal(start.worldReveal,0);
  let prev=start;
  for(let t=.25;t<=28;t+=.25){
    const f=underworldFinaleFrame(t);
    assert.ok([...f.lantern,...f.camera,...f.look].every(Number.isFinite),'finite underworld finale frame');
    assert.ok(Math.hypot(f.lantern[0]-prev.lantern[0],f.lantern[1]-prev.lantern[1],f.lantern[2]-prev.lantern[2])<4.5,'smooth continuous lantern path');
    prev=f;
  }
  const atPortal=underworldFinaleFrame(9.5);
  assert.ok(Math.hypot(atPortal.lantern[0]-57.2,atPortal.lantern[1]-38.0,atPortal.lantern[2]+28)<.001,'lantern enters dead-center high through the sky portal at s=9.5');
  assert.ok(atPortal.portalPulse>.9,'portal pulses at peak as the lantern passes through');
  const midBridge=underworldFinaleFrame(14.75);
  const expectedMid=underworldBridgePoint(.5);
  assert.ok(Math.hypot(midBridge.lantern[0]-expectedMid.x,midBridge.lantern[1]-expectedMid.y,midBridge.lantern[2]-expectedMid.z)<.001,'lantern tracks shared parametric sky-path spline');
  const end=underworldFinaleFrame(28);
  assert.equal(end.done,true);assert.equal(end.receive,1);assert.equal(end.worldReveal,1);
  assert.ok(Math.hypot(end.lantern[0]-58,end.lantern[1]-83.32,end.lantern[2]+102.4)<.001,'lantern lands cleanly in recipient arms');
});

test('huge World of the Dead starts dormant, frames the inspired Sky Portal + path arches, animates reception, and disposes cleanly',()=>{
  const uScene=new T.Scene();
  const underworld=createWorldOfTheDead(uScene,world.p);
  assert.equal(underworld.root.visible,false,'World of the Dead stays hidden during town walk');
  const portal=underworld.root.getObjectByName('Día de Muertos Sky Portal');
  assert.ok(portal&&Math.hypot(portal.position.x-57.2,portal.position.y-38.0,portal.position.z+28)<.01,'Calavera & marigold Sky Portal stands high on the launch trajectory');
  assert.ok(portal.getObjectByName('CalaveraThreshold'),'Sky Portal crowns a sculpted miniature calavera echoing the entrance threshold');
  const metropolis=underworld.root.getObjectByName('World of the Dead metropolis');
  assert.ok(metropolis,'metropolis container exists');
  const recipient=underworld.root.getObjectByName('Remembered loved one receiving the lantern');
  assert.ok(recipient,'waiting loved one figure exists on the arrival terrace');
  const leftArm=recipient.getObjectByName('recipient-left-arm');
  assert.ok(leftArm,'recipient arm exists');
  underworld.setVisible(true);
  underworld.update(2,true,0,.5,.8,0);
  assert.equal(metropolis.visible,false,'metropolis waits until crossing the portal veil');
  const initialArm=leftArm.rotation.x;
  underworld.update(4,true,1,1,.2,1);
  assert.equal(metropolis.visible,true,'metropolis illuminates as the lantern crosses the portal');
  const raisedArm=leftArm.rotation.x;
  assert.ok(raisedArm<initialArm,'recipient raises both arms toward the incoming lantern');
  const instanced=[];
  underworld.root.traverse(c=>{if(c instanceof T.InstancedMesh)instanced.push(c);});
  assert.ok(instanced.length>=12,'bridge, towers, and lit windows use bounded InstancedMesh batches');
  underworld.dispose();
  assert.equal(uScene.getObjectByName('World of the Dead'),undefined);
});

test('film background player contract stays intact alongside concert and underworld controls',async()=>{
  const main=await readFile(path.join(root,'src/main.ts'),'utf8');
  const visitControls=await readFile(path.join(root,'src/visit-controls.ts'),'utf8');
  for(const token of ['film-music','film-player','film-frame','concert-music','concert-player','farewell-underworld','exit-underworld']){
    assert.ok(main.includes(token),`main.ts retains ${token}`);
  }
  assert.ok(main.includes('createConcertPlayer'),'one soundtrack owner controls song sequencing');
  assert.ok(visitControls.includes('visit-recording')&&visitControls.includes('concert-music'));
});

test('finale keeps lantern and waiting loved one comfortably inside 16:9 desktop and 390x844 mobile frames',()=>{
  for(const aspect of [16/9,390/844]){
    const cam=new T.PerspectiveCamera(60,aspect,.1,950);
    for(const s of [3.5,9.5,14,19,22,25,28]){
      const f=underworldFinaleFrame(s);
      cam.fov=55+5*f.worldReveal;
      cam.position.set(...f.camera);
      cam.lookAt(...f.look);
      cam.updateMatrixWorld();cam.updateProjectionMatrix();
      const l=new T.Vector3(...f.lantern).project(cam);
      assert.ok(Math.abs(l.x)<.85&&Math.abs(l.y)<.85&&l.z<1,`lantern in frame at s=${s} aspect=${aspect.toFixed(2)}: (${l.x.toFixed(2)},${l.y.toFixed(2)})`);
      if(s>=24){
        const r=new T.Vector3(58,83,-103.2).project(cam);
        assert.ok(Math.abs(r.x)<.85&&r.y>-.65&&r.y<.85&&r.z<1,`recipient visible above bottom card at s=${s} aspect=${aspect.toFixed(2)}: (${r.x.toFixed(2)},${r.y.toFixed(2)})`);
      }
    }
  }
});

test('first-home bedroom displays mother portrait shrine and weeping daughter, while stairs and perimeter stay clean and chunked',()=>{
  const woman=scene.getObjectByName('Woman crying at mother portrait');
  assert.ok(woman,'mourning daughter is seated in upstairs bedroom');
  assert.ok(woman.getObjectByName('Weeping handkerchief')&&woman.getObjectByName('Remembrance marigold'),'daughter holds handkerchief and marigold');
  const portraitHotspot=world.hotspots.find(h=>h.id==='mother-portrait');
  assert.ok(portraitHotspot&&portraitHotspot.position.y>3.3,'bedroom portrait hotspot sits upstairs');
  const stageTrumpeter=scene.getObjectByName('Plaza concert female singer')?.parent;
  assert.ok(stageTrumpeter,'plaza concert cast present');
  let lights=0;scene.traverse(o=>{if(o instanceof T.PointLight)lights++;});
  assert.equal(lights,8,'adds zero extra point lights for bedroom altar or stage');
  const boundaryBatches=scene.children[0].children.filter(c=>c.name.startsWith('city-boundary:'));
  assert.ok(boundaryBatches.length>=16,'city-boundary perimeter is spatially chunked for frustum culling');
  const beforePause=JSON.stringify(woman.toJSON().object);
  world.update(45,.4,false,false,new T.Vector3(-12,5,-14.5));
  assert.equal(JSON.stringify(woman.toJSON().object),beforePause,'bedroom mourning animation freezes cleanly when motion is disabled');
});

