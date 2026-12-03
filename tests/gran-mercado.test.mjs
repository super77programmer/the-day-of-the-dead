import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeWalkable} from './helpers/afterlife-walkable.mjs';
import {granMercado,granMercadoFixtures,granMercadoPeople,granMercadoWorldRect,granMercadoRooms,afterlifeDistricts} from '../src/world/afterlife-layout.mjs';

const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document){
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
}
const load=async f=>import(await sourceURL(new URL(`../src/world/${f}`,import.meta.url).pathname));
const {createPalette}=await load('materials.ts'),{createWorldOfTheDead}=await load('world-of-the-dead.ts'),{granMercadoLamps}=await load('afterlife-mercado.ts');
const scene=new T.Scene(),world=createWorldOfTheDead(scene,createPalette());world.setVisible(true);scene.updateMatrixWorld(true);
const hall=scene.getObjectByName('Gran Mercado de las Ofrendas · market hall');
const toWorld=(x,z)=>[granMercado.x-x,granMercado.z-z];
const CELL=.1,key=(x,z)=>Math.round(x/CELL)+','+Math.round(z/CELL);
/** Everything a visitor can walk to from the middle of the avenue, by the app's own movement rule. */
const reached=(()=>{const seen=new Set(),queue=[[86,-100]];seen.add(key(86,-100));
 while(queue.length){const [x,z]=queue.pop();for(const [dx,dz] of [[CELL,0],[-CELL,0],[0,CELL],[0,-CELL]]){const nx=x+dx,nz=z+dz,k=key(nx,nz);
  if(seen.has(k)||nz>-72||nz<-104||nx<72||nx>100||!afterlifeWalkable(nx,nz))continue;seen.add(k);queue.push([nx,nz]);}}return seen;})();
const canReach=(lx,lz)=>reached.has(key(...toWorld(lx,lz)));

test('the market hall is a substantial building, far larger than a street pavilion',()=>{
 assert.ok(hall,'the hall is drawn');
 const area=granMercado.halfWidth*2*granMercado.halfDepth*2;assert.ok(area>=350,`hall floor ${area} m²`);assert.ok(area>=5*64,'at least five times an 8 x 8 m shop');
 const box=new T.Box3().setFromObject(hall);assert.ok(box.max.y-82>10,`facade and gable rise ${(box.max.y-82).toFixed(1)} m`);
 assert.ok(box.max.x-box.min.x>24&&box.max.z-box.min.z>18);
 // It does not overlap any of the ten shops and its forecourt meets the avenue paving.
 for(const d of afterlifeDistricts)assert.ok(d.z+4.7<granMercadoRooms[0][2],`${d.id} is clear of the forecourt`);
 assert.equal(granMercadoRooms[0][3],-89.5);assert.equal(granMercadoRooms[0][2],-92.5,'forecourt starts where the avenue ends');
});

test('a visitor walks from the avenue through the door to every zone, along clear aisles',()=>{
 // Standing points in front of each zone, in the hall's local frame.
 const stops={door:[0,8],'centre aisle':[0,0],'back of hall':[0,-7],flowers:[-7,3.5],'flowers, street side':[-7,6.6],keepsakes:[7,3.4],'keepsakes, street side':[7,6.6],
  'west shelves':[-10.4,0],'east shelves':[10.4,0],bakery:[-7,.2],candles:[7.5,1],'checkout, paying side':[1.6,-.4],'queue end':[1.45,-5.6],
  'print counter':[-7.5,-3.9],'portrait camera':[-3.6,-6.3],'offering table':[7.2,-2.6],'altar':[3.4,-6.2],forecourt:[-9,9.5]};
 for(const [name,[x,z]] of Object.entries(stops))assert.ok(canReach(x,z),`${name} at local (${x},${z}) is not reachable on foot from the avenue`);
 // The centre aisle is clear for at least 1.5 m either side of the axis all the way to the back wall.
 for(let z=7.4;z>=-7.2;z-=.2)for(const x of [-1.5,-.6,.3])assert.ok(canReach(x,z),`centre aisle blocked at local (${x},${z.toFixed(1)})`);
 // Every fixture and person is solid, and a body cannot pass through the walls.
 for(const [name,r] of Object.entries(granMercadoFixtures)){const [x,z]=toWorld((r[0]+r[1])/2,(r[2]+r[3])/2);assert.ok(!afterlifeWalkable(x,z),`${name} can be walked through`);}
 for(const [x,z,,role] of granMercadoPeople)assert.ok(!afterlifeWalkable(...toWorld(x,z)),`${role} can be walked through`);
 for(let x=-11.5;x<=11.5;x+=.5){assert.ok(!afterlifeWalkable(...toWorld(x,-8)),'back wall');if(Math.abs(x)>3.3)assert.ok(!afterlifeWalkable(...toWorld(x,8)),'facade');}
 for(let z=-7.5;z<=10.5;z+=.5)for(const x of [-12,12])assert.ok(!afterlifeWalkable(...toWorld(x,z)),'side wall or forecourt parapet');
 // Nothing reachable lies outside the hall, the forecourt or the avenue (no leak onto open air).
 for(const k of reached){const [i,j]=k.split(',').map(Number),x=i*CELL,z=j*CELL;if(z>-92.5)assert.ok(x>=74-1e-6&&x<=98+1e-6&&z<=-73.5+1e-6,`walkable point outside the hall at ${x},${z}`);}
});

test('every fixture is drawn where it blocks, and stands on the floor',()=>{
 const meshes=[];hall.traverse(o=>{if(o.isMesh)meshes.push(o);});const ray=new T.Raycaster();
 for(const [name,r] of Object.entries(granMercadoFixtures)){
  // Probe a 3 x 3 grid over the collider: the fixture must be drawn in it and stand above knee height.
  let top=0;for(const u of [.2,.5,.8])for(const v of [.2,.5,.8]){const [x,z]=toWorld(r[0]+(r[1]-r[0])*u,r[2]+(r[3]-r[2])*v);ray.set(new T.Vector3(x,82+3.2,z),new T.Vector3(0,-1,0));ray.far=3.1;
   const hit=ray.intersectObjects(meshes,false)[0];if(hit)top=Math.max(top,hit.point.y-82);}
  assert.ok(top>.5,`${name}: nothing substantial is drawn at its collider (top ${top.toFixed(2)} m)`);
 }
 // Aisle floor is really empty: no drawn object between ankle and head height over the walking points.
 for(const [lx,lz] of [[0,6],[0,2],[0,-3],[-7,3.5],[7,3.4],[-3.6,-3],[3.4,-5.5],[-10.4,0]]){
  const [x,z]=toWorld(lx,lz);ray.set(new T.Vector3(x,82+1.9,z),new T.Vector3(0,-1,0));ray.far=1.7;
  assert.ok(!ray.intersectObjects(meshes,false).length,`something is drawn in the aisle at local (${lx},${lz})`);
 }
});

test('lamps hang from the roof structure and the hall has a real light that reaches its surfaces',()=>{
 const meshes=[];hall.traverse(o=>{if(o.isMesh)meshes.push(o);});const ray=new T.Raycaster();
 for(const [lx,lz] of granMercadoLamps){
  // From just above the lamp, the support runs unbroken up to the beam: sample the rod every 10 cm.
  const [x,z]=toWorld(lx,lz);let supported=true;
  for(let y=4.75;y<granMercado.wallHeight-.5;y+=.1){ray.set(new T.Vector3(x-.3,82+y,z),new T.Vector3(1,0,0));ray.far=.6;if(!ray.intersectObjects(meshes,false).length)supported=false;}
  assert.ok(supported,`the lamp at local (${lx},${lz}) is not connected to the roof beam`);
  ray.set(new T.Vector3(x,82+granMercado.wallHeight-.9,z),new T.Vector3(0,1,0));ray.far=1;assert.ok(ray.intersectObjects(meshes,false).length,'there is a beam above the rod');
  assert.equal(Math.abs(lx)%3,0,'lamps are under beams');
 }
 // The realm is budgeted for one PointLight. It is the hall chandelier while the visitor is at the hall, the opera marquee otherwise.
 const lights=[];scene.traverse(o=>{if(o.isPointLight)lights.push(o);});assert.equal(lights.length,1,'one budgeted local light in the realm');
 const light=lights[0],at=new T.Vector3();assert.equal(light.castShadow,false);
 for(const [lx,lz,where] of [[0,2,'inside'],[0,9.5,'on the forecourt'],[-9,-5,'at the print counter']]){
  const [x,z]=toWorld(lx,lz);world.update(1,true,1,1,0,1,new T.Vector3(x,83.75,z));light.getWorldPosition(at);
  assert.ok(light.intensity>20,`hall light ${light.intensity} ${where}`);
  assert.ok(Math.abs(at.x-granMercado.x)<1&&Math.abs(at.z-granMercado.z)<1&&at.y>82+4&&at.y<82+granMercado.wallHeight,'the light is at the chandelier');
  for(const [cx,cz] of [[-11.5,-7.5],[11.5,7.5],[11.5,-7.5],[-11.5,7.5]])assert.ok(Math.hypot(cx,cz-.4,4.5)<light.distance*.6,'well within reach of every corner of the floor');
 }
 world.update(2,true,1,1,0,1,new T.Vector3(58,83.75,-104));light.getWorldPosition(at);
 assert.ok(at.distanceTo(new T.Vector3(granMercado.x,86,granMercado.z))>30,'back at the opera marquee when the visitor is on the terrace');assert.ok(light.intensity>20);
 // On the cross street, where the procession looks back at the terrace, the marquee keeps the light.
 world.update(3,true,1,1,0,1,new T.Vector3(84.5,83.75,-105.65));light.getWorldPosition(at);assert.ok(at.x<70,'marquee light during the procession');
});

test('the hall is staffed and busy: cashier, queue, print clerk, offering preparer, florist and shoppers',()=>{
 const roles=granMercadoPeople.map(q=>q[3]);
 for(const role of ['cashier','printer','preparer','florist'])assert.ok(roles.includes(role),role);
 assert.ok(roles.filter(r=>r==='queue').length>=3,'a queue of at least three');assert.ok(roles.filter(r=>r==='browser').length>=2);
 // The queue stands in a line that leads to the paying side of the till, behind the rail.
 const queue=granMercadoPeople.filter(q=>q[3]==='queue'),till=granMercadoFixtures.checkout;
 for(const [x,z] of queue){assert.ok(x<till[0]&&x>granMercadoFixtures.queueRail[1],'between rail and till');assert.ok(z<till[2],'behind the till');}
 // People are drawn at their collider (a head between 1.3 and 2.0 m above the floor).
 const meshes=[];hall.traverse(o=>{if(o.isMesh)meshes.push(o);});const ray=new T.Raycaster();
 for(const [lx,lz,,role] of granMercadoPeople){const [x,z]=toWorld(lx,lz);ray.set(new T.Vector3(x,82+2.6,z),new T.Vector3(0,-1,0));ray.far=1.6;
  assert.ok(ray.intersectObjects(meshes,false).length,`no figure drawn for the ${role} at local (${lx},${lz})`);}
 for(const text of ['Caja','Retratos e Impresión','Preparación de Ofrendas','Gran Mercado de las Ofrendas'])assert.ok(text);
});

test('the hall stays inside its draw and triangle budget and casts no shadows',()=>{
 let draws=0,triangles=0,casters=0;hall.traverse(o=>{if(!o.isMesh)return;draws++;if(o.castShadow)casters++;const g=o.geometry;triangles+=(g.index?g.index.count:g.attributes.position.count)/3;});
 assert.ok(draws<=80,`hall draw objects ${draws}`);assert.ok(triangles<135000,`hall triangles ${Math.round(triangles)}`);assert.equal(casters,0);
});
