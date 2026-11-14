import {stops} from './world/journey.mjs';
import {afterlifeExtraPlaces} from './world/afterlife-layout.mjs';
import {nightPlaces} from './world/night-locations.mjs';
export const visitKey='dia-visit-checkpoint-v1';
const retiredLivingStops=new Set(['pottery-studio','alebrije-workshop','luthier-home']);
const living=stops.filter(s=>s.id!=='threshold').map(s=>s.id);
const directPlaces=new Set(nightPlaces.map(place=>place.id));
const livingDiscoveries=new Set([...living,...directPlaces].map(id=>'living:'+id));
const afterlife=['terrace','overlook','concert','waterfalls',...afterlifeExtraPlaces.map(s=>s.id)];
export function normaliseVisit(raw){
 if(!raw||raw.version!==1)return null;
 const world=raw.world==='afterlife'?'afterlife':'living',ids=world==='afterlife'?afterlife:living;
 const requested=world==='living'&&retiredLivingStops.has(raw.checkpoint)?'artisan-courtyard':raw.checkpoint;
 const checkpoint=ids.includes(requested)?requested:world==='afterlife'?'terrace':'street';
 const directPlace=world==='living'&&directPlaces.has(raw.directPlace)?raw.directPlace:undefined;
 const settings={quality:['auto','balanced','low','high'].includes(raw.settings?.quality)?raw.settings.quality:'auto',motion:raw.settings?.motion!==false,challenges:raw.settings?.challenges===true};
 const discovered=Array.isArray(raw.discovered)?[...new Set(raw.discovered.map(id=>typeof id==='string'&&id.startsWith('living:')&&retiredLivingStops.has(id.slice(7))?'living:artisan-courtyard':id).filter(id=>typeof id==='string'&&(livingDiscoveries.has(id)||afterlife.some(x=>'afterlife:'+x===id))))]:[];
 // Coordinates, floor heights, animation/portal state and playback are never trusted or restored.
 return {version:1,world,checkpoint,...(directPlace?{directPlace}:{}),settings,discovered};
}
export function readVisit(storage){try{return normaliseVisit(JSON.parse(storage?.getItem(visitKey)||'null'));}catch{return null;}}
export function writeVisit(storage,raw){const value=normaliseVisit(raw);if(!value)return false;try{storage?.setItem(visitKey,JSON.stringify(value));return !!storage;}catch{return false;}}
/** Keep an explicit interior visit until the walker reaches a different named route stop. */
export function directPlaceForCheckpoint(id,nearbyCheckpoint){
 return directPlaces.has(id)&&(!nearbyCheckpoint||nearbyCheckpoint===id)?id:undefined;
}
export function checkpointForPosition(position,places,maxDistance=4){
 let best=null,distance=maxDistance;
 for(const place of places){const p=place.position,d=Math.hypot(position.x-p[0],position.y-p[1],position.z-p[2]);if(Math.abs(position.y-p[1])<.65&&d<distance){best=place.id;distance=d;}}
 return best;
}
