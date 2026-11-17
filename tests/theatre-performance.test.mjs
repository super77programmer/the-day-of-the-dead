import test from 'node:test';
import assert from 'node:assert/strict';
import {escortFollowPose} from '../src/world/afterlife-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {concertPosition} from '../src/world/afterlife-concert.mjs';
import {PROCESSION_LENGTH} from '../src/world/afterlife-procession.mjs';
import {theatreDancePose,phraseBlend,phrasePose,DANCE_PHRASES,beatAngle} from '../src/world/theatre-performance.mjs';
import {BAR_SECONDS,BEAT_SECONDS,OPERA_CUES,SCORE_SECONDS,operaScoreAt} from '../src/world/opera-score.mjs';
const operaScoreBeat=seconds=>operaScoreAt(seconds).beat;

test('the lantern-following view stays behind its companion and arrives within the concert activity',()=>{
 // "Behind her" used to mean `camera z > her z + 2`, which held while the walk was a straight line
 // south. The procession now runs east along the cross street and back, so north-of-her is not
 // behind-her for most of it. The invariants that matter are unchanged and are route-independent: the
 // camera never clips her body, never moves faster than a follow camera should, and lands exactly on
 // the reserved-seat view. The continuity bound was <0.06 m per 1/1000 of progress, tuned to a 16.2 m
 // walk where she moves 0.0162 m per step; on a 76.6 m route she moves 0.0766 m, so the bound is now
 // expressed against her own speed - measured peak is 1.44x, while she settles into her seat.
 const STEP=PROCESSION_LENGTH/1000,BODY=0.55;
 let previous,peak=0,minGap=Infinity;
 for(let i=0;i<=1000;i++){
  const p=i/1000,pose=escortFollowPose(p),walk=underworldRecipientWalk(p);
  assert.ok([...pose.position,...pose.look].every(Number.isFinite));
  minGap=Math.min(minGap,Math.hypot(pose.position[0]-walk.x,pose.position[2]-walk.z));
  if(previous)peak=Math.max(peak,Math.hypot(...pose.position.map((v,j)=>v-previous[j])));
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

/** Seconds at which a named score cue falls. */
const cueSeconds=act=>{const cue=OPERA_CUES.find(c=>c.act===act);assert.ok(cue,'no '+act+' cue');return cue.bar*BAR_SECONDS;};

test('the dance is a cycle of four distinct phrases taken from the score, not one repeated figure',()=>{
 // It used to be a single eight-count evaluated as seconds*1.65 against the world clock, which was
 // smooth but had no relationship to the 96 bpm score, to the other performers, or to any music played
 // over it. The cycle is now four phrases spanning the score's own performance acts, so re-cueing the
 // show re-phrases the dance.
 assert.deepEqual(DANCE_PHRASES,['entrada','aria','zapateado','finale']);
 const span=(cueSeconds('lower')-cueSeconds('dance'))/DANCE_PHRASES.length;
 const seen=[];
 for(let i=0;i<=4000;i++){
  const seconds=(i/4000)*SCORE_SECONDS,blend=phraseBlend(seconds);
  assert.ok(blend.mix>=0&&blend.mix<=1,'crossfade out of range at t='+seconds);
  if(!seen.length||seen[seen.length-1]!==blend.name)seen.push(blend.name);
 }
 // Each phrase owns an equal slice of the dance's cue span and starts exactly on its bar.
 for(const [index,name] of DANCE_PHRASES.entries()){
  const at=cueSeconds('dance')+index*span,blend=phraseBlend(at);
  assert.equal(blend.name,name,`t=${at}s should be the ${name} phrase, got ${blend.name}`);
  assert.equal(blend.mix,0,`the ${name} phrase must be pure at its own start, not crossfaded (mix ${blend.mix})`);
 }
 // And the four must actually differ: a cycle whose phrases produce the same movement is still one
 // loop. This compares the phrase functions themselves over a whole cycle at a COMMON instant and a
 // common phase. Sampling them through theatreDancePose instead cannot detect a collapsed phrase,
 // because each phrase would be sampled at a different moment of the cycle and so differ anyway - an
 // earlier version of this check did exactly that and passed with the aria replaced by the entrance.
 const FIELDS=['step','dx','dz','yaw','rise','sway','head','leftArm','rightArm','elbow','skirt'];
 const meanDifference=(a,b)=>{
  let total=0;
  for(let i=0;i<240;i++){
   const cycle=(i/240)*SCORE_SECONDS;
   const poseA=phrasePose(a,cycle,0),poseB=phrasePose(b,cycle,0);
   for(const field of FIELDS)total+=Math.abs(poseA[field]-poseB[field]);
  }
  return total/240;
 };
 for(let i=0;i<DANCE_PHRASES.length;i++)for(let j=i+1;j<DANCE_PHRASES.length;j++){
  const gap=meanDifference(DANCE_PHRASES[i],DANCE_PHRASES[j]);
  assert.ok(gap>0.25,
   `${DANCE_PHRASES[i]} and ${DANCE_PHRASES[j]} are the same movement (mean per-cycle difference ${gap.toFixed(4)})`);
 }
 assert.ok(seen.filter(n=>n==='entrada').length>=1&&new Set(seen).size===DANCE_PHRASES.length,
  `the cycle does not pass through all four phrases: ${[...new Set(seen)].join(', ')}`);
});

test('the footwork is locked to the score beat, so the company dances to the music rather than beside it',()=>{
 // entrada steps once every two beats and the zapateado once per beat. Measured as the rate of the
 // footwork phase at a point where that phrase is pure, against the beat length the score declares.
 const rate=(seconds)=>{const h=1e-5;return (theatreDancePose(seconds+h).step-theatreDancePose(seconds).step)/h;};
 const twoPi=Math.PI*2;
 assert.ok(Math.abs(rate(cueSeconds('dance'))-twoPi/(2*BEAT_SECONDS))<1e-3,
  `the entrance step is not one step per two beats (rate ${rate(cueSeconds('dance')).toFixed(4)} rad/s)`);
 const zapateado=cueSeconds('dance')+(cueSeconds('lower')-cueSeconds('dance'))/2;
 assert.equal(phraseBlend(zapateado).name,'zapateado','the middle of the dance span should be the zapateado');
 assert.ok(Math.abs(rate(zapateado)-twoPi/BEAT_SECONDS)<1e-3,
  `the zapateado footwork is not one step per beat (rate ${rate(zapateado).toFixed(4)} rad/s)`);
 // The pose reports musical time, which is what proves it is driven by the score at all.
 assert.equal(theatreDancePose(37).beat,operaScoreBeat(37),'the pose does not carry the score beat');
});

test('the cycle is exactly periodic over the show, so it wraps without a visible jump',()=>{
 // Every movement frequency must divide the cycle's 160 beats, which makes each phrase periodic over
 // the whole show. A free-running sine has no such guarantee and visibly snaps once per cycle.
 for(const beats of [1,2,4,5,8,10,16,32]){
  const turn=beatAngle(SCORE_SECONDS,beats,0)-beatAngle(0,beats,0);
  assert.ok(Math.abs(turn/(Math.PI*2)-Math.round(turn/(Math.PI*2)))<1e-9,
   `a movement repeating every ${beats} beats does not complete whole turns per cycle (${(turn/(Math.PI*2)).toFixed(6)})`);
 }
 const atWrap=theatreDancePose(SCORE_SECONDS),atStart=theatreDancePose(0);
 for(const key of Object.keys(atStart))assert.ok(Math.abs(atWrap[key]-atStart[key])<1e-9,
  `${key} jumps across the cycle wrap: ${atWrap[key]} vs ${atStart[key]}`);
 // Densely sampled continuity, including straight across the wrap itself.
 let previous=theatreDancePose(0),worst=0;
 for(let i=1;i<=6000;i++){
  const seconds=(i/6000)*SCORE_SECONDS*1.02,pose=theatreDancePose(seconds);
  worst=Math.max(worst,Math.hypot(pose.dx-previous.dx,pose.dz-previous.dz));
  previous=pose;
 }
 assert.ok(worst<0.01,`the dance jumps by ${worst.toFixed(5)} m between samples, worst across the cycle wrap`);
});
