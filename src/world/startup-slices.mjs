// Each yielded unit is an atomic builder/geometry operation. The target is
// cooperative, not a hard cap: JS cannot preempt one slow geometry merge.
/**
 * @template T
 * @param {Iterator<string|{name:string,opening?:boolean}|void,T>} iterator
 * @param {{onProgress?:(label:string)=>void,now?:()=>number,yieldToPage?:()=>Promise<void>,budgetMs?:number,onOpening?:()=>void,initialStep?:string}} [options]
 */
export async function runStartupSlices(iterator,{onProgress=()=>{},now=()=>performance.now(),yieldToPage=nextPaint,budgetMs=6,onOpening,initialStep}={}){
  let last,unitCount=0,sliceStart=now(),workMs=0,maxUnitMs=0,yields=0;
  let phase=initialStep,maxName=initialStep;
  await yieldToPage();
  sliceStart=now();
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
    if(typeof label==='string'||(typeof label==='object'&&label.opening)||now()-sliceStart>=budgetMs){
      await yieldToPage();
      yields++;
      sliceStart=now();
    }
  }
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
