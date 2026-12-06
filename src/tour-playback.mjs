/** Progress follows reached rail stops, not the room the camera happens to pass through. */
export function guidedCheckpointIndex(distances,distance){
 for(let i=distances.length-1;i>0;i--)if(distance>=distances[i]-.015)return i;
 return 0;
}

/** Automatic touring owns destinations, per-stop importance dwells (3–6s), and instant cursor yield. */
export function createTourPlayback(stations,{dwellMs=6000,storyMs=25000,sequential=false}={}){
 let enabled=false,target=null,waitUntil=0,storyUntil=0,wasCursorActive=false;
 let nextIndex=0;
 const ordered=stations.map(s=>typeof s==='number'?{distance:s,dwellMs,id:undefined}:{distance:s.distance,dwellMs:s.dwellMs??dwellMs,id:s.id});
 if(!sequential)ordered.sort((a,b)=>a.distance-b.distance);
 return {get enabled(){return enabled;},
  reset(next=0){nextIndex=next;this.pause();},
  continue(){waitUntil=0;},
  start(){enabled=true;target=null;waitUntil=storyUntil=0;wasCursorActive=false;},
  pause(){enabled=false;target=null;waitUntil=storyUntil=0;wasCursorActive=false;},
  /** @returns {{hold:boolean, closeStory?:boolean, cursorHeld?:boolean, done?:boolean, target?:number, snap?:number, stopId?:string}} */
  update({distance,now,storyOpen=false,cursorActive=false}){
   if(!enabled)return {hold:true};
   let closeStory=false;
   if(storyOpen){if(!storyUntil)storyUntil=now+storyMs;if(now<storyUntil)return {hold:true};closeStory=true;}else storyUntil=0;
   if(cursorActive){wasCursorActive=true;return {hold:true,cursorHeld:true,closeStory};}
   if(wasCursorActive){wasCursorActive=false;if(waitUntil>0&&now<waitUntil)waitUntil=Math.min(waitUntil,now+350);}
   if(target!==null&&Math.abs(distance-target.distance)<.015){
    const snap=target.distance,stopId=target.id;
    if(sequential)nextIndex++;
    waitUntil=now+target.dwellMs;target=null;
    return {hold:true,snap,closeStory,...(stopId?{stopId}:{})};
   }
   if(target===null){if(now<waitUntil)return {hold:true,closeStory};target=(sequential?ordered[nextIndex]:ordered.find(d=>d.distance>distance+.05))??null;if(target===null){enabled=false;return {hold:true,done:true,closeStory};}}
   return {hold:false,target:target.distance,closeStory};
  }
 };
}
