import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {bundleWorldFixture} from './helpers/bundle-world-fixture.mjs';

const fixture=await bundleWorldFixture(`
 export {createLettering} from './src/world/lettering.ts';
 export {stops,journeyPose} from './src/world/journey.mjs';
`);
const {createLettering,stops,journeyPose}=fixture;
const cameraFor=(id,width,height,yaw=0)=>{
 const stop=stops.find(stop=>stop.id===id);
 const {position,target,fov}=journeyPose(stop.progress);
 const aspect=width/height,portrait=aspect<.8,home=id==='preparation'&&portrait;
 const camera=new T.PerspectiveCamera(home?78:fov+(portrait?7:0),aspect,.045,950);
 camera.position.fromArray(position);
 if(home)camera.position.x+=.6;
 camera.lookAt(new T.Vector3().fromArray(target));
 camera.rotateY(yaw);
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 return camera;
};
const projection=(box,camera)=>{
 const points=[];
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  points.push(new T.Vector3(x,y,z).project(camera));
 }
 return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.max(...points.map(p=>p.y)),bottom:Math.min(...points.map(p=>p.y))};
};
const box=(x0,y0,z0,x1,y1,z1)=>new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
const signs=['preparation','plazuela'];
const sign=(scene,id)=>scene.getObjectByName('SpatialLettering-'+id);

test('Preparation and Plazuela retain left and right safe margins in EN, ES and the handover',()=>{
 const scene=new T.Scene(),lettering=createLettering(scene);
 for(const id of signs){
  for(const [width,height] of [[320,760],[390,844],[390,730],[1366,768]]){
   for(const yaw of [-.035,0,.035]){
    const camera=cameraFor(id,width,height,yaw);
    lettering.update(0,'street',true,camera.aspect,camera.position);
    lettering.update(0,id,true,camera.aspect,camera.position);
    for(const time of [2,13,16]){
     lettering.update(time,id,true,camera.aspect,camera.position);scene.updateMatrixWorld(true);
     const r=projection(new T.Box3().setFromObject(sign(scene,id)),camera);
     assert.ok(r.left>-.88&&r.right<.88&&r.bottom>-.8&&r.top<.82,
      `${id} ${width}x${height} yaw=${yaw} time=${time} ${JSON.stringify(r)}`);
    }
   }
  }
 }
});

test('Preparation letters clear the floral band and stay below the ceiling',()=>{
 const scene=new T.Scene(),lettering=createLettering(scene);
 for(const [width,height] of [[390,844],[1366,768]]){
  const camera=cameraFor('preparation',width,height);
  lettering.update(0,'preparation',false,camera.aspect,camera.position);scene.updateMatrixWorld(true);
  const group=sign(scene,'preparation');
  const glyphs=projection(new T.Box3().setFromObject(group.children[0]),camera);
  // Front of the actual altar swag in living-homes.ts: x=20.24, flowers
  // centered at 2.61–2.78 m, bulging roughly .065 m above the centers.
  const flowers=projection(box(20.1,2.53,-15.76,20.36,2.84,-12.03),camera);
  assert.ok(glyphs.bottom>flowers.top,`${width}: lettering overlaps the garland in projection`);
  assert.ok(new T.Box3().setFromObject(group).max.y<3.08,'plate stays below the authored ceiling');
 }
});

test('Plazuela title stays above the arcade shop signs and contrast is local',()=>{
 const scene=new T.Scene(),lettering=createLettering(scene);
 const camera=cameraFor('plazuela',390,844);
 lettering.update(0,'plazuela',false,camera.aspect,camera.position);scene.updateMatrixWorld(true);
 const group=sign(scene,'plazuela');
 const plaque=group.getObjectByName('Lettering contrast plate · plazuela');
 const shopSigns=projection(box(-48.74,2.72,-38.55,-48.64,3.23,-20.6),camera);
 assert.ok(projection(new T.Box3().setFromObject(group),camera).bottom>shopSigns.top);
 const lum=c=>.2126*c.r+.7152*c.g+.0722*c.b;
 const ink=group.children[0].material[0];
 assert.ok((lum(ink.color)+.05)/(lum(plaque.material.color)+.05)>=4.5);
 assert.equal(ink.toneMapped,false);assert.equal(plaque.material.toneMapped,false);
 assert.ok(plaque.position.z<-.13);
 assert.equal(scene.children.filter(o=>o.children.some(c=>c.name.startsWith('Lettering contrast plate'))).length,2);
 lettering.update(2,'street',false,camera.aspect,camera.position);
 assert.equal(group.visible,false,'contrast is never a screen darkener outside its stop');
});
