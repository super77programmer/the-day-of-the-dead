import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sourceURL} from './helpers/source-loader.mjs';
import {afterlifeWalkable} from './helpers/afterlife-walkable.mjs';
import {afterlifeDistricts,avenueFacades,crossStreet,bellTower,northBalustrade,districtBlocked,streetBandStage,crossStreetRoundel,granMercado} from '../src/world/afterlife-layout.mjs';
import {operaExterior,operaOrigin} from '../src/world/opera-layout.mjs';
import {underworldRecipientWalk} from '../src/world/celebration-motion.mjs';
import {afterlifeFlightPose} from '../src/world/afterlife-flight.mjs';

// City-plan checks for the World of the Dead remaster. Each one pins a defect that was seen in a
// rendered frame, so it is stated against the drawn scene wherever the collision model cannot see it.
const context=new Proxy({measureText:v=>({width:String(v).length*12}),createLinearGradient:()=>({addColorStop(){}})},
 {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
if(!globalThis.document){
 globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>context}),createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
 T.TextureLoader.prototype.load=()=>new T.Texture();
}
const {createPalette}=await import(await sourceURL(new URL('../src/world/materials.ts',import.meta.url).pathname));
const {createWorldOfTheDead}=await import(await sourceURL(new URL('../src/world/world-of-the-dead.ts',import.meta.url).pathname));
const scene=new T.Scene();createWorldOfTheDead(scene,createPalette());
scene.traverse(o=>{o.visible=true;});scene.updateMatrixWorld(true);

// Loose petals, blooms and characters are not architecture; a ray may pass them.
const SOFT=/petal|bloom|Cempasúchil|flags|papel/i;
const isSoft=o=>{for(let q=o;q;q=q.parent)if(q.userData?.npcPart||SOFT.test(q.name||''))return true;return o.isInstancedMesh||o.isPoints||o.isSprite||o.material?.transparent===true;};
const solidMeshes=[];scene.traverse(o=>{if(o.isMesh&&!isSoft(o))solidMeshes.push(o);});
const ray=new T.Raycaster();
/** First drawn, solid surface a straight line from `from` to `to` meets, or null. */
function firstHit(from,to){
 const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a),far=d.length();
 ray.set(a,d.normalize());ray.near=0;ray.far=far;
 const hit=ray.intersectObjects(solidMeshes,false)[0];
 return hit?{at:hit.point.toArray().map(v=>+v.toFixed(2)),name:hit.object.name||hit.object.parent?.name||'unnamed'}:null;
}

test('the entrance arch opens onto a clear cross street, not onto a shop wall',()=>{
 const gate=avenueFacades.gate;
 assert.ok(crossStreet[2]<=gate.z-gate.opening/2&&crossStreet[3]>=gate.z+gate.opening/2-.01,'the cross street must be at least as wide as the arch opening');
 for(const d of afterlifeDistricts){
  const overlapsX=d.x+4.2>crossStreet[0]&&d.x-4.2<crossStreet[1],overlapsZ=d.z+4.7>crossStreet[2]&&d.z-4.2<crossStreet[3];
  assert.ok(!(overlapsX&&overlapsZ),`${d.id} (walls and portico) stands in the cross street`);
 }
 // Walk it: every 0.1 m from the terrace, through the arch, to the foot of the bell tower.
 //
 // This used to require all three parallel lines to be clear. The cross street is now inhabited - a
 // street band plays on a low stone stage against the Mercado's back wall, occupying the street's north
 // edge from x 93.5 to 97.5 - so the north line legitimately runs into it. What the arch must still
 // open onto is a street you can walk along, so the arch's own axis (which is also the procession's
 // eastbound lane) and the south line stay clear the whole way, and the ONLY obstruction permitted on
 // the north line is the band stage's own footprint plus the push-out districtBlocked applies.
 const STAGE_PAD=.28;   // districtBlocked's margin around every district solid
 for(const z of [gate.z-1.4,gate.z])for(let x=62;x<=bellTower.front-.4;x+=.1)
  assert.ok(afterlifeWalkable(x,z)||(x<64.3&&z<-105.5),`blocked at (${x.toFixed(1)},${z}) on the way from the terrace to the bell tower`);
 for(let x=62;x<=bellTower.front-.4;x+=.1){
  const z=gate.z+1.4,onStage=x>streetBandStage[0]-STAGE_PAD&&x<streetBandStage[1]+STAGE_PAD;
  assert.ok(afterlifeWalkable(x,z)||onStage||(x<64.3&&z<-105.5),
   `blocked at (${x.toFixed(1)},${z}) by something that is not the street band's stage`);
 }
 // And the stage must not wall the street off: the arch axis stays walkable right past it, so a visitor
 // can reach the bell tower without stepping onto the band's platform.
 for(let x=streetBandStage[0]-1;x<=streetBandStage[1]+1;x+=.1)
  assert.ok(afterlifeWalkable(x,gate.z),`the street band's stage blocks the whole cross street at x=${x.toFixed(1)}`);
 // And look along it at eye height and at knee height: nothing is drawn in the way before the tower.
 for(const y of [82.5,83.75])for(const dz of [-1.2,0,1.2]){
  const hit=firstHit([66,y,gate.z+dz],[bellTower.front+.3,y,gate.z+dz]);
  assert.ok(hit,'the view along the cross street should end on the bell tower');
  assert.ok(hit.at[0]>=bellTower.front-.35,`the view through the arch is blocked at ${hit.at} by ${hit.name}`);
 }
});

test('the bell tower is a solid landmark at the end of the cross street and the flight clears it',()=>{
 const tower=scene.getObjectByName('Calle de los Espíritus · walkable avenue');assert.ok(tower);
 const top=firstHit([bellTower.front-.4,140,bellTower.z],[bellTower.front+1,82,bellTower.z]);
 assert.ok(top&&top.at[1]>82+bellTower.height-1,'no tower is drawn where the layout places it');
 for(let z=bellTower.z-1.4;z<=bellTower.z+1.4;z+=.2)assert.ok(districtBlocked(bellTower.front+.2,z),'the tower base can be walked into');
 for(let t=0;t<=70;t+=.05){const [x,y,z]=afterlifeFlightPose(t).position;
  if(Math.abs(x-bellTower.x)<3.5&&Math.abs(z-bellTower.z)<3.5)assert.ok(y>82+bellTower.height+4,'the flight passes through the bell tower at '+t);}
});

test('nothing stands on the processional axis between the terrace and the opera door',()=>{
 for(const y of [82.45,83.2,83.9]){
  const hit=firstHit([58,y,-104.2],[58,y,operaOrigin[2]+operaExterior.front-1.2]);
  assert.equal(hit,null,hit&&`the procession walks into ${hit.name} at ${hit.at}`);
 }
 // The recipient's own path stays clear of the portico columns.
 for(let i=0;i<=400;i++){const w=underworldRecipientWalk(i/400);
  for(const cx of operaExterior.columns)assert.ok(Math.hypot(w.x-(operaOrigin[0]+cx),w.z-(operaOrigin[2]+operaExterior.columnZ))>.9,'the recipient brushes a portico column');}
 for(const cx of operaExterior.columns){
  const x=operaOrigin[0]+cx,z=operaOrigin[2]+operaExterior.columnZ;
  for(let a=0;a<6.28;a+=.4)assert.ok(!afterlifeWalkable(x+Math.cos(a)*.3,z+Math.sin(a)*.3),`portico column at x ${x} stands on walkable floor, where it would need a collider`);
 }
});

test('the opera house has a finished exterior that stays below the companion flight',()=>{
 const exterior=scene.getObjectByName('Gran Teatro de los Recuerdos · exterior');assert.ok(exterior,'the opera exterior is missing');
 const box=new T.Box3().setFromObject(exterior);
 assert.ok(box.max.y>operaOrigin[1]+operaExterior.wallTop+1.5,'the roofline should rise above the plain wall top');
 assert.ok(box.max.y<=operaOrigin[1]+operaExterior.maxHeight,'roof ornament exceeds the declared height limit');
 let lowest=Infinity;
 for(let t=0;t<=70;t+=.05){const [x,y,z]=afterlifeFlightPose(t).position;if(x>=box.min.x-1&&x<=box.max.x+1&&z>=box.min.z-1&&z<=box.max.z+1)lowest=Math.min(lowest,y);}
 assert.ok(lowest-box.max.y>=1.2,`the flight clears the opera roof by only ${(lowest-box.max.y).toFixed(2)} m`);
 // The roof is not a bare flat lid: looking straight down on the hall finds the tiled roof first.
 const down=firstHit([operaOrigin[0],140,operaOrigin[2]-1.4],[operaOrigin[0],82,operaOrigin[2]-1.4]);
 assert.ok(down&&down.at[1]>operaOrigin[1]+operaExterior.wallTop+1,'the hall is still covered by a flat lid at its centre');
 // The front has not been built across its own doorway.
 for(const y of [82.5,83.5,84.8])for(const x of [-1.6,0,1.6]){
  const hit=firstHit([operaOrigin[0]+x,y,operaOrigin[2]+operaExterior.front+2],[operaOrigin[0]+x,y,operaOrigin[2]+operaExterior.front-1.5]);
  assert.equal(hit,null,hit&&`the opera doorway is obstructed by ${hit.name} at ${hit.at}`);
 }
});

test('the approach light hangs in a drawn lantern, not in mid-air',()=>{
 const lights=[];scene.traverse(o=>{if(o.isPointLight)lights.push(o);});
 const [lx,ly,lz]=operaExterior.marqueeLantern.map((v,i)=>v+operaOrigin[i]);
 const light=lights.find(l=>l.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(lx,ly,lz))<.8);
 assert.ok(light,'no point light at the marquee lantern');
 // The lantern body is drawn there: a ray down its hanging rod meets it within its own height.
 const hit=firstHit([lx,ly+1.2,lz],[lx,ly-.6,lz]);
 assert.ok(hit&&Math.abs(hit.at[1]-ly)<1.2,'the marquee lantern is not drawn where the light is');
 // and it leaves headroom over the doorway.
 assert.ok(ly-.42*.9-operaOrigin[1]>3.6,'the marquee lantern hangs too low over the door');
});

test('the avenue is closed where its paving ends: north balustrade and south corner parapets',()=>{
 for(let x=northBalustrade[0]+.2;x<=northBalustrade[1]-.2;x+=.3)
  assert.ok(!afterlifeWalkable(x,-92.75),`the north balustrade can be stepped through at x ${x.toFixed(1)}`);
 for(const [from,x] of [[70.9,69.84],[102.2,103.16]])for(const z of [-146,-152,-158]){
  const hit=firstHit([from,82.6,z],[x+(x<86?-.6:.6),82.6,z]);
  assert.ok(hit&&Math.abs(hit.at[0]-x)<.4,`no parapet at the ${x<86?'south-west':'south-east'} paving edge, z ${z}`);
 }
});

test('the Gran Mercado closes the avenue on a building, without taking the skyline or the flight', () => {
  // Issue #30 asks for the market hall's open-skyline obstruction to be resolved DELIBERATELY, so this
  // records the decision as a measurement rather than leaving it to taste.
  //
  // The decision: the hall is kept, and the avenue's north end is intentionally closed. A 24 x 16 m
  // market hall at (86,-81.5) replaces what was open sky at the head of the avenue, and that is the
  // point - a street that ends in a doorway people are visibly using reads as a place, while a street
  // that ends in void reads as unfinished geometry. What it must NOT do is wall the sky in, hide the
  // bell tower that orients the whole procession, or put itself in the path of the sky flight. All
  // three are checked here, because all three are what a big new building silently breaks.
  //
  // Orientation: the hall's door faces SOUTH, onto the avenue, at z=-89.5; its back wall is at -73.5.
  const HALL_X0 = granMercado.x - granMercado.halfWidth, HALL_X1 = granMercado.x + granMercado.halfWidth;
  const HALL_Z0 = granMercado.z - granMercado.halfDepth, HALL_Z1 = granMercado.z + granMercado.halfDepth;
  const ROOF = 82 + granMercado.wallHeight;
  assert.ok(HALL_Z0 < HALL_Z1 && HALL_Z0 < -85, 'the hall is not north of the avenue, so this reasoning is stale');
  const AVENUE_Z = HALL_Z0 - 5.5;   // standing in the avenue, south of the hall's forecourt

  // 1. The avenue terminates on the hall's facade, not on sky. Aimed 8 m west of the door centre so the
  //    ray meets wall rather than opening.
  const facade = firstHit([78, 83.75, AVENUE_Z], [78, 83.75, granMercado.z]);
  assert.ok(facade, `the avenue at x=78 does not terminate on anything - the hall is not drawn there`);
  assert.ok(Math.abs(facade.at[2] - HALL_Z0) < 1.5,
    `the view up the avenue ends at ${facade.at} (${facade.name}), not on the hall's front face at z=${HALL_Z0}`);

  // 2. And the entrance is genuinely open across its width, on axis with the avenue. Cast only as far as
  //    half a metre inside the front face: an open doorway hits nothing, while a wall drawn across the
  //    entry - or a door leaf left closed - is hit immediately. Sampled across the 6 m opening rather than
  //    only on its centre line, so a pier standing in the middle of the doorway is caught too.
  for (const x of [83.6, 85, 86, 87, 88.4]) {
    const blocked = firstHit([x, 83.75, AVENUE_Z], [x, 83.75, HALL_Z0 + .5]);
    assert.ok(!blocked, blocked
      ? `the hall's entrance is blocked from the avenue at x=${x}: ${blocked.at} (${blocked.name}) stands in `
        + `the doorway, whose front face is at z=${HALL_Z0}`
      : '');
  }
  // The facade either side of that opening must be drawn, or the "entrance" is just a gap in nothing.
  for (const x of [76, 96]) {
    const wall = firstHit([x, 83.75, AVENUE_Z], [x, 83.75, granMercado.z]);
    assert.ok(wall && Math.abs(wall.at[2] - HALL_Z0) < 1.5,
      `there is no hall facade at x=${x} to either side of the door: ${wall ? wall.at + ' ' + wall.name : 'nothing'}`);
  }

  // 3. Above the roof the sky is still open: the avenue is not roofed in and the skyline still reads.
  const overRoof = firstHit([86, 83.75, AVENUE_Z], [86, ROOF + 9, HALL_Z0 - 2]);
  assert.ok(!overRoof || overRoof.at[1] > ROOF + 4,
    overRoof ? `something blocks the sky above the hall at ${overRoof.at} (${overRoof.name})` : '');

  // 4. The bell tower still terminates the cross street, and still outranks the hall as the skyline
  //    landmark: a visitor orienting from the procession sees the tower, not a market wall.
  const tower = firstHit([86, 83.75, -105.5], [bellTower.front + .3, 83.75, -105.5]);
  assert.ok(tower && tower.at[0] >= bellTower.front - .35,
    `the view along the cross street no longer ends on the bell tower: ${tower ? tower.at + ' ' + tower.name : 'nothing'}`);
  assert.ok(ROOF < 82 + bellTower.height,
    `the market hall's roof at ${ROOF} is not below the bell tower's ${82 + bellTower.height}, so the `
    + 'skyline landmark is no longer the tower');

  // 5. The sky flight never enters the hall, and clears its roof if a future path ever passes over it.
  let over = 0, lowest = Infinity;
  for (let t = 0; t <= 70; t += .05) {
    const [x, y, z] = afterlifeFlightPose(t).position;
    if (x > HALL_X0 && x < HALL_X1 && z > HALL_Z0 && z < HALL_Z1) {
      over++;
      assert.ok(y > ROOF + 4,
        `the sky flight passes through the market hall at t=${t.toFixed(2)} (y=${y.toFixed(2)}, roof ${ROOF})`);
      lowest = Math.min(lowest, y - ROOF);
    }
  }
  // The flight does not cross the hall's footprint at all today, so this is a guard against a future
  // flight path rather than a present measurement - recorded as such rather than asserted as evidence.
  assert.ok(over === 0 || lowest > 4, 'the sky flight skims the market hall roof');
});
