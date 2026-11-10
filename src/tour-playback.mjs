/** Automatic touring owns destinations, per-stop importance dwells (3–6s), and instant cursor yield. */
export function createTourPlayback(stations,{dwellMs=6000,storyMs=25000}={}){
 let enabled=false,target=null,waitUntil=0,storyUntil=0,wasCursorActive=false;
 const ordered=stations.map(s=>typeof s==='number'?{distance:s,dwellMs}:{distance:s.distance,dwellMs:s.dwellMs??dwellMs}).sort((a,b)=>a.distance-b.distance);
 return {get enabled(){return enabled;},
  start(){enabled=true;target=null;waitUntil=storyUntil=0;wasCursorActive=false;},
  pause(){enabled=false;target=null;waitUntil=storyUntil=0;wasCursorActive=false;},
  update({distance,now,storyOpen=false,cursorActive=false}){
   if(!enabled)return {hold:true};
   let closeStory=false;
   if(storyOpen){if(!storyUntil)storyUntil=now+storyMs;if(now<storyUntil)return {hold:true};closeStory=true;}else storyUntil=0;
   if(cursorActive){wasCursorActive=true;return {hold:true,cursorHeld:true,closeStory};}
   if(wasCursorActive){wasCursorActive=false;if(waitUntil>0&&now<waitUntil)waitUntil=Math.min(waitUntil,now+350);}
   if(target!==null&&Math.abs(distance-target.distance)<.015){const snap=target.distance;waitUntil=now+target.dwellMs;target=null;return {hold:true,snap,closeStory};}
   if(target===null){if(now<waitUntil)return {hold:true,closeStory};target=ordered.find(d=>d.distance>distance+.05)??null;if(target===null){enabled=false;return {hold:true,done:true,closeStory};}}
   return {hold:false,target:target.distance,closeStory};
  }
 };
}
