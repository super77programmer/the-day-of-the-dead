/**
 * Shader warm-up: compile and link every material a scene can show before the
 * visitor can reach it.
 *
 * three.js compiles a program the first time a material is actually rendered.
 * The town's districts, the Afterlife realm, bloom and the new wave-1 lanes use
 * different material variants, so a first visit to the cemetery or a first
 * light-up used to hitch while the driver compiled. Round 20 warmed the entry
 * view only (`renderer.compileAsync(scene, camera)` before the reveal). This
 * module warms the rest in the background, in id order, one small slice per
 * animation frame, so it never blocks the guided tour.
 *
 * The work is budgeted and measurable: each step reports how many materials it
 * compiled, so a test can prove the warm-up is finite, deduplicated and that a
 * second warm-up of the same scene compiles nothing.
 */
import * as T from 'three';

const MATERIAL_TEXTURE_KEYS=['map','lightMap','aoMap','emissiveMap','bumpMap','normalMap','displacementMap','roughnessMap','metalnessMap','alphaMap','envMap','specularMap'];

/** Cache key: the material's program depends on its type, flags, defines and maps. */
export function materialKey(material){
 if(!material)return '';
 const maps=MATERIAL_TEXTURE_KEYS.map(key=>material[key]?'1':'0').join('');
 const defines=material.defines?Object.entries(material.defines).sort(([a],[b])=>a<b?-1:1).map(([k,v])=>`${k}=${v}`).join(','):'';
 const values=[
  material.type,material.name??'',material.transparent?'t':'o',material.opacity??1,
  material.side??0,material.vertexColors?'vc':'',material.flatShading?'flat':'',
  material.map?.uuid??'',material.alphaTest??0,material.depthTest?'dt':'',
  material.blending??1,material.toneMapped===false?'notm':'',defines,
  material.emissiveIntensity??'',material.uniforms?Object.keys(material.uniforms).sort().join(','):'',
  material.fog===false?'nofog':'',material.dithering?'dither':'',
 ].join('|');
 return `${material.type}:${values}:${maps}`;
}

/**
 * Every distinct visible material under `root`, in a stable order. Hidden
 * subtrees are included because they are exactly what compiles on first use.
 */
export function collectMaterials(root){
 const seen=new Set(),materials=[],order=[],objects=[];
 const consider=(material,object)=>{
  if(!material)return;
  const key=materialKey(material);
  if(seen.has(key))return;
  seen.add(key);materials.push(material);order.push(key);objects.push(object);
 };
 const visit=object=>{
  const draw=object instanceof T.Mesh||object instanceof T.Points||object instanceof T.Line||object instanceof T.Sprite;
  if(draw){
   for(const material of Array.isArray(object.material)?object.material:[object.material])consider(material,object);
  }
  for(const child of object.children)visit(child);
 };
 visit(root);
 return {materials,keys:order,objects};
}

/**
 * A small scene that compiles one material exactly as the real scene would: the same visible lights
 * (their count and types are part of the program) plus a shallow clone of one object that uses it.
 * Built once per source scene; `renderer.compile(scene)` on the full town walks every object on each call.
 */
const probeCache=new WeakMap();
function lightProbe(source,camera){
 let probe=probeCache.get(source);
 if(probe)return probe;
 probe=new T.Scene();
 source.traverseVisible(object=>{if(object.isLight&&object.layers.test(camera.layers))probe.add(object.clone());});
 probeCache.set(source,probe);
 return probe;
}

/**
 * A resumable warm-up queue.
 *
 * `step(renderer,scene,camera)` compiles a slice and returns progress. The
 * caller decides when to run it (an idle callback, one slice per frame, or
 * synchronously in a test). Compilation reuses three.js' own program cache, so
 * a material already compiled by the entry view costs nothing.
 */
/**
 * @param {{slice?:number,onDone?:(summary:{compiled:number,skipped:number,total:number})=>void}} [options]
 */
export function createShaderWarmup({slice=6,onDone}={}){
 let queue=[],index=0,compiled=0,skipped=0,done=false,started=false;
 const finish=()=>{if(done)return;done=true;onDone?.({compiled,skipped,total:queue.length});};
 return {
  get total(){return queue.length;},
  get compiled(){return compiled;},
  get pending(){return Math.max(0,queue.length-index);},
  get done(){return done;},
  /** Queue a scene. Repeat calls with the same scene add nothing new. */
  add(scene){
   if(!scene)return 0;
   const {materials,keys,objects}=collectMaterials(scene);
   const known=new Set(queue.map(entry=>entry.key));
   let added=0;
   materials.forEach((material,i)=>{if(known.has(keys[i])){skipped++;return;}known.add(keys[i]);queue.push({material,key:keys[i],scene,object:objects[i]});added++;});
   if(!queue.length)finish();
   return added;
  },
  /**
   * Compile up to `slice` materials. Uses three.js' per-material path when the
   * renderer exposes one (the town's WebGLRenderer does not, so it falls back
   * to `renderer.compile`), and never blocks on async compilation.
   */
  step(renderer,camera,callback){
   if(done||!renderer)return {done,pending:this.pending,compiled};
   const batch=[];
   while(index<queue.length&&batch.length<slice)batch.push(queue[index++]);
   for(const {material,scene,object} of batch){
    try{
     // Compile exactly this variant. `renderer.compile(scene, camera)` walks every
     // object of the town and re-derives each program key, so calling it once per
     // queued material cost ~175 full-scene passes on the town (measured: the warm-up
     // dominated the post-entry CPU profile). A probe holds the same lights and one
     // clone of an object that uses the material, so the program is identical.
     if(typeof renderer.compileAsync==='function'&&material.userData?.warmAsync===true){
      void renderer.compileAsync(scene,camera);
     }else if(typeof renderer.compile==='function'){
      if(object&&object.isObject3D){
       const probe=lightProbe(scene,camera),clone=object.clone(false);
       probe.add(clone);
       try{renderer.compile(probe,camera);}finally{probe.remove(clone);}
      }else if(typeof renderer.compileMaterial==='function')renderer.compileMaterial(material,scene,camera);
      else renderer.compile(scene??new T.Scene(),camera);
     }
     compiled++;
    }catch{/* a driver that refuses a variant must not break startup */ }
   }
   if(index>=queue.length){finish();callback?.({done:true,compiled,skipped,total:queue.length});}
   else callback?.({done:false,pending:queue.length-index,compiled,skipped,total:queue.length});
   return {done,pending:Math.max(0,queue.length-index),compiled,skipped,total:queue.length};
  },
  /**
   * Warm the whole queue in one go. Used by the post-entry idle pass and by
   * tests; `step` is the animated path.
   */
  async run(renderer,camera,{maxSteps=64}={}){
   for(let i=0;i<maxSteps;i++){
    const result=this.step(renderer,camera);
    if(result.done)return result;
    await Promise.resolve();
   }
   return {done:this.done,pending:this.pending,compiled,skipped,total:queue.length};
  },
  reset(){queue=[];index=0;compiled=0;skipped=0;done=false;started=false;},
 };
}

/**
 * Schedule background warming without blocking anything: one slice per idle
 * callback (or per animation frame where requestIdleCallback is missing).
 * `onExhausted` fires when the slice cap is reached before the queue empties,
 * so a caller can report "warmed what we could" instead of claiming success.
 * Returns a cancel function.
 * @param {{doc?:Document,slices?:number,slice?:number,onExhausted?:(state:{compiled:number,pending:number,total:number})=>void}} [options]
 */
export function warmInBackground(warmup,renderer,camera,options={}){
 // Destructured in the body, not the signature: a defaulted destructured
 // parameter narrows the inferred type to `undefined` for callers in TS.
 const {doc=typeof document==='undefined'?undefined:document,slices=Infinity,slice=6,onExhausted}=options;
 if(!doc||!renderer||!warmup)return ()=>{};
 const schedule=typeof doc.defaultView?.requestIdleCallback==='function'
  ? callback=>doc.defaultView.requestIdleCallback(callback,{timeout:500})
  : callback=>doc.defaultView?.requestAnimationFrame?.(callback)??setTimeout(callback,16);
 const cancel=typeof doc.defaultView?.cancelIdleCallback==='function'
  ? id=>doc.defaultView.cancelIdleCallback(id)
  : id=>doc.defaultView?.cancelAnimationFrame?.(id)??clearTimeout(id);
 let cancelled=false,handle=null,ran=0;
 const pump=()=>{
  if(cancelled||warmup.done)return;
  if(ran>=slices){onExhausted?.({compiled:warmup.compiled,pending:warmup.pending,total:warmup.total});return;}
  ran++;
  warmup.step(renderer,camera);
  if(!warmup.done)handle=schedule(pump);
 };
 handle=schedule(pump);
 return ()=>{cancelled=true;if(handle!=null)cancel(handle);};
}
