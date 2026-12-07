/** One sample per launch phase, available in browser performance recordings. */
export function recordVisitPhase(host,phase,started,ended=performance.now()){
 const duration=Math.max(0,ended-started);
 host.dataset[phase+'Ms']=duration.toFixed(1);
 performance.measure('paths:'+phase,{start:started,end:ended});
 return duration;
}

/** A rolling window of intervals between completed frame submissions. */
export function createFrameWindow(capacity=120){
 const periods=new Float64Array(capacity);
 let cursor=0,count=0;
 return {
  clear(){cursor=count=0;},
  add(milliseconds){
   if(!Number.isFinite(milliseconds)||milliseconds<=0)return;
   periods[cursor]=milliseconds;
   cursor=(cursor+1)%capacity;
   count=Math.min(count+1,capacity);
  },
  summary(){
   if(!count)return null;
   const sorted=periods.slice(0,count).sort();
   const at=q=>sorted[Math.max(0,Math.ceil(q*count)-1)];
   return {count,p50:at(.50),p95:at(.95),worst:sorted[count-1]};
  },
 };
}
