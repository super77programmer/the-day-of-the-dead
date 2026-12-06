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

test('the 390×844 Preparation sign fits at the hold and does not clip on the departure swing',async()=>{
 const {preparationDepartureOpacity}=await import('../src/world/lettering-frame.mjs');
 const {letteringCopy}=await import('../src/world/lettering-copy.mjs');
 const stop=stops.find(s=>s.id==='preparation'),next=stops.find(s=>s.id==='avenue');
 assert.equal(stops.indexOf(stop)+1,18);
 assert.equal(letteringCopy('preparation').english,'Room for memories.');
 for(const [width,height] of [[390,844],[331,717]]){
  const scene=new T.Scene(),lettering=createLettering(scene),group=sign(scene,'preparation');
  const camera=new T.PerspectiveCamera(58,width/height,.08,950);
  const portraitPose=p=>{
   const {position,target,fov}=journeyPose(p);
   const f=Math.max(...stops.filter(s=>['workshop','kitchen','preparation'].includes(s.id)).map(s=>
    T.MathUtils.smoothstep(p,s.progress-.0025,s.progress-.0006)*(1-T.MathUtils.smoothstep(p,s.progress+.0006,s.progress+.0025))));
   camera.position.fromArray(position);camera.position.x+=.6*f;
   camera.lookAt(new T.Vector3().fromArray(target));camera.fov=T.MathUtils.lerp(fov+7,78,f);
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
  portraitPose(stop.progress);
  lettering.update(0,'preparation',false,camera.aspect,camera.position,camera,1);
  const front=group.children[0],plate=group.getObjectByName('Lettering contrast plate · preparation');
  assert.ok(group.visible&&front.visible&&plate.material.opacity>.99);
  const caption=projection(new T.Box3().setFromObject(group),camera);
  assert.ok(caption.left>-.88&&caption.right<.88);
  const glyph=projection(new T.Box3().setFromObject(front),camera);
  assert.ok((glyph.right-glyph.left)*width/2<width-24,'the complete line fits, not just the plaque');
  let legacyClipped=false;
  for(let i=0;i<121;i++){
   const progress=stop.start+(next.start-stop.start)*i/121;
   portraitPose(progress);
   lettering.update(2,'preparation',false,camera.aspect,camera.position);
   const unsafe=projection(new T.Box3().setFromObject(group),camera);
   legacyClipped||=unsafe.left< -1||unsafe.right>1;
   lettering.update(2,'preparation',false,camera.aspect,camera.position,camera,preparationDepartureOpacity(progress,stop.progress));
   if(group.visible){
    const r=projection(new T.Box3().setFromObject(group),camera);
    assert.ok(r.left>-.94&&r.right<.94&&r.top<.94&&r.bottom>-.94,'no partially visible text at '+progress);
   }
   if(progress>=stop.progress+.00065)assert.equal(group.visible,false,'do not bring the title back during the turn');
  }
  assert.ok(legacyClipped,'the tested route actually exercised the old clipping');
 }
});
test('School initially builds near signs only and prepares direct-entry captions before painting',()=>{
 const scene=new T.Scene(),lettering=createLettering(scene,{prepareNearby:true});
 assert.ok(sign(scene,'street'));
 assert.equal(sign(scene,'cemetery'),undefined);
 const camera=new T.Vector3(0,1.75,-12);
 assert.equal(lettering.prewarmNext(camera,'cemetery'),true);
 assert.equal(sign(scene,'cemetery').visible,false,'prepared signs stay offstage');
 assert.equal(sign(scene,'preparation'),undefined);
 lettering.update(0,'preparation',false,1,new T.Vector3(-20,4.5,-14));
 assert.ok(sign(scene,'preparation'),'direct entry never has to wait for an idle build');
});

test('the welcome lettering stays in frame when Mokhles is speaking on a phone',()=>{
 for(const [width,height] of [[360,800],[390,844],[430,932]])for(const [focus,zoom] of [[1.56,.92],[1.07,.70]]){
  const scene=new T.Scene(),lettering=createLettering(scene);
  const camera=cameraFor('street',width,height),original=camera.quaternion.clone();
  camera.lookAt(-.73,focus,-13.65);
  camera.quaternion.rotateTowards(original,Math.max(0,camera.quaternion.angleTo(original)-.27));
  camera.fov=Math.max(26,camera.fov*zoom);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  lettering.update(0,'street',false,camera.aspect,camera.position,camera);
  const bound=projection(new T.Box3().setFromObject(sign(scene,'street')),camera);
  assert.ok(bound.left>-.93&&bound.right<.93,JSON.stringify({width,zoom,bound}));
 }
});
