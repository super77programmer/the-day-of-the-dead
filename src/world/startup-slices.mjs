// Each yielded unit is an atomic builder/geometry operation. The target is
// cooperative, not a hard cap: JS cannot preempt one slow geometry merge.
/**
 * @template T
 * @param {Iterator<string|void,T>} iterator
 * @param {{onProgress?:(label:string)=>void,now?:()=>number,yieldToPage?:()=>Promise<void>,budgetMs?:number}} [options]
 */
export async function runStartupSlices(iterator,{onProgress=()=>{},now=()=>performance.now(),yieldToPage=nextPaint,budgetMs=6}={}){
  let last,unitCount=0,sliceStart=now(),workMs=0,maxUnitMs=0,yields=0;
  await yieldToPage();
  sliceStart=now();
  for(;;){
    const t=now(),step=iterator.next(),elapsed=now()-t;
    workMs+=elapsed;maxUnitMs=Math.max(maxUnitMs,elapsed);
    if(step.done)return {value:step.value,workMs,maxUnitMs,yields,unitCount};
    unitCount++;
    const label=step.value;
    if(label!==undefined&&label!==last){last=label;onProgress(label);}
    if(step.value!==undefined||now()-sliceStart>=budgetMs){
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
