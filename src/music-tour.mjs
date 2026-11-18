const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
/** Distance controls travel; authored station weights reserve time for homes and concerts. */
export function createMusicTour(stations,totalDistance){
 const segments=[];let cursor=0,previous=0;
 const interiors=new Set(['home','music-salon','hearth-parlor','family','playroom','west-study','overlook','workshop','kitchen','preparation','tomb','tombs']);
 const costs=stations.map((s,i)=>{const distance=Math.max(0,s.distance-(stations[i-1]?.distance??0));return distance*(interiors.has(s.id)?1.7:1);}),costTotal=costs.reduce((a,b)=>a+b,0)||1;
 const dwell=stations.map(s=>s.id==='plaza'?5:s.id==='celebration'?2.4:['home','family','west-study','cemetery'].includes(s.id)?1.8:1),dwellTotal=dwell.reduce((a,b)=>a+b,0)||1;
 stations.forEach((s,i)=>{const travel=costs[i]/costTotal*.74;segments.push({from:cursor,to:cursor+travel,a:previous,b:s.distance});cursor+=travel;const hold=dwell[i]/dwellTotal*.26;segments.push({from:cursor,to:cursor+hold,a:s.distance,b:s.distance});cursor+=hold;previous=s.distance;});
 return {
 /** Rejoin the score at the current route position instead of replaying the entrance. */
 timeAtDistance(distance,duration){
  if(!Number.isFinite(duration)||duration<=0)return 0;
  const d=clamp(distance,0,totalDistance);
  // The first matching segment lands at the start of a stop's dwell, so the
  // visitor can still look around before the camera continues to the next stop.
  const part=segments.find(s=>d<=s.b)??segments.at(-1);
  if(!part)return 0;
  const u=part.b>part.a?clamp((d-part.a)/(part.b-part.a)):0;
  return (part.from+(part.to-part.from)*u)*.9*duration;
 },
 frame({index,time,duration,state=1}){
  if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(time))return {phase:'waiting'};
  const t=clamp(time,0,duration);
  if(index===0){const u=t/duration;if(u>=.9)return {phase:'crossing',seconds:(u-.9)/.1*9.5};const p=u/.9,part=segments.find(s=>p<=s.to)??segments.at(-1),u2=clamp((p-part.from)/(part.to-part.from||1));return{phase:'living',distance:u2>=1?part.b:part.a+(part.b-part.a)*u2};}
  const bridgeEnd=Math.min(22.5,duration*.28),crossing=9.5+clamp(t/bridgeEnd)*22.5;
  if(t<=bridgeEnd)return {phase:'crossing',seconds:crossing};
  return {phase:'afterlife',progress:clamp((t-bridgeEnd)/(duration-bridgeEnd||1)),complete:t>=duration-.1};
 }};
}
/** Bounded extrapolation keeps rendering smooth without running ahead through buffering or seeking. */
export function playbackTime(clock,now){const extra=clock.state===1?Math.min(.35,Math.max(0,now-clock.receivedAt)/1000)*(clock.rate||1):0;return Math.min(clock.duration,Math.max(0,clock.time+extra));}
