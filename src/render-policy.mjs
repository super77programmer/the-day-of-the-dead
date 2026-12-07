const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/** Bound physical pixel work independently of a device's advertised DPR. */
export function renderProfile({width=1280,height=800,dpr=1,coarse=false,cores=8,memory=8,saveData=false,quality='auto',tier=0}={}){
 const limited=saveData||memory<=4||cores<=4;
 const mode=['auto','balanced','high','low'].includes(quality)?quality:'auto';
 let cap=mode==='high'?2.0:mode==='balanced'?1.6:mode==='low'?.85:1.25;
 let pixels=mode==='high'?3600000:mode==='low'?800000:mode==='balanced'?2300000:(coarse||limited?900000:1200000);
 if(mode==='auto'){cap*=tier===2?.65:tier===1?.83:1;pixels*=tier===2?.50:tier===1?.75:1;if(limited)cap=Math.min(cap,1.1);}
 // Scales the distances at which crowds and small decorations simplify (1 = default).
 const detail=mode==='high'?1.5:mode==='balanced'?1.15:mode==='low'?.54:(coarse||limited?.68:.84)*(tier===2?.68:tier===1?.84:1);
 const ratio=clamp(Math.min(Math.max(.1,dpr),cap,Math.sqrt(pixels/(Math.max(1,width)*Math.max(1,height)))),.1,2.0);
 return {ratio,shadows:mode!=='low'&&(mode!=='auto'||(!coarse&&!limited&&tier===0)),shadowSize:mode==='high'?2048:(mode==='auto'||coarse||limited||tier>0?1024:1536),fps:60,bloom:mode==='high'||(mode==='balanced'&&tier===0&&!coarse&&!limited),detail};
}
/** Sustained slow frames lower automatic quality; long healthy windows cautiously restore one tier. */
export function createFrameBudget(){
 let tier=0,elapsed=0,frames=0,lateFrames=0,warmup=0,healthy=0,cooldown=0,recoveryDelay=20,probe=false,lastFps=0;
 return {get tier(){return tier;},reset(){tier=elapsed=frames=lateFrames=warmup=healthy=cooldown=0;recoveryDelay=20;probe=false;lastFps=0;},sample(dt,{quality='auto',active=true,fps=60}={}){
  if(quality!=='auto'||!active||!Number.isFinite(dt)||dt<=0)return false;
  const targetFps=Math.max(15,Math.min(60,fps));if(lastFps!==targetFps){elapsed=frames=lateFrames=healthy=0;lastFps=targetFps;}
  warmup+=dt;if(warmup<5)return false;
  const step=Math.min(dt,.5);cooldown=Math.max(0,cooldown-step);elapsed+=step;frames++;
  // A 60 FPS cap on a 75 Hz display can normally alternate 13 and 27 ms.
  if(step>1.65/targetFps)lateFrames++;
  if(elapsed<2||frames<2)return false;
  const mean=elapsed/frames,window=elapsed,lateShare=lateFrames/frames;
  const slow=mean>1/(targetFps*.8)||lateShare>.12,stable=mean<1/(targetFps*.92)&&lateShare<.04;
  elapsed=frames=lateFrames=0;
  if(slow){healthy=0;if(probe){recoveryDelay=Math.min(90,recoveryDelay*2);probe=false;}if(tier<2){tier++;cooldown=12;return true;}return false;}
  healthy=stable?healthy+window:0;
  if(tier>0&&healthy>=recoveryDelay&&cooldown<=0){tier--;healthy=0;cooldown=12;probe=true;return true;}
  if(tier===0&&healthy>=30){probe=false;recoveryDelay=20;}
  return false;
 }};
}
