import test from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import ts from 'typescript';
import * as T from 'three';
import {groundRooms} from '../src/world/walkable-area.mjs';
import {scratchModuleURL} from './helpers/source-loader.mjs';

const motionURL=new URL('../src/world/street-neighbor-motion.mjs',import.meta.url);
const motion=await access(motionURL).then(()=>import(motionURL.href),()=>null);
const root=fileURLToPath(new URL('../',import.meta.url));
async function sourceURL(file){
  let code=ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  for(const specifier of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]))){
    const target=specifier.startsWith('.')?pathToFileURL(path.resolve(path.dirname(file),specifier)).href:import.meta.resolve(specifier);
    code=code.replaceAll(`'${specifier}'`,`'${target}'`).replaceAll(`"${specifier}"`,`"${target}"`);
  }
  return scratchModuleURL(code);
}
const builderPath=path.join(root,'src/world/street-neighbors.ts');
const builder=await access(builderPath).then(async()=>import(await sourceURL(builderPath)),()=>null);
const palette=Object.fromEntries(['cream','ochre','rose','teal','blue','terra','dark','wood','iron','green','white'].map((name,i)=>[name,new T.MeshStandardMaterial({color:new T.Color().setHSL(i/11,.35,.4)})]));

test('ambient street residents have finite deterministic paths wholly outside supported visitor ground',()=>{
  assert.equal(typeof motion?.sampleStreetWalker,'function','street residents need a pure sidewalk path sampler');
  const {streetWalkers,sampleStreetWalker,streetBodyClearance}=motion;
  assert.ok(streetWalkers.length>=8&&streetWalkers.length<=12);
  assert.equal(new Set(streetWalkers.map(w=>w.corridor)).size,4,'all four surrounding streets have residents');
  for(const walker of streetWalkers){
    assert.ok(walker.height>=1.6&&walker.height<=1.8);
    for(let time=-100;time<=700;time+=.25){
      const pose=sampleStreetWalker(walker,time);
      assert.deepEqual(pose,sampleStreetWalker(walker,time));
      assert.ok(Object.values(pose).every(Number.isFinite),`${walker.id} at ${time}`);
      const radius=streetBodyClearance;
      assert.ok(pose.x-radius>=walker.sidewalk[0]&&pose.x+radius<=walker.sidewalk[1],`${walker.id} leaves its actual footpath in x`);
      assert.ok(pose.z-radius>=walker.sidewalk[2]&&pose.z+radius<=walker.sidewalk[3],`${walker.id} leaves its actual footpath in z`);
      assert.ok(!groundRooms.some(([minX,maxX,minZ,maxZ])=>pose.x+radius>minX&&pose.x-radius<maxX&&pose.z+radius>minZ&&pose.z-radius<maxZ),`${walker.id} intrudes into visitor ground`);
    }
  }
});

test('street residents stop and turn continuously at their sidewalk endpoints',()=>{
  assert.equal(typeof motion?.sampleStreetWalker,'function');
  for(const walker of motion.streetWalkers){
    const time=((Math.PI/2-walker.phase)/(Math.PI*2/walker.period)+walker.period)%walker.period;
    const before=motion.sampleStreetWalker(walker,time-.0001),turn=motion.sampleStreetWalker(walker,time),after=motion.sampleStreetWalker(walker,time+.0001);
    assert.ok(turn.speed<1e-10,`${walker.id} turns through zero velocity`);
    assert.ok(Math.hypot(after.x-before.x,after.z-before.z)<1e-6,`${walker.id} never teleports to its starting point`);
    assert.ok(Math.abs(after.yaw-before.yaw)<.001,`${walker.id} has no 180-degree orientation snap`);
    const a=motion.sampleStreetWalker(walker,-.0001),b=motion.sampleStreetWalker(walker,.0001);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001&&Math.abs(a.yaw-b.yaw)<.001,'the time wrap is also continuous');
  }
});

test('walking knees remain flexed with fixed limb lengths and a grounded stance foot',()=>{
  assert.equal(typeof motion?.streetLegPose,'function','walking needs a two-link leg solution');
  for(let phase=0;phase<Math.PI*2;phase+=.025)for(const strength of [0,.3,.7,1]){
    const legs=[motion.streetLegPose(phase,strength,0),motion.streetLegPose(phase+Math.PI,strength,0)];
    assert.ok(legs.some(leg=>leg.lift===0),'every stride has a planted sole');
    for(const leg of legs){
      assert.ok(Object.values(leg).every(Number.isFinite));
      assert.ok(Math.abs(Math.hypot(leg.kneeY-leg.hipY,leg.kneeZ)-.42)<1e-9,'thigh length stays anatomical');
      assert.ok(Math.abs(Math.hypot(leg.ankleY-leg.kneeY,leg.footZ-leg.kneeZ)-.40)<1e-9,'shin length stays anatomical');
      const upper=[-leg.kneeZ,leg.hipY-leg.kneeY],lower=[leg.footZ-leg.kneeZ,leg.ankleY-leg.kneeY];
      const joint=Math.acos(T.MathUtils.clamp((upper[0]*lower[0]+upper[1]*lower[1])/(.42*.40),-1,1));
      assert.ok(joint<Math.PI-.03&&joint>1.75,'the knee flexes without locking or folding through itself');
    }
  }
});

test('ten ordinary street residents use six colored instance batches and freeze exactly when motion is off',context=>{
  assert.equal(typeof builder?.buildStreetNeighbors,'function','the town needs a shared-instancing street crowd');
  const parent=new T.Group(),crowd=builder.buildStreetNeighbors(parent,palette),camera=new T.Vector3(-40,2,-30);
  const meshes=[];parent.traverse(object=>{if(object instanceof T.Mesh)meshes.push(object);assert.ok(!(object instanceof T.Light),'the crowd adds no scene lights');});
  assert.equal(meshes.length,6,'all body parts and faces share six draw calls');
  for(const object of meshes){assert.ok(object instanceof T.InstancedMesh);assert.ok(object.instanceColor,'every body batch supports per-resident colors');assert.equal(object.castShadow,false);assert.equal(object.frustumCulled,true);assert.ok(object.boundingSphere?.radius>0,'moving batches provide complete route bounds');object.geometry.computeBoundingBox();}
  const skin=meshes.find(mesh=>mesh.name==='Street residents skin'),headMatrix=new T.Matrix4();
  skin.geometry.computeBoundingBox();
  for(let i=0;i<motion.streetWalkers.length;i++){
    skin.getMatrixAt(i*7+1,headMatrix);
    const head=skin.geometry.boundingBox.clone().applyMatrix4(headMatrix);
    assert.ok((head.max.y-head.min.y)/motion.streetWalkers[i].height<=.17,'adult heads retain human proportions rather than oversized doll proportions');
  }
  const snapshot=()=>meshes.map(mesh=>Array.from(mesh.instanceMatrix.array));
  crowd.update(1,true,camera);const moving=snapshot();
  crowd.update(15,false,camera);crowd.update(48,false,camera);
  assert.deepEqual(snapshot(),moving,'a disabled animation never changes an instance matrix');
  crowd.update(48.05,true,camera);
  assert.notDeepEqual(snapshot(),moving,'resuming continues the walk');
  const shoes=meshes.find(mesh=>mesh.name==='Street residents shoes'),matrix=new T.Matrix4();
  shoes.geometry.computeBoundingBox();
  for(let time=48.1;time<54;time+=.1){
    crowd.update(time,true,camera);
    for(let i=0;i<shoes.count;i+=2){
      const soles=[i,i+1].map(index=>{shoes.getMatrixAt(index,matrix);return shoes.geometry.boundingBox.clone().applyMatrix4(matrix).min.y;});
      assert.ok(soles.every(y=>y>=.035-1e-6),'a swinging shoe never drops through its actual sidewalk');
      assert.ok(soles.some(y=>Math.abs(y-.035)<1e-6),'one sole rests on the actual sidewalk throughout the gait');
    }
    for(const mesh of meshes){
      assert.ok(Array.from(mesh.instanceMatrix.array).every(Number.isFinite));
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
        for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])assert.ok(mesh.boundingSphere.containsPoint(new T.Vector3(x,y,z)),`${mesh.name} instance ${i} escapes its conservative frustum bounds`);
      }
    }
  }
  crowd.update(54,false,new T.Vector3(70.2,2,-15));assert.equal(parent.children[0].visible,true,'east residents stay visible even when the western cluster is distant');
  crowd.update(54,false,new T.Vector3(500,2,500));assert.equal(parent.children[0].visible,true,'distance never removes residents; native batch bounds handle drawing');
  const triangles=meshes.reduce((sum,mesh)=>sum+(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3*mesh.count,0);
  context.diagnostic(`${motion.streetWalkers.length} residents, ${meshes.length} instanced draw calls, ${meshes.reduce((sum,mesh)=>sum+mesh.count,0)} body/face instances, ${triangles} triangles.`);
});
test('the collision envelope contains actual animated body vertices during a full greeting and startup recovery renders immediately',()=>{const crowd=builder.buildStreetNeighbors(new T.Group(),palette,[motion.streetWalkers[0]]),a=crowd.agents[0],block={minX:a.x-.1,maxX:a.x+.1,minZ:a.z-.1,maxZ:a.z+.1,minY:0,maxY:3};crowd.setObstacles([block]);const skin=crowd.root.children.find(m=>m.name==='Street residents skin'),m=new T.Matrix4(),point=new T.Vector3();skin.getMatrixAt(1,m);assert.ok(Math.abs(m.elements[12]-a.x)<1e-4&&Math.abs(m.elements[14]-a.z)<1e-4,'safe startup placement must reach the rendered model before motion begins');for(let tick=1;tick<150;tick++){crowd.update(tick*.04,true,new T.Vector3(a.x+2,1.75,a.z));if(tick%3)continue;for(const mesh of crowd.root.children){const vertices=mesh.geometry.getAttribute('position');for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,m);for(let j=0;j<vertices.count;j++){point.fromBufferAttribute(vertices,j).applyMatrix4(m);assert.ok(Math.hypot(point.x-a.x,point.z-a.z)<=a.radius+.025,`the collision envelope must include waving hands and feet (${mesh.name})`);}}}}});
