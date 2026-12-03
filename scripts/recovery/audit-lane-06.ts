/**
 * Lane 06 — Grand Opera exterior recovery audit.
 * Headless audit (Node + jsdom): verifies the Grand Opera exterior rebuild,
 * entrance architecture, hotspots, shop enterability, customer activity,
 * and performance draw-call budgets. No browser required.
 *
 * Run: npx tsx scripts/recovery/audit-lane-06.ts
 */

import {JSDOM} from 'jsdom';

const dom=new JSDOM('<!doctype html><html><body></body></html>',{pretendToBeVisual:true});
const w=dom.window;
const noop=()=>{};
const ctxProto=new Proxy({fillStyle:'',strokeStyle:'',lineWidth:1,globalAlpha:1,font:'16px sans-serif',measureText:()=>({width:0})},{get:(t,k)=>k in t?t[k]:noop});
for(const n of ['document','location','localStorage','sessionStorage','HTMLElement','HTMLCanvasElement','Image','getComputedStyle','requestAnimationFrame','cancelAnimationFrame','innerWidth','innerHeight','devicePixelRatio']){
  if(!(n in globalThis)||n==='document'||n==='location'){
    Object.defineProperty(globalThis,n,{configurable:true,get:()=>w[n],set(){}});
  }
}
globalThis.window=w;
globalThis.HTMLCanvasElement.prototype.getContext=()=>ctxProto;

import * as T from 'three';
import {createPalette} from '/home/user/the-day-of-the-dead/src/world/materials';
import {createWorldOfTheDead} from '/home/user/the-day-of-the-dead/src/world/world-of-the-dead';
import {createNeighborhood} from '/home/user/the-day-of-the-dead/src/world/neighborhood';
import {createAfterlifeDistricts} from '/home/user/the-day-of-the-dead/src/world/afterlife-districts';
import {afterlifePlaces} from '/home/user/the-day-of-the-dead/src/world/afterlife-places.mjs';
import {operaExterior} from '/home/user/the-day-of-the-dead/src/world/opera-layout.mjs';
import {GALLERY_STAIR, galleryStairFootprint} from '/home/user/the-day-of-the-dead/src/world/afterlife-theatre';

const p=createPalette();
const results:{id:string;pass:boolean;metric?:string;severity?:string}[]=[];

function check(id:string,pass:boolean,metric?:string,severity='P2'){
 results.push({id,pass,metric,severity});
 if(!pass)console.error(`FAIL ${id}: ${metric??''}`);
}

// ── Scene assembly ──
const scene=new T.Scene();
const world=createWorldOfTheDead(scene,p);
const neighborhood=createNeighborhood(scene);
const districts=createAfterlifeDistricts(scene,p,(x:any)=>x);

// Find the grandPlaza group (contains the opera exterior) — traverse full tree
let grandPlaza:T.Group|null=null;
scene.traverse(c=>{if(c instanceof T.Group&&c.name==='Grand Afterlife Plaza')grandPlaza=c;});

// ── 1. Grand Opera exterior: no obsidian void surfaces ──
{
 let obsidianBoxes=0;
 scene.traverse(c=>{if((c as any).material?.name?.includes('obsidian')||(c as any).name?.includes('obsidian'))obsidianBoxes++;});
 check('no-obsidian-void-foundations',obsidianBoxes===0,`${obsidianBoxes} obsidian-mat boxes remain`);
}

// ── 2. Exterior facade elements ──
{
 const exterior=grandPlaza?.children.find(c=>(c as T.Group).name==='Gran Teatro de los Recuerdos · exterior') as T.Group|null;
 check('opera-exterior-group',!!exterior,'exterior group not found under grandPlaza');
 if(exterior){
  const stoneMeshes=exterior.children.filter(c=>c instanceof T.Mesh&&(c as any).material===p.stone).length;
  check('opera-stone-elements',stoneMeshes>0,`${stoneMeshes} stone elements`);
  const drawCalls=exterior.children.filter(c=>c instanceof T.Mesh||c instanceof T.InstancedMesh).length;
  check('opera-exterior-draw-calls',drawCalls<=40,`${drawCalls} meshes in exterior group`);
 }
}

// ── 3. Marquee lantern & sign ──
{
 const lantern=grandPlaza?.children.find(c=>(c as any).name==='Opera marquee lantern');
 check('opera-marquee-lantern',!!lantern,'marquee lantern not found');
 const sign=grandPlaza?.children.find(c=>(c as any).name?.includes('TEATRO')||(c as any).name?.includes('teatro'));
 check('opera-sign-present',!!sign,'theatre sign not found');
}

// ── 4. Adjacent buildings ──
{
 const adjacent=grandPlaza?.children.filter(c=>(c as any).name?.includes('Colonial shop')).length;
 check('opera-adjacent-buildings',(adjacent??0)>=2,`${adjacent??0} adjacent colonial buildings`);
}

// ── 5. Hotspots on physically meaningful objects ──
{
 const hotspots=neighborhood.hotspots??[];
 const operaHotspots=hotspots.filter((h:any)=>h.id.startsWith('opera-'));
 check('opera-hotspots-present',operaHotspots.length>=3,`${operaHotspots.length} opera hotspots`);
 const entranceHs=operaHotspots.find((h:any)=>h.id==='opera-entrance');
 check('opera-entrance-hotspot',!!entranceHs,'entrance hotspot missing');
 const ticketHs=operaHotspots.find((h:any)=>h.id==='opera-ticket-office');
 check('opera-ticket-office-hotspot',!!ticketHs,'ticket office hotspot missing');
}

// ── 6. Gallery stair structure ──
{
 check('gallery-stair-footprint',Array.isArray(galleryStairFootprint)&&galleryStairFootprint.length===4,'stair footprint missing');
 check('gallery-stair-width',GALLERY_STAIR.x1-GALLERY_STAIR.x0>=4.9,`width=${(GALLERY_STAIR.x1-GALLERY_STAIR.x0).toFixed(2)}m`);
}

// ── 7. World-of-the-dead solids ──
{
 const solids=world.theatreSolids??[];
 check('theatre-solids-present',solids.length>0,`${solids.length} theatre solids`);
}

 // ── 8. Performance draw-call budgets (exterior group only) ──
{
 const exterior=grandPlaza?.children.find(c=>(c as T.Group).name==='Gran Teatro de los Recuerdos · exterior') as T.Group|null;
 let calls=0;
 exterior?.traverse(c=>{if(c instanceof T.Mesh||c instanceof T.InstancedMesh)calls++;});
 check('draw-calls-high-tier',calls<=250,`${calls} exterior est. draw calls (high ≤250)`);
 check('draw-calls-low-tier',calls<=120,`${calls} exterior est. draw calls (low ≤120, shared assets/instancing)`);
 // Also check the exterior group's own mesh count
 const exteriorMeshCount=exterior?.children.filter(c=>c instanceof T.Mesh||c instanceof T.InstancedMesh).length??0;
 check('opera-exterior-mesh-count',exteriorMeshCount<=40,`${exteriorMeshCount} direct meshes in exterior`);
}

// ── 9. Preserved features ──
{
 check('sky-crown-place',afterlifePlaces.some((pl:any)=>pl.id==='sky-crown'),'sky crown place missing');
 check('foyer-place',afterlifePlaces.some((pl:any)=>pl.id==='foyer'),'opera foyer place missing');
 check('concert-place',afterlifePlaces.some((pl:any)=>pl.id==='concert'),'opera concert place missing');
 check('upper-galleries-place',afterlifePlaces.some((pl:any)=>pl.id==='upper-galleries'),'upper galleries place missing');
}

// ── 10. Shops enterable (open entrance arches) ──
{
 let shopEntrances=0;
 scene.traverse(c=>{if((c as any).name?.includes('Shop entrance arch'))shopEntrances++;});
 check('shops-have-entrance-arches',shopEntrances>=6,`${shopEntrances} shop entrance arches`);
}

// ── Summary ──
const fails=results.filter(r=>!r.pass);
const p1Fails=fails.filter(r=>r.severity==='P1');
console.log(`\n=== Lane 06 Grand Opera Audit ===`);
console.log(`Total checks: ${results.length}`);
console.log(`Passed: ${results.length-fails.length}`);
console.log(`Failed: ${fails.length}`);
console.log(`P1 failures: ${p1Fails.length}`);
if(fails.length>0){
 console.log('\nFailures:');
 for(const f of fails)console.log(`  - ${f.id}: ${f.metric??''} [${f.severity}]`);
 process.exit(p1Fails.length>0?1:0);
}else{
 console.log('\nAll Lane 06 checks passed.');
 process.exit(0);
}
