import {afterlifeFraming} from './afterlife-framing.mjs';
import {afterlifeActivities,normaliseActivities,activityDone} from './afterlife-activities.mjs';
export const afterlifeJourneyKey='dia-afterlife-journey-v2';

/** Focused World of the Dead story: Arrival Terrace -> Teatro de los Recuerdos Grand Opera Auditorium. */
export const afterlifeChapters=[
 {
  id:'terrace',
  title:'The lantern finds its way',
  person:'Your remembered companion',
  action:'Light a welcome',
  text:afterlifeFraming.short+' Your lantern finds the remembered companion you imagined. Hand them the light, then walk together toward the theatre. '+afterlifeFraming.clothing,
  reflection:'Think of a person, kindness, or shared moment you carry with you.',
  reply:'Your companion: This light was meant for me. Walk with me into the Grand Opera Auditorium—the musicians are ready.',
 },
 {
  id:'concert',
  title:'An evening at the Teatro de los Recuerdos',
  person:'Inside the Grand Opera Auditorium',
  action:'Enjoy the performance',
  text:afterlifeFraming.theatre+' Your companion has carried the named lantern to your reserved seats. The guitar, piano and singers recall the music and people of the living town. Watch together, explore the city, or return home whenever you wish.',
  reflection:'You carry remembrance home with you—nothing else is asked of you here.',
  reply:'A melody becomes personal through the life attached to it. Our story concludes here in the Grand Opera, with remembrance carried back to the living.',
 },
];

export const afterlifeStopOrder=['terrace','concert'];
afterlifeChapters.sort((a,b)=>afterlifeStopOrder.indexOf(a.id)-afterlifeStopOrder.indexOf(b.id));

export function normaliseAfterlifeJourney(raw){
 return {
  version:1,
  completed:afterlifeChapters.filter(c=>raw?.version===1&&Array.isArray(raw.completed)&&raw.completed.includes(c.id)).map(c=>c.id),
  activities:normaliseActivities(raw?.version===1?raw.activities:undefined),
 };
}

/** @param {Storage | undefined | null} storage
 * @param {{rememberDedication?: () => boolean, restoreDedication?: boolean}} [options] */
export function createAfterlifeJourney(storage,{rememberDedication=()=>false,restoreDedication=false}={}){
 let state,legacy=false;
 try{
  let raw=storage?.getItem(afterlifeJourneyKey);
  if(raw===null||raw===undefined){raw=storage?.getItem('dia-afterlife-journey-v1');legacy=!!raw;}
  state=normaliseAfterlifeJourney(JSON.parse(raw||'null'));
 }catch{state=normaliseAfterlifeJourney(null);}
 // Preserve old valid progress when the longer journey becomes the two-stop
 // opera story. A previous dedication is restored separately by explicit choice.
 if(legacy)try{storage?.setItem(afterlifeJourneyKey,JSON.stringify(state));storage?.removeItem('dia-afterlife-journey-v1');}catch{}
 if(!restoreDedication)state.activities.terrace.name='';
 const save=()=>{
  const persisted=structuredClone(state);
  if(!rememberDedication())persisted.activities.terrace.name='';
  try{storage?.setItem(afterlifeJourneyKey,JSON.stringify(persisted));}catch{}
 };
 const unlocked=id=>{const index=afterlifeChapters.findIndex(c=>c.id===id);return index>=0&&!afterlifeChapters.slice(0,index).some(c=>!state.completed.includes(c.id));};
 return {
  get completed(){return [...state.completed];},
  get next(){return afterlifeChapters.find(c=>!state.completed.includes(c.id))??afterlifeChapters.at(-1);},
  get activities(){return structuredClone(state.activities);},
  activity(id){return afterlifeActivities[id]?{...afterlifeActivities[id].view(state.activities[id]),title:afterlifeActivities[id].title,done:activityDone(id,state.activities[id])}:undefined;},
  beginLantern(name){state.activities.terrace=afterlifeActivities.terrace.normalise({given:false,name});state.completed=state.completed.filter(id=>id!=='terrace');save();},
  act(id,input){
   const activity=afterlifeActivities[id];
   if(!activity||!unlocked(id))return {ok:false,message:'',done:false};
   const result=activity.reduce(state.activities[id],String(input));
   const changed=result.state!==state.activities[id];
   state.activities[id]=activity.normalise(result.state);
   const done=activityDone(id,state.activities[id]);
   if(done&&!state.completed.includes(id))state.completed.push(id);
   if(changed||done)save();
   return {ok:changed,message:result.message,done};
  },
  complete(id){if(!unlocked(id))return false;if(!state.completed.includes(id))state.completed.push(id);save();return true;},
  get finished(){return state.completed.length===afterlifeChapters.length;},
 };
}

for(const chapter of afterlifeChapters)chapter.action=afterlifeActivities[chapter.id].title;
