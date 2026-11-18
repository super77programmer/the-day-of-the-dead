/**
 * Hands-on activities for the World of the Dead Grand Opera journey.
 * Once the visitor enters the Grand Opera Auditorium, no further chores are required.
 */
export const BEATS=1,DEDICATION_LENGTH=24;
const cleanName=value=>String(value??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,DEDICATION_LENGTH);

export const afterlifeActivities={
 terrace:{
  title:'Give the lantern to your remembered companion',
  initial:()=>({given:false,name:''}),
  normalise:raw=>({given:raw?.given===true,name:cleanName(raw?.name)}),
  done:s=>s.given,
  view:s=>({prompt:(s.name?s.name+' is the person your lantern was written for. ':'Your remembered companion has found the light. ')+'Confirm the dedication, then give them the lantern. You will walk together into the Grand Opera.',text:{label:'This lantern is for (optional)',value:s.name,submit:s.given?'Update dedication':'Give the lantern',key:'give'},groups:[],status:s.given?(s.name||'Your companion')+' holds the lantern. Your seats in the Grand Opera Auditorium are waiting.':''}),
  reduce(s,input){if(!input.startsWith('give:'))return {state:s,message:''};const name=cleanName(input.slice(5));return {state:{given:true,name},message:(name||'Your remembered companion')+' receives the lantern. Follow them down the promenade and into the Teatro de los Recuerdos.'};},
 },
 concert:{
  title:'Enjoy the performance in the Grand Opera Auditorium',
  initial:()=>({beats:0}),
  normalise:raw=>({beats:Number.isInteger(raw?.beats)?Math.max(0,Math.min(BEATS,raw.beats)):0}),
  done:s=>s.beats>=BEATS,
  view:s=>({prompt:'Settle into your velvet seats inside the Teatro de los Recuerdos beside your companion. Enjoy the pianist, mariachis, singer, dancers, and the World of the Dead tour whenever you wish.',groups:[{label:'',options:[{value:'beat',label:s.beats>=BEATS?'Auditorium lanterns lit':'Applaud the performance',pressed:false,done:s.beats>=BEATS}]}],status:s.beats>=BEATS?'Warm candlelight shimmers across the Grand Opera Auditorium.':'Optional applause · you are already free to stay, tour the Grand Opera, or return.'}),
  reduce(s,input){if(input!=='beat'||s.beats>=BEATS)return {state:s,message:''};return {state:{beats:BEATS},message:'Eight lanterns glow above the Grand Opera stage.'};},
 },
};

export function normaliseActivities(raw){
 const out={};
 for(const [id,activity] of Object.entries(afterlifeActivities))out[id]=activity.normalise(raw?.[id]);
 return out;
}
export function activityDone(id,state){return afterlifeActivities[id]?.done(state)??false;}
