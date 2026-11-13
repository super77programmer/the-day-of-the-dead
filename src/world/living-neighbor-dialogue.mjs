import {npcSightBlocked} from './npc-behavior.mjs';

// Short fictional exchanges are deliberately optional; no automatic interruptions or stored data.
const exchanges=[
 {question:'What are you carrying?',answer:'Some flowers for my family. We arrange them together before the evening begins.'},
 {question:'Where are you headed?',answer:'I am on my way to visit a neighbor. There is always someone to greet along this street.'},
 {question:'What do you remember tonight?',answer:'A recipe my family makes together. The smell brings back so many conversations.'},
 {question:'What do you enjoy about the evening?',answer:'The music, and the chance to slow down and spend time with the people I love.'},
];
/** Select the closest visible pedestrian on this floor, not someone behind a wall. */
export function nearbyLivingNeighbor(camera,agents,obstacles,maxDistance=2.6){
 if(!camera||!Number.isFinite(camera.x)||!Number.isFinite(camera.y)||!Number.isFinite(camera.z)||Math.abs(camera.y-1.75)>1.2)return null;
 let nearest=null,best=maxDistance;
 for(const agent of agents){
  const distance=Math.hypot(camera.x-agent.x,camera.z-agent.z);
  if(distance>=best)continue;
  const eye={x:agent.x,y:agent.height*.9+.035,z:agent.z};
  if(obstacles.some(o=>npcSightBlocked(eye,camera,o)))continue;
  nearest=agent;best=distance;
 }
 if(!nearest)return null;
 const index=[...nearest.id].reduce((sum,ch)=>sum+ch.charCodeAt(0),0)%exchanges.length;
 return {id:nearest.id,...exchanges[index]};
}
