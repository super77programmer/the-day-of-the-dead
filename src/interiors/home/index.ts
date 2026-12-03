import * as T from 'three';

export const HOME_INTERIOR_SITES = {
  'family-house': {x:-10.5,y:1.4,z:-12.2,radius:6.5},
  kitchen: {x:-20.4,y:1.3,z:-12.2,radius:5.8},
  'ofrenda-room': {x:24.65,y:1.3,z:-13.9,radius:5.5},
  bedroom: {x:-10.5,y:4.6,z:-14.5,radius:4.8},
  courtyard: {x:-10.5,y:1.1,z:-6.36,radius:4.8},
} as const;
export type HomeInteriorKey=keyof typeof HOME_INTERIOR_SITES;

type DetailHandle={group:T.Group;update(time:number,active:boolean):void};

/** Load home detail only on approach; one cached scene per visited room. */
export function createHomeInteriorLoader(parent:T.Object3D,loadDetails:()=>Promise<typeof import('./details')>=()=>import('./details')){
  const loaded=new Map<HomeInteriorKey,DetailHandle>(),pending=new Map<HomeInteriorKey,Promise<DetailHandle>>();
  function enter(key:HomeInteriorKey){
    if(loaded.has(key))return Promise.resolve(loaded.get(key)!);
    const inFlight=pending.get(key);if(inFlight)return inFlight;
    const task=loadDetails().then(({buildHomeInteriorDetail})=>{
      const handle=buildHomeInteriorDetail(key,parent);loaded.set(key,handle);pending.delete(key);return handle;
    },error=>{pending.delete(key);throw error;});
    pending.set(key,task);return task;
  }
  function update(camera:T.Vector3,time:number,motion:boolean){
    let active:HomeInteriorKey|undefined,nearest=Infinity;
    for(const [key,site] of Object.entries(HOME_INTERIOR_SITES) as [HomeInteriorKey,(typeof HOME_INTERIOR_SITES)[HomeInteriorKey]][]){
      const distance=Math.hypot(camera.x-site.x,camera.y-site.y,camera.z-site.z);
      if(distance<site.radius&&distance<nearest){active=key;nearest=distance;}
    }
    if(active)void enter(active).catch(()=>undefined);
    for(const [key,handle] of loaded){
      handle.group.visible=key===active;
      handle.update(time,motion&&key===active);
    }
  }
  return {update,enter,has:(key:HomeInteriorKey)=>loaded.has(key),getGroup:(key:HomeInteriorKey)=>loaded.get(key)?.group,
    whenPending:(key:HomeInteriorKey)=>pending.get(key)??Promise.resolve(loaded.get(key))};
}
