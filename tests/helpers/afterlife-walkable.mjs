import * as T from 'three';
import {fileURLToPath} from 'node:url';
import {sourceURL} from './source-loader.mjs';
import {operaFloorWorld,operaCourtWorld,operaWallSolids,operaCourtSolids,operaStage,operaWorldRect,operaSupportWorld} from '../../src/world/opera-layout.mjs';

if(!globalThis.document){
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*12})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(_v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
}
const {createPalette}=await import(await sourceURL(fileURLToPath(new URL('../../src/world/materials.ts',import.meta.url))));
const {createAfterlifeDistricts}=await import(await sourceURL(fileURLToPath(new URL('../../src/world/afterlife-districts.ts',import.meta.url))));
const _tmpGroup=new T.Group(),_palette=createPalette(),_districts=createAfterlifeDistricts(_tmpGroup,_palette,x=>x);
export const DISTRICT_FLOORS=_districts.floorRects;
export const DISTRICT_SOLIDS=_districts.solids.map(s=>[s.x0,s.x1,s.z0,s.z1]);

export const TERRACE_BOUNDS={x:58,z:-104,radius:9.8,floorY:83.75};
export const PLAZA_BOUNDS={x:58,z:-126,radius:11.2,floorY:83.75};
const PLAZA_RADIUS=PLAZA_BOUNDS.radius-0.55;
export const AFTERLIFE_STATIC_SOLIDS=[
 [60.97,64.23,-107.6,-105.6],
 ...[...operaWallSolids,operaStage,...operaCourtSolids].map(operaWorldRect).map(([x0,x1,z0,z1])=>[x0-.3,x1+.3,z0-.3,z1+.3]),
 ...DISTRICT_SOLIDS.map(([x0,x1,z0,z1])=>[x0-.25,x1+.25,z0-.25,z1+.25]),
];

export function inAfterlifeStaticSolid(x,z){
 return AFTERLIFE_STATIC_SOLIDS.some(([x0,x1,z0,z1])=>x>x0&&x<x1&&z>z0&&z<z1);
}

/** True when runtime.ts would accept a ground-level step to (x,z) at eye height, ignoring moving actors. */
export function afterlifeWalkable(x,z){
 if(inAfterlifeStaticSolid(x,z))return false;
 const onPromenade=Math.abs(x-58)<=3.2&&z<=-110&&z>=-117.5;
 const terrace=Math.hypot(x-TERRACE_BOUNDS.x,z-TERRACE_BOUNDS.z)<=TERRACE_BOUNDS.radius;
 const plaza=Math.hypot(x-PLAZA_BOUNDS.x,z-PLAZA_BOUNDS.z)<=PLAZA_RADIUS;
 const onOpera=operaSupportWorld.some(([x0,x1,z0,z1])=>x>=x0+.3&&x<=x1-.3&&z>=z0+.3&&z<=z1-.3);
 const onDistrict=DISTRICT_FLOORS.some(f=>x>=f.x0+.25&&x<=f.x1-.25&&z>=f.z0+.25&&z<=f.z1-.25);
 return onOpera||onDistrict||terrace||onPromenade||plaza;
}

/** Which named region a point belongs to, for reporting why somewhere is or is not standable. */
export function afterlifeRegion(x,z){
 if(inAfterlifeStaticSolid(x,z))return 'solid prop';
 if(operaFloorWorld[0]<=x&&x<=operaFloorWorld[1]&&operaFloorWorld[2]<=z&&z<=operaFloorWorld[3])return 'opera house';
 if(operaCourtWorld[0]<=x&&x<=operaCourtWorld[1]&&operaCourtWorld[2]<=z&&z<=operaCourtWorld[3])return 'outdoor procession court';
 if(x>=34&&x<=49.1&&z>=-108&&z<=-93)return 'El Mirador';
 if(x>=19&&x<=34&&z>=-152&&z<=-134)return 'Mirador de las Cascadas';
 if(x>=106.5&&x<=121.0&&z>=-134.5&&z<=-110.5)return 'Patio de los Faroles';
 if(x>=68.0&&x<=107.0&&z>=-164.0&&z<=-96.0)return 'Calle de los Espíritus & shops';
 if(x>=18.0&&x<=98.0&&z>=-162.5&&z<=-141.5)return 'Opera staircase wing';
 if(Math.abs(x-58)<=3.2&&z<=-110&&z>=-117.5)return 'promenade';
 if(Math.hypot(x-TERRACE_BOUNDS.x,z-TERRACE_BOUNDS.z)<=TERRACE_BOUNDS.radius)return 'terrace';
 if(Math.hypot(x-PLAZA_BOUNDS.x,z-PLAZA_BOUNDS.z)<=PLAZA_RADIUS)return 'plaza';
 return 'outside';
}
