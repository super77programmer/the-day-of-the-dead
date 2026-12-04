import * as T from 'three';
import {stops,journeyPose} from './journey.mjs';
import {createNeighborhood,type WorldCull} from './neighborhood';
import {createRealmThreshold} from './realm-threshold';
import {LIVING_DUSK,AFTERLIFE_LIGHT,applyAfterlifeMood} from './lighting';
import {createWorldOfTheDead} from './world-of-the-dead';
import type {Palette} from './materials';

/** The production Academic Tour is one continuous living-world scene; stops are camera/location
 * selections inside it, not separately substituted room scenes. Keep QA on this same factory. */
export const PRODUCTION_FACTORY_ID='living-neighborhood';
export const PRODUCTION_ROOT_ID='Living World realm';
export const PRODUCTION_LANDMARKS={
  'opera-exterior':{locationId:'afterlife/grand-opera/exterior',factoryId:'world-of-the-dead',factorySource:'src/world/world-of-the-dead.ts',rootId:'World of the Dead',camera:{position:[60,88.5,-84] as [number,number,number],target:[60,84,-118.5] as [number,number,number],fov:55}},
  'opera-interior':{locationId:'afterlife/grand-opera/foyer',factoryId:'world-of-the-dead',factorySource:'src/world/world-of-the-dead.ts',rootId:'World of the Dead',camera:{position:[58,83.75,-119.4] as [number,number,number],target:[58,86.2,-162] as [number,number,number],fov:58}},
} as const;

export function resolveProductionStop(raw:string|number){
  const value=String(raw);
  const index=/^\d+$/.test(value)?Number(value):-1;
  const stop=index>=0?stops[index]:stops.find(candidate=>candidate.id===value);
  if(!stop)throw new RangeError(`Unknown Academic Tour stop: ${value}`);
  const pose=journeyPose(stop.progress);
  return {
    stopId:stop.id,
    locationId:`living/${stop.id}`,
    factoryId:PRODUCTION_FACTORY_ID,
    factorySource:'src/world/neighborhood.ts',
    rootId:PRODUCTION_ROOT_ID,
    stop,
    camera:{position:[...pose.position] as [number,number,number],target:[...pose.target] as [number,number,number],fov:pose.fov},
  };
}

export function createProductionLighting(scene:T.Scene,options:{shadows?:boolean;shadowSize?:number}={}){
  const hemi=new T.HemisphereLight(LIVING_DUSK.hemiSky,LIVING_DUSK.hemiGround,LIVING_DUSK.hemiIntensity);
  const sun=new T.DirectionalLight(LIVING_DUSK.sun,LIVING_DUSK.sunIntensity);
  sun.position.set(-18,26,-2);sun.target.position.set(0,0,-28);
  sun.castShadow=options.shadows!==false;
  sun.shadow.mapSize.set(options.shadowSize??1024,options.shadowSize??1024);
  sun.shadow.camera.left=-37;sun.shadow.camera.right=37;sun.shadow.camera.top=37;sun.shadow.camera.bottom=-37;sun.shadow.camera.far=90;
  sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;
  scene.add(hemi,sun,sun.target);
  return {hemi,sun};
}

export function createProductionAfterlifeLighting(scene:T.Scene,livingHemi?:T.HemisphereLight){
  const hemi=livingHemi?.clone()??new T.HemisphereLight(LIVING_DUSK.hemiSky,LIVING_DUSK.hemiGround,LIVING_DUSK.hemiIntensity);
  const sun=new T.DirectionalLight(AFTERLIFE_LIGHT.sun,AFTERLIFE_LIGHT.sunIntensity);
  sun.position.set(38,108,-90);sun.target.position.set(76,82,-119);sun.castShadow=false;
  const fog=new T.FogExp2(AFTERLIFE_LIGHT.fog,.0016);applyAfterlifeMood(hemi,sun,fog);
  scene.background=new T.Color(AFTERLIFE_LIGHT.background);scene.fog=fog;scene.add(hemi,sun,sun.target);
  return {hemi,sun};
}

export function createProductionLivingScene(scene:T.Object3D,options:{batch?:boolean}={}){
  const livingRoot=new T.Group();livingRoot.name=PRODUCTION_ROOT_ID;scene.add(livingRoot);
  const world=createNeighborhood(livingRoot,options);
  const threshold=createRealmThreshold(livingRoot);
  return {livingRoot,world,threshold,factoryId:PRODUCTION_FACTORY_ID,rootId:PRODUCTION_ROOT_ID};
}

/** The actual deferred-realm builder used by runtime and QA landmark captures. */
export function createProductionAfterlifeScene(scene:T.Scene,palette:Palette,density?:{crowd?:number;particles?:number;effects?:number}){
  return createWorldOfTheDead(scene,palette,{density});
}
