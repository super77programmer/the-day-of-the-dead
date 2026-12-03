import * as T from 'three';
import type {Palette} from '../../world/materials';
import {MARKET_INTERIOR_SITES,marketInteriorAt,marketInteriorColliders,type MarketInteriorId} from './catalog';
import type {buildMarketInterior} from './build';

type BuilderModule={buildMarketInterior:typeof buildMarketInterior};
type BuiltInterior=ReturnType<BuilderModule['buildMarketInterior']>;
type LoadBuilder=()=>Promise<BuilderModule>;

/**
 * A tiny entry monitor for the market shops. The richer geometry is a Vite split
 * chunk and does not load until the visitor actually walks through a shop doorway.
 */
export function createMarketInteriorLoader(parent:T.Object3D,p:Palette,loadBuilder:LoadBuilder=()=>import('./build')){
  const root=new T.Group();root.name='Market interiors · lazy-on-enter';parent.add(root);
  const built=new Map<MarketInteriorId,BuiltInterior>(),pending=new Map<MarketInteriorId,Promise<void>>();
  let activeId:MarketInteriorId|null=null,lastTime=0;
  const ensureLoaded=(id:MarketInteriorId)=>{
    if(built.has(id))return Promise.resolve();
    const existing=pending.get(id);if(existing)return existing;
    const site=MARKET_INTERIOR_SITES.find(candidate=>candidate.id===id)!;
    const task=loadBuilder().then(module=>{
      const interior=module.buildMarketInterior(root,p,site);built.set(id,interior);interior.group.visible=activeId===id;
    }).catch(error=>{
      root.userData.lastLoadError=String(error);pending.delete(id);
    }).finally(()=>{pending.delete(id);});
    pending.set(id,task);return task;
  };
  const update=(position:T.Vector3,time:number,motion:boolean)=>{
    const site=marketInteriorAt(position),next=site?.id??null;
    if(next!==activeId){
      activeId=next;
      built.forEach((interior,id)=>{interior.group.visible=id===activeId;});
    }
    lastTime=Number.isFinite(time)?time:lastTime;
    if(!site)return;
    const interior=built.get(site.id);
    if(interior){interior.group.visible=true;interior.update(lastTime,motion);return;}
    void ensureLoaded(site.id);
  };
  const whenIdle=async()=>{while(pending.size)await Promise.all([...pending.values()]);};
  return {
    update,
    ensureLoaded,
    whenIdle,
    colliders:marketInteriorColliders(),
    get activeId(){return activeId;},
    get loadedIds(){return [...built.keys()];},
    get loadedCount(){return built.size;},
    get root(){return root;},
  };
}
