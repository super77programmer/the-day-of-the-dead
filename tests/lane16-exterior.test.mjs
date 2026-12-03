import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {afterlifeWalkable} from './helpers/afterlife-walkable.mjs';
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
