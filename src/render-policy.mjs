const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/** Bound physical pixel work independently of a device's advertised DPR. */
export function renderProfile({width=1280,height=800,dpr=1,coarse=false,cores=8,memory=8,saveData=false,quality='auto',tier=0}={}){
 const limited=saveData||memory<=4||cores<=4;
 const mode=['auto','balanced','high','low'].includes(quality)?quality:'auto';
 let cap=mode==='high'?1.6:mode==='low'?.75:1;
 let pixels=mode==='high'?2400000:mode==='low'?650000:mode==='balanced'?1600000:(coarse||limited?1000000:1800000);
 if(mode==='auto'){cap*=tier===2?.55:tier===1?.78:1;pixels*=tier===2?.45:tier===1?.7:1;if(limited)cap=Math.min(cap,.85);}
 const ratio=clamp(Math.min(Math.max(.1,dpr),cap,Math.sqrt(pixels/(Math.max(1,width)*Math.max(1,height)))),.1,1.6);
 return {ratio,shadows:mode!=='low'&&!(mode==='auto'&&tier===2),shadowSize:mode==='high'?2048:(coarse||limited||tier>0?1024:1536),fps:mode==='low'||(mode==='auto'&&(coarse||limited||tier>0))?30:60,bloom:mode==='high'};
}
/** Only sustained slow automatic-mode samples reduce quality; manual choices stay manual. */
export function createFrameBudget(){
 let tier=0,elapsed=0,frames=0,warmup=0,healthy=0;
 return {get tier(){return tier;},reset(){tier=elapsed=frames=warmup=healthy=0;},sample(dt,{quality='auto',active=true}={}){
  if(quality!=='auto'||!active||!Number.isFinite(dt)||dt<=0)return false;
  warmup+=dt;if(warmup<5)return false;
  elapsed+=Math.min(dt,.5);frames++;
  if(elapsed<3||frames<12)return false;
  const average=elapsed/frames,windowSeconds=elapsed;elapsed=frames=0;
  if(average>1/24){healthy=0;if(tier<2){tier++;return true;}}
  else if(tier>0&&average<1/28){
   healthy+=windowSeconds;
   // A 30 FPS capped tier can recover too. Long healthy windows prevent flapping.
   if(healthy>=24){tier--;healthy=0;return true;}
  }else healthy=0;
  return false;
 }};
}
