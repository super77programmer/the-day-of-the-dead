import * as T from 'three';
import {createCharacter,CharacterBatch,type Character,type CharacterMetrics} from './character-factory.ts';

/** Rooms that receive remastered characters. Keys match HOME_INTERIOR_SITES ids. */
export type CharacterRoom='family-house'|'kitchen'|'ofrenda-room'|'bedroom'|'courtyard';

/** Character placement within a room. */
export interface CharacterPlacement{room:CharacterRoom;id:string;role:'adult'|'child';position:[number,number,number];yaw:number;options:{feminine?:boolean;variant?:number;paint?:boolean};}

/** Global registry: room -> characters. Characters are instantiated lazily on room entry. */
const roomChars=new Map<CharacterRoom,CharacterPlacement[]>();
const batchByRoom=new Map<CharacterRoom,CharacterBatch>();
const animatorsByRoom=new Map<CharacterRoom,{idx:number;time:number;active:boolean}[]>();

/** Register a character to appear in a room. Call at module load for each room's character roster. */
export function registerCharacter(placement:CharacterPlacement){
  let list=roomChars.get(placement.room);if(!list){list=[];roomChars.set(placement.room,list);}list.push(placement);
}

/** Build (or reuse) the instanced character batch for a room. Returns the batch and its root group. */
export function buildRoomBatch(room:CharacterRoom):CharacterBatch{
  let batch=batchByRoom.get(room);if(batch)return batch;
  batch=new CharacterBatch();batch.initFromTemplates();
  const placements=roomChars.get(room)??[];
  const parent=batch.root;
  for(const placement of placements){
    const char=createCharacter(placement.id,placement.role,{feminine:placement.options.feminine,variant:placement.options.variant,paint:placement.options.paint});
    const idx=batch.add(char,parent);
    const m=new T.Matrix4();m.makeRotationY(placement.yaw);
    if(char.metrics.role==='child'){m.scale(new T.Vector3(0.62,0.62,0.62));}
    m.setPosition(new T.Vector3(...placement.position));
    batch.pose(idx,m);
  }
  batchByRoom.set(room,batch);
  animatorsByRoom.set(room,placements.map(()=>({idx:0,time:0,active:true})));
  return batch;
}

/** Get the batch for a room (builds on first call if palette provided). */
export function getRoomBatch(room:CharacterRoom):CharacterBatch|undefined{return batchByRoom.get(room);}

/** Root group for a room's characters (add to scene when room is entered). */
export function getRoomRoot(room:CharacterRoom):T.Group|undefined{return batchByRoom.get(room)?.root;}

/** All registered placements across rooms. */
export function allPlacements():CharacterPlacement[]{return [...roomChars.values()].flat();}

/** Aggregate metrics for every registered room batch. */
export function allMetrics():CharacterMetrics[]{const out:CharacterMetrics[]=[];batchByRoom.forEach(b=>{out.push(...b.chars.map(c=>c.metrics));});return out;}

/** Total draw calls added by all character batches (4 per room with characters). */
export function totalDrawCalls():number{return batchByRoom.size*4;}

/** Total mesh count added (4 InstancedMesh per room batch). */
export function totalMeshCount():number{return batchByRoom.size*4;}
