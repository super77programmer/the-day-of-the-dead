import * as T from 'three';
import {trailTasks} from '../learning-trail.mjs';
import {levelLocations} from './level-locations.mjs';

export type LevelState={id:string;state:string};
/** Six small, unlit signs on the existing route. They add no collision geometry. */
export function createLevelMarkers(scene:T.Scene){
 const group=new T.Group();group.name='Learning level waypoints';group.visible=false;scene.add(group);
 const ringGeometry=new T.TorusGeometry(.3,.018,4,24),gold=new T.MeshBasicMaterial({color:'#ffc16e'}),kept=new T.MeshBasicMaterial({color:'#82a99b'});
 const textures:T.CanvasTexture[]=[],materials:T.SpriteMaterial[]=[];
 const markers=trailTasks.map((task,i)=>{
  const pose=levelLocations[i],station=new T.Vector3(...pose.position);
  const position=new T.Vector3(...pose.beacon);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const context=canvas.getContext('2d')!;
  context.fillStyle='#251827';context.beginPath();context.arc(64,64,54,0,Math.PI*2);context.fill();context.strokeStyle='#ffc16e';context.lineWidth=5;context.stroke();context.fillStyle='#fff1d7';context.font='600 64px sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillText(String(i+1),64,67);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;textures.push(texture);
  const material=new T.SpriteMaterial({map:texture,depthTest:true,depthWrite:false,alphaTest:.05,transparent:true});materials.push(material);
  const sign=new T.Sprite(material);sign.name=`Level ${i+1}: ${task.title}`;sign.position.copy(position);sign.scale.set(.28,.28,1);
  const ring=new T.Mesh(ringGeometry,gold);ring.rotation.x=Math.PI/2;ring.position.set(station.x,station.y-1.65,station.z);group.add(sign,ring);
  return {id:task.id,station,sign,ring};
 });
 let current:typeof markers[number]|undefined;
 return {
  set(active:boolean,states:LevelState[]){group.visible=active;current=undefined;for(const marker of markers){const state=states.find(s=>s.id===marker.id)?.state;marker.sign.visible=state==='active';marker.ring.visible=state==='active'||state==='complete';marker.ring.material=state==='complete'?kept:gold;if(state==='active')current=marker;}},
  update(camera:T.Camera){if(!current)return false;const visible=camera.position.distanceTo(current.station)>2.8;if(current.sign.visible===visible)return false;current.sign.visible=visible;return true;},
  cue(camera:T.Camera){return group.visible&&current?{id:current.id,distance:camera.position.distanceTo(current.station)}:null;},
  dispose(){group.removeFromParent();ringGeometry.dispose();gold.dispose();kept.dispose();materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}
 };
}
