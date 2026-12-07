const KEY='dia-memory-v1';
const STORY_KEYS=['dia-afterlife-journey-v2','dia-afterlife-journey-v1'];
const clean=value=>String(value??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,120);
export function readMemory(storage){
 try{
  const data=JSON.parse(storage?.getItem(KEY)??'null');
  if(data&&typeof data.dedication==='string'&&data.dedication.length<=120&&typeof data.createdAt==='string')return {dedication:clean(data.dedication),createdAt:data.createdAt};
 }catch{}
 // Older visits also stored the name inside the Afterlife story. It is offered
 // for explicit restoration, never automatically displayed by the session.
 for(const key of STORY_KEYS)try{
  const data=JSON.parse(storage?.getItem(key)??'null'),name=data?.version===1?data.activities?.terrace?.name:undefined;
  if(typeof name==='string'&&clean(name))return {dedication:clean(name),createdAt:''};
 }catch{}
 return null;
}
export function saveMemory(storage,dedication,{persist=false}={}){
 const memory={dedication:clean(dedication)||'Someone I remember',createdAt:new Date().toISOString()};
 if(!persist)return {memory,saved:false,private:true,saveFailed:false,cleared:clearMemory(storage)};
 try{storage.setItem(KEY,JSON.stringify(memory));return {memory,saved:true,private:false,saveFailed:false};}
 catch{return {memory,saved:false,private:true,saveFailed:true};}
}
/** Remove personal names from every supported storage location, keeping progress. */
export function clearMemory(storage){
 let cleared=true;
 try{storage?.removeItem(KEY);}catch{cleared=false;}
 for(const key of STORY_KEYS)try{
  const raw=storage?.getItem(key);if(!raw)continue;
  let data;try{data=JSON.parse(raw);}catch{storage.removeItem(key);continue;}
  if(data?.activities?.terrace&&typeof data.activities.terrace==='object'){
   data.activities.terrace.name='';storage.setItem(key,JSON.stringify(data));
  }
 }catch{cleared=false;}
 return cleared;
}
/** A new page session starts blank even when this browser contains an older name. */
export function createMemorySession(storage){
 let saved=readMemory(storage),current=null,remember=false;
 return {
  get current(){return current;},get hasSaved(){return !!saved;},get remembers(){return remember;},
  restore(){if(!saved)return null;current={...saved};remember=false;return current;},
  save(dedication,persist=false){const result=saveMemory(storage,dedication,{persist});current=result.memory;remember=result.saved;saved=result.saved?{...current}:null;return result;},
  clear(){const cleared=clearMemory(storage);saved=current=null;remember=false;return cleared;},
 };
}
