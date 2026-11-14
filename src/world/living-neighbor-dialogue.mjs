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
 if(!camera||!Number.isFinite(camera.x)||!Number.isFinite(camera.y)||!Number.isFinite(camera.z))return null;
 let nearest=null,best=maxDistance;
 for(const agent of agents){
  if(Math.abs(camera.y-((agent.floor??0)+1.75))>1.2)continue;
  const distance=Math.hypot(camera.x-agent.x,camera.z-agent.z);
  if(distance>=best)continue;
  const eye={x:agent.x,y:agent.eyeY??((agent.floor??0)+agent.height*.9+.035),z:agent.z};
  if(obstacles.some(o=>npcSightBlocked(eye,camera,o)))continue;
  nearest=agent;best=distance;
 }
 if(!nearest)return null;
 const index=[...nearest.id].reduce((sum,ch)=>sum+ch.charCodeAt(0),0)%exchanges.length;
 const household={game:{question:'What are you playing?',answer:'Hi! We are sharing a driving game. Come watch for a little while.'},quiet:{question:'Would you like some company?',answer:'Thank you for stopping by. We can sit quietly and remember her together.'},music:{question:'May I listen?',answer:'Hello! Of course. Stay a little and enjoy the music with us.'},cards:{question:'May I join you?',answer:'Hello! We are sharing a game of cards. There is always time for one more story.'},makeup:{question:'Getting ready for the celebration?',answer:'Hi! We are getting ready together before joining the family downstairs.'},reading:{question:'What are you reading?',answer:'Hello! A few family stories. You are welcome to look around and stay a while.'},conversation:{question:'May I look around?',answer:'Welcome! Make yourself at home. We are spending the evening together.'}};
 return {id:nearest.id,...(household[nearest.role]??exchanges[index])};
}
