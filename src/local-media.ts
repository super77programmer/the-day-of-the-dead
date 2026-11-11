import {concertSongs} from './music-scores.mjs';
import bundled from './local-soundtrack.json';
export type LocalTrack={id:string;name:string;blob?:Blob;url?:string;energy?:{step:number;levels:number[]}};
const limit=256*1024*1024;
export function validateMedia(file:File){
 if(!file.size)throw Error('Choose a recording that is not empty.');
 if(file.size>limit)throw Error('Choose a recording smaller than 256 MB.');
 if(!/\.(mp4|m4v|webm|mp3|m4a|ogg|oga|wav)$/i.test(file.name))throw Error('Choose an MP4, WebM, MP3, M4A, Ogg or WAV recording.');
 if(file.type&&!/^(audio|video)\//.test(file.type))throw Error('Choose a video or audio recording.');
}
export function createLocalMediaLibrary(factory:IDBFactory|undefined=globalThis.indexedDB,sources:typeof bundled=bundled){
 const memory=new Map<string,LocalTrack>(),listeners=new Set<(index:number)=>void>(),persistedIds=new Set<string>();let database:Promise<IDBDatabase>|undefined;
 const id=(index:number)=>concertSongs[index===1?1:0].id;
 function open(){if(!factory)return Promise.reject(Error('Browser storage is unavailable.'));return database??=new Promise<IDBDatabase>((resolve,reject)=>{const req=factory.open('dia-local-soundtrack-v1',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('tracks'))req.result.createObjectStore('tracks',{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other game tabs to save these recordings.'));});}
 async function read(index:number):Promise<LocalTrack|null>{const key=id(index);if(memory.has(key))return memory.get(key)!;try{const db=await open();const record=await new Promise<LocalTrack|undefined>((resolve,reject)=>{const req=db.transaction('tracks').objectStore('tracks').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});if(record?.blob instanceof Blob&&record.id===key&&typeof record.name==='string'){validateMedia({name:record.name,size:record.blob.size,type:record.blob.type} as File);memory.set(key,record);persistedIds.add(key);return record;}}catch{}const track=sources.tracks.find(t=>t.id===key),source=track?.src as string|null|undefined;if(source){if(!/^\/media\/[A-Za-z0-9_./-]+$/.test(source)||source.includes('..'))throw Error('Bundled recordings must use a local /media/ path.');return{id:key,name:concertSongs[index===1?1:0].title,url:source,energy:track?.energy};}return null;}
 async function save(index:number,file:File){validateMedia(file);const record={id:id(index),name:file.name,blob:file};memory.set(record.id,record);let persisted=false;try{const db=await open();await new Promise<void>((resolve,reject)=>{const tx=db.transaction('tracks','readwrite');tx.objectStore('tracks').put(record);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});persisted=true;persistedIds.add(record.id);}catch{}listeners.forEach(fn=>fn(index));return{persisted};}
 async function remove(index:number){const key=id(index),previous=memory.get(key);memory.delete(key);try{if(factory){const db=await open();await new Promise<void>((resolve,reject)=>{const tx=db.transaction('tracks','readwrite');tx.objectStore('tracks').delete(key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}persistedIds.delete(key);}catch{if(persistedIds.has(key)){if(previous)memory.set(key,previous);throw Error('This browser could not forget the saved file. Close other game tabs and try again.');}}finally{listeners.forEach(fn=>fn(index));}}
 return {read,save,remove,onChange(fn:(index:number)=>void){listeners.add(fn);return()=>listeners.delete(fn);},dispose(){listeners.clear();database?.then(db=>db.close()).catch(()=>{});}};
}
export type LocalMediaLibrary=ReturnType<typeof createLocalMediaLibrary>;
