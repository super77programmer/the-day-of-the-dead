const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/** Bound physical pixel work independently of a device's advertised DPR. */
export function renderProfile({width=1280,height=800,dpr=1,coarse=false,cores=8,memory=8,saveData=false,quality='auto',tier=0}={}){
 const limited=saveData||memory<=4||cores<=4;
 const mode=['auto','balanced','high','low'].includes(quality)?quality:'auto';
 let cap=mode==='high'?2.0:mode==='balanced'?1.6:mode==='low'?.85:1.4;
 let pixels=mode==='high'?3600000:mode==='low'?800000:mode==='balanced'?2300000:(coarse||limited?1050000:1650000);
 if(mode==='auto'){cap*=tier===2?.72:tier===1?.86:1;pixels*=tier===2?.62:tier===1?.8:1;if(limited)cap=Math.min(cap,1.1);}
 // Scales the distances at which crowds and small decorations simplify (1 = default).
 const detail=mode==='high'?1.5:mode==='balanced'?1.15:mode==='low'?.6:(coarse||limited?.75:1)*(tier===2?.7:tier===1?.85:1);
 const ratio=clamp(Math.min(Math.max(.1,dpr),cap,Math.sqrt(pixels/(Math.max(1,width)*Math.max(1,height)))),.1,2.0);
 return {ratio,shadows:mode!=='low'&&!(mode==='auto'&&tier===2),shadowSize:mode==='high'?2048:(coarse||limited||tier>0?1024:1536),fps:mode==='low'||(mode==='auto'&&(coarse||limited||tier>1))?30:60,bloom:mode==='high'||((mode==='auto'||mode==='balanced')&&tier===0&&!coarse&&!limited),detail};
}
/** Only sustained slow automatic-mode samples reduce quality; manual choices stay manual. */
export function createFrameBudget(){
 let tier=0,elapsed=0,frames=0,warmup=0;
 return {get tier(){return tier;},reset(){tier=elapsed=frames=warmup=0;},sample(dt,{quality='auto',active=true}={}){
  if(quality!=='auto'||!active||!Number.isFinite(dt)||dt<=0)return false;
  warmup+=dt;if(warmup<5)return false;
  elapsed+=Math.min(dt,.5);frames++;
  if(elapsed<2||frames<10)return false;
  const slow=elapsed/frames>1/28;elapsed=frames=0;
  if(slow&&tier<2){tier++;return true;}return false;
 }};
}
