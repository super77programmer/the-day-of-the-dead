// Each yielded unit is an atomic builder/geometry operation. The target is
// cooperative, not a hard cap: JS cannot preempt one slow geometry merge.
/**
 * @template T
 * @param {Iterator<string|{name:string,opening?:boolean}|void,T>} iterator
 * @param {{onProgress?:(label:string)=>void,now?:()=>number,yieldToPage?:(reason:'paint'|'budget')=>Promise<void>,budgetMs?:number,onOpening?:()=>void,initialStep?:string}} [options]
 */
export async function runStartupSlices(iterator,{onProgress=()=>{},now=()=>performance.now(),yieldToPage=yieldStartupWork,budgetMs=6,onOpening,initialStep}={}){
  let last,unitCount=0,sliceStart=now(),workMs=0,maxUnitMs=0,yields=0;
  let phase=initialStep,maxName=initialStep;
  await yieldToPage('paint');
  let lastPaint=sliceStart=now();
  for(;;){
    const t=now(),step=iterator.next(),elapsed=now()-t;
    workMs+=elapsed;
    if(elapsed>maxUnitMs){maxUnitMs=elapsed;maxName=phase;}
    if(step.done)return {value:step.value,workMs,maxUnitMs,yields,unitCount,...(maxName?{maxUnitName:maxName}:{})};
    unitCount++;
    const label=step.value;
    if(typeof label==='string'&&label!==last){last=label;onProgress(label);}
    if(typeof label==='object'){
      if(label.opening)onOpening?.();
      phase=label.name;
    }
    const at=now(), explicitPaint=typeof label==='string'||(typeof label==='object'&&label.opening);
    if(explicitPaint||at-sliceStart>=budgetMs){
      // Budget boundaries yield a real event-loop task, not a full animation frame.
      // Still wait for actual paints at visible milestones and periodically between them.
      const paint=explicitPaint||at-lastPaint>=45;
      await yieldToPage(paint?'paint':'budget');
      yields++;
      sliceStart=now();
      if(paint)lastPaint=sliceStart;
    }
  }
}
function yieldStartupWork(reason){
  if(reason==='paint')return nextPaint();
  const scheduler=globalThis.scheduler;
  if(typeof scheduler?.yield==='function')return scheduler.yield();
  return new Promise(resolve=>setTimeout(resolve,0));
}
function nextPaint(){
  // Yield after the browser gets a rendering opportunity. Background tabs
  // throttle rAF; the deadline lets an in-flight startup still finish.
  return new Promise(resolve=>{
    let timer;
    const frame=requestAnimationFrame(()=>{
      clearTimeout(timer);
      setTimeout(resolve,0);
    });
    timer=setTimeout(()=>{cancelAnimationFrame(frame);resolve();},100);
  });
}
