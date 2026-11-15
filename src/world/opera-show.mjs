/**
 * The performance in the Gran Teatro: one cue sheet drives the curtain and the choreography.
 *
 * No recording is bundled. `operaShowCues` is a placeholder sheet at a plain tempo; when a licensed
 * track is chosen, replace `bpm`, `offsetSeconds` (time of the first downbeat in the recording) and
 * the `sections` list, and nothing else here or in the scene needs to change. Every pose is a pure
 * function of time on the music timeline, so seeking, pausing and looping the track keep the dancers
 * on the beat.
 */
export const operaShowCues={
 id:'placeholder-108bpm',
 source:'No recording bundled; tempo and sections are placeholders until the licensed track is supplied.',
 bpm:108,offsetSeconds:0,beatsPerBar:4,
 /** After the visitor sits, the house waits `curtainDelayBeats`, then the curtain takes `curtainBeats` to open. */
 curtainDelayBeats:2,curtainBeats:8,
 sections:[
  {id:'entrada',bars:4,figure:'paseo'},
  {id:'zapateado',bars:4,figure:'zapateado'},
  {id:'vuelta',bars:4,figure:'vuelta'},
  {id:'reverencia',bars:2,figure:'reverencia'},
  {id:'final',bars:2,figure:'pose'},
 ],
};
const clamp01=v=>Math.max(0,Math.min(1,v)),smooth=v=>{const t=clamp01(v);return t*t*(3-2*t);};
export const operaLoopBeats=(cues=operaShowCues)=>cues.sections.reduce((n,s)=>n+s.bars*cues.beatsPerBar,0);
/** Where the music timeline is at `seconds`: beat, bar, current section and how far through it. */
export function operaShowState(seconds,cues=operaShowCues){
 const t=Number.isFinite(seconds)?seconds:0,loop=operaLoopBeats(cues),raw=(t-cues.offsetSeconds)*cues.bpm/60,beat=((raw%loop)+loop)%loop;
 let start=0,index=0;
 for(;index<cues.sections.length-1;index++){const span=cues.sections[index].bars*cues.beatsPerBar;if(beat<start+span)break;start+=span;}
 const section=cues.sections[index],length=section.bars*cues.beatsPerBar;
 return {beat,bar:Math.floor(beat/cues.beatsPerBar),beatInBar:beat%cues.beatsPerBar,index,section:section.id,figure:section.figure,
  sectionBeat:beat-start,sectionBeats:length,next:cues.sections[(index+1)%cues.sections.length].figure};
}
/** How far open the curtain is (0 closed, 1 open) `seconds` after the visitor has taken a seat. */
export function operaCurtain(seconds,cues=operaShowCues){
 if(!(seconds>0))return 0;if(seconds===Infinity)return 1;
 return smooth((seconds*cues.bpm/60-cues.curtainDelayBeats)/cues.curtainBeats);
}
/** Seconds from sitting down until the curtain is fully open. */
export const operaCurtainSeconds=(cues=operaShowCues)=>(cues.curtainDelayBeats+cues.curtainBeats)*60/cues.bpm;

const wrap=a=>{const w=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(w)<1e-9?0:w;};
// One figure of the dance. `b` is the beat within the section, `n` its length, `m` is -1 for a dancer
// on the house-left half of the stage and +1 on the right, so partners mirror each other.
const figures={
 // Paseo: a travelling promenade, two bars out and back, skirt hand sweeping with the step.
 paseo:(b,n,m)=>{const w=Math.sin(b/8*Math.PI*2);return {dx:m*.16*w,dz:.05*Math.sin(b/4*Math.PI*2),yaw:m*.26*w,sway:.04*Math.sin(b*Math.PI),bow:0,head:m*.14*w,
  leftArm:-.55-.3*Math.max(0,m*w),rightArm:.55+.3*Math.max(0,-m*w),elbow:-.5,skirt:.08*w,stepRate:1,stepSwing:.15,stepLift:.7,rise:.014};},
 // Zapateado: planted, hands on hips, two stamps to the beat.
 zapateado:(b)=>({dx:0,dz:0,yaw:0,sway:.02*Math.sin(b*Math.PI*2),bow:.05,head:.05*Math.sin(b*Math.PI),leftArm:-.34,rightArm:.34,elbow:-1.15,skirt:.02*Math.sin(b*Math.PI*2),stepRate:2,stepSwing:.2,stepLift:1,rise:.02}),
 // Vuelta: two full turns, arms raised, finished one beat before the section ends.
 vuelta:(b,n,m)=>{const e=smooth(b/(n-1)),lift=Math.sin(clamp01(b/(n-1))*Math.PI);return {dx:0,dz:0,yaw:wrap(m*Math.PI*4*e),sway:0,bow:0,head:0,leftArm:-.6-1.3*lift,rightArm:.6+1.3*lift,elbow:-.3,skirt:.13*lift,stepRate:2,stepSwing:.1,stepLift:.6,rise:.012};},
 // Reverencia: partners turn to each other and bow on the second bar.
 reverencia:(b,n,m)=>{const turn=smooth(b/2),bow=Math.sin(smooth((b-2)/(n-3))*Math.PI);return {dx:0,dz:0,yaw:-m*.7*turn,sway:0,bow:.42*bow,head:0,leftArm:-.5-.25*bow,rightArm:.5+.25*bow,elbow:-.35,skirt:.03*bow,stepRate:0,stepSwing:0,stepLift:0,rise:0};},
 // Final pose: facing the house, outside arm high, held still.
 pose:(b,n,m)=>{const up=smooth(b/1.5);return {dx:0,dz:0,yaw:0,sway:0,bow:-.06*up,head:-m*.18*up,leftArm:m<0?-.5-1.75*up:-.4,rightArm:m>0?.5+1.75*up:.4,elbow:-.25-.5*up,skirt:.06*up,stepRate:0,stepSwing:0,stepLift:0,rise:0};},
};
/**
 * Pose of one dancer at `seconds` on the music timeline. `mirror` is -1 or +1 (stage half). `live`
 * is how much of the dance is showing: 0 holds the opening tableau behind the closed curtain, 1 is
 * the full dance; the scene passes the curtain's opening here.
 */
export function operaDancePose(seconds,mirror=1,live=1,cues=operaShowCues){
 const state=operaShowState(seconds,cues),m=mirror<0?-1:1,b=state.sectionBeat,n=state.sectionBeats;
 const now=figures[state.figure](b,n,m),after=figures[state.next](0,cues.sections[(state.index+1)%cues.sections.length].bars*cues.beatsPerBar,m);
 // The last beat of every section eases into the first pose of the next, so sections join without a jump.
 const w=smooth(b-(n-1)),k=clamp01(live),mix=key=>(now[key]+(after[key]-now[key])*w)*k;
 // Steps land on the beat: the leg phase is the beat count itself, never a free-running clock.
 const step=state.beat*Math.PI*now.stepRate,pulse=Math.abs(Math.sin(state.beat*Math.PI*Math.max(1,now.stepRate)));
 const tableau=figures.pose(8,8,m);
 const value=key=>mix(key)+tableau[key]*(1-k);
 const out={section:state.section,figure:state.figure,beat:state.beat,step,
  stepSwing:(now.stepSwing+(after.stepSwing-now.stepSwing)*w)*k,stepLift:now.stepLift,
  rise:pulse*(now.rise+(after.rise-now.rise)*w)*k,yaw:wrap(mix('yaw')),
  dx:value('dx'),dz:value('dz'),sway:value('sway'),bow:value('bow'),head:value('head'),
  leftArm:value('leftArm'),rightArm:value('rightArm'),elbow:value('elbow'),skirt:value('skirt')};
 return out;
}
