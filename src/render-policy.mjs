const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/**
 * Quality presets, chosen once per page load.
 *
 * `adaptive` is the default and is what the cloud site uses: pixels, shadows,
 * crowds and detail follow the measured device and the frame budget.
 * `high` is the local-only preset for the offline Windows package running on a
 * discrete GPU. It raises the DPR cap and the physical-pixel budget, keeps
 * shadows on, and scales crowd and particle density and postprocessing quality.
 * It is a floor: it never lowers a profile the visitor chose explicitly.
 */
export const QUALITY_PRESETS=['adaptive','high','low','school','laptop'];
/**
 * Hard ceiling on the render ratio for every preset and mode. Uncontrolled 2x or 3x supersampling is what
 * made the owner's laptop slow; no device pixel ratio may push the world past this.
 */
export const MAX_RENDER_RATIO=1.5;
/** High renders at 1.0 by default (native pixels on a 1080p panel); the pixel budget matches 1920x1080. */
export const HIGH={dprCap:1,pixels:2200000,detail:1.75,crowd:1.4,particles:1.6,effects:1.25,msaa:4,bloomStrength:.4,shadowSize:2048,fps:60,halfResBloom:true};
const LOW={dprCap:0.85,pixels:800000,detail:0.5,crowd:0.7,particles:0.6,effects:0.5,msaa:2,bloomStrength:.18,shadowSize:1024,fps:30};

/**
 * Wave-4 presets for machines that are neither the cloud default nor the LOQ.
 *
 * `school` is the adviser checklist's target: an integrated-GPU classroom PC at
 * 1366x768. It is the only preset with a *hard draw ceiling* (150 submissions),
 * because a school machine is bound by submission cost, not fill rate. It turns
 * bloom off (the cheapest big win), halves the pixel budget, drops MSAA to 0 and
 * switches shadows off rather than paying for a 1024 shadow pass.
 *
 * `laptop` is the middle rung: a recent integrated GPU at 1080p. Keeps bloom at
 * half resolution and soft shadows at 1024, caps DPR at 1.5, holds a 260-draw
 * ceiling.
 *
 * Neither is reachable without `?quality=school` / `?quality=laptop`: the cloud
 * default stays adaptive.
 */
export const SCHOOL={dprCap:1,pixels:700000,detail:.55,crowd:.45,particles:.4,effects:.35,msaa:0,bloomStrength:0,shadowSize:0,fps:30,maxDraws:150,fogFar:52,fogNear:26,textureMB:96,halfResBloom:false,shadows:false};
export const LAPTOP={dprCap:1.5,pixels:2000000,detail:.9,crowd:.8,particles:.75,effects:.7,msaa:0,bloomStrength:.24,shadowSize:1024,fps:60,maxDraws:260,fogFar:74,fogNear:38,textureMB:180,halfResBloom:true,shadows:true};

/** Draw ceilings per preset. `adaptive`/`high` have no hard ceiling: the guard adapts. */
export function drawCeiling(preset){
 return preset==='school'?SCHOOL.maxDraws:preset==='laptop'?LAPTOP.maxDraws:undefined;
}

/** Bound physical pixel work independently of a device's advertised DPR. */
export function renderProfile({width=1280,height=800,dpr=1,coarse=false,cores=8,memory=8,saveData=false,quality='auto',tier=0,preset='adaptive'}={}) {
 const limited=saveData||memory<=4||cores<=4,constrained=coarse||limited;
 const mode=['auto','balanced','high','low'].includes(quality)?quality:'auto';
 // `school` and `laptop` are explicit profiles, not deltas on `high`: they
 // differ in what they turn off, not only in how much they scale.
 if(preset==='school'||preset==='laptop'){
  const p=preset==='school'?SCHOOL:LAPTOP;
  const base=Math.min(Math.max(.1,dpr),p.dprCap,Math.sqrt(p.pixels/(Math.max(1,width)*Math.max(1,height))));
  const ratio=clamp(tier===2?base*.8:tier===1?base*.9:base,.1,p.dprCap);
  const shadows=p.shadows&&mode!=='low'&&!(mode==='auto'&&(constrained||tier===2));
  return {ratio,shadows,shadowSize:p.shadowSize,fps:tier>1?30:p.fps,
   bloom:p.bloomStrength>0&&mode!=='low',
   detail:p.detail*(tier===2?.8:1),preset,
   density:{crowd:p.crowd*(tier===2?.7:1),particles:p.particles*(tier===2?.7:1),effects:p.effects},
   msaa:p.msaa,bloomStrength:p.bloomStrength,halfResBloom:p.halfResBloom,
   // The despawn plane: geometry past `fog.far` fades into the fog and is culled
   // by the sector pass, so a dense district cannot pay for unseen detail.
   fog:{near:p.fogNear,far:p.fogFar},maxDraws:p.maxDraws,textureMB:p.textureMB};
 }
 const high=preset==='high';
 const low=preset==='low';
 // Base ceils per requested mode. The high preset only raises the automatic and
 // balanced bases, so adaptive downshift tiers still reduce work on a slow laptop.
 let cap=low?LOW.dprCap:(mode==='high'?1.25:mode==='balanced'?1.25:mode==='low'?.85:high?HIGH.dprCap:1.25);
 let pixels=low?LOW.pixels:(mode==='high'?2600000:mode==='low'?800000:mode==='balanced'?2300000:high?HIGH.pixels:(constrained?800000:1200000));
 if(mode==='auto'&&!low){cap*=tier===2?.72:tier===1?.86:1;pixels*=tier===2?.62:tier===1?.8:1;if(limited&&!high)cap=Math.min(cap,1.1);}
 // Scales the distances at which crowds and small decorations simplify (1 = default).
 const tierDetail=low?LOW.detail:(mode==='high'?1.5:mode==='balanced'?1.15:mode==='low'?.6:(constrained?.68:1)*(tier===2?.7:tier===1?.85:1));
 const detail=low?tierDetail:(mode==='low'?tierDetail:tierDetail*(high?HIGH.detail:1));
 const ratio=clamp(Math.min(Math.max(.1,dpr),cap,Math.sqrt(pixels/(Math.max(1,width)*Math.max(1,height)))),.1,Math.min(MAX_RENDER_RATIO,low?LOW.dprCap:(high?HIGH.dprCap:1.5)));
 const shadows=!low&&mode!=='low'&&!(mode==='auto'&&(tier===2||(constrained&&!high)));
 const shadowSize=high&&!low?HIGH.shadowSize:(low?LOW.shadowSize:(mode==='high'?2048:(mode==='auto'||coarse||limited||tier>0?1024:1536)));
 const fps=low||mode==='low'?30:high?HIGH.fps:(mode==='auto'&&(coarse||limited||tier>1)?30:60);
 const bloom=low?false:mode==='low'?false:high?true:(mode==='high'||(mode==='balanced'&&tier===0&&!coarse&&!limited));
 return {ratio,shadows,shadowSize,fps,bloom,detail,preset:low?'low':high?'high':'adaptive',
  // Multipliers for build-time crowd/particle density and effect quality (1 = adaptive default).
  density:low?{crowd:LOW.crowd,particles:LOW.particles,effects:LOW.effects}:high?{crowd:HIGH.crowd,particles:HIGH.particles,effects:HIGH.effects}:{crowd:1,particles:1,effects:1},
  msaa:low?LOW.msaa:high?HIGH.msaa:mode==='high'?4:2,
  bloomStrength:low?LOW.bloomStrength:high?HIGH.bloomStrength:mode==='high'?.36:.28,
  // Fog is the despawn plane on every preset; adaptive's distances are the
  // round-20 defaults.
  // High uses half-resolution bloom: it is a blur, so a quarter of the pixels is not visible in motion.
  halfResBloom:high,
  fog:{near:high?46:mode==='low'?18:30,far:high?120:mode==='low'?60:96},
  maxDraws:undefined,
  textureMB:high?512:256};
}

/**
 * Cheap GPU-tier guess from the WebGL renderer string. Never used by the cloud
 * site: only `preset:'auto'` consults it, and only the local run scripts pass
 * that. A positively identified software rasteriser always stays adaptive.
 */
const DISCRETE_GPU=/\b(?:rtx|gtx|geforce|radeon\s*(?:rx|pro)|rx\s*\d{3,4}|quadro|arc\s*a\d|apple\s*m[1-9]|adreno\s*(?:7[4-9]|[89]\d\d))\b/i;
const SOFTWARE_GPU=/swiftshader|llvmpipe|softpipe|software|basic render driver|mesa offscreen/i;
const INTEGRATED_GPU=/\b(?:intel\s+(?:uhd|hd\s+graphics|iris\s+(?:xe|plus))|radeon\s+(?:r[2-7]|vega\s+[2-8])|geforce\s+mx)\b/i;
export function gpuTierPreset(rendererName,{cores=8,memory=8}={}) {
 const name=typeof rendererName==='string'?rendererName:'';
 if(!name||SOFTWARE_GPU.test(name))return 'adaptive';
 // Weak integrated GPUs on low-end hardware (school PCs) get the low preset:
 // fewer lights, lower pixel ratio, lower density, shadows off.
 if(INTEGRATED_GPU.test(name)&&(cores<=4||memory<=4))return 'low';
 if(Number.isFinite(cores)&&cores<=4)return 'adaptive';
 if(DISCRETE_GPU.test(name)&&(!Number.isFinite(memory)||memory>=8))return 'high';
 return 'adaptive';
}
/** Normalise a `?quality=` style preset string; unknown values keep the adaptive default. */
export function normalisePreset(value){
 const key=typeof value==='string'?value.trim().toLowerCase():'';
 return QUALITY_PRESETS.includes(key)?key:'adaptive';
}

/**
 * Resolve the preset for this page load. Precedence:
 *   1. `?quality=high` / `?quality=adaptive` (what the local run scripts pass)
 *   2. `?quality=detect`, which consults the GPU string via gpuTierPreset
 *   3. the adaptive default used by the cloud site
 *
 * The GPU name is only read when `detect` is requested: pass a function and it
 * is called once, so the extra capability probe costs nothing on the cloud site.
 * @param {{search?:string,gpu?:string|(()=>string),cores?:number,memory?:number}} [options]
 * @returns {'adaptive'|'high'|'school'|'laptop'}
 */
export function resolvePreset({search='',gpu='',cores=8,memory=8}={}){
 let value='';
 try{value=new URLSearchParams(search||'').get('quality')??'';}catch{value='';}
 const key=value.trim().toLowerCase();
 if(QUALITY_PRESETS.includes(key))return key;
 if(key==='detect'||key==='gpu'||key==='auto-high'){
  // `gpu` may be a getter so the extra probe only runs when detection is asked for.
  return gpuTierPreset(typeof gpu==='function'?gpu():gpu,{cores,memory});
 }
 return 'adaptive';
}

/** Sustained slow frames lower automatic quality; long healthy windows cautiously restore one tier. */
export function createFrameBudget(){
 let tier=0,elapsed=0,frames=0,warmup=0,healthy=0,cooldown=0,recoveryDelay=20,probe=false,lastFps=0;
 return {get tier(){return tier;},reset(){tier=elapsed=frames=warmup=healthy=cooldown=0;recoveryDelay=20;probe=false;lastFps=0;},sample(dt,{quality='auto',active=true,fps=60}={}){
  if(quality!=='auto'||!active||!Number.isFinite(dt)||dt<=0)return false;
  const targetFps=Math.max(15,Math.min(60,fps));if(lastFps!==targetFps){elapsed=frames=healthy=0;lastFps=targetFps;}
  warmup+=dt;if(warmup<5)return false;
  const step=Math.min(dt,.5);cooldown=Math.max(0,cooldown-step);elapsed+=step;frames++;
  if(elapsed<2||frames<10)return false;
  const mean=elapsed/frames,window=elapsed,slow=mean>1/(Math.max(15,Math.min(60,fps))*.8),stable=mean<1/(Math.max(15,Math.min(60,fps))*.92);elapsed=frames=0;
  if(slow){healthy=0;if(probe){recoveryDelay=Math.min(90,recoveryDelay*2);probe=false;}if(tier<2){tier++;cooldown=12;return true;}return false;}
  healthy=stable?healthy+window:0;
  if(tier>0&&healthy>=recoveryDelay&&cooldown<=0){tier--;healthy=0;cooldown=12;probe=true;return true;}
  if(tier===0&&healthy>=30){probe=false;recoveryDelay=20;}
  return false;
 }};
}
