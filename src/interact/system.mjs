import {DISTRICTS,OBJECTS} from './catalog.mjs';

const distance=(a,b)=>Math.hypot((a.x??0)-(b.x??0),(a.y??0)-(b.y??0),(a.z??0)-(b.z??0));
/** Small deterministic interaction state; rendering and world placement remain the integrator's job. */
export function createInteractionSystem({radius=2.4,onEvent=()=>{}}={}){
  const inventory=new Map(),events=new Set(),used=new Set();let conversation=null,dialogueIndex=0;
  const emit=(type,data={})=>{const event={type,...data};onEvent(event);return event;};
  function talk(districtId,choiceIndex){
    const district=DISTRICTS[districtId];if(!district)return null;
    const npc=district.npc;
    if(choiceIndex===undefined){conversation={districtId,npcId:npc.id};dialogueIndex=0;if(districtId==='artisans')events.add('mask-viewed');return emit('dialogue',{npcId:npc.id,name:npc.name,role:npc.role,text:npc.line,choices:npc.choices.map(([label])=>label)});}
    const choice=npc.choices[choiceIndex];if(!choice||conversation?.npcId!==npc.id)return null;
    dialogueIndex=choiceIndex+1;
    const choiceEvent={barrio:{1:'bread-shared'},workshops:{0:'wings-story'}}[districtId]?.[choiceIndex];if(choiceEvent)events.add(choiceEvent);
    return emit('dialogue',{npcId:npc.id,name:npc.name,text:choice[1],choices:[],finished:true});
  }
  function interact(target){
    if(!target||distance(target.position??{},target.playerPosition??{})>radius)return null;
    if(target.kind==='npc')return talk(target.districtId,target.choiceIndex);
    const spec=OBJECTS[target.id];if(!spec)return null;
    if(spec.once&&used.has(target.id))return emit('already-used',{id:target.id,label:spec.label});
    for(const [item,count] of Object.entries(spec.cost??{}))if((inventory.get(item)??0)<count)return emit('unavailable',{id:target.id,reason:`Need ${item}`});
    if(spec.cost)for(const [item,count] of Object.entries(spec.cost))inventory.set(item,inventory.get(item)-count);
    if(spec.action==='pickup')inventory.set(spec.event,(inventory.get(spec.event)??0)+1);
    used.add(target.id);events.add(spec.event);
    return emit(spec.action,{id:target.id,label:spec.label,event:spec.event,inventory:Object.fromEntries(inventory)});
  }
  function nearest(entities,position){
    let best=null,bestDistance=radius;
    for(const entity of entities??[]){const d=distance(entity.position??entity,position);if(d<bestDistance){best=entity;bestDistance=d;}}
    return best?{entity:best,distance:bestDistance,prompt:best.kind==='npc'?`E · Talk to ${DISTRICTS[best.districtId]?.npc.name??best.name??'neighbor'}`:`E · ${OBJECTS[best.id]?.label??'Interact'}`}:null;
  }
  function goal(districtId){const spec=DISTRICTS[districtId]?.goal;if(!spec)return null;const missing=spec.needs.filter(id=>!events.has(id)&&(inventory.get(id)??0)<1);return {id:spec.id,label:spec.label,complete:missing.length===0,missing};}
  return {talk,interact,nearest,goal,inventory:()=>Object.fromEntries(inventory),hasEvent:id=>events.has(id),get conversation(){return conversation;},get dialogueIndex(){return dialogueIndex;}};
}

/** E-key adapter. Host supplies the closest target; key-repeat and held-key spam are ignored. */
export function createInteractionInput({system,getTarget,onResult=()=>{}}){
  let pressed=false;
  return {
    keydown(event){if(event.code!=='KeyE'||event.repeat||pressed)return false;pressed=true;const target=getTarget();if(!target)return false;onResult(system.interact(target));return true;},
    keyup(event){if(event.code==='KeyE')pressed=false;},
    reset(){pressed=false;},
  };
}

/** Lightweight arcade car controller; caller applies pose to the Free Roam vehicle. */
export function createDriveModel({maxSpeed=13,acceleration=7,brake=11,turnRate=1.55}={}){
  const state={x:0,z:0,yaw:0,speed:0};
  function step(input,dt){const t=Math.max(0,Math.min(Number(dt)||0,.05)),throttle=Math.max(-1,Math.min(1,Number(input.throttle)||0)),steer=Math.max(-1,Math.min(1,Number(input.steer)||0));
    const target=throttle>=0?throttle*maxSpeed:throttle*maxSpeed*.42;
    const rate=throttle===0?brake:acceleration;state.speed+=Math.max(-rate*t,Math.min(rate*t,target-state.speed));
    state.yaw+=steer*turnRate*(.22+Math.abs(state.speed)/maxSpeed*.78)*t*(state.speed<0?-1:1);
    state.x+=Math.sin(state.yaw)*state.speed*t;state.z+=Math.cos(state.yaw)*state.speed*t;
    return {...state};
  }
  function stop(){state.speed=0;return {...state};}
  return {step,stop,get state(){return {...state};}};
}
