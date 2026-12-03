/** Optional tour delivery; arrivals must settle, and visiting a place never opts in. */
export function createGuideTour({show}){
 let enabled=false,pending='',since=0;const delivered=new Set();
 return {get enabled(){return enabled;},get pending(){return pending!=='';},setEnabled(value){enabled=!!value;pending='';},reset(){delivered.clear();pending='';},
  update({id,stationDistance,speed,blocked,now}){
   if(!enabled||blocked||id==='threshold'||delivered.has(id)||stationDistance>.35||Math.abs(speed)>.08){pending='';return;}
   if(pending!==id){pending=id;since=now;return;}
   if(now-since<700)return;
   delivered.add(id);pending='';show(id);
  }
 };
}
