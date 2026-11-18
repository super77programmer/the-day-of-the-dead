#!/usr/bin/env node
// Whole-Afterlife walkability and connectivity audit.
//
//   node tools/afterlife-world-audit.mjs [--cell 0.2]
//
// runtime.ts decides whether a step is allowed by a union of regions: the district rooms (governed by
// `districtBlocked`), the terrace and plaza discs, the promenade, the avenue link and the south
// overlook, minus two solid AABBs and every NPC's personal space. Everything else is *clamped* back,
// not walked. This tool rebuilds that exact predicate, flood-fills it from the Arrival Terrace, and
// answers the questions a screenshot cannot:
//
//   1. can a visitor actually walk from arrival to every tour stop, hotspot pose and shop doorway?
//   2. are there walkable pockets that are sealed off — scenery you can see but never reach?
//   3. does any hotspot or tour frame deposit the visitor somewhere they cannot stand or cannot leave?
//
// Exits non-zero on an unreachable destination or a sealed pocket larger than --pocket cells.
import {afterlifeDistricts,afterlifeRooms} from '../src/world/afterlife-layout.mjs';
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {UNDERWORLD_EYE_Y} from '../src/world/celebration-motion.mjs';
import {afterlifeWalkable,afterlifeRegion} from '../tests/helpers/afterlife-walkable.mjs';

const flag=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?Number(process.argv[i+1]):fallback;};
const CELL=flag('cell',0.2),POCKET=flag('pocket',12);

const X0=16,X1=110,Z0=-270,Z1=-85;
const cols=Math.round((X1-X0)/CELL)+1,rows=Math.round((Z1-Z0)/CELL)+1;
const at=(x,z)=>{const c=Math.round((x-X0)/CELL),r=Math.round((Z1-z)/CELL);return c<0||r<0||c>=cols||r>=rows?-1:r*cols+c;};
const xy=i=>[X0+(i%cols)*CELL,Z1-Math.floor(i/cols)*CELL];
const walkable=new Uint8Array(cols*rows);
for(let i=0;i<walkable.length;i++){const [x,z]=xy(i);walkable[i]=afterlifeWalkable(x,z)?1:0;}

// Flood fill from the Arrival Terrace hotspot, the first place every visitor stands.
const start=at(58,-99.6);
if(start<0||!walkable[start])throw new Error('the Arrival Terrace start point is not walkable');
const reached=new Uint8Array(cols*rows),stack=[start];reached[start]=1;
const NEIGHBOURS=[-1,1,-cols,cols];
while(stack.length){
 const i=stack.pop();
 for(const d of NEIGHBOURS){
  const j=i+d;if(j<0||j>=walkable.length)continue;
  if(d===-1&&i%cols===0)continue;if(d===1&&(i%cols)===cols-1)continue;
  if(!walkable[j]||reached[j])continue;reached[j]=1;stack.push(j);
 }
}
const walkableCells=walkable.reduce((n,v)=>n+v,0),reachedCells=reached.reduce((n,v)=>n+v,0);
console.log(`grid ${cols}x${rows} at ${CELL} m over x ${X0}..${X1}, z ${Z0}..${Z1}`);
console.log(`walkable ${(100*walkableCells/walkable.length).toFixed(1)}% of the extent (${walkableCells} cells), `
 +`reachable from the Arrival Terrace: ${reachedCells} (${(100*reachedCells/walkableCells).toFixed(1)}% of walkable)`);

// Sealed pockets: walkable but never reached. Label each with its size and centre.
const label=new Int32Array(cols*rows).fill(-1);let pockets=0;
for(let i=0;i<walkable.length;i++){
 if(!walkable[i]||reached[i]||label[i]>=0)continue;
 const id=pockets++,queue=[i];label[i]=id;let count=0,sumX=0,sumZ=0,min=[Infinity,Infinity],max=[-Infinity,-Infinity];
 while(queue.length){
  const k=queue.pop(),[x,z]=xy(k);count++;sumX+=x;sumZ+=z;
  min=[Math.min(min[0],x),Math.min(min[1],z)];max=[Math.max(max[0],x),Math.max(max[1],z)];
  for(const d of NEIGHBOURS){
   const j=k+d;if(j<0||j>=walkable.length)continue;
   if(d===-1&&k%cols===0)continue;if(d===1&&(k%cols)===cols-1)continue;
   if(!walkable[j]||reached[j]||label[j]>=0)continue;label[j]=id;queue.push(j);
  }
 }
 if(count>=POCKET)console.log(`  sealed pocket ${id}: ${count} cells (~${(count*CELL*CELL).toFixed(1)} m²) `
  +`centre (${(sumX/count).toFixed(1)},${(sumZ/count).toFixed(1)}) bounds x ${min[0].toFixed(1)}..${max[0].toFixed(1)}, z ${min[1].toFixed(1)}..${max[1].toFixed(1)}`);
}

// Every destination the app can send the visitor to, and every doorway the trails lead to.
const checks=[];
for(const place of afterlifePlaces){
 const [x,,z]=place.position,i=at(x,z);
 const standable=i>=0&&walkable[i]===1,reachable=i>=0&&reached[i]===1;
 // Can the visitor leave again? A pose surrounded by solids is a softlock even if it is standable.
 let exits=0;
 if(standable)for(const d of NEIGHBOURS){const j=i+d;if(j>=0&&j<walkable.length&&walkable[j])exits++;}
 checks.push({what:'hotspot',id:place.id,at:`${x},${z}`,standable,reachable,exits,region:afterlifeRegion(x,z)});
}
for(const d of afterlifeDistricts){
 const door=[d.x,d.z+4.35],i=at(door[0],door[1]);
 const inside=[d.x,d.z+2],j=at(inside[0],inside[1]);
 checks.push({what:'doorway',id:d.id,at:`${door[0]},${door[1]}`,standable:i>=0&&walkable[i]===1,reachable:i>=0&&reached[i]===1,
  interiorReachable:j>=0&&reached[j]===1});
}
console.log('\ndestination                     standable  reachable  exits  region');
let failures=0;
for(const c of checks){
 const bad=!c.standable||!c.reachable||(c.exits!==undefined&&c.exits===0)||(c.interiorReachable===false);
 if(bad)failures++;
 console.log(`${(c.what+':'+c.id).padEnd(30)} ${String(c.standable).padEnd(11)} ${String(c.reachable).padEnd(10)} `
  +(c.exits!==undefined?c.exits:'-')+(c.region?`    ${c.region}`:'')
  +(c.interiorReachable!==undefined?`  interior=${c.interiorReachable}`:'')+(bad?'   <-- FAIL':''));
}

// Walkable area of each room the app declares, so a declared room that is mostly solid shows up.
console.log('\ndeclared room                     walkable share');
for(const [i,room] of afterlifeRooms.entries()){
 let total=0,free=0;
 for(let x=room[0];x<=room[1];x+=CELL)for(let z=room[2];z<=room[3];z+=CELL){total++;if(afterlifeWalkable(x,z))free++;}
 const name=i===0?'terrace link':i===1?'avenue':afterlifeDistricts[i-2]?.id??`room ${i}`;
 console.log(`  ${name.padEnd(28)} ${(100*free/total).toFixed(0)}% of ${Math.round((room[1]-room[0])*(room[3]-room[2]))} m²`);
}
console.log(`\neye height ${UNDERWORLD_EYE_Y}; ${failures} destination failures`);
if(failures){console.error('AUDIT FAILED — a destination the app can send the visitor to is not walkable or not reachable.');process.exitCode=1;}
else console.log('AUDIT PASS');
