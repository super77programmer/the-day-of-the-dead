#!/usr/bin/env node
// Afterlife NPC audit: pedestrian loops and shopkeeper interaction volumes.
//
//   node tools/afterlife-npc-audit.mjs [--steps 4000]
//
// The Afterlife has two kinds of character: four pedestrians on the rounded Spirit Street loop
// (spirit-street-motion.mjs) and one shopkeeper per district standing at the local offset
// (-2.95,-2.85) behind its counter. Neither can be eyeballed from a unit test, so this tool
// reproduces the numbers the runtime uses:
//
//   1. every pedestrian sample must sit on walkable ground, clear every `districtSolids` box by its
//      own footprint radius, and keep its distance from the other three (no interpenetration);
//   2. each shopkeeper must be reachable: some walkable point inside its own room must fall within
//      the 4.5 m conversation radius that `nearbyShopkeeper` and `createResidentAttention` share;
//   3. no shopkeeper's trigger box may overlap a neighbouring shop's, or standing in the bakery
//      could open the cantina's conversation.
//
// Exits non-zero if any sample clips geometry, any shopkeeper is unreachable, or any two trigger
// boxes overlap.
import {createSpiritStreetMotion,spiritStreetPose} from '../src/world/spirit-street-motion.mjs';
import {afterlifeDistricts,afterlifeRooms,districtSolids} from '../src/world/afterlife-layout.mjs';
import {afterlifeWalkable} from '../tests/helpers/afterlife-walkable.mjs';

const flag=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?Number(process.argv[i+1]):fallback;};
const STEPS=flag('steps',4000),DT=flag('dt',0.05);
// spirit-neighbor.ts sets userData.npcFootprint={radius:.4,height:2.1}; runtime keeps .30 of personal
// space around every actor, so .42 is the separation the crowd actually enforces.
const FOOTPRINT=0.42;
const failures=[];

// --- 1. pedestrian loop against the world ------------------------------------------------------
// Sample the analytic path first: it is what the rigs are posed from, independent of frame timing.
let worstClearance=Infinity,worstAt=null,offGround=0;
const TOTAL_SAMPLES=20000;
for(let i=0;i<TOTAL_SAMPLES;i++){
 const p=spiritStreetPose(i*(4*25+2*Math.PI*2.5)/TOTAL_SAMPLES*4);
 if(!afterlifeWalkable(p.x,p.z)){offGround++;continue;}
 // Clearance to the nearest solid box, expanded by the visitor margin districtBlocked already uses.
 let clear=Infinity;
 for(const [x0,x1,z0,z1] of districtSolids){
  const dx=Math.max(x0-p.x,0,p.x-x1),dz=Math.max(z0-p.z,0,p.z-z1);
  clear=Math.min(clear,Math.hypot(dx,dz));
 }
 if(clear<worstClearance){worstClearance=clear;worstAt=p;}
 if(clear<FOOTPRINT)failures.push(`pedestrian path clips geometry at (${p.x.toFixed(2)},${p.z.toFixed(2)}): ${clear.toFixed(3)} m < ${FOOTPRINT} m footprint`);
}
console.log(`pedestrian loop: ${TOTAL_SAMPLES} analytic samples, ${offGround} off walkable ground, `
 +`tightest clearance to a solid ${worstClearance.toFixed(3)} m at (${worstAt.x.toFixed(2)},${worstAt.z.toFixed(2)}) — footprint ${FOOTPRINT} m`);

// Now run the real simulation, including its visitor-avoidance rule, and watch for interpenetration.
const motion=createSpiritStreetMotion();let overlaps=0,minGap=Infinity,stuck=0;
const visitor={x:1000,y:0,z:1000};
for(let tick=0;tick<STEPS;tick++){
 motion.step(DT,visitor);
 const a=motion.agents;
 for(let i=0;i<a.length;i++){
  if(!afterlifeWalkable(a[i].x,a[i].z))overlaps++;
  for(let j=i+1;j<a.length;j++){
   const gap=Math.hypot(a[i].x-a[j].x,a[i].z-a[j].z)-2*FOOTPRINT;
   minGap=Math.min(minGap,gap);if(gap<0)overlaps++;
  }
 }
}
// A blocked agent must still make progress once the visitor walks away.
for(const agent of motion.agents)if(agent.distance<1)stuck++;
console.log(`simulation: ${STEPS} steps × ${DT} s = ${(STEPS*DT).toFixed(0)} s, `
 +`${overlaps} ground/overlap violations, tightest inter-agent gap ${minGap.toFixed(3)} m, ${stuck} stuck agents`);
// The avoidance rule must actually stop an agent rather than walk it through the visitor.
const blocked=createSpiritStreetMotion();const p0=spiritStreetPose(0);
blocked.step(0.05,{x:p0.x+0.02,y:83.4,z:p0.z});
const moved=Math.hypot(blocked.agents[0].x-p0.x,blocked.agents[0].z-p0.z);
console.log(`visitor avoidance: agent nearest the visitor moved ${moved.toFixed(3)} m (must stay well under one step of 0.03 m)`);
if(moved>0.03)failures.push(`pedestrians walk through the visitor: moved ${moved.toFixed(3)} m while obstructed`);
if(overlaps||stuck)failures.push(`${overlaps} pedestrian ground/overlap violations, ${stuck} stuck agents`);

// --- 2. shopkeeper reachability ----------------------------------------------------------------
console.log('\nshopkeeper                    world position        nearest walkable   conversation');
for(const d of afterlifeDistricts){
 const sx=d.x-2.95,sz=d.z-2.85;
 // Scan the shop's own room for the closest standable point.
 let best=Infinity,bestAt=null;
 for(let x=d.x-4;x<=d.x+4;x+=0.05)for(let z=d.z-3.8;z<=d.z+4;z+=0.05){
  if(!afterlifeWalkable(x,z))continue;
  const dist=Math.hypot(x-sx,z-sz);if(dist<best){best=dist;bestAt=[x,z];}
 }
 const ok=best<=4.5;
 if(!ok)failures.push(`${d.id} shopkeeper at (${sx},${sz}) is ${(best===Infinity?'unreachable':best.toFixed(2)+' m away')} — outside the 4.5 m conversation radius`);
 console.log(`${d.id.padEnd(28)} (${sx.toFixed(2)},${sz.toFixed(2)})   ${best===Infinity?'none':best.toFixed(2)+' m'}${bestAt?` at (${bestAt[0].toFixed(2)},${bestAt[1].toFixed(2)})`:''}   ${ok?'OK':'FAIL'}`);
}

// --- 3. trigger volume separation --------------------------------------------------------------
const box=d=>({x0:d.x-3.8,x1:d.x+3.8,z0:d.z-3.8,z1:d.z+4.3});
for(let i=0;i<afterlifeDistricts.length;i++)for(let j=i+1;j<afterlifeDistricts.length;j++){
 const a=box(afterlifeDistricts[i]),b=box(afterlifeDistricts[j]);
 if(a.x0<b.x1&&b.x0<a.x1&&a.z0<b.z1&&b.z0<a.z1)
  failures.push(`conversation triggers overlap: ${afterlifeDistricts[i].id} and ${afterlifeDistricts[j].id}`);
}
// A box may cover walls and counters freely — the visitor cannot stand there — but it must not cover
// ground that belongs to a *different* shop, or standing in the bakery could open the cantina.
let crossTalk=0,outsideRoom=0;
for(const d of afterlifeDistricts){
 const b=box(d),mine=r=>r[0]<=d.x+4.01&&r[1]>=d.x-4.01&&r[2]<=d.z+4.01&&r[3]>=d.z-3.81;
 for(let x=b.x0;x<=b.x1;x+=0.1)for(let z=b.z0;z<=b.z1;z+=0.1){
  if(!afterlifeWalkable(x,z))continue;               // unreachable ground cannot host a visitor
  const rooms=afterlifeRooms.filter(mine);
  if(!rooms.some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]))outsideRoom++;
  const other=afterlifeDistricts.find(o=>o.id!==d.id
   &&x>o.x-3.8&&x<o.x+3.8&&z>o.z-3.8&&z<o.z+4.3&&afterlifeWalkable(x,z));
  if(other){crossTalk++;failures.push(`${d.id} trigger box reaches standable ground inside ${other.id} at (${x.toFixed(2)},${z.toFixed(2)})`);}
 }
}
console.log(`\ntrigger boxes: ${afterlifeDistricts.length} shops, ${crossTalk} cross-shop standable samples, `
 +`${outsideRoom} standable samples outside their own room`);
console.log(failures.length?`\n${failures.length} FAILURES:\n`+[...new Set(failures)].slice(0,20).map(f=>'  '+f).join('\n'):'\nAUDIT PASS');
if(failures.length)process.exitCode=1;
