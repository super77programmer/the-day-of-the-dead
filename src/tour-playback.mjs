export const highlightStops=['threshold','street','home','plaza','crossing','garden-boulevard','graves','garden'];
/** Automatic touring owns destinations, never an unbounded scroll-input queue. */
export function createTourPlayback(stations,{dwellMs=6000,storyMs=25000}={}){
 let enabled=false,target=null,waitUntil=0,storyUntil=0;
 const ordered=[...stations].sort((a,b)=>a-b);
 return {get enabled(){return enabled;},
  start({includeFirst=false}={}){enabled=true;target=includeFirst?(ordered[0]??null):null;waitUntil=storyUntil=0;},
  pause(){enabled=false;target=null;waitUntil=storyUntil=0;},
  update({distance,now,storyOpen=false}){
   if(!enabled)return {hold:true};
   let closeStory=false;
   if(storyOpen){if(!storyUntil)storyUntil=now+storyMs;if(now<storyUntil)return {hold:true};closeStory=true;}else storyUntil=0;
   if(target!==null&&Math.abs(distance-target)<.015){const snap=target;target=null;waitUntil=now+dwellMs;return {hold:true,snap,closeStory};}
   if(target===null){if(now<waitUntil)return {hold:true,closeStory};target=ordered.find(d=>d>distance+.05)??null;if(target===null){enabled=false;return {hold:true,done:true,closeStory};}}
   return {hold:false,target,closeStory};
  }
 };
}
