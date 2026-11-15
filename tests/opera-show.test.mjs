import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {operaShowCues,operaShowState,operaLoopBeats,operaCurtain,operaCurtainSeconds,operaDancePose} from '../src/world/opera-show.mjs';
import {concertPosition,concertLook} from '../src/world/afterlife-concert.mjs';
import {operaStage,operaOrigin} from '../src/world/opera-layout.mjs';

const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document){
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
}
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);
const seat=new T.Vector3(...concertPosition),beat=60/operaShowCues.bpm;

test('the cue sheet is a complete, replaceable timeline',()=>{
 const loop=operaLoopBeats();assert.equal(loop,64);
 assert.deepEqual(operaShowCues.sections.map(s=>s.figure),['paseo','zapateado','vuelta','reverencia','pose']);
 assert.equal(operaShowState(0).section,'entrada');assert.equal(operaShowState(16*beat+.01).section,'zapateado');
 assert.equal(operaShowState(loop*beat+.01).section,'entrada','the show loops');
 // A different recording is a different sheet: nothing else changes.
 const other={...operaShowCues,bpm:90,offsetSeconds:1.5,sections:[{id:'a',bars:2,figure:'pose'},{id:'b',bars:6,figure:'vuelta'}]};
 assert.equal(operaLoopBeats(other),32);assert.equal(operaShowState(1.5,other).beat,0);assert.equal(operaShowState(1.5+8*60/90+.01,other).figure,'vuelta');
 assert.ok(Object.values(operaDancePose(7.3,1,1,other)).every(v=>typeof v==='string'||Number.isFinite(v)));
 assert.match(operaShowCues.source,/No recording bundled/);
});

test('the dance is one choreography: on the beat, mirrored between partners, joined without jumps',()=>{
 const total=operaLoopBeats()*beat;
 for(const m of [-1,1]){
  let previous=operaDancePose(0,m);
  for(let t=.005;t<=total*2;t+=.005){
   const pose=operaDancePose(t,m);
   for(const [k,v] of Object.entries(pose))if(typeof v==='number')assert.ok(Number.isFinite(v),k+' is not finite at '+t);
   assert.ok(Math.hypot(pose.dx,pose.dz)<.2,'a dancer leaves their patch of the stage');
   assert.ok(Math.hypot(pose.dx-previous.dx,pose.dz-previous.dz)<.012,'position jump at '+t.toFixed(3));
   const turn=Math.abs(Math.atan2(Math.sin(pose.yaw-previous.yaw),Math.cos(pose.yaw-previous.yaw)));
   assert.ok(turn<.09,`the dancer snaps round by ${turn.toFixed(3)} rad at ${t.toFixed(3)} s (${pose.section})`);
   for(const k of ['leftArm','rightArm','elbow','bow','sway','head','skirt'])assert.ok(Math.abs(pose[k]-previous[k])<.06,`${k} jumps at ${t.toFixed(3)} s (${pose.section})`);
   previous=pose;
  }
 }
 // Partners mirror each other at every moment.
 for(let t=0;t<total;t+=.037){const l=operaDancePose(t,-1),r=operaDancePose(t,1);
  assert.ok(Math.abs(l.dx+r.dx)<1e-9&&Math.abs(l.dz-r.dz)<1e-9,'partners travel out of mirror');
  assert.ok(Math.abs(Math.sin(l.yaw)+Math.sin(r.yaw))<1e-9,'partners turn out of mirror');
  assert.ok(Math.abs(l.leftArm+r.rightArm)<1e-9&&Math.abs(l.rightArm+r.leftArm)<1e-9,'partners\' arms are out of mirror');
  assert.equal(l.step,r.step,'footwork is on the same beat for everyone');}
 // Footwork lands on the beat: at every whole beat of a stepping figure a foot is at the bottom of its swing.
 for(let b=0;b<32;b++){const pose=operaDancePose(b*beat,1);assert.ok(Math.abs(Math.sin(pose.step))<1e-6,'a step lands off the beat at beat '+b);assert.ok(pose.rise<1e-6);}
 // Each figure really differs: travel in the paseo, two turns in the vuelta, a bow, a held final pose.
 const peak=(from,to,f)=>{let best=0;for(let t=from*beat;t<to*beat;t+=.01)best=Math.max(best,f(operaDancePose(t,1)));return best;};
 assert.ok(peak(0,15,p=>Math.abs(p.dx))>.14,'the paseo should travel');
 assert.ok(peak(16,31,p=>Math.abs(p.dx))<1e-9,'the zapateado is danced on the spot');
 assert.ok(peak(16,31,p=>p.stepSwing)>peak(0,15,p=>p.stepSwing),'the zapateado stamps harder than the paseo walks');
 let turned=0,last=operaDancePose(32*beat,1).yaw;for(let t=32*beat;t<=47*beat;t+=.005){const y=operaDancePose(t,1).yaw;turned+=Math.atan2(Math.sin(y-last),Math.cos(y-last));last=y;}
 assert.ok(Math.abs(turned-Math.PI*4)<.05,`the vuelta should be two full turns, not ${(turned/Math.PI/2).toFixed(2)}`);
 assert.ok(peak(48,55,p=>p.bow)>.35,'the reverencia should bow');
 const held=[60,61,62,62.9].map(b=>operaDancePose(b*beat,1));for(const h of held.slice(1,3))assert.ok(Math.abs(h.rightArm-held[1].rightArm)<1e-9&&h.rightArm>2,'the final pose should be held with the outside arm high');
});

test('the curtain is closed on entry, opens after the visitor sits, and reveals the whole stage',()=>{
 const curtain=scene.getObjectByName('Opera house curtain');assert.ok(curtain&&curtain.isInstancedMesh);
 const span=()=>{scene.updateMatrixWorld(true);const m=new T.Matrix4(),v=new T.Vector3();let inner=Infinity,outer=0;for(let i=0;i<curtain.count;i++){curtain.getMatrixAt(i,m);v.setFromMatrixPosition(m);inner=Math.min(inner,Math.abs(v.x));outer=Math.max(outer,Math.abs(v.x));}return {inner,outer};};
 assert.equal(operaCurtain(0),0);assert.equal(operaCurtain(operaCurtainSeconds()),1);assert.equal(operaCurtain(Infinity),1);
 for(let t=0,last=0;t<=operaCurtainSeconds();t+=.02){const v=operaCurtain(t);assert.ok(v>=last-1e-12&&v-last<.02,'the curtain does not open smoothly');last=v;}
 // Walking in: still closed, and it covers the stage opening from the centre to the wings.
 let time=100;const tick=(camera,motion=true,dt=.05)=>{time+=dt;world.update(time,motion,1,1,0,1,camera,1,undefined,time);};
 world.setEscortProgress(1);
 for(let i=0;i<20;i++)tick(new T.Vector3(58,83.75,-116));
 assert.equal(world.root.getObjectByName('Teatro de los Recuerdos · indoor opera house').userData.curtainOpen,0,'the curtain opened before the visitor sat down');
 const closed=span();assert.ok(closed.inner<.2&&closed.outer>6.3,'the closed curtain does not cover the stage opening');
 // Dancers hold still behind the closed curtain.
 const dancers=[];world.root.traverse(o=>{if(o.name==='Afterlife plaza dancer')dancers.push(o);});
 const before=dancers.map(d=>d.position.clone());tick(new T.Vector3(58,83.75,-116));
 dancers.forEach((d,i)=>assert.ok(d.position.distanceTo(before[i])<1e-9,'dancers move behind the closed curtain'));
 // Seated: it opens within the cued time and gathers clear of every performer.
 const steps=Math.ceil((operaCurtainSeconds()+.2)/.05);let last=0;
 for(let i=0;i<steps;i++){tick(seat);const open=world.root.getObjectByName('Teatro de los Recuerdos · indoor opera house').userData.curtainOpen;assert.ok(open>=last,'the curtain closes again while the visitor is seated');last=open;}
 assert.equal(last,1,'the curtain is not fully open '+operaCurtainSeconds().toFixed(1)+' s after sitting');
 const open=span();assert.ok(open.inner>6.1,'the open curtain still hangs over the stage');
 const performers=[];world.root.traverse(o=>{if(/Afterlife plaza dancer|Afterlife opera singer|Opera pianist|Afterlife lead guitarist|Afterlife mariachi musician/.test(o.name||''))performers.push(o);});
 assert.ok(performers.length>=11,'expected dancers, singer, pianist, guitarist and band on stage');
 for(const actor of performers){const p=actor.getWorldPosition(new T.Vector3());
  assert.ok(Math.abs(p.x-operaOrigin[0])<open.inner-.35,`${actor.name} is hidden behind the gathered curtain at x ${p.x.toFixed(2)}`);
  assert.ok(p.z<operaOrigin[2]-4.45-.3,`${actor.name} stands in the curtain line`);
  assert.ok(p.z>=operaOrigin[2]+operaStage[2]&&p.x>=operaOrigin[0]+operaStage[0]&&p.x<=operaOrigin[0]+operaStage[1],actor.name+' is off the stage');}
 // From the visitor's seat every performer is above the heads in front: the sightline clears the stalls.
 for(const actor of performers){const head=actor.getWorldPosition(new T.Vector3());head.y+=1.5;
  const dir=head.clone().sub(seat),atRow=t=>seat.y+dir.y*t;
  for(let z=seat.z-1.08;z>operaOrigin[2]-2.2;z-=1.08){const t=(z-seat.z)/dir.z,x=seat.x+dir.x*t;
   const nearestSeat=Math.min(...[-1,1].flatMap(s=>[0,1,2,3,4,5].map(c=>Math.abs(x-(58+s*(1.8+c*1.04))))));
   if(nearestSeat<.2)assert.ok(atRow(t)>82+.08+1.46,`${actor.name}'s head is behind an audience member's skull in the row at z ${z.toFixed(1)}`);}}
 // Dancers now move, in time.
 const moving=dancers.map(d=>d.position.clone());for(let i=0;i<12;i++)tick(seat);
 assert.ok(dancers.some((d,i)=>d.position.distanceTo(moving[i])>.01),'the dance did not start when the curtain opened');
 // Leaving the hall resets it, so the next arrival sees it open again; with Motion off it is simply open.
 tick(new T.Vector3(58,83.75,-104));assert.equal(world.root.getObjectByName('Teatro de los Recuerdos · indoor opera house').userData.curtainOpen,0);
 tick(seat,false);assert.equal(world.root.getObjectByName('Teatro de los Recuerdos · indoor opera house').userData.curtainOpen,1,'reduced motion should show the open stage at once');
 assert.ok(concertLook[2]<concertPosition[2]);
});

test('the hall is dressed and full: tiers, audience, garlands, papel picado, tiled apron',()=>{
 const hall=world.root.getObjectByName('Teatro de los Recuerdos · indoor opera house');
 assert.ok(hall.userData.seatCount>=170&&hall.userData.audienceCount>=170,'the house should be full');
 // Three levels of seating: stalls and two galleries, each with occupied seats.
 const cushions=hall.getObjectByName('Opera velvet seat cushions'),cm=new T.Matrix4(),cv=new T.Vector3(),levels=new Map();
 for(let i=0;i<cushions.count;i++){cushions.getMatrixAt(i,cm);cv.setFromMatrixPosition(cm);const level=Math.round(cv.y);levels.set(level,(levels.get(level)??0)+1);}
 assert.equal(levels.size,3,'expected stalls plus two gallery tiers');
 for(const [level,count] of levels)assert.ok(count>=26,`only ${count} seats on the level at y ${level}`);
 for(const name of ['Opera papel picado','Opera marigold garlands','Opera stage apron tile band','Opera concert grand piano','Opera stage guitar stands','Opera house curtain gold fringe'])
  assert.ok(hall.getObjectByName(name),name+' is missing');
 // Papel picado hangs above the top of the stage opening as seen from the seat, so it cannot cross the view.
 const flags=hall.getObjectByName('Opera papel picado'),m=new T.Matrix4(),v=new T.Vector3();hall.updateMatrixWorld(true);
 for(let i=0;i<flags.count;i++){flags.getMatrixAt(i,m);v.setFromMatrixPosition(m).applyMatrix4(flags.matrixWorld);
  const t=(v.z-seat.z)/((operaOrigin[2]-4.45)-seat.z),topOfOpening=seat.y+(82+7.2-seat.y)*t;
  if(t>0&&t<1)assert.ok(v.y-.4>topOfOpening,`a paper flag at (${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)}) hangs across the view of the stage`);}
});
