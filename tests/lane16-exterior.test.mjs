import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {afterlifeWalkable,DISTRICT_DISTRICTS} from './helpers/afterlife-walkable.mjs';
import {LANE16_GEOMETRY_BUDGET,LANE16_ROUTE_LINKS,LANE16_SHOP_ACTIVITY} from '../src/world/lane-16-metadata.mjs';

const sample=(a,b,n=80)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);

test('Lane 16 route links and shop thresholds are connected to real Afterlife walkable areas',()=>{
 for(const route of LANE16_ROUTE_LINKS){
  for(const [x,z] of sample(route.from,route.to))assert.ok(afterlifeWalkable(x,z),`${route.id} is supported at (${x.toFixed(2)}, ${z.toFixed(2)})`);
 }
 for(const shop of LANE16_SHOP_ACTIVITY){
  for(const [x,z] of sample(shop.approach,shop.door,20))assert.ok(afterlifeWalkable(x,z),`${shop.id} approach reaches its door`);
  assert.ok(afterlifeWalkable(...shop.activity),`${shop.id} activity placement is grounded`);
  assert.ok(shop.entranceWidth>=1.5,`${shop.id} entrance is wide enough`);
 }
});

test('sidewalk corners meet without overlaps and the fringe buildings meet the basalt shelf',()=>{
 const {roads,terrain,fringe}=DISTRICT_DISTRICTS.lane16Exterior;
 DISTRICT_DISTRICTS.staticGroup.updateWorldMatrix(true,true);
 const bounds=o=>new T.Box3().setFromObject(o);
 const cross=roads.children.filter(o=>o.name==='Spirit Street continuous stone pavement').map(bounds).sort((a,b)=>a.min.z-b.min.z);
 const sides=roads.children.filter(o=>o.name==='Calle de los Espíritus side pavement').map(bounds);
 assert.equal(cross.length,2);assert.equal(sides.length,2);
 for(const side of sides){
  assert.ok(Math.abs(side.min.z-cross[0].max.z)<1e-6&&Math.abs(side.max.z-cross[1].min.z)<1e-6);
  for(const end of cross)assert.ok(side.min.x>=end.min.x-1e-6&&side.max.x<=end.max.x+1e-6);
 }
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 const masses=fringe.children.filter(o=>o.name.endsWith('plaster mass'));
 assert.equal(masses.length,4);
 for(const house of masses){
  const b=bounds(house);
  for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z]){
   ray.set(new T.Vector3(x,83,z),down);
   const ground=ray.intersectObject(terrain,false)[0];
   assert.ok(ground&&ground.point.y>=b.min.y,`${house.name} floats above the basalt shelf`);
  }
 }
});

test('the Florería portal is open and the mask workshop counter matches its collider',()=>{
 const {staticGroup,solids}=DISTRICT_DISTRICTS;
 staticGroup.updateWorldMatrix(true,true);
 const flower=staticGroup.getObjectByName('Colonial shop flower-shop');
 assert.ok(flower.getObjectByName('Florería petal crest backing'));
 const ray=new T.Raycaster();ray.far=2.7;
 for(const z of [-131.9,-130,-128.1])for(const y of [82.45,83.8]){
  ray.set(new T.Vector3(91.5,y,z),new T.Vector3(1,0,0));
  assert.equal(ray.intersectObject(flower).length,0,`flower entrance obstructed at ${y}, ${z}`);
 }
 const bench=staticGroup.getObjectByName('Mask workshop worktop');
 assert.ok(bench);
 const b=new T.Box3().setFromObject(bench),c=solids.find(s=>s.name==='workshop counter');
 assert.ok(c);
 for(const [measured,solid] of [[b.min.x,c.x0],[b.max.x,c.x1],[b.min.z,c.z0],[b.max.z,c.z1]])assert.ok(Math.abs(measured-solid)<1e-5);
 assert.ok(!afterlifeWalkable(b.max.x-.01,-157.8));
 assert.ok(afterlifeWalkable(103.05,-157.8));
});

test('Lane 16 remains inside the exterior draw target and does not remove protected destinations',async()=>{
 assert.ok(LANE16_GEOMETRY_BUDGET.exteriorDrawsHigh<=250);
 assert.ok(LANE16_GEOMETRY_BUDGET.lane16AddedStaticDraws<=18);
 const [layout,gate,places]=await Promise.all([
  readFile(new URL('../src/world/afterlife-layout.mjs',import.meta.url),'utf8'),
  readFile(new URL('../src/world/calavera-gate.ts',import.meta.url),'utf8'),
  readFile(new URL('../src/world/afterlife-places.mjs',import.meta.url),'utf8'),
 ]);
 assert.match(layout,/sky-crown/);
 assert.match(gate,/Marigold reliefs now complete/);
 assert.match(places,/Calle de los Espíritus/);
 assert.match(places,/sky-crown/);
});
