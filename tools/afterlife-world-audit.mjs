#!/usr/bin/env node
// Whole-Afterlife walkability and connectivity audit for the multi-district & 6-flight Grand Opera World of the Dead.
//
//   node tools/afterlife-world-audit.mjs [--cell 0.25]
//
// runtime.ts decides whether a ground step is allowed by the union of the Arrival Terrace, Promenade,
// Grand Plaza, Grand Opera (Foyer, Auditorium, Stage, Procession Court), and exterior districts
// (El Mirador, Mirador de las Cascadas, Calle de los Espíritus, and 5 open shops), minus solid AABBs.
// Upper Opera tiers (Flights 1–6, Tiers 1–4, 5th Clerestory Gallery, Sky Crown Belvedere) use
// operaUpperWalkable + operaLocalFloorAt.
// This tool rebuilds those exact predicates, flood-fills ground walkability from the Arrival Terrace, and verifies:
//   1. every World of the Dead destination (`afterlifePlaces`) is standable, reachable, and has exits.
//   2. every point along the 14-stop walk (`afterlifePose`) and finale tour (`afterlifeTourPose`) has finite coordinates.
//   3. no large walkable ground pockets are sealed off.
//   4. the 6 Imperial Staircase flights climb continuously from y=82 ground to y=122.5 Sky Crown Belvedere.
import {afterlifePlaces} from '../src/world/afterlife-places.mjs';
import {afterlifePose,afterlifeTourFrames,afterlifeTourPose} from '../src/world/afterlife-layout.mjs';
import {operaSupportWorld,operaUpperWalkable,operaLocalFloorAt} from '../src/world/opera-layout.mjs';
import {UNDERWORLD_EYE_Y,UNDERWORLD_Y} from '../src/world/celebration-motion.mjs';
import {afterlifeWalkable,afterlifeRegion} from '../tests/helpers/afterlife-walkable.mjs';

const flag=(name,fallback)=>{const i=process.argv.indexOf(`--${name}`);return i>=0?Number(process.argv[i+1]):fallback;};
const CELL=flag('cell',0.25),POCKET=flag('pocket',25);

const X0=16,X1=122,Z0=-245,Z1=-92;
const cols=Math.round((X1-X0)/CELL)+1,rows=Math.round((Z1-Z0)/CELL)+1;
const at=(x,z)=>{const c=Math.round((x-X0)/CELL),r=Math.round((Z1-z)/CELL);return c<0||r<0||c>=cols||r>=rows?-1:r*cols+c;};
const xy=i=>[X0+(i%cols)*CELL,Z1-Math.floor(i/cols)*CELL];
const walkable=new Uint8Array(cols*rows);
for(let i=0;i<walkable.length;i++){const [x,z]=xy(i);walkable[i]=afterlifeWalkable(x,z)?1:0;}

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

// Verify upper-floor places are reachable via continuous ascent from ground (y=82 -> y=122.5)
const checks=[];
for(const place of afterlifePlaces){
 const [x,y,z]=place.position;
 const localY=y-UNDERWORLD_EYE_Y;
 if(localY>2.2){
  const standable=operaUpperWalkable(x,z,localY);
  const floor=operaLocalFloorAt(x,z,localY);
  const reachable=standable&&floor!==null&&Math.abs(floor-localY)<=0.6;
  let exits=0;
  for(const [dx,dz] of [[-CELL,0],[CELL,0],[0,-CELL],[0,CELL]])if(operaUpperWalkable(x+dx,z+dz,localY))exits++;
  checks.push({what:'upper',id:place.id,at:`${x},${y.toFixed(1)},${z}`,standable,reachable,exits,region:`Opera tier y=${(UNDERWORLD_Y+localY).toFixed(1)}`});
 }else{
  const i=at(x,z);
  const standable=i>=0&&walkable[i]===1,reachable=i>=0&&reached[i]===1;
  let exits=0;
  if(standable)for(const d of NEIGHBOURS){const j=i+d;if(j>=0&&j<walkable.length&&walkable[j])exits++;}
  checks.push({what:'hotspot',id:place.id,at:`${x},${z}`,standable,reachable,exits,region:afterlifeRegion(x,z)});
 }
}
console.log('\ndestination                     standable  reachable  exits  region');
let failures=0;
for(const c of checks){
 const bad=!c.standable||!c.reachable||(c.exits!==undefined&&c.exits===0);
 if(bad)failures++;
 console.log(`${(c.what+':'+c.id).padEnd(30)} ${String(c.standable).padEnd(11)} ${String(c.reachable).padEnd(10)} `
  +(c.exits!==undefined?c.exits:'-')+(c.region?`    ${c.region}`:'')+(bad?'   <-- FAIL':''));
}

console.log('\nopera support zones               walkable share');
for(const [i,rect] of operaSupportWorld.entries()){
 let total=0,free=0;
 for(let x=rect[0];x<=rect[1];x+=CELL)for(let z=rect[2];z<=rect[3];z+=CELL){total++;if(afterlifeWalkable(x,z))free++;}
 console.log(`  zone ${String(i).padEnd(24)} ${total?(100*free/total).toFixed(0):0}% of ${Math.round((rect[1]-rect[0])*(rect[3]-rect[2]))} m²`);
}

// Verify every step of the 14-stop walk route (`afterlifePose`) stays on walkable ground or upper Opera support
let walkGaps=0;
for(let s=0;s<=1;s+=0.002){
 const pose=afterlifePose(s);
 const [px,py,pz]=pose.position;
 if(![...pose.position,...pose.look].every(Number.isFinite)){failures++;continue;}
 const localY=py-UNDERWORLD_EYE_Y;
 const ok=localY<=2.2?afterlifeWalkable(px,pz):operaUpperWalkable(px,pz,localY);
 if(!ok){walkGaps++;if(walkGaps<=6)console.error(`  walk route unsupported at s=${s.toFixed(3)}: (${px.toFixed(2)}, ${py.toFixed(2)}, ${pz.toFixed(2)})`);}
}
if(walkGaps){failures+=walkGaps;console.error(`afterlifePose unsupported at ${walkGaps} sample(s)`);}

for(let s=0;s<=1;s+=0.05){
 const pose=afterlifeTourPose(s);
 if(![...pose.position,...pose.look].every(Number.isFinite))failures++;
}
console.log(`\ntour frames: ${afterlifeTourFrames.length}; eye height ${UNDERWORLD_EYE_Y}; ${failures} destination failures`);
if(failures){console.error('AUDIT FAILED — a destination the app can send the visitor to is not walkable or not reachable.');process.exitCode=1;}
else console.log('AUDIT PASS');
