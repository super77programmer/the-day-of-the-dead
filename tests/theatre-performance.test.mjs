import test from 'node:test';
import assert from 'node:assert/strict';
import {theatreDancePose,DANCE_PHRASES,phrasePose} from '../src/world/theatre-performance.mjs';
import {SCORE_SECONDS} from '../src/world/opera-score.mjs';
import {escortFollowPose} from '../src/world/afterlife-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';
import {PROCESSION_LENGTH} from '../src/world/afterlife-procession.mjs';
import {theatreDancePose,phraseBlend,phrasePose,DANCE_PHRASES,beatAngle} from '../src/world/theatre-performance.mjs';
import {BAR_SECONDS,BEAT_SECONDS,OPERA_CUES,SCORE_SECONDS,operaScoreAt} from '../src/world/opera-score.mjs';
const operaScoreBeat=seconds=>operaScoreAt(seconds).beat;

test('the lantern-following view stays behind its companion and arrives within the concert activity',()=>{
 let previous;
 for(let i=0;i<=4000;i++){
  const p=i/4000,pose=escortFollowPose(p),walk=underworldRecipientWalk(p);
  assert.ok([...pose.position,...pose.look].every(Number.isFinite));
  if(p<.78)assert.ok(pose.position[2]>walk.z+2,'camera stays behind the companion before settling into the audience');
  if(previous)assert.ok(Math.hypot(...pose.position.map((v,j)=>v-previous[j]))<.06,'follow path stays continuous');
  previous=pose.position;
 }
 assert.ok(minGap>BODY,`the follow camera clips the companion, closest approach ${minGap.toFixed(3)} m against her ${BODY} m body radius`);
 assert.ok(peak<STEP*2,`the follow camera moves ${peak.toFixed(4)} m per step against her ${STEP.toFixed(4)} m - it is swinging, not following`);
 assert.deepEqual(previous,concertPosition,'the walk must land exactly on the reserved-seat view so the concert activity needs no walking back');
});
test('dance phrases stay finite, continuous and clear of the seated galleries',()=>{
 const dancers=[[-2.2,2.6,0],[2.2,2.6,1.6],[-1.8,-.3,3.1],[1.8,-.3,4.7]];
 for(let i=0;i<2400;i++)for(const [x,z,phase] of dancers){
  const t=i/20,p=theatreDancePose(t,phase),next=theatreDancePose(t+.001,phase);
  assert.ok(Object.values(p).every(Number.isFinite));
  assert.ok(Math.hypot(p.dx,p.dz)<.21,'steps remain within the performer’s patch');
  assert.ok(Math.abs(p.yaw)<.33,'dancers face their audience rather than orbiting');
  assert.ok(Math.hypot(next.dx-p.dx,next.dz-p.dz)<.001,'no position jump');
  for(const side of [-1,1])for(let row=0;row<4;row++)assert.ok(Math.hypot(x+p.dx-side*3.2,z+p.dz-(-3.8+row*1.8))>1.08,'dancer clears spectator space');
 }
});
test('four-phrase opera choreography stays distinct, periodic across the score cycle, and drives visible dancer footwork',async()=>{
 assert.deepEqual(DANCE_PHRASES,['entrada','aria','zapateado','finale']);
 const a=theatreDancePose(17.5,0),b=theatreDancePose(17.5+SCORE_SECONDS,0);
 for(const k of Object.keys(a))assert.ok(Math.abs(a[k]-b[k])<1e-9,`cycle wraps cleanly on ${k}`);
 // Distinct phrases at matched cycle instant (1/2 bar offset so sine lobes are active)
 const entrada=phrasePose('entrada',21.25,0),aria=phrasePose('aria',21.25,0),zap=phrasePose('zapateado',21.25,0),fin=phrasePose('finale',21.25,0);
 assert.ok(Math.hypot(entrada.dx-aria.dx,entrada.dz-aria.dz)>.03);
 assert.ok(Math.abs(zap.leftArm-fin.leftArm)>.1||Math.abs(zap.elbow-fin.elbow)>.1);
 const fs=await import('node:fs/promises');
 const src=await fs.readFile(new URL('../src/world/world-of-the-dead.ts',import.meta.url),'utf8');
 assert.match(src,/stepLegs\(c,pose\.step,\.45,\.7\)/,'opera dancers lift feet clearly off the stage deck');
});
