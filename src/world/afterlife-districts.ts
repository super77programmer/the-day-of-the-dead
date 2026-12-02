import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {ball,batchRigid,bouquet,box,cylinder,flower,mesh,sign} from './objects';
import {archFrameGeo,archWallGeo,createArchitectureKit} from './architecture';
import {furnishAfterlife} from './afterlife-craft';
import {pomGeo,pomScatter} from './flora';
import {galleryPendant} from './afterlife-concert.mjs';
import {createSpiritNeighbor} from './spirit-neighbor';

export type DistrictRect={x0:number;x1:number;z0:number;z1:number;name?:string};
export type ResidentRole=
 |'baker'|'florist'|'painter'|'archivist'|'guitarist'|'maskmaker'
 |'musician-violin'|'musician-accordion'|'dancer'
 |'stroll-lantern'|'stroll-basket'|'converse'|'stargazer';

export type SpiritResident={
 id:string;
 name:string;
 role:ResidentRole;
 group:T.Group;
 head:T.Group;
 torso:T.Group;
 arms:T.Group[];
 elbows:T.Group[];
 legs:T.Group[];
 knees:T.Group[];
 homeX:number;
 homeY?:number;
 homeZ:number;
 baseYaw:number;
 patrolAxis?:'x'|'z';
 patrolSpan?:number;
 phase:number;
 shopkeeper?:boolean;
};

const UNDERWORLD_Y=82;
const FLOOR_TOP=UNDERWORLD_Y+0.055;

/**
 * District identity and landmark registry.
 *
 * Everything the walkthrough can stop and look at in the exterior city is declared here first, so the
 * geometry below and `tests/afterlife-district-landmarks.test.mjs` agree on one list: a landmark is a
 * named group, it lives inside its district's footprint, and any footprint it reserves on walkable ground
 * is registered as a solid. Names, characters and coordinates are data — adding a landmark is a data edit.
 */
export type DistrictId='sky-overlook'|'waterfalls'|'spirit-street'|'lantern-court'|'panteon-hill';
export type LandmarkKind=
 |'arch'|'observatory'|'shrine'|'chapel'|'tower'|'gateway'|'arcade'|'statue'|'well'|'pavilion'|'basin'|'inlay'|'fountain'|'lanterns'|'drift';
export type DistrictLandmark={
 id:string;
 district:DistrictId;
 name:string;
 kind:LandmarkKind;
 /** World metres; the group origin sits on the district floor. */
 x:number;
 z:number;
 detail:string;
 /** Ground reserved by the landmark, so a visitor never stands inside its stonework. */
 solids?:{x0:number;x1:number;z0:number;z1:number}[];
};
export type DistrictProfile={
 id:DistrictId;
 name:string;
 englishName:string;
 /** The one-line character a visitor should be able to name after one walk. */
 identity:string;
 accent:string;
 bounds:{x0:number;x1:number;z0:number;z1:number};
 landmarks:readonly DistrictLandmark[];
};

export const afterlifeDistrictProfiles:readonly DistrictProfile[]=[
 {
  id:'sky-overlook',name:'El Mirador',englishName:'The Sky Overlook',
  identity:'Brass instruments and candle vigils aimed at the living world below.',
  accent:'brass, candlelight, cantera',
  bounds:{x0:34,x1:49.1,z0:-108,z1:-93},
  landmarks:[
   {id:'mirador-memory-arch',district:'sky-overlook',name:'Arco de la Memoria',kind:'arch',x:39.0,z:-96.5,
    detail:'Cantera arch on twin columns; marigold garland, votive ledges and braziers at the bases.',
    solids:[{x0:36.62,x1:36.98,z0:-96.68,z1:-96.32},{x0:41.02,x1:41.38,z0:-96.68,z1:-96.32}]},
   {id:'mirador-observatory',district:'sky-overlook',name:'Observatorio de los Recuerdos',kind:'observatory',x:41.9,z:-102.6,
    detail:'Brass armillary sphere on a cantera drum, ringed by nine votive candles.',
    solids:[{x0:41.2,x1:42.6,z0:-103.3,z1:-101.9}]},
   {id:'mirador-candle-vigil',district:'sky-overlook',name:'Nicho de las Velas',kind:'shrine',x:41.0,z:-107.3,
    detail:'Five arched niches of candles and marigolds against the north rail, warm light on the stone.',
    solids:[{x0:39.3,x1:42.7,z0:-107.62,z1:-107.0}]},
   {id:'mirador-star-map',district:'sky-overlook',name:'Mapa Estelar',kind:'inlay',x:38.8,z:-98.8,
    detail:'Brass constellation inlaid in the terrace floor with sixteen rays and eight star studs.'},
   {id:'mirador-lantern-canopy',district:'sky-overlook',name:'Pérgola de Faroles',kind:'lanterns',x:39.0,z:-99.2,
    detail:'Two slim posts carrying a sagging cable of paper lanterns over the memory medallion.',
    solids:[{x0:36.66,x1:36.94,z0:-99.34,z1:-99.06},{x0:41.06,x1:41.34,z0:-99.34,z1:-99.06}]},
  ],
 },
 {
  id:'waterfalls',name:'Mirador de las Cascadas',englishName:'Marigold Falls Overlook',
  identity:'A petal river falling into candles, basins and a small pavilion of vigil.',
  accent:'petal orange, water light, timber',
  bounds:{x0:19,x1:34,z0:-152,z1:-134},
  landmarks:[
   {id:'cascades-vigil-pavilion',district:'waterfalls',name:'Pabellón de la Vigilia',kind:'pavilion',x:21.5,z:-137.6,
    detail:'Open timber pavilion with a tiled cap, hanging lanterns and a candle bench under it.',
    solids:[{x0:19.92,x1:20.2,z0:-139.18,z1:-138.9},{x0:22.8,x1:23.08,z0:-139.18,z1:-138.9},
     {x0:19.92,x1:20.2,z0:-136.3,z1:-136.02},{x0:22.8,x1:23.08,z0:-136.3,z1:-136.02},
     {x0:20.72,x1:22.28,z0:-138.92,z1:-138.32}]},
   {id:'cascades-petal-basin',district:'waterfalls',name:'Pila de Pétalos',kind:'basin',x:24.0,z:-144.2,
    detail:'Cantera basin of glowing water with floating marigolds and three candles on its rim.',
    solids:[{x0:23.15,x1:24.85,z0:-145.05,z1:-143.35}]},
   {id:'cascades-ofrenda-niche',district:'waterfalls',name:'Nicho de la Ofrenda',kind:'shrine',x:33.2,z:-145.4,
    detail:'Roadside ofrenda set into the east rail: photographs, bread, marigolds and four candles.',
    solids:[{x0:32.9,x1:33.5,z0:-146.4,z1:-144.4}]},
   {id:'cascades-petal-drift',district:'waterfalls',name:'Alfombra de Cempasúchil',kind:'drift',x:26.5,z:-140.6,
    detail:'A drift of marigold bloom heads where the spray settles, thickest at the rails.'},
  ],
 },
 {
  id:'spirit-street',name:'Calle de los Espíritus',englishName:'Street of the Spirits',
  identity:'Six painted workshops, a bell tower, a candle chapel and a flower market on one boulevard.',
  accent:'painted plaster, papel picado, terracotta',
  bounds:{x0:68,x1:106.6,z0:-163.6,z1:-96.4},
  landmarks:[
   {id:'street-gateway',district:'spirit-street',name:'Portal de los Talleres',kind:'gateway',x:70.7,z:-119.4,
    detail:'Stone gateway marking the workshop boulevard, with lanterns and a painted name board.',
    solids:[{x0:70.44,x1:70.96,z0:-121.16,z1:-120.64},{x0:70.44,x1:70.96,z0:-118.16,z1:-117.64}]},
   {id:'street-bell-tower',district:'spirit-street',name:'Campanario de los Recuerdos',kind:'tower',x:92.6,z:-98.35,
    detail:'Ten-metre bell tower over the customs corner: open belfry, bronze bell, tiled dome and base candles.',
    solids:[{x0:91.35,x1:93.85,z0:-99.55,z1:-97.10}]},
   {id:'street-candle-chapel',district:'spirit-street',name:'Capilla de las Velas',kind:'chapel',x:72.3,z:-101.6,
    detail:'Open chapel of a hundred candles in the south-west court; marigold arch over the altar.',
    solids:[{x0:70.8,x1:73.8,z0:-102.9,z1:-102.6},{x0:70.8,x1:71.1,z0:-102.9,z1:-100.3},
     {x0:73.5,x1:73.8,z0:-102.9,z1:-100.3},{x0:71.55,x1:73.05,z0:-102.62,z1:-101.94}]},
   {id:'street-market-arcade',district:'spirit-street',name:'Tianguis de las Flores',kind:'arcade',x:104.4,z:-158.4,
    detail:'Flower and bread stalls under striped awnings in the north-east terrace, lanterns overhead.',
    solids:[{x0:104.75,x1:106.05,z0:-161.6,z1:-159.2},{x0:104.75,x1:106.05,z0:-157.4,z1:-155.0},
     {x0:103.72,x1:104.28,z0:-161.5,z1:-158.7},{x0:103.86,x1:104.34,z0:-155.6,z1:-155.0}]},
   {id:'street-alebrije-plinth',district:'spirit-street',name:'Alebrije de la Esquina',kind:'statue',x:88.1,z:-157.2,
    detail:'Painted spirit-creature on a cantera plinth in the north alley, watched by two candles.',
    solids:[{x0:87.45,x1:88.75,z0:-157.85,z1:-156.55}]},
   {id:'street-fountain',district:'spirit-street',name:'Fuente de los Talleres',kind:'fountain',x:81.5,z:-130.0,
    detail:'Tiled plaza fountain: marigold crown, candle ring and petal wash on the tiles.'},
   {id:'street-petal-boulevard',district:'spirit-street',name:'Paseo de Pétalos',kind:'drift',x:81.5,z:-120.0,
    detail:'Loose cempasúchil petals scattered along the central runner and against the workshop steps.'},
  ],
 },
 {
  id:'lantern-court',name:'Patio de los Faroles',englishName:'Lantern Court',
  identity:'A lantern-lit courtyard off the alley: chocolate, sweet bread and a well of wishes.',
  accent:'iron, glass, chocolate brown',
  bounds:{x0:106.5,x1:121,z0:-134.5,z1:-110.5},
  landmarks:[
   {id:'court-lantern-tree',district:'lantern-court',name:'Árbol de Faroles',kind:'lanterns',x:109.9,z:-119.9,
    detail:'Iron tree of eight hanging lanterns beside the court entrance, candles banked at its foot.',
    solids:[{x0:109.35,x1:110.45,z0:-120.45,z1:-119.35}]},
   {id:'court-wishing-well',district:'lantern-court',name:'Pozo de los Recuerdos',kind:'well',x:113.4,z:-116.2,
    detail:'Stone well under a tiled cap, marigolds floating on the water and three candles on the rim.',
    solids:[{x0:112.65,x1:114.15,z0:-116.95,z1:-115.45}]},
   {id:'court-marigold-pyramids',district:'lantern-court',name:'Pirámides de Cempasúchil',kind:'statue',x:109.6,z:-122.5,
    detail:'Twin stepped marigold pyramids with a single candle flame at each summit.',
    solids:[{x0:109.0,x1:110.2,z0:-129.2,z1:-128.0},{x0:109.0,x1:110.2,z0:-117.0,z1:-115.8}]},
   {id:'court-lantern-strings',district:'lantern-court',name:'Tendedero de Faroles',kind:'lanterns',x:116.0,z:-122.5,
    detail:'Lantern strings crossing the stall roofs at head height, paper glowing over the counters.'},
  ],
 },
 {
  id:'panteon-hill',name:'Panteón de las Flores',englishName:'Marigold Cemetery Hill',
  identity:'A quiet candlelit hill of family graves joined by marigold paths.',accent:'candlelight, marigolds, cantera',
  bounds:{x0:90,x1:124,z0:-162,z1:-136},
  landmarks:[
   {id:'panteon-family-graves',district:'panteon-hill',name:'Tumbas de las Familias',kind:'shrine',x:114.5,z:-151,detail:'Family graves with votive candles, framed remembrance and marigold offerings.',solids:[{x0:108.1,x1:110.1,z0:-157.8,z1:-155.8},{x0:118.9,x1:120.9,z0:-157.8,z1:-155.8},{x0:108.1,x1:110.1,z0:-153.8,z1:-151.8},{x0:118.9,x1:120.9,z0:-153.8,z1:-151.8},{x0:108.1,x1:110.1,z0:-149.8,z1:-147.8},{x0:118.9,x1:120.9,z0:-149.8,z1:-147.8},{x0:108.1,x1:110.1,z0:-145.8,z1:-143.8},{x0:118.9,x1:120.9,z0:-145.8,z1:-143.8}]},
   {id:'panteon-memory-arch',district:'panteon-hill',name:'Arco de Cempasúchil',kind:'arch',x:114.5,z:-140.5,detail:'Cantera entrance arch dressed with marigold garlands.',solids:[{x0:112.55,x1:112.95,z0:-140.75,z1:-140.25},{x0:116.05,x1:116.45,z0:-140.75,z1:-140.25}]},
  ],
 },
];
export const afterlifeDistrictLandmarks:readonly DistrictLandmark[]=afterlifeDistrictProfiles.flatMap(profile=>profile.landmarks);

function addRectSolid(solids:DistrictRect[],x0:number,x1:number,z0:number,z1:number,name:string){
 solids.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),name});
}

function mergeSubtree(container:T.Object3D,skip?:Set<T.Object3D>,own?:<T extends T.BufferGeometry|T.Material>(x:T)=>T){
 container.updateMatrixWorld(true);
 const inv=new T.Matrix4().copy(container.matrixWorld).invert();
 const batches=new Map<T.Material,{geos:T.BufferGeometry[];meshes:T.Mesh[]}>();
 const visit=(node:T.Object3D)=>{
  for(const ch of [...node.children]){
   if(skip?.has(ch))continue;
   if(ch instanceof T.Mesh&&!(ch instanceof T.InstancedMesh)&&!Array.isArray(ch.material)){
    let entry=batches.get(ch.material);if(!entry){entry={geos:[],meshes:[]};batches.set(ch.material,entry);}
    const localM=new T.Matrix4().multiplyMatrices(inv,ch.matrixWorld);
    let g=ch.geometry.clone().applyMatrix4(localM);
    if(g.index)g=g.toNonIndexed();
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k);
    if(!g.attributes.normal)g.computeVertexNormals();
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    entry.geos.push(g);entry.meshes.push(ch);
   }else if(ch.children.length)visit(ch);
  }
 };
 visit(container);
 for(const [mat,entry] of batches){
  if(entry.meshes.length<2){entry.geos.forEach(g=>g.dispose());continue;}
  const merged=mergeGeometries(entry.geos,false);entry.geos.forEach(g=>g.dispose());
  if(!merged)continue;
  entry.meshes.forEach(m=>m.removeFromParent());
  const m=new T.Mesh(own?own(merged):merged,mat);m.castShadow=false;m.receiveShadow=false;container.add(m);
 }
}

function compactResident(npc:SpiritResident,own:<T extends T.BufferGeometry|T.Material>(x:T)=>T){
 if(npc.shopkeeper&&npc.role!=='dancer'){
  if(npc.role==='converse'||npc.role==='stargazer'||npc.role==='stroll-basket'||npc.role==='stroll-lantern'){
   npc.arms[0].rotation.set(-0.32,0.08,0.12);npc.elbows[0].rotation.x=-0.55;
   npc.arms[1].rotation.set(npc.role==='stargazer'?-0.72:-0.52,0.10,-0.12);
   npc.elbows[1].rotation.x=npc.role==='stroll-basket'?-0.82:npc.role==='stroll-lantern'?-0.35:-0.60;
   mergeSubtree(npc.head,undefined,own);
   mergeSubtree(npc.group,new Set<T.Object3D>([npc.head]),own);
   return;
  }
  mergeSubtree(npc.arms[0],undefined,own);
  mergeSubtree(npc.arms[1],undefined,own);
  mergeSubtree(npc.head,undefined,own);
  mergeSubtree(npc.torso,new Set<T.Object3D>([npc.head,...npc.arms]),own);
  mergeSubtree(npc.group,new Set<T.Object3D>([npc.torso,npc.head]),own);
  return;
 }
 for(const e of npc.elbows)mergeSubtree(e,undefined,own);
 mergeSubtree(npc.head,undefined,own);
 mergeSubtree(npc.torso,new Set<T.Object3D>([npc.head,...npc.arms]),own);
}

/**
 * Multi-district World of the Dead exterior city surrounding the Arrival Terrace & Grand Opera:
 * 1) El Mirador · Sky Overlook (x: 34..49.1, z: -108..-93)
 * 2) Mirador de las Cascadas & Close-up Cascadas de Cempasúchil (x: 19..34, z: -152..-134)
 * 3) Calle de los Espíritus, Plaza de los Talleres & 6 Enlarged Complete 2-Storey Open Workshops (x: 68.2..106.5, z: -163.5..-96.5)
 */
export function createAfterlifeDistricts(
 root:T.Group,
 p:Palette,
 own:<T extends T.BufferGeometry|T.Material>(x:T)=>T,
){
 const staticGroup=new T.Group();staticGroup.name='Afterlife exterior districts static';root.add(staticGroup);
 const dynamicGroup=new T.Group();dynamicGroup.name='Afterlife exterior districts dynamic';root.add(dynamicGroup);

 const kit=createArchitectureKit(p);
 const stone=own(new T.MeshStandardMaterial({color:'#3e335c',roughness:.74,metalness:.08}));
 const darkCobble=own(new T.MeshStandardMaterial({color:'#2c2246',roughness:.84}));
 const gold=p.gold;
 const marigoldGlow=own(new T.MeshBasicMaterial({color:'#ffaa33',toneMapped:false}));
 const emberGlow=own(new T.MeshBasicMaterial({color:'#ffd378',toneMapped:false}));
 const waterGlow=own(new T.MeshBasicMaterial({color:'#ff9922',transparent:true,opacity:.86,toneMapped:false}));
 const memoryBeamMat=own(new T.MeshBasicMaterial({color:'#ffd584',transparent:true,opacity:.32,toneMapped:false}));
 const shopPlasterColors=['#d97a4a','#d4557a','#3d9a8c','#9b5ab8','#e09b3d','#c45a82'] as const;

 const floorRects:DistrictRect[]=[];
 const solids:DistrictRect[]=[];
 const residents:SpiritResident[]=[];

 const addFloor=(name:string,x0:number,x1:number,z0:number,z1:number,mat:T.Material=darkCobble,recordWalk=true)=>{
  const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  box(staticGroup,mat,cx,FLOOR_TOP-0.21,cz,w,0.42,d).name=name;
  if(recordWalk)floorRects.push({x0,x1,z0,z1,name});
 };

 // ── LANDMARK SCAFFOLDING ────────────────────────────────────────────────────────────────────────
 // Each declared landmark becomes one named group on the district floor, plus its reserved footprints.
 const landmarkById=new Map(afterlifeDistrictLandmarks.map(l=>[l.id,l]));
 const builtLandmarks:{spec:DistrictLandmark;group:T.Group}[]=[];
 const landmarkRoot=(id:string):T.Group=>{
  const spec=landmarkById.get(id);
  if(!spec)throw new Error(`Unknown afterlife landmark: ${id}`);
  const g=new T.Group();
  g.name=`Landmark · ${spec.name}`;
  g.userData.landmarkId=spec.id;
  g.userData.district=spec.district;
  g.userData.detail=spec.detail;
  g.position.set(spec.x,FLOOR_TOP,spec.z);
  staticGroup.add(g);
  builtLandmarks.push({spec,group:g});
  for(const s of spec.solids??[])addRectSolid(solids,s.x0,s.x1,s.z0,s.z1,`${spec.name} footing`);
  return g;
 };

 // ── SHARED MARIGOLD & CANDLE ACCENTS ────────────────────────────────────────────────────────────
 // Wax, flame and bloom geometry are the shared palette materials, so these merge into the district's
 // existing material batches (or the flame instance draw) and cost no extra draw objects.
 const votive=(parent:T.Object3D,x:number,y:number,z:number,h=.24)=>{
  cylinder(parent,p.wax,x,y+h/2,z,.052,h);
  cylinder(parent,p.cream,x,y+h+.008,z,.056,.012);
  ball(parent,p.flame,x,y+h+.06,z,.032,.070,.032);
 };
 const votiveRowX=(parent:T.Object3D,x:number,y:number,z:number,count:number,step:number,h=.24)=>{
  for(let i=0;i<count;i++)votive(parent,x+i*step,y,z,h+(i%3)*.045);
 };
 const votiveRowZ=(parent:T.Object3D,x:number,y:number,z:number,count:number,step:number,h=.24)=>{
  for(let i=0;i<count;i++)votive(parent,x,y,z+i*step,h+(i%3)*.045);
 };
 /** A sagging garland of marigold heads, the accent that ties every district to the same festival. */
 const garland=(parent:T.Object3D,x0:number,x1:number,y:number,z:number,sag=.26,heads=9)=>{
  // One ruffled pom per head: the same cempasúchil silhouette as `flower`, a seventeenth of the meshes.
  for(let i=0;i<heads;i++){
   const u=i/(heads-1),x=x0+(x1-x0)*u,yy=y-Math.sin(u*Math.PI)*sag;
   mesh(parent,pomGeo,i%4===0?p.pink:i%3===0?p.yellow:p.orange,x,yy,z,.15,.11,.15);
   if(i<heads-1)cylinder(parent,p.green,x+(x1-x0)/(heads-1)/2,yy+.09,z,.012,Math.abs((x1-x0)/heads)+.06).rotation.z=Math.PI/2;
  }
 };
 /** Bloom heads clustered on the flagstones: one instanced draw per cluster, no colliders. */
 const bloomDrift=(parent:T.Object3D,cx:number,cz:number,count:number,radius:number,seed=17)=>{
  const points:[number,number,number][]=[];
  for(let i=0;i<count;i++){
   const a=i*2.399963,rr=radius*Math.sqrt((i+.5)/count);
   points.push([cx+Math.cos(a)*rr,.055,cz+Math.sin(a)*rr]);
  }
  return pomScatter(parent,[p.orange],points,.105,seed);
 };
 /** Loose petals lying on the pavement: flat quads that merge into the existing marigold decal batch. */
 const petalDrift=(parent:T.Object3D,count:number,place:(index:number)=>[number,number,number])=>{
  for(let i=0;i<count;i++){
   const [x,y,z]=place(i);
   const petal=box(parent,p.orange,x,y,z,.11,.012,.05);
   petal.rotation.y=(i*2.399963)%(Math.PI*2);
  }
 };
 /** A line of cut-paper flags: the festival colour that reads instantly against the indigo night. */
 const papelBand=(parent:T.Object3D,x0:number,x1:number,y:number,z:number,colors:T.Material[],count=9,drop=.30)=>{
  const step=(x1-x0)/count;
  for(let i=0;i<count;i++){
   const x=x0+step*(i+.5);
   box(parent,colors[i%colors.length],x,y-drop/2,z,step*.78,drop,.02);
   box(parent,p.dark,x,y-drop+.05,z,step*.20,drop*.34,.028);
   box(parent,p.dark,x-step*.20,y-drop+.06,z,step*.14,drop*.22,.028);
   box(parent,p.dark,x+step*.20,y-drop+.06,z,step*.14,drop*.22,.028);
  }
 };

 // ── 1. EL MIRADOR · SKY OVERLOOK (x: 34..49.1, z: -108..-93) ──
 const mirador=new T.Group();mirador.name='El Mirador · Sky Overlook';staticGroup.add(mirador);
 addFloor('El Mirador west viewing terrace',34.0,44.0,-108.0,-93.0,stone);
 addFloor('El Mirador east bridge to terrace',44.0,49.1,-108.0,-100.0,stone,false);
 floorRects.push({x0:43.4,x1:49.1,z0:-108.0,z1:-100.0,name:'El Mirador east bridge walkable'});
 box(mirador,p.orange,41.5,FLOOR_TOP+0.01,-104.0,14.2,0.02,1.6);
 box(mirador,p.orange,39.0,FLOOR_TOP+0.01,-98.6,1.6,0.02,9.4);
 kit.rail(mirador,34.15,FLOOR_TOP,-100.5,14.8,0.95,true);
 kit.rail(mirador,39.0,FLOOR_TOP,-93.15,9.7,0.95,false);
 kit.rail(mirador,43.85,FLOOR_TOP,-96.5,6.7,0.95,true);
 kit.rail(mirador,41.45,FLOOR_TOP,-107.85,14.6,0.95,false);
 kit.rail(mirador,46.45,FLOOR_TOP,-100.15,4.9,0.95,false);
 addRectSolid(solids,33.7,34.3,-108.2,-92.8,'Mirador west rail');
 addRectSolid(solids,33.7,44.3,-93.3,-92.7,'Mirador south rail');
 addRectSolid(solids,43.7,44.3,-100.3,-92.7,'Mirador east-balcony rail');
 addRectSolid(solids,33.7,48.8,-108.3,-107.7,'Mirador north rail');
 addRectSolid(solids,43.8,48.8,-100.3,-99.7,'Mirador inner corner rail');

 for(const px of [36.8,41.2]){
  kit.column(mirador,px,FLOOR_TOP,-96.5,3.6,0.24,stone);
  kit.wallLamp(mirador,px,FLOOR_TOP+2.5,-96.5,0.45);
 }
 const miradorArch=mesh(mirador,archWallGeo(4.8,1.5,3.8,1.1,0.42),stone,39.0,FLOOR_TOP+3.3,-96.5);
 miradorArch.name='Mirador cantera memory arch';
 if(typeof document!=='undefined')sign(mirador,'EL MIRADOR\nRecuerdos del Mundo Vivo',39.0,FLOOR_TOP+4.3,-96.22,3.8,0.68);
 cylinder(mirador,stone,38.8,FLOOR_TOP+0.55,-94.0,0.22,1.1);
 const scopePivot=new T.Group();scopePivot.name='Mirador brass spyglass';scopePivot.position.set(38.8,FLOOR_TOP+1.16,-94.0);dynamicGroup.add(scopePivot);
 const scope=cylinder(scopePivot,gold,0,0.06,0.15,0.06,0.75);
 scope.rotation.x=Math.PI/2+0.34;
 ball(scopePivot,emberGlow,0,-0.06,0.48,0.048);
 addRectSolid(solids,38.35,39.25,-94.45,-93.55,'Mirador spyglass pedestal');
 box(mirador,stone,41.6,FLOOR_TOP+0.45,-94.4,1.6,0.9,0.8);
 for(let c=0;c<5;c++){
  const cx=41.0+c*0.3;
  cylinder(mirador,p.cream,cx,FLOOR_TOP+1.04,-94.4,0.045,0.28);
  ball(mirador,emberGlow,cx,FLOOR_TOP+1.22,-94.4,0.055);
 }
 bouquet(mirador,p,42.1,FLOOR_TOP+1.02,-94.4,0.34);
 addRectSolid(solids,40.7,42.5,-94.9,-93.9,'Mirador memory candle altar');
 cylinder(mirador,gold,38.8,FLOOR_TOP+0.02,-98.8,1.35,0.025);
 cylinder(mirador,darkCobble,38.8,FLOOR_TOP+0.036,-98.8,1.05,0.014);
 for(const bz of [-99.6,-105.0]){
  box(mirador,stone,35.4,FLOOR_TOP+0.24,bz,0.68,0.48,1.95);
  box(mirador,gold,35.4,FLOOR_TOP+0.50,bz,0.74,0.06,2.02);
  addRectSolid(solids,34.95,35.85,bz-1.02,bz+1.02,'Mirador stone viewing bench');
 }
 for(const [ux,uz] of [[35.1,-94.2],[43.1,-94.2],[35.1,-106.8],[43.1,-106.8]] as const){
  cylinder(mirador,stone,ux,FLOOR_TOP+0.36,uz,0.34,0.72);
  bouquet(mirador,p,ux,FLOOR_TOP+0.82,uz,0.44);
  addRectSolid(solids,ux-0.42,ux+0.42,uz-0.42,uz+0.42,'Mirador marigold urn');
 }
 for(let i=0;i<5;i++){
  const tx=35.5+i*1.75;
  const thread=cylinder(dynamicGroup,memoryBeamMat,tx,UNDERWORLD_Y-18,-92.4,0.06,36);
  thread.userData.memoryThread=i;
 }
 const miradorMoteCount=36,miradorMotePos=new Float32Array(miradorMoteCount*3);
 const fillMiradorMotes=(time:number)=>{
  for(let i=0;i<miradorMoteCount;i++){
   const ph=((i/miradorMoteCount)+time*.14)%1;
   miradorMotePos[i*3]=35.2+(i%6)*1.4+Math.sin(time*1.3+i)*.25;
   miradorMotePos[i*3+1]=UNDERWORLD_Y+0.5+ph*11.5;
   miradorMotePos[i*3+2]=-92.4+Math.cos(time*1.1+i)*.22;
  }
 };
 fillMiradorMotes(0);
 const miradorMoteGeo=own(new T.BufferGeometry());miradorMoteGeo.setAttribute('position',new T.BufferAttribute(miradorMotePos,3).setUsage(T.DynamicDrawUsage));
 const miradorMotes=new T.Points(miradorMoteGeo,own(new T.PointsMaterial({color:'#ffe294',size:.28,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
 miradorMotes.name='El Mirador rising memory motes';miradorMotes.frustumCulled=false;dynamicGroup.add(miradorMotes);

 // El Mirador identity: brass instruments, candle vigils and a garlanded memory arch.
 {
  const arch=landmarkRoot('mirador-memory-arch');
  for(const side of [-1,1]){
   const x=side*2.2;
   box(arch,kit.stone,x,1.16,.14,.44,.09,.38);
   votiveRowZ(arch,x,1.21,-.14,3,.14,.20);
   cylinder(arch,kit.stone,x,.30,-.34,.17,.60);
   cylinder(arch,gold,x,.62,-.34,.19,.05);
   ball(arch,emberGlow,x,.70,-.34,.10,.14,.10);
   box(arch,p.iron,x,2.30,.16,.05,.9,.05);
  }
  garland(arch,-2.35,2.35,3.30,-.02,.34,11);
  garland(arch,-2.0,2.0,4.86,-.16,.22,9);
  box(arch,p.terra,0,3.22,.02,4.9,.10,.10);
  votiveRowX(arch,2.62,0.10,-.55,5,.17,.26);
 }
 {
  const observatory=landmarkRoot('mirador-observatory');
  cylinder(observatory,kit.stone,0,.07,0,.74,.14);
  cylinder(observatory,kit.stone,0,.36,0,.50,.46);
  cylinder(observatory,gold,0,.60,0,.52,.045);
  box(observatory,kit.stone,0,.72,0,.30,.18,.30);
  const ring=(tilt:number,spin:number,r:number)=>{
   const m=mesh(observatory,own(new T.TorusGeometry(r,.022,5,26)),gold,0,1.20,0);
   m.rotation.set(Math.PI/2+tilt,spin,0);return m;
  };
  ring(0,0,.52);ring(.62,.0,.46);ring(-.58,.9,.42);
  mesh(observatory,own(new T.CylinderGeometry(.018,.018,1.02,7)),gold,0,1.20,0).rotation.z=.34;
  ball(observatory,gold,0,1.20,0,.075);
  ball(observatory,emberGlow,0,1.74,0,.035,.055,.035);
  for(let i=0;i<9;i++){
   const a=i/9*Math.PI*2;
   votive(observatory,Math.cos(a)*.60,.14,Math.sin(a)*.60,.20+(i%3)*.04);
  }
  cylinder(observatory,stone,.92,.22,0,.24,.44);
  bouquet(observatory,p,.92,.50,0,.32);
 }
 {
  const vigil=landmarkRoot('mirador-candle-vigil');
  box(vigil,kit.stone,0,.56,0,3.4,1.12,.44);
  box(vigil,stone,0,.06,-.06,3.5,.12,.54);
  box(vigil,p.terra,0,1.16,0,3.56,.10,.52);
  for(let i=0;i<5;i++){
   const x=-1.3+i*.65;
   box(vigil,p.dark,x,.56,.16,.50,.66,.10);
   box(vigil,kit.stone,x,.90,.14,.62,.07,.20);
   votive(vigil,x,.24,.10,.22+(i%2)*.05);
   flower(vigil,p,x,.60,.10,.13,i%2?p.orange:p.pink);
  }
  for(const side of [-1,1]){
   kit.lantern(vigil,side*1.45,1.34,.06,.16);
   box(vigil,p.iron,side*1.45,1.20,.06,.04,.30,.04);
  }
  for(let i=0;i<7;i++)flower(vigil,p,-1.6+i*.53,1.22,.04,.11,i%2?p.orange:p.yellow);
 }
 {
  const map=landmarkRoot('mirador-star-map');
  cylinder(map,stone,0,.045,0,.98,.03);
  for(let i=0;i<16;i++){
   const a=i/16*Math.PI*2,long=i%2===0;
   const ray=box(map,gold,Math.cos(a)*(long?.55:.40),.055,Math.sin(a)*(long?.55:.40),long?.62:.34,.012,.055);
   ray.rotation.y=-a;
  }
  for(let i=0;i<8;i++){
   const a=i/8*Math.PI*2+.20;
   ball(map,gold,Math.cos(a)*.78,.06,Math.sin(a)*.78,.05,.028,.05);
  }
  for(let i=0;i<10;i++){
   const a=i/10*Math.PI*2+.42;
   flower(map,p,Math.cos(a)*.92,.055,Math.sin(a)*.92,.11,i%3===0?p.pink:p.orange);
  }
 }
 {
  const pergola=landmarkRoot('mirador-lantern-canopy');
  for(const side of [-1,1]){
   const x=side*2.2;
   box(pergola,kit.wood,x,1.6,0,.16,3.20,.16);
   box(pergola,gold,x,3.24,0,.20,.06,.20);
   box(pergola,p.iron,x,2.86,0,.05,.10,.10);
  }
  const cableY=(u:number)=>3.06-Math.sin(u*Math.PI)*.34;
  for(let i=0;i<8;i++){
   const from=i/8,to=(i+1)/8,a=cableY(from),b=cableY(to);
   const seg=box(pergola,p.iron,-2.2+4.4*(from+to)/2,(a+b)/2,0,Math.hypot(.55,b-a),.03,.03);
   seg.rotation.z=Math.atan2(b-a,.55);
  }
  for(let i=0;i<5;i++){
   const x=-1.72+i*.86,u=(x+2.2)/4.4;
   kit.lantern(pergola,x,cableY(u)-.24,0,.15);
  }
 }

 // ── 2. MIRADOR DE LAS CASCADAS & CLOSE-UP MARIGOLD WATERFALLS (x: 19..34, z: -152..-134) ──
 const cascades=new T.Group();cascades.name='Mirador de las Cascadas';staticGroup.add(cascades);
 addFloor('Cascade overlook stone terrace',19.0,34.0,-152.0,-134.0,stone);
 box(cascades,p.orange,26.5,FLOOR_TOP+0.01,-143.0,1.8,0.02,16.5);
 kit.rail(cascades,19.15,FLOOR_TOP,-143.0,17.7,0.95,true);
 kit.rail(cascades,26.5,FLOOR_TOP,-151.85,14.7,0.95,false);
 kit.rail(cascades,33.85,FLOOR_TOP,-143.0,17.7,0.95,true);
 kit.streetLamp(cascades,20.8,FLOOR_TOP,-150.2,3.1,[-1,1]);
 kit.streetLamp(cascades,32.2,FLOOR_TOP,-150.2,3.1,[-1,1]);
 addRectSolid(solids,18.7,19.3,-152.2,-133.8,'Cascade overlook west rail');
 addRectSolid(solids,18.7,34.3,-152.3,-151.7,'Cascade overlook north rail');
 addRectSolid(solids,33.7,34.3,-152.2,-133.8,'Cascade overlook east rail');
 if(typeof document!=='undefined')sign(cascades,'CASCADAS DE CEMPASÚCHIL\nRío de Luz y Memoria',26.5,FLOOR_TOP+2.9,-151.6,4.2,0.72);
 for(const px of [22.2,30.8])for(const pz of [-150.4,-145.6]){
  kit.column(cascades,px,FLOOR_TOP,pz,3.5,0.22,stone);
  addRectSolid(solids,px-0.30,px+0.30,pz-0.30,pz+0.30,'Cascade pergola column');
 }
 papelBand(cascades,22.2,30.8,FLOOR_TOP+3.42,-150.44,[p.orange,p.yellow,p.pink],13,.34);
 papelBand(cascades,22.2,30.8,FLOOR_TOP+3.42,-145.56,[p.pink,p.orange,p.yellow],13,.34);
 for(const pz of [-150.4,-148.0,-145.6]){
  box(cascades,kit.wood,26.5,FLOOR_TOP+3.6,pz,9.4,0.18,0.20);
  for(let k=0;k<7;k++)flower(cascades,p,22.9+k*1.2,FLOOR_TOP+3.46,pz,0.14,k%2?p.orange:p.pink);
 }
 for(const [bx,bz] of [[21.0,-141.0],[32.0,-141.0]] as const){
  box(cascades,stone,bx,FLOOR_TOP+0.24,bz,0.72,0.48,2.1);
  box(cascades,gold,bx,FLOOR_TOP+0.50,bz,0.78,0.06,2.16);
  addRectSolid(solids,bx-0.44,bx+0.44,bz-1.12,bz+1.12,'Cascade viewing bench');
 }
 box(cascades,stone,26.5,FLOOR_TOP+0.44,-149.8,2.2,0.88,0.85);
 for(let c=0;c<5;c++){
  const cx=25.8+c*0.35;
  cylinder(cascades,p.cream,cx,FLOOR_TOP+1.02,-149.8,0.045,0.26);
  ball(cascades,emberGlow,cx,FLOOR_TOP+1.20,-149.8,0.055);
 }
 bouquet(cascades,p,26.5,FLOOR_TOP+1.05,-149.8,0.38);
 addRectSolid(solids,25.3,27.7,-150.3,-149.3,'Cascade offering altar');
 for(const [ux,uz] of [[20.5,-135.8],[32.5,-135.8],[20.5,-147.6],[32.5,-147.6]] as const){
  cylinder(cascades,stone,ux,FLOOR_TOP+0.36,uz,0.34,0.72);
  bouquet(cascades,p,ux,FLOOR_TOP+0.82,uz,0.44);
  addRectSolid(solids,ux-0.42,ux+0.42,uz-0.42,uz+0.42,'Cascade marigold urn');
 }

 const cliff=new T.Group();cliff.name='Close-up Cascadas de Cempasúchil';staticGroup.add(cliff);
 box(cliff,stone,9.2,UNDERWORLD_Y-2.4,-149.5,11.8,16.2,23.0);
 box(cliff,darkCobble,12.2,UNDERWORLD_Y-0.8,-147.5,7.4,7.2,19.0);
 box(cliff,stone,10.6,UNDERWORLD_Y+6.8,-155.5,9.6,12.5,11.0);
 box(cliff,darkCobble,13.6,UNDERWORLD_Y+3.6,-151.0,4.8,6.5,12.0);
 box(cliff,waterGlow,14.2,UNDERWORLD_Y-1.2,-146.5,6.8,0.3,16.0);
 box(cliff,waterGlow,13.4,UNDERWORLD_Y+4.2,-151.2,3.6,0.28,11.0);
 for(const [lx,ly,lz] of [[15.6,UNDERWORLD_Y+0.4,-138.8],[15.2,UNDERWORLD_Y+4.4,-145.8]] as const){
  cylinder(cliff,stone,lx,ly,lz,0.35,0.7);
  ball(cliff,emberGlow,lx,ly+0.55,lz,0.18);
 }
 const fallsGroup=new T.Group();fallsGroup.name='Animated close-up marigold falls';dynamicGroup.add(fallsGroup);
 // The cascade falls as petals from a stepped rock lip, with shallow basins below.
 const spillCount=220;
 const spill=new Float32Array(spillCount*3);
 const spillGeo=own(new T.BufferGeometry());
 spillGeo.setAttribute('position',new T.BufferAttribute(spill,3).setUsage(T.DynamicDrawUsage));
 const spillMaterial=own(new T.PointsMaterial({color:'#ffc15b',size:.24,toneMapped:false}));
 const spillMesh=new T.Points(spillGeo,spillMaterial);spillMesh.name='Cascade petal shower';
 spillMesh.frustumCulled=false;fallsGroup.add(spillMesh);
 const poseCascade=(time:number)=>{
  for(let i=0;i<spillCount;i++){
   const run=(i*.6180339+time*(.12+(i%7)*.011))%1;
   const end=16.75+(i%5)*.13;
   spill[i*3]=16.34+(end-16.34)*run+Math.sin(i*1.7+time*2)*.14;
   spill[i*3+1]=UNDERWORLD_Y+13.45-(14.15+(i%3)*.3)*run*run;
   spill[i*3+2]=-154.3+(i%6)*2.55+Math.sin(i*2.4+time)*.50;
  }
  spillGeo.attributes.position.needsUpdate=true;
 };
 poseCascade(0);
 for(let i=0;i<6;i++){
  const z=-154.3+i*2.55;
  box(cliff,stone,14.9,UNDERWORLD_Y+13.15,z,2.74,.44,1.85);
  const rim=mesh(cliff,new T.RingGeometry(.60,.65,16),emberGlow,16.1,UNDERWORLD_Y-1.025,z,1,1.48,1);
  rim.rotation.x=-Math.PI/2;
 }
 for(let k=0;k<12;k++){
  flower(cliff,p,15.5+(k%2)*0.8,UNDERWORLD_Y+0.3,-154.5+k*1.5,0.28,k%3===0?p.pink:p.orange);
 }

 // Cascades identity: the pavilion, basins and ofrenda that turn the overlook into a vigil.
 {
  const pavilion=landmarkRoot('cascades-vigil-pavilion');
  for(const sx of [-1,1])for(const sz of [-1,1]){
   box(pavilion,kit.wood,sx*1.5,1.36,sz*1.5,.16,2.72,.16);
   box(pavilion,kit.stone,sx*1.5,.14,sz*1.5,.30,.28,.30);
  }
  for(const sz of [-1,1])box(pavilion,kit.wood,0,2.78,sz*1.5,3.5,.16,.16);
  for(const sx of [-1,1])box(pavilion,kit.wood,sx*1.5,2.78,0,.16,.16,3.5);
  box(pavilion,kit.roof,0,3.02,0,3.9,.18,3.9);
  kit.eaveRing(pavilion,0,3.10,0,3.7,3.7);
  for(const sx of [-1,1]){kit.lantern(pavilion,sx*1.5,2.42,1.5,.15);box(pavilion,p.iron,sx*1.5,2.62,1.5,.03,.24,.03);}
  box(pavilion,stone,0,.24,-.55,1.66,.48,.60);
  box(pavilion,gold,0,.50,-.55,1.72,.06,.66);
  votiveRowX(pavilion,-.62,.52,-.55,5,.31,.24);
  cylinder(pavilion,stone,.42,.20,.55,.22,.40);
  bouquet(pavilion,p,.42,.46,.55,.30);
  garland(pavilion,-1.5,1.5,2.72,1.42,.20,9);
  papelBand(pavilion,-1.55,1.55,2.44,1.44,[p.orange,p.pink,p.yellow],9,.30);
 }
 {
  const basin=landmarkRoot('cascades-petal-basin');
  cylinder(basin,kit.stone,0,.10,0,.92,.20);
  cylinder(basin,stone,0,.30,0,.80,.40);
  mesh(basin,own(new T.TorusGeometry(.80,.055,5,20)),kit.stone,0,.52,0).rotation.x=Math.PI/2;
  cylinder(basin,waterGlow,0,.52,0,.72,.05);
  for(let i=0;i<6;i++){
   const a=i/6*Math.PI*2+.4;
   flower(basin,p,Math.cos(a)*.46,.56,Math.sin(a)*.46,.16,i%2?p.orange:p.yellow);
  }
  for(let i=0;i<3;i++){
   const a=i/3*Math.PI*2+1.1;
   votive(basin,Math.cos(a)*.86,.14,Math.sin(a)*.86,.22+i*.05);
  }
  for(let i=0;i<14;i++){
   const a=i*2.399963,rr=.55+((i*.37)%1)*1.15;
   const petal=box(basin,p.orange,Math.cos(a)*rr,.012,Math.sin(a)*rr,.10,.012,.05);
   petal.rotation.y=a;
  }
 }
 {
  const niche=landmarkRoot('cascades-ofrenda-niche');
  box(niche,kit.stone,0,.92,0,.52,1.84,1.90);
  box(niche,stone,0,.06,0,.60,.14,2.00);
  box(niche,p.terra,0,1.90,0,.58,.10,2.00);
  for(const sz of [-1,1])box(niche,kit.stone,-.02,.98,sz*.90,.46,1.72,.14);
  box(niche,p.dark,-.12,.90,0,.10,1.10,1.28);
  box(niche,kit.stone,-.10,.34,0,.26,.10,1.34);
  for(let i=0;i<4;i++)votive(niche,-.10,.39,-.48+i*.32,.24+(i%2)*.05);
  for(const sz of [-.42,.44]){
   box(niche,p.gold,-.06,1.02,sz,.04,.26,.20);
   box(niche,p.cream,0,1.02,sz,.02,.22,.16);
  }
  ball(niche,p.bread,-.04,.44,-.03,.13,.08,.13);
  ball(niche,p.bread,-.04,.44,.09,.11,.07,.11);
  for(let i=0;i<5;i++)flower(niche,p,-.16,.44,-.30+i*.15,.11,i%2?p.orange:p.pink);
  for(let i=0;i<5;i++)flower(niche,p,.02,1.86,-.80+i*.40,.12,i%2?p.orange:p.yellow);
 }
 {
  const drift=landmarkRoot('cascades-petal-drift');
  for(let i=0;i<12;i++){
   const a=i*2.399963,rr=.5+((i*.31)%1)*2.3;
   flower(drift,p,Math.cos(a)*rr,.06,Math.sin(a)*rr*.8,.15,i%3===0?p.pink:i%2?p.orange:p.yellow);
  }
  for(let i=0;i<26;i++){
   const a=i*2.399963,rr=.4+((i*.53)%1)*2.8;
   const petal=box(drift,p.orange,Math.cos(a)*rr,.012,Math.sin(a)*rr*.85,.10,.012,.05);
   petal.rotation.y=a;
  }
 }

 // ── 3. EXPANDED CALLE DE LOS ESPÍRITUS & PLAZA DE LOS TALLERES (x: 68.2..106.5, z: -163.5..-96.5) ──
 const street=new T.Group();street.name='Calle de los Espíritus';staticGroup.add(street);
 addFloor('Opera east gateway bridge',68.2,70.0,-121.0,-117.8,stone,false);
 floorRects.push({x0:68.0,x1:70.6,z0:-121.0,z1:-117.8,name:'Opera east gateway bridge walkable'});

 // Non-overlapping cobble plaza + building subfloors across x = 70.0..106.5, z = -163.5..-96.5
 addFloor('Spirit Street central artisan boulevard',70.0,93.5,-152.5,-107.5,darkCobble,false);
 addFloor('Spirit Street south-west court',70.0,74.5,-107.5,-96.5,darkCobble,false);
 addFloor('Shop customs subfloor',74.5,88.5,-107.5,-96.5,darkCobble,false);
 addFloor('Spirit Street south-east court',88.5,93.5,-107.5,-96.5,darkCobble,false);
 addFloor('Shop cafe subfloor',72.2,86.8,-163.5,-152.5,darkCobble,false);
 addFloor('North-west artisan corner',70.0,72.2,-163.5,-152.5,darkCobble,false);
 addFloor('North alley between cafe and workshop',86.8,89.5,-163.5,-152.5,darkCobble,false);
 addFloor('Shop workshop subfloor',89.5,102.5,-163.5,-152.5,darkCobble,false);
 addFloor('North-east plaza terrace',102.5,106.5,-163.5,-152.5,darkCobble,false);
 // East row workshop subfloors + sunlit alley floors (x = 93.5..106.5, z = -152.5..-107.5)
 addFloor('East south terrace',93.5,106.5,-108.8,-107.5,darkCobble,false);
 addFloor('Shop bakery subfloor',93.5,106.5,-121.2,-108.8,darkCobble,false);
 addFloor('Alley bakery to florist',93.5,106.5,-123.8,-121.2,darkCobble,false);
 addFloor('Shop flower-shop subfloor',93.5,106.5,-136.2,-123.8,darkCobble,false);
 addFloor('Alley florist to alebrije',93.5,106.5,-138.8,-136.2,darkCobble,false);
 addFloor('Shop alebrije subfloor',93.5,106.5,-151.2,-138.8,darkCobble,false);
 addFloor('East north terrace',93.5,106.5,-152.5,-151.2,darkCobble,false);

 // Continuous walkable rects covering the boulevard, alleys, and all 6 open workshops (0.6 m overlap absorbs the 0.25 m step inset)
 floorRects.push(
  {x0:70.0,x1:94.2,z0:-153.2,z1:-106.8,name:'Calle de los Espíritus walkable plaza'},
  {x0:70.0,x1:94.2,z0:-108.2,z1:-96.5,name:'Spirit Street south plaza walkable'},
  {x0:70.0,x1:94.2,z0:-163.5,z1:-151.8,name:'Spirit Street north artisan plaza walkable'},
  {x0:92.8,x1:106.5,z0:-163.5,z1:-106.8,name:'East workshops walkable row'},
 );

 // Marigold petal boulevard runners & Central Plaza Fountain / Bandstand Medallion
 box(street,p.orange,81.5,FLOOR_TOP+0.01,-130.0,2.4,0.02,42.0);
 box(street,p.orange,75.8,FLOOR_TOP+0.01,-119.4,11.6,0.02,1.6);
 cylinder(street,gold,81.5,FLOOR_TOP+0.02,-130.0,3.2,0.03);
 cylinder(street,stone,81.5,FLOOR_TOP+0.04,-130.0,2.6,0.03);
 cylinder(street,stone,81.5,FLOOR_TOP+0.42,-130.0,1.15,0.72);
 bouquet(street,p,81.5,FLOOR_TOP+0.96,-130.0,0.85);
 addRectSolid(solids,80.1,82.9,-131.4,-128.6,'Plaza de los Talleres marigold centerpiece');

 for(const lz of [-111.0,-121.0,-131.0,-141.0,-150.0]){
  kit.streetLamp(street,71.4,FLOOR_TOP,lz,3.4,[-1,1]);
  kit.streetLamp(street,91.8,FLOOR_TOP,lz,3.4,[-1,1]);
  addRectSolid(solids,71.05,71.75,lz-0.35,lz+0.35,'Spirit Street west lamp');
  addRectSolid(solids,91.45,92.15,lz-0.35,lz+0.35,'Spirit Street east lamp');
 }
 const pennantLines=new T.Group();pennantLines.name='Spirit Street supported pennant lines';street.add(pennantLines);
 const bannerColors=[p.pink,p.paperTeal,p.orange,p.yellow,p.purple];
 for(const [bi,bz] of [-112.0,-120.0,-128.0,-136.0,-144.0,-150.5].entries()){
  // Stone-set posts carry a sagged cable; the paper hangs from that same curve.
  for(const x of [71,92]){
   cylinder(pennantLines,stone,x,FLOOR_TOP+.11,bz,.23,.22);
   cylinder(pennantLines,kit.wood,x,FLOOR_TOP+2.6,bz,.048,5.20);
   ball(pennantLines,gold,x,FLOOR_TOP+5.2,bz,.080);
   addRectSolid(solids,x-.18,x+.18,bz-.18,bz+.18,'Spirit Street pennant mast');
  }
  const cableY=(u:number)=>FLOOR_TOP+5.14-Math.sin(u*Math.PI)*.48;
  for(let j=0;j<12;j++){
   const from=j/12,to=(j+1)/12,a=cableY(from),b=cableY(to);
   const cable=box(pennantLines,p.dark,71+21*(from+to)/2,(a+b)/2,bz,Math.hypot(21/12,b-a)+.02,.025,.025);
   cable.rotation.z=Math.atan2(b-a,21/12);
  }
  for(let k=0;k<13;k++){
   const bx=72.2+k*1.55;
   box(pennantLines,bannerColors[(k+bi)%bannerColors.length],bx,cableY((bx-71)/21)-.267,bz,0.68,0.56,0.04);
  }
 }
 // Perimeter wrought-iron guard rails around the expanded district edges
 kit.rail(street,70.15,FLOOR_TOP,-107.1,21.0,0.9,true);
 kit.rail(street,70.15,FLOOR_TOP,-142.2,42.4,0.9,true);
 kit.rail(street,81.75,FLOOR_TOP,-96.65,23.2,0.9,false);
 kit.rail(street,88.25,FLOOR_TOP,-163.35,36.2,.9,false);
 for(const [low,high] of [[-163.4,-153.2],[-146.8,-123.65],[-121.35,-107.6]])
  kit.rail(street,106.35,FLOOR_TOP,(low+high)/2,high-low,.9,true);
 kit.rail(street,100.0,FLOOR_TOP,-107.65,12.8,0.9,false);
 addRectSolid(solids,69.8,70.4,-117.8,-96.3,'Spirit Street west rail south');
 addRectSolid(solids,69.8,70.4,-163.7,-121.0,'Spirit Street west rail north');
 addRectSolid(solids,69.8,93.7,-96.8,-96.2,'Spirit Street south perimeter rail');
 addRectSolid(solids,69.8,106.7,-163.8,-163.2,'Spirit Street north perimeter rail');
 addRectSolid(solids,106.1,106.7,-163.7,-153.2,'Spirit Street east rail north gate');
 addRectSolid(solids,106.1,106.7,-146.8,-123.65,'Spirit Street east rail north of the court');
 addRectSolid(solids,106.1,106.7,-121.35,-107.3,'Spirit Street east rail south of the court');
 addRectSolid(solids,93.3,106.7,-107.8,-107.2,'Spirit Street south-east terrace rail');

 for(const bz of [-112.0,-125.0,-138.0,-148.0]){
  box(street,kit.wood,71.2,FLOOR_TOP+0.26,bz,0.68,0.48,1.9);
  box(street,gold,71.2,FLOOR_TOP+0.52,bz,0.74,0.05,1.96);
  addRectSolid(solids,70.75,71.65,bz-1.0,bz+1.0,'Spirit Street bench');
 }
 for(const pz of [-115.2,-129.5,-143.0]){
  cylinder(street,stone,71.2,FLOOR_TOP+0.36,pz,0.38,0.72);
  bouquet(street,p,71.2,FLOOR_TOP+0.84,pz,0.48);
  addRectSolid(solids,70.72,71.68,pz-0.48,pz+0.48,'Spirit Street marigold urn');
 }

 // Calle de los Espíritus identity: a workshop gateway, a bell tower, a candle chapel,
 // a flower market, a painted alebrije and a tiled fountain along one boulevard.
 {
  const gateway=landmarkRoot('street-gateway');
  for(const sz of [-1.5,1.5]){
   box(gateway,stone,0,.11,sz,.58,.22,.58);
   box(gateway,kit.plaster(shopPlasterColors[3]),0,1.90,sz,.44,3.60,.44);
   box(gateway,kit.stone,0,.42,sz,.50,.18,.50);
   box(gateway,gold,0,3.72,sz,.50,.10,.50);
  }
  const arch=mesh(gateway,archWallGeo(3.5,2.40,2.7,2.0,0.34),kit.plaster(shopPlasterColors[3]),0,3.60,0);
  arch.rotation.y=Math.PI/2;arch.name='Workshop gateway arch';
  mesh(gateway,archFrameGeo(2.7,2.0,0.20,0.16),kit.stone,0,2.40,0).rotation.y=Math.PI/2;
  box(gateway,kit.stone,0,4.86,.05,3.9,.20,.72);
  box(gateway,p.terra,0,4.74,-.30,3.5,.10,.14);
  if(typeof document!=='undefined')sign(gateway,'CALLE DE LOS ESPÍRITUS\nBarrio de los Talleres',0,5.16,-.10,3.3,.62,-Math.PI/2);
  for(const sz of [-.9,.9]){kit.lantern(gateway,0,3.10,sz,.16);cylinder(gateway,p.iron,0,3.34,sz,.018,.42);}
  garland(gateway,-1.7,1.7,3.96,-.34,.24,9);
  votiveRowX(gateway,-1.0,.12,-1.62,5,.44,.24);
 }
 {
  const tower=landmarkRoot('street-bell-tower');
  const wall=kit.plaster(shopPlasterColors[3]);
  box(tower,kit.stone,0,.16,0,2.94,.32,2.94);
  box(tower,stone,0,.38,0,2.62,.20,2.62);
  box(tower,wall,0,4.50,0,2.50,8.50,2.50);
  for(const sx of [-1,1])for(const sz of [-1,1]){
   box(tower,kit.stone,sx*1.20,4.50,sz*1.20,.26,8.50,.26);
   box(tower,p.terra,sx*1.24,3.10,sz*1.24,.30,.16,.30);
  }
  for(const y of [3.05,6.10,8.62]){
   box(tower,kit.stone,0,y,0,2.72,.18,2.72);
   box(tower,gold,0,y+.10,0,2.60,.06,2.60);
  }
  for(const [ax,az,ry] of [[0,-1.26,0],[0,1.26,Math.PI],[-1.26,0,Math.PI/2],[1.26,0,-Math.PI/2]] as const){
   const frame=new T.Group();frame.position.set(ax,0,az);frame.rotation.y=ry;tower.add(frame);
   mesh(frame,archWallGeo(1.9,2.05,1.15,1.45,0.22),wall,0,8.78,0);
   mesh(frame,archFrameGeo(1.15,1.45,0.14,0.10),kit.stone,0,8.78,.02);
   box(frame,p.dark,0,9.72,0,1.9,.24,.10);
  }
  const bell=cylinder(tower,gold,0,9.30,0,.42,.72);
  bell.name='Bronze bell of the recuerdos';
  cylinder(tower,gold,0,9.70,0,.20,.10);
  box(tower,p.iron,0,9.92,0,2.1,.10,.10);
  box(tower,kit.roof,0,10.10,0,3.0,.22,3.0);
  kit.eaveRing(tower,0,10.20,0,2.8,2.8);
  kit.dome(tower,0,10.28,0,.82,p.teal,kit.stone);
  for(const sx of [-1,1]){
   kit.wallLamp(tower,sx*1.30,2.10,.90,.34);
   votive(tower,sx*1.36,.38,1.36,.26);
  }
  votiveRowX(tower,-1.2,.38,1.36,5,.60,.24);
  garland(tower,-1.24,1.24,2.86,1.30,.20,8);
 }
 {
  const chapel=landmarkRoot('street-candle-chapel');
  const wall=kit.plaster(shopPlasterColors[4]);
  box(chapel,kit.stone,0,.03,0,3.0,.08,2.6);
  box(chapel,wall,0,1.50,-1.15,3.0,3.0,.30);
  for(const sx of [-1,1])box(chapel,wall,sx*1.35,1.50,0,.30,3.0,2.6);
  box(chapel,kit.stone,0,3.06,0,3.5,.16,3.1);
  box(chapel,kit.roof,0,3.18,0,3.7,.18,3.3);
  kit.eaveRing(chapel,0,3.26,0,3.5,3.5);
  const front=mesh(chapel,archWallGeo(3.0,3.0,1.9,2.15,0.30),wall,0,0,1.15);
  front.name='Candle chapel entrance arch';
  mesh(chapel,archFrameGeo(1.9,2.15,0.18,0.12),kit.stone,0,0,1.30);
  kit.lantern(chapel,0,2.44,1.28,.15);
  box(chapel,kit.stone,0,.50,-.62,2.05,1.0,.56);
  box(chapel,gold,0,1.02,-.62,2.12,.06,.62);
  box(chapel,kit.stone,0,.30,-.14,2.4,.60,.30);
  votiveRowX(chapel,-.72,1.06,-.62,9,.18,.20);
  votiveRowX(chapel,-.86,.62,-.14,9,.21,.28);
  for(const pz of [-.98,-.66,-.34]){box(chapel,p.gold,0,1.88,pz,.10,.30,.24);box(chapel,p.cream,-.07,1.88,pz,.02,.24,.18);}
  garland(chapel,-.95,.95,1.72,-.40,.22,9);
  for(let i=0;i<5;i++)flower(chapel,p,-.80+i*.40,1.14,-.52,.12,i%2?p.orange:p.pink);
  for(const sx of [-1,1])flower(chapel,p,sx*1.10,.30,1.00,.15,p.orange);
  if(typeof document!=='undefined')sign(chapel,'CAPILLA DE LAS VELAS',0,3.48,1.02,2.5,.42);
 }
 {
  // Flower-and-bread market filling the previously bare north-east terrace.
  const market=landmarkRoot('street-market-arcade');
  const stall=(lx:number,lz:number,goods:'flower'|'bread',awning:T.Material)=>{
   box(market,kit.wood,lx,.52,lz,1.20,1.04,.70);
   box(market,kit.stone,lx,1.06,lz,1.28,.06,.78);
   box(market,kit.wood,lx,.06,lz,1.20,.12,.70);
   for(const sz of [-.26,.26])box(market,kit.wood,lx,.44,lz+sz,.16,.88,.10);
   for(let i=0;i<5;i++){
    const gx=lx-.44+i*.22;
    if(goods==='bread'){ball(market,p.bread,gx,1.16,lz,.13,.075,.13);ball(market,p.cream,gx,1.21,lz,.06,.035,.06);}
    else{flower(market,p,gx,1.14,lz,.12,i%2?p.orange:p.pink);}
   }
   // One post at the street edge; the awning climbs to the workshop wall behind it.
   box(market,kit.wood,lx-.64,1.30,lz,.11,2.30,.11);
   const canopy=box(market,awning,lx,2.42,lz,.92,.10,2.60);
   canopy.rotation.z=.20;
   for(let i=0;i<4;i++){
    const stripe=box(market,i%2?p.gold:awning,lx+i*.22,2.30+i*.045,lz-.98+i*.65,.24,.09,.34);
    stripe.rotation.z=.20;
   }
   for(let i=0;i<3;i++)flower(market,p,lx-.20,1.16,lz-.30+i*.30,.10,i%2?p.yellow:p.orange);
  };
  stall(1.1,-2.0,'flower',p.rose);
  stall(1.1,2.2,'bread',p.ochre);
  // Crates of blooms and a candle shelf along the terrace wall.
  for(let i=0;i<4;i++){
   box(market,kit.wood,-.40,.24,-3.00+i*.62,.52,.48,.48);
   for(let k=0;k<3;k++)flower(market,p,-.40+(k-1)*.13,.52,-3.00+i*.62,.11,(i+k)%2?p.orange:p.pink);
  }
  box(market,kit.stone,-.30,.44,3.10,.44,.88,.52);
  votiveRowZ(market,-.30,.90,2.88,4,.14,.22);
  garland(market,-1.30,1.30,2.62,0,.22,11);
 }

 // A painted spirit-creature on a plinth, the north alley's small reward for turning the corner.
 {
  const plinth=landmarkRoot('street-alebrije-plinth');
  box(plinth,kit.stone,0,.42,0,1.30,.84,1.30);
  box(plinth,gold,0,.86,0,1.40,.05,1.40);
  box(plinth,stone,0,.06,0,1.52,.12,1.52);
  ball(plinth,p.teal,0,1.22,0,.40,.30,.58);
  ball(plinth,p.teal,0,1.16,-.42,.26,.22,.26);
  ball(plinth,p.pink,0,1.52,.42,.26,.24,.28);
  box(plinth,p.pink,0,1.46,.66,.20,.14,.18);
  for(const sx of [-1,1]){
   mesh(plinth,own(new T.ConeGeometry(.058,.30,6)),p.gold,sx*.13,1.74,.40);
   box(plinth,p.pink,sx*.30,1.58,-.06,.24,.10,.42).rotation.z=sx*.42;
   box(plinth,p.teal,sx*.22,.94,.30,.12,.62,.14);
   box(plinth,p.teal,sx*.22,.94,-.30,.12,.62,.14);
   ball(plinth,emberGlow,sx*.10,1.60,.62,.028,.032,.028);
  }
  cylinder(plinth,p.teal,0,1.42,-.62,.055,.62);
  ball(plinth,p.pink,0,1.72,-.70,.10,.10,.10);
  for(const [sx,sz] of [[-.30,.16],[.24,-.10],[.06,.30]] as const)ball(plinth,p.yellow,sx,1.40,sz,.055,.045,.055);
  for(const sx of [-1,1]){cylinder(plinth,p.iron,sx*.62,.24,.62,.05,.48);votive(plinth,sx*.62,.50,.62,.24);}
  garland(plinth,-.60,.60,1.94,0,.16,7);
 }

 // The tiled plaza fountain gains its candle ring, tile wash and petal apron.
 {
  const fountain=landmarkRoot('street-fountain');
  for(let i=0;i<8;i++){
   const a=i/8*Math.PI*2+.39;
   box(fountain,p.terra,Math.cos(a)*2.72,.05,Math.sin(a)*2.72,.46,.03,.46).rotation.y=a;
   votive(fountain,Math.cos(a)*2.18,.09,Math.sin(a)*2.18,.22+(i%3)*.05);
   flower(fountain,p,Math.cos(a)*1.58,.07,Math.sin(a)*1.58,.13,i%2?p.orange:p.yellow);
  }
  for(let i=0;i<24;i++){
   const a=i*2.399963,rr=1.35+((i*.29)%1)*1.30;
   const petal=box(fountain,p.orange,Math.cos(a)*rr,.075,Math.sin(a)*rr,.11,.012,.05);
   petal.rotation.y=a;
  }
 }

 // Loose petals down the boulevard: one instanced draw, the street's quiet festival texture.
 {
  const paseo=landmarkRoot('street-petal-boulevard');
  petalDrift(paseo,180,(i:number)=>{
   const u=(i*.6180339887)%1,v=(i*.7548776662)%1;
   const lane=u<.62?1.30:2.90,side=i%2===0?-1:1;
   return [side*(lane*(.35+v*.65)),.012,-30+v*41];
  });
  for(let i=0;i<9;i++){
   const lane=i%2?1.25:3.35,side=i%4<2?-1:1;
   flower(paseo,p,side*lane,.055,-28+i*4.2,.14,i%3===0?p.pink:p.orange);
  }
 }

 // Lantern Court joins the east alley between the bakery and florist.
 const lanternCourt=new T.Group();lanternCourt.name='Patio de los Faroles';staticGroup.add(lanternCourt);
 lanternCourt.position.set(106.5,FLOOR_TOP,-122.5);
 lanternCourt.rotation.y=-Math.PI/2;
 addFloor('Lantern Court stone floor',106.5,121,-134.5,-110.5,stone,false);
 floorRects.push({x0:106,x1:121,z0:-134.5,z1:-110.5,name:'Lantern Court walkable terrace'});
 const courtSolid=(x0:number,x1:number,z0:number,z1:number,name:string)=>
  addRectSolid(solids,106.5-z1,106.5-z0,-122.5+x0,-122.5+x1,name);
 box(lanternCourt,p.terra,0,.012,-3.0,1.8,.025,5.98);
 for(const [x,z,length,along] of [
  [-11.85,-7.25,14.15,true],[11.85,-7.25,14.15,true],[0,-14.35,23.7,false],
  [-6.61,-.18,10.45,false],[6.61,-.18,10.45,false],
 ] as const){
  kit.rail(lanternCourt,x,0,z,length,.94,along);
  const halfX=along?.26:length/2,halfZ=along?length/2:.26;
  courtSolid(x-halfX,x+halfX,z-halfZ,z+halfZ,'Lantern Court edge rail');
 }
 for(const [x,z] of [[-9.8,-2],[9.8,-2],[-9.8,-12.5],[9.8,-12.5]]){
  kit.streetLamp(lanternCourt,x,0,z,3.3,[-1,1]);
  courtSolid(x-.24,x+.24,z-.24,z+.24,'Lantern Court lamp footing');
 }
 for(const x of [-5.2,5.2]){
  const z=-9.55;
  for(const side of [-1,1])for(const depth of [0,-1.54]){
   const px=x+side*1.45,pz=z+depth;
   box(lanternCourt,kit.wood,px,1.35,pz,.16,2.70,.16);
   courtSolid(px-.09,px+.09,pz-.09,pz+.09,'Lantern Court canopy post');
  }
  box(lanternCourt,kit.wood,x,2.68,z-.77,3.2,.16,1.85);
  box(lanternCourt,x<0?p.purple:p.paperTeal,x,2.80,z-.77,3.62,.12,2.2);
  box(lanternCourt,kit.wood,x,.53,z-.27,2.6,1.06,.48);
  box(lanternCourt,stone,x,1.07,z-.27,2.73,.09,.55);
  courtSolid(x-1.36,x+1.36,z-.57,z+.02,'Lantern Court food stall counter');
  for(let i=0;i<4;i++)ball(lanternCourt,p.bread,x+(i-1.5)*.46,1.20,z-.28,.16,.11,.14);
  box(lanternCourt,p.iron,x,2.42,z-.18,.03,.48,.03);
  box(lanternCourt,p.flame,x,2.11,z-.18,.13,.20,.13);
  box(lanternCourt,p.iron,x,2.23,z-.18,.20,.07,.20);
  box(lanternCourt,p.iron,x,1.99,z-.18,.20,.07,.20);
  if(typeof document!=='undefined')sign(lanternCourt,x<0?'CHOCOLATE CALIENTE':'PAN DE MUERTO',x,2.20,z+.06,2.4,.36);
 }
 if(typeof document!=='undefined')sign(lanternCourt,'PATIO DE LOS FAROLES',0,2.93,-.74,3.05,.44);
 for(const x of [-1.78,1.78]){
  box(lanternCourt,kit.wood,x,1.48,-.78,.16,2.96,.18);
  courtSolid(x-.1,x+.1,-.87,-.69,'Lantern Court sign post');
 }
 box(lanternCourt,kit.wood,0,2.94,-.78,3.72,.12,.14);

 // Patio de los Faroles identity: iron lanterns at every height, chocolate and pan de muerto,
 // a wishing well and twin marigold pyramids flanking the way in.
 {
  const tree=landmarkRoot('court-lantern-tree');
  cylinder(tree,stone,0,.08,0,.56,.16);
  cylinder(tree,p.iron,0,1.95,0,.075,3.90);
  for(let i=0;i<6;i++){
   const a=i/6*Math.PI*2+.32,h=1.90+i*.30,reach=.92-i*.06;
   const arm=box(tree,p.iron,Math.cos(a)*reach*.5,h,Math.sin(a)*reach*.5,reach,.05,.05);
   arm.rotation.y=-a;
   kit.lantern(tree,Math.cos(a)*reach,h-.34,Math.sin(a)*reach,.17);
  }
  ball(tree,gold,0,4.02,0,.09);
  for(let i=0;i<8;i++){
   const a=i/8*Math.PI*2;
   votive(tree,Math.cos(a)*.44,.16,Math.sin(a)*.44,.22+(i%3)*.05);
  }
  for(let i=0;i<12;i++){
   const a=i*2.399963,rr=.55+((i*.41)%1)*1.05;
   flower(tree,p,Math.cos(a)*rr,.09,Math.sin(a)*rr,.12,i%3===0?p.pink:p.orange);
  }
  bloomDrift(tree,0,0,64,1.9,41);
 }
 {
  const well=landmarkRoot('court-wishing-well');
  cylinder(well,kit.stone,0,.10,0,.92,.20);
  cylinder(well,stone,0,.50,0,.72,1.00);
  mesh(well,own(new T.TorusGeometry(.72,.07,6,22)),kit.stone,0,1.00,0).rotation.x=Math.PI/2;
  cylinder(well,waterGlow,0,.96,0,.60,.05);
  for(let i=0;i<5;i++){
   const a=i/5*Math.PI*2+.5;
   flower(well,p,Math.cos(a)*.38,1.00,Math.sin(a)*.38,.13,i%2?p.orange:p.yellow);
  }
  for(const sx of [-1,1]){
   box(well,kit.wood,sx*.66,1.60,0,.12,2.20,.12);
   box(well,kit.stone,sx*.66,2.72,0,.20,.10,.20);
  }
  box(well,kit.wood,0,2.78,0,1.60,.12,.14);
  box(well,kit.roof,0,2.94,0,1.90,.16,.90);
  kit.eaveRing(well,0,3.02,0,1.70,1.70);
  cylinder(well,p.iron,0,2.10,0,.018,1.30);
  cylinder(well,p.wood,0,1.32,0,.13,.22);
  cylinder(well,p.gold,0,1.44,0,.145,.04);
  for(const sz of [-1,1])votive(well,0,1.04,sz*.62,.24);
  votive(well,.52,1.04,0,.20);
 }
 {
  const pyramids=landmarkRoot('court-marigold-pyramids');
  for(const offset of [-6.5,6.5]){
   cylinder(pyramids,kit.stone,0,.09,offset,.78,.18);
   for(let tier=0;tier<3;tier++){
    const y=.24+tier*.26,r=.66-tier*.17,count=8-tier*2;
    cylinder(pyramids,p.terra,0,y-.06,offset,r+.04,.10);
    for(let i=0;i<count;i++){
     const a=i/count*Math.PI*2+tier*.4;
     flower(pyramids,p,Math.cos(a)*r,y+.06,offset+Math.sin(a)*r,.15,i%2?p.orange:p.yellow);
    }
   }
   votive(pyramids,0,.30,offset,.34);
   cylinder(pyramids,p.gold,0,1.02,offset,.10,.05);
  }
 }
 {
  const strings=landmarkRoot('court-lantern-strings');
  papelBand(strings,-2.4,2.4,2.34,0,[p.purple,p.paperTeal,p.rose],11,.32);
  for(const sx of [-1.15,1.15]){
   const z0=-5.0,z1=5.0,span=z1-z0;
   for(let i=0;i<10;i++){
    const from=i/10,to=(i+1)/10;
    const y0=2.62-Math.sin(from*Math.PI)*.30,y1=2.62-Math.sin(to*Math.PI)*.30;
    const seg=box(strings,p.iron,sx,(y0+y1)/2,z0+span*(from+to)/2,.03,Math.hypot(span/10,y1-y0),.03);
    seg.rotation.x=Math.atan2(y1-y0,span/10);
   }
   for(let i=0;i<4;i++){
    const u=(i+.5)/4,z=z0+span*u;
    kit.lantern(strings,sx,2.62-Math.sin(u*Math.PI)*.30-.26,z,.15);
   }
  }
 }

 // ── Panteón de las Flores: connected candlelit family cemetery hill ──
 addFloor('Marigold Cemetery Hill',90,124,-162,-136,stone,false);
 addFloor('Cemetery path connection from Calle de los Espíritus',100,112,-157,-151,darkCobble,false);
 floorRects.push({x0:90,x1:124,z0:-162,z1:-136,name:'Marigold Cemetery Hill walkable'});
 floorRects.push({x0:100,x1:112,z0:-157,z1:-151,name:'Cemetery path connection'});
 const cemetery=landmarkRoot('panteon-family-graves');
 box(cemetery,p.terra,0,.03,1.5,1.35,.06,20);
 for(const [i,z] of [-6,-2,2,6].entries()){
  const x=i%2?-5.4:5.4;
  box(cemetery,p.cream,x,.36,z,1.55,.58,.36);
  box(cemetery,p.gold,x,.68,z,1.38,.07,.27);
  box(cemetery,p.terra,x,.91,z-.08,.12,.42,.12);
  box(cemetery,p.flame,x-.42,.43,z-.3,.10,.18,.10);
  for(let k=0;k<3;k++)box(cemetery,k%2?p.yellow:p.orange,x-.25+k*.25,.09,z+.35,.10,.035,.12);
 }
 const entry=landmarkRoot('panteon-memory-arch');
 box(entry,kit.stone,-1.65,1.35,0,.28,2.7,.28);
 box(entry,kit.stone,1.65,1.35,0,.28,2.7,.28);
 for(let i=0;i<6;i++){
  const a=Math.PI-i*Math.PI/5;
  const b=box(entry,kit.stone,Math.cos(a)*1.65,2.45+Math.sin(a)*.68,0,.48,.30,.28);
  b.rotation.z=a-Math.PI/2;
 }
 for(let i=0;i<6;i++)box(entry,i%3?p.orange:p.yellow,-1.5+i*.6,.08,.20,.18,.035,.16);

 // ── 4. SIX RECREATED GRAND TWO-STOREY OPEN COLONIAL WORKSHOPS & HALLS ──
 type ShopSpec={
  id:'customs'|'bakery'|'flower-shop'|'alebrije-gallery'|'cafe'|'workshop';
  title:string;
  cx:number;
  cz:number;
  rotY:number;
  w:number;
  d:number;
  color:string;
  keeperColor:T.Material;
  keeperVariant:number;
  role:ResidentRole;
  isCafe?:boolean;
 };
 const shops:ShopSpec[]=[
  {id:'customs',title:'PABELLÓN DE RECUERDOS\nAduana de la Memoria',cx:81.5,cz:-102.0,rotY:Math.PI,w:14.0,d:11.0,color:shopPlasterColors[3],keeperColor:p.purple,keeperVariant:1,role:'archivist'},
  {id:'bakery',title:'PANADERÍA DE RECUERDOS\nPan de Muerto y Horno',cx:100.0,cz:-115.0,rotY:-Math.PI/2,w:12.4,d:13.0,color:shopPlasterColors[0],keeperColor:p.ochre,keeperVariant:0,role:'baker'},
  {id:'flower-shop',title:'FLORERÍA DEL CEMPASÚCHIL\nOfrendas y Ramilletes',cx:100.0,cz:-130.0,rotY:-Math.PI/2,w:12.4,d:13.0,color:shopPlasterColors[1],keeperColor:p.rose,keeperVariant:4,role:'florist'},
  {id:'alebrije-gallery',title:'GALERÍA DE ALEBRIJES\nTaller de Espíritus Pintados',cx:100.0,cz:-145.0,rotY:-Math.PI/2,w:12.4,d:13.0,color:shopPlasterColors[2],keeperColor:p.teal,keeperVariant:2,role:'painter'},
  {id:'cafe',title:'CAFÉ DEL REENCUENTRO\nChocolate, Guitarra y Canto',cx:79.5,cz:-158.0,rotY:0,w:14.6,d:11.0,color:shopPlasterColors[4],keeperColor:p.rose,keeperVariant:7,role:'guitarist',isCafe:true},
  {id:'workshop',title:'TALLER DE MÁSCARAS Y VELAS\nArtesanía del Mictlán',cx:100.0,cz:-157.8,rotY:-Math.PI/2,w:11.4,d:13.0,color:shopPlasterColors[5],keeperColor:p.teal,keeperVariant:3,role:'maskmaker'},
 ];

 const toWorld=(cx:number,cz:number,rotY:number,lx:number,lz:number):[number,number]=>{
  const c=Math.cos(rotY),s=Math.sin(rotY);
  return [cx+lx*c+lz*s,cz-lx*s+lz*c];
 };
 const addLocalSolid=(cx:number,cz:number,rotY:number,lx0:number,lx1:number,lz0:number,lz1:number,label:string)=>{
  const pts=[
   toWorld(cx,cz,rotY,lx0,lz0),
   toWorld(cx,cz,rotY,lx1,lz0),
   toWorld(cx,cz,rotY,lx0,lz1),
   toWorld(cx,cz,rotY,lx1,lz1),
  ];
  const xs=pts.map(pt=>pt[0]),zs=pts.map(pt=>pt[1]);
  addRectSolid(solids,Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),label);
 };

 const addPropForRole=(parent:T.Group,role:ResidentRole)=>{
  if(role==='baker'){
   box(parent,p.wood,0,-.22,.22,.16,.56,.03);
   ball(parent,p.ochre,0,-.22,.32,.14,.07,.14);
  }else if(role==='florist'){
   bouquet(parent,p,0,-.20,.14,.28);
  }else if(role==='painter'){
   cylinder(parent,p.woodLight,0,-.22,.08,.16,.025);
   ball(parent,p.pink,.05,-.20,.12,.04,.02,.04);
   ball(parent,p.paperTeal,-.05,-.20,.10,.04,.02,.04);
  }else if(role==='archivist'){
   box(parent,p.gold,0,-.22,.14,.26,.32,.04);
   box(parent,p.cream,0,-.22,.16,.22,.26,.02);
  }else if(role==='guitarist'){
   ball(parent,p.woodLight,0,-.12,.22,.16,.20,.05);
   ball(parent,p.woodLight,0,.04,.22,.12,.14,.05);
   box(parent,p.wood,-.14,.18,.22,.04,.34,.03).rotation.z=.58;
  }else if(role==='maskmaker'){
   ball(parent,p.rose,0,-.22,.12,.11,.14,.05);
   ball(parent,p.gold,0,-.22,.16,.04,.04,.02);
  }else if(role==='musician-violin'){
   ball(parent,p.woodLight,-.06,-.02,.18,.09,.14,.04);
   box(parent,p.wood,-.12,.14,.18,.03,.24,.025).rotation.z=.45;
  }else if(role==='musician-accordion'){
   box(parent,p.rose,0,-.06,.20,.24,.20,.12);
   box(parent,p.cream,0,-.06,.26,.16,.16,.02);
  }else if(role==='stroll-lantern'){
   cylinder(parent,p.gold,0,-.24,.10,.08,.18);
   ball(parent,emberGlow,0,-.24,.10,.06,.09,.06);
  }else if(role==='stroll-basket'){
   cylinder(parent,p.ochre,0,-.22,.08,.14,.16);
   bouquet(parent,p,0,-.12,.08,.18);
  }
 };

 for(const [idx,s] of shops.entries()){
  const hw=s.w/2,hd=s.d/2,hallH=8.8; // True soaring double-height 2-storey open interior!
  const shell=new T.Group();shell.name=`Colonial shop ${s.id}`;
  shell.position.set(s.cx,FLOOR_TOP,s.cz);shell.rotation.y=s.rotY;
  staticGroup.add(shell);

  // Raised timber floor inside the entire big building
  box(shell,kit.wood,0,0.0125,0,s.w-0.4,0.025,s.d-0.4).name=`Shop timber floor ${s.id}`;
  box(shell,p.orange,0,0.035,1.2,2.8,0.02,s.d-3.2);

  const wallMat=kit.plaster(s.color);
  const doorW=5.2,doorH=4.2,wingW=(s.w-doorW)/2;
  // Double-height 8.8 m perimeter walls (NO sealed dummy box on top — real open 2-storey hall!)
  box(shell,wallMat,0,hallH/2,-hd+0.15,s.w,hallH,0.30);
  box(shell,wallMat,-hw+0.15,hallH/2,0,0.30,hallH,s.d);
  box(shell,wallMat,hw-0.15,hallH/2,0,0.30,hallH,s.d);
  box(shell,wallMat,-hw+wingW/2,hallH/2,hd-0.15,wingW,hallH,0.30);
  box(shell,wallMat,hw-wingW/2,hallH/2,hd-0.15,wingW,hallH,0.30);
  const frontArch=mesh(shell,archWallGeo(doorW+0.4,hallH,doorW,doorH,0.32),wallMat,0,0,hd-0.15);
  frontArch.name=`Shop entrance arch ${s.id}`;
  mesh(shell,archFrameGeo(doorW,doorH,0.22,0.16),kit.stone,0,0,hd+0.04);
  kit.wallLamp(shell,-doorW/2-0.7,3.1,hd+0.04,0.48);
  kit.wallLamp(shell,doorW/2+0.7,3.1,hd+0.04,0.48);
  if(typeof document!=='undefined')sign(shell,s.title,0,4.85,hd+0.12,4.8,0.88);

  // Real Upper Interior Gallery Mezzanine (y = 4.6 m along back & side walls) overlooking the workshop floor!
  box(shell,kit.wood,0,4.6,-hd+1.5,s.w-0.8,0.18,2.6).name=`Shop upper mezzanine ${s.id}`;
  box(shell,gold,0,5.25,-hd+2.7,s.w-0.9,0.08,0.08);
  for(let rx=-hw+1.0;rx<=hw-1.0;rx+=0.9)cylinder(shell,p.iron,rx,4.95,-hd+2.7,0.025,0.65);
  for(const side of [-1,1]){
   box(shell,kit.wood,side*(hw-1.35),4.6,0.4,2.2,0.18,s.d-2.8);
   box(shell,gold,side*(hw-2.4),5.25,0.4,0.08,0.08,s.d-2.8);
   for(let rz=-hd+3.0;rz<=hd-1.4;rz+=1.0)cylinder(shell,p.iron,side*(hw-2.4),4.95,rz,0.025,0.65);
  }
  // Open-beam timber ceiling + Pitched Colonial Barrel-Tile Roof & Rooftop Lantern Cupola
  box(shell,p.cream,0,hallH-0.10,0,s.w-0.4,0.16,s.d-0.4);
  for(let bz=-hd+1.8;bz<=hd-1.8;bz+=2.2)box(shell,kit.wood,0,hallH-0.28,bz,s.w-0.5,0.22,0.28);
  box(shell,kit.roof,0,hallH+0.16,0,s.w+0.5,0.22,s.d+0.5);
  kit.eave(shell,0,hallH+0.10,hd+0.25,s.w+0.8,0,0.85);
  box(shell,kit.stone,0,8.08,hd+.032,s.w-.2,.22,.27);
  box(shell,p.gold,0,8.22,hd+.058,s.w-.4,.066,.12);
  // The storefronts share local materials and have their own roof silhouettes.
  if(s.id==='customs'||s.id==='alebrije-gallery'){
   kit.dome(shell,0,hallH+.3,0,1.5,s.id==='customs'?p.teal:p.rose,kit.stone);
  }else if(s.id==='bakery'||s.id==='cafe'){
   for(const side of [-1,1]){
    box(shell,wallMat,side*(hw-1.28),hallH+.64,hd-1.04,2.3,.91,2.1);
    box(shell,p.terra,side*(hw-1.28),hallH+1.16,hd-1.04,2.42,.18,2.22);
   }
  }else{
   for(const side of [-1,1])kit.dome(shell,side*(hw-2.05),hallH+.28,-.55,.93,s.id==='flower-shop'?p.orange:p.teal,kit.stone);
  }
  for(const side of [-1,1]){
   const x=side*(hw-.72);
   box(shell,kit.stone,x,4.51,hd+.077,.36,8.70,.21);
   box(shell,p.gold,x,7.88,hd+.163,.48,.18,.10);
   box(shell,p.terra,side*(doorW/2+(wingW-.48)/2),1.12,hd+.018,wingW-.48,.14,.11);
  }
  // Lattice and tile panels sit against a wall, above the aisles.
  for(const side of [-1,1]){
   box(shell,p.terra,side*(hw-.33),1.16,0,.052,.55,s.d-.84);
   box(shell,kit.stone,side*(hw-.305),1.46,0,.036,.10,s.d-.86);
   for(const z of [-hd*.42,0,hd*.42]){
    for(const rib of [-.37,0,.37])box(shell,kit.wood,side*(hw-.26),2.45,z+rib,.04,1.38,.045);
    box(shell,gold,side*(hw-.25),2.45,z,.048,.046,1.17);
   }
  }

  // Tall glowing upper-storey arched windows on front & side walls + lower facade colonnade portales
  // Upper storey: every workshop hangs its own window pattern over the street.
  const frontWindows:{x:number;w:number;h:number;opts:{balcony?:boolean;shutters?:boolean;grille?:boolean;dark?:boolean}}[]=
   s.id==='customs'?[{x:-hw*.55,w:1.3,h:2.0,opts:{balcony:true,shutters:true}},{x:hw*.55,w:1.3,h:2.0,opts:{balcony:true,shutters:true}}]
   :s.id==='alebrije-gallery'?[{x:-hw*.55,w:1.45,h:2.2,opts:{dark:true}},{x:hw*.55,w:1.45,h:2.2,opts:{dark:true}}]
   :s.id==='cafe'?[{x:-hw*.52,w:1.25,h:1.9,opts:{balcony:true}},{x:hw*.52,w:1.25,h:1.9,opts:{balcony:true}}]
   :s.id==='workshop'?[{x:-hw+2.0,w:1.15,h:1.8,opts:{grille:true}},{x:0,w:1.15,h:1.8,opts:{grille:true}},{x:hw-2.0,w:1.15,h:1.8,opts:{grille:true}}]
   :[{x:-hw+2.2,w:1.25,h:1.95,opts:{balcony:true,shutters:true}},{x:0,w:1.25,h:1.95,opts:{balcony:true}},{x:hw-2.2,w:1.25,h:1.95,opts:{balcony:true,shutters:true}}];
  for(const win of frontWindows)kit.window(shell,win.x,5.9,hd+0.04,win.w,win.h,win.opts);
  if(s.id==='cafe'){
   kit.rail(shell,0,5.02,hd+0.86,doorW+3.6,.78,false);
   box(shell,p.terra,0,4.92,hd+0.80,doorW+3.4,.14,.34);
  }
  if(s.id==='flower-shop'){
   for(const win of frontWindows){
    box(shell,p.terra,win.x,4.62,hd+0.30,win.w+.5,.30,.46);
    for(let i=0;i<3;i++)flower(shell,p,win.x-.34+i*.34,4.83,hd+0.30,.14,i%2?p.orange:p.pink);
   }
  }
  for(const side of [-1,1]){
   for(const wz of [-hd*0.42,0,hd*0.42]){
    box(shell,kit.wood,side*(hw-0.32),2.45,wz,0.08,1.55,1.35);
    box(shell,emberGlow,side*(hw-0.29),2.45,wz,0.04,1.35,1.15);
    box(shell,kit.wood,side*(hw-0.32),6.2,wz,0.08,1.75,1.35);
    box(shell,emberGlow,side*(hw-0.29),6.2,wz,0.04,1.55,1.15);
   }
  }
  // Front colonnaded veranda & striped awning + flanking marigold urns
  const awningColor=[p.teal,p.terra,p.rose,p.purple,p.blue,p.ochre][idx];
  const awning=box(shell,awningColor,0,3.85,hd+0.85,doorW+1.6,0.12,1.65);awning.rotation.x=0.22;
  for(let band=-3;band<=3;band++){
   const stripe=box(shell,band%2?p.gold:awningColor,band*.91,3.69,hd+1.65,.91,.24,.065);
   stripe.rotation.x=.22;
  }
  for(const side of [-1,1]){
   kit.column(shell,side*(doorW/2+0.6),0,hd+1.25,3.9,0.22,kit.stone);
   cylinder(shell,stone,side*(doorW/2+1.45),0.36,hd+0.85,0.30,0.72);
   bouquet(shell,p,side*(doorW/2+1.45),0.82,hd+0.85,0.42);
  }
  // ── One façade vocabulary per workshop: brass and ledgers, bread and timber, flowers and
  //    pergolas, painted tiles, a café marquee, and a wall of masks and candle moulds. ──
  if(s.id==='customs'){
   for(const px of [-5.6,-2.9,2.9,5.6]){
    box(shell,kit.stone,px,3.30,hd+0.06,.34,6.60,.20);
    box(shell,p.gold,px,6.42,hd+0.16,.42,.14,.14);
   }
   box(shell,kit.stone,0,6.92,hd+0.10,doorW+2.0,.34,.30);
   box(shell,p.terra,0,7.18,hd+0.10,doorW+1.4,.18,.24);
   mesh(shell,own(new T.TorusGeometry(.52,.05,6,22)),gold,0,6.28,hd+0.20).rotation.x=0;
   cylinder(shell,gold,0,6.28,hd+0.16,.46,.05).rotation.x=Math.PI/2;
   mesh(shell,own(new T.CylinderGeometry(.30,.30,.06,16)),p.cream,0,6.28,hd+0.18).rotation.x=Math.PI/2;
   for(const side of [-1,1]){
    box(shell,p.terra,side*4.9,5.30,hd+0.28,.86,2.30,.05);
    box(shell,p.gold,side*4.9,6.42,hd+0.28,.92,.10,.06);
    box(shell,p.cream,side*4.9,5.42,hd+0.31,.58,.34,.02);
    box(shell,kit.wood,side*(doorW/2+2.30),.60,hd+1.05,1.05,1.20,.46);
    box(shell,kit.stone,side*(doorW/2+2.30),1.22,hd+1.14,1.12,.07,.56);
    addLocalSolid(s.cx,s.cz,s.rotY,side*(doorW/2+2.30)-.56,side*(doorW/2+2.30)+.56,hd+.80,hd+1.34,`${s.id} ledger stand`);
   }
   votiveRowX(shell,-2.2,.06,hd+1.92,9,.55,.22);
  }else if(s.id==='bakery'){
   box(shell,kit.wood,0,4.92,hd+0.52,doorW+2.4,.18,.96);
   kit.rail(shell,0,5.02,hd+0.98,doorW+2.4,.82,false);
   for(const side of [-1,1])for(let i=0;i<3;i++)
    flower(shell,p,side*(doorW/2+0.5+i*0.42),5.04,hd+0.86,.15,i%2?p.orange:p.pink);
   box(shell,kit.plaster(s.color),0,hallH+1.55,-hd+1.30,1.30,3.10,1.30);
   box(shell,kit.stone,0,hallH+3.16,-hd+1.30,1.50,.16,1.50);
   ball(shell,emberGlow,0,hallH+3.26,-hd+1.30,.34,.06,.34);
   for(const side of [-1,1]){
    cylinder(shell,kit.wood,side*(doorW/2+1.35),.40,hd+1.55,.32,.80);
    for(let i=0;i<4;i++)ball(shell,p.bread,side*(doorW/2+1.35)+Math.cos(i*1.7)*.16,.92+i*.06,hd+1.55+Math.sin(i*1.7)*.16,.16,.10,.16);
    addLocalSolid(s.cx,s.cz,s.rotY,side*(doorW/2+1.35)-.42,side*(doorW/2+1.35)+.42,hd+1.15,hd+1.95,`${s.id} bread basket`);
   }
   garland(shell,-doorW/2,doorW/2,4.10,hd+0.30,.30,13);
  }else if(s.id==='flower-shop'){
   for(const side of [-1,1]){
    const px=side*3.05,pz=hd+1.85;
    box(shell,kit.wood,px,1.55,pz,.16,3.10,.16);
    box(shell,p.gold,px,3.14,pz,.24,.08,.24);
    addLocalSolid(s.cx,s.cz,s.rotY,px-.20,px+.20,pz-.20,pz+.20,`${s.id} pergola post`);
    for(let i=0;i<3;i++){
     cylinder(shell,p.terra,px+.35*i*(side*0+1),2.30,pz,.16,.18);
     flower(shell,p,px+i*.34,2.14,pz,.17,i%2?p.pink:p.orange);
    }
   }
   box(shell,kit.wood,0,3.16,hd+1.85,6.3,.14,.14);
   garland(shell,-3.0,3.0,3.02,hd+1.85,.26,13);
   for(const side of [-1,1]){
    for(let step=0;step<2;step++){
     const px=side*(doorW/2+1.55+step*.34);
     box(shell,p.terra,px,.34+step*.30,hd+1.55,.62,.60,.52);
    }
    for(let i=0;i<3;i++)flower(shell,p,side*(doorW/2+1.55),.72,hd+1.30+i*.34,.16,i%2?p.orange:p.yellow);
    addLocalSolid(s.cx,s.cz,s.rotY,side*(doorW/2+1.90)-.40,side*(doorW/2+1.90)+.40,hd+1.25,hd+1.90,`${s.id} flower tier`);
   }
   for(const win of frontWindows)box(shell,kit.wood,win.x,4.40,hd+0.28,win.w+.3,.12,.36);
  }else if(s.id==='alebrije-gallery'){
   for(let i=0;i<11;i++){
    const px=-hw+1.2+i*((s.w-2.4)/10);
    box(shell,i%3===0?p.pink:i%3===1?p.paperTeal:p.yellow,px,6.86,hd+0.06,.62,.62,.10);
    box(shell,kit.stone,px,6.86,hd+0.03,.72,.72,.06);
   }
   box(shell,kit.stone,0,6.50,hd+0.04,s.w-.6,.10,.14);
   box(shell,kit.stone,0,7.22,hd+0.04,s.w-.6,.10,.14);
   // Painted creature on the parapet, the gallery's silhouette from across the boulevard.
   box(shell,kit.stone,0,hallH+0.34,0,.9,.22,.9);
   ball(shell,p.teal,0,hallH+0.86,.10,.42,.32,.72);
   ball(shell,p.pink,0,hallH+1.18,.62,.26,.24,.28);
   for(const sx of [-1,1]){
    mesh(shell,own(new T.ConeGeometry(.06,.30,6)),p.gold,sx*.13,hallH+1.40,.58);
    box(shell,p.pink,sx*.42,hallH+1.18,.06,.22,.10,.44).rotation.z=sx*.5;
    box(shell,kit.wood,sx*.22,hallH+.52,.24,.10,.42,.12);
   }
   ball(shell,p.yellow,0,hallH+.92,.44,.07,.06,.07);
   for(const sx of [-1,1]){
    box(shell,kit.stone,sx*(doorW/2+1.60),.46,hd+1.35,.56,.92,.56);
    ball(shell,p.pink,sx*(doorW/2+1.60),1.06,hd+1.35,.16,.14,.24);
    ball(shell,sx<0?p.teal:p.pink,sx*(doorW/2+1.60),1.20,hd+1.42,.10,.10,.11);
    addLocalSolid(s.cx,s.cz,s.rotY,sx*(doorW/2+1.60)-.34,sx*(doorW/2+1.60)+.34,hd+.78,hd+1.62,`${s.id} statue plinth`);
   }
   votiveRowX(shell,-2.4,.06,hd+1.95,9,.60,.22);
  }else if(s.id==='cafe'){
   box(shell,p.rose,0,4.20,hd+1.85,doorW+2.2,.16,2.30);
   for(let i=0;i<9;i++){
    const px=-doorW/2-1.0+i*(doorW+2.0)/8;
    box(shell,i%2?p.gold:p.rose,px,4.10,hd+3.00,.66,.20,.24);
   }
   for(const side of [-1,1]){
    box(shell,p.iron,side*(doorW/2+1.0),4.06,hd+2.95,.05,.9,.05);
    kit.lantern(shell,side*(doorW/2+1.0),3.62,hd+2.95,.18);
    // Bistro table and two chairs on the street, the café's social frontage.
    const tx=side*(doorW/2+1.55),tz=hd+2.45;
    cylinder(shell,kit.wood,tx,.70,tz,.28,.06);
    cylinder(shell,p.iron,tx,.36,tz,.05,.70);
    votive(shell,tx,.76,tz,.18);
    for(const c of [-1,1]){
     box(shell,kit.wood,tx+c*.62,.44,tz,.40,.05,.40);
     box(shell,kit.wood,tx+c*.62,.68,tz-.18,.40,.46,.05);
     for(const lx of [-.16,.16])for(const lz of [-.16,.16])box(shell,p.iron,tx+c*.62+lx,.21,tz+lz,.04,.42,.04);
    }
    addLocalSolid(s.cx,s.cz,s.rotY,tx-.95,tx+.95,tz-.75,tz+.75,`${s.id} bistro set`);
   }
   box(shell,p.wood,0,5.70,hd+0.06,.30,1.10,1.10).rotation.z=.62;
   ball(shell,p.woodLight,0,5.86,hd+0.14,.30,.36,.08).rotation.z=.62;
   box(shell,p.gold,0,5.10,hd+0.06,.06,1.30,.06);
   garland(shell,-doorW/2,doorW/2,4.02,hd+0.34,.24,11);
  }else{
   // Mask maker & candle workshop: masks on the wall, moulds drying, a painted skull mural.
   for(const side of [-1,1])for(let i=0;i<3;i++){
    const px=side*(doorW/2+0.85+i*.52),py=5.10+(i%2)*.58;
    ball(shell,i%2?p.cream:p.rose,px,py,hd+0.14,.20,.24,.10);
    ball(shell,p.dark,px,py+.02,hd+0.22,.035,.045,.02);
    mesh(shell,own(new T.ConeGeometry(.05,.16,5)),p.gold,px,py+.30,hd+0.14);
   }
   box(shell,p.terra,doorW/2+1.55,4.55,hd+0.10,1.10,1.30,.10);
   box(shell,p.cream,doorW/2+1.55,4.55,hd+0.16,.74,.96,.06);
   for(const sx of [-1,1])ball(shell,p.dark,doorW/2+1.55+sx*.17,4.72,hd+0.20,.07,.09,.03);
   box(shell,p.dark,doorW/2+1.55,4.34,hd+0.20,.34,.10,.03);
   for(const side of [-1,1]){
    box(shell,kit.wood,side*(doorW/2+1.75),.60,hd+1.55,1.10,.30,.62);
    box(shell,kit.wood,side*(doorW/2+1.75),1.10,hd+1.55,.10,1.10,.10);
    for(let i=0;i<4;i++){
     cylinder(shell,p.wax,side*(doorW/2+1.45)+i*.20,.82,hd+1.55,.052,.34);
     ball(shell,p.flame,side*(doorW/2+1.45)+i*.20,1.02,hd+1.55,.028,.062,.028);
    }
    addLocalSolid(s.cx,s.cz,s.rotY,side*(doorW/2+1.75)-.60,side*(doorW/2+1.75)+.60,hd+1.24,hd+1.86,`${s.id} candle drying rack`);
   }
   votiveRowX(shell,-2.4,.06,hd+1.92,9,.60,.22);
  }
  // Double-height suspended wrought-iron & marigold chandelier (y = 6.2 m)
  cylinder(shell,p.iron,0,7.4,0.4,0.035,2.4);
  const ring=mesh(shell,new T.TorusGeometry(1.15,0.045,5,20),gold,0,6.15,0.4);ring.rotation.x=Math.PI/2;
  for(let ci=0;ci<8;ci++){
   const ca=ci*Math.PI/4,lx=Math.cos(ca)*1.15,lz=0.4+Math.sin(ca)*1.15;
   cylinder(shell,p.cream,lx,6.32,lz,0.05,0.24);
   ball(shell,emberGlow,lx,6.48,lz,0.075);
  }

  // Interior craft counters & furnishings
  if(s.isCafe){
   box(shell,kit.wood,0,0.46,-3.65,7.2,0.92,0.88);
   for(const tx of [-2.4,2.4])for(const tz of [-0.4,2.0])cylinder(shell,kit.wood,tx,0.44,tz,0.52,0.88);
  }else{
   box(shell,kit.wood,0,0.46,-1.7,6.8,0.92,0.96);
   box(shell,kit.stone,0,0.94,-1.7,6.9,0.06,1.02);
  }
  if(s.id==='alebrije-gallery'){
   const socketY=galleryPendant[1]-FLOOR_TOP,lz=s.cx-galleryPendant[0];
   cylinder(shell,p.iron,0,(hallH+socketY+.26)/2,lz,.025,hallH-socketY-.26).name='Gallery pendant ceiling stem';
   cylinder(shell,p.iron,0,socketY+.22,lz,.26,.12).name='Gallery pendant brass shade';
   ball(shell,emberGlow,0,socketY,lz,.105).name='Gallery pendant light';
  }
  furnishAfterlife(shell,p,s.id);

  // Local-space walls & interior obstacle colliders rotated into world XZ
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,hw,-hd,-hd+0.45,`${s.id} back wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,-hw+0.45,-hd,hd,`${s.id} west wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,hw-0.45,hw,-hd,hd,`${s.id} east wall`);
  addLocalSolid(s.cx,s.cz,s.rotY,-hw,-doorW/2,hd-0.45,hd+0.3,`${s.id} front left wing`);
  addLocalSolid(s.cx,s.cz,s.rotY,doorW/2,hw,hd-0.45,hd+0.3,`${s.id} front right wing`);
  addLocalSolid(s.cx,s.cz,s.rotY,-doorW/2-1.85,-doorW/2-0.25,hd+0.4,hd+1.65,`${s.id} left veranda pier`);
  addLocalSolid(s.cx,s.cz,s.rotY,doorW/2+0.25,doorW/2+1.85,hd+0.4,hd+1.65,`${s.id} right veranda pier`);
  if(s.isCafe){
   addLocalSolid(s.cx,s.cz,s.rotY,-3.7,3.7,-4.2,-3.1,`${s.id} bar counter`);
   for(const tx of [-2.4,2.4])for(const tz of [-0.4,2.0])
    addLocalSolid(s.cx,s.cz,s.rotY,tx-0.95,tx+0.95,tz-0.95,tz+0.95,`${s.id} bistro table`);
  }else{
   addLocalSolid(s.cx,s.cz,s.rotY,-3.5,3.5,-2.3,-1.15,`${s.id} counter`);
   if(s.id==='bakery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.3,-4.45,-4.0,2.2,`${s.id} bread shelves`);
    addLocalSolid(s.cx,s.cz,s.rotY,3.75,5.15,-0.9,2.1,`${s.id} dough table`);
   }else if(s.id==='flower-shop'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.2,-3.7,-2.7,2.4,`${s.id} west flower rack`);
    addLocalSolid(s.cx,s.cz,s.rotY,3.7,5.2,-2.7,2.4,`${s.id} east flower rack`);
   }else if(s.id==='alebrije-gallery'){
    addLocalSolid(s.cx,s.cz,s.rotY,-5.2,-4.1,-2.3,2.3,`${s.id} west pedestals`);
    addLocalSolid(s.cx,s.cz,s.rotY,4.1,5.2,-2.3,2.3,`${s.id} east pedestals`);
   }else if(s.id==='customs'){
    addLocalSolid(s.cx,s.cz,s.rotY,-4.3,-3.3,0.4,2.8,`${s.id} waiting bench`);
   }
  }

  // Distinct role-equipped Calavera artisan/shopkeeper tending the workshop
  const [kx,kz]=toWorld(s.cx,s.cz,s.rotY,0,s.isCafe?-2.65:-2.75);
  const keeper=createSpiritNeighbor(p,s.keeperColor,s.keeperVariant);
  keeper.group.name=`Shopkeeper · ${s.id}`;
  keeper.group.position.set(kx,FLOOR_TOP,kz);
  keeper.group.rotation.y=s.rotY;
  addPropForRole(s.role==='guitarist'?keeper.torso:keeper.elbows[1],s.role);
  dynamicGroup.add(keeper.group);
  residents.push({
   id:`keeper-${s.id}`,
   name:keeper.group.name,
   role:s.role,
   ...keeper,
   homeX:kx,
   homeZ:kz,
   baseYaw:s.rotY,
   phase:idx*1.3,
   shopkeeper:true,
  });
 }

 // ── 5. CHARACTERISTIC EXPRESSIVE RESIDENTS, MUSICIANS, DANCERS & STROLLERS ──
 const strollers:[number,number,number,T.Material,number,'x'|'z',number,ResidentRole][]=[
  [75.2,-115.0,0.4,p.teal,3,'z',5.0,'stroll-lantern'],
  [85.4,-121.0,-0.6,p.rose,1,'z',5.5,'stroll-basket'],
  [76.0,-131.5,0.2,p.ochre,6,'z',5.2,'stroll-lantern'],
  [86.2,-139.0,-2.4,p.purple,4,'z',5.4,'stroll-basket'],
  [78.0,-146.5,1.2,p.pink,7,'x',4.4,'stroll-lantern'],
  [82.8,-110.0,-1.6,p.teal,2,'x',3.6,'stroll-basket'],
 ];
 for(const [i,[sx,sz,yaw,col,variant,axis,span,role]] of strollers.entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  npc.group.name=`Spirit Street citizen ${i+1}`;
  npc.group.position.set(sx,FLOOR_TOP,sz);
  npc.group.rotation.y=yaw;
  addPropForRole(npc.elbows[1],role);
  dynamicGroup.add(npc.group);
  residents.push({
   id:`spirit-citizen-${i+1}`,
   name:npc.group.name,
   role,
   ...npc,
   homeX:sx,
   homeZ:sz,
   baseYaw:yaw,
   patrolAxis:axis,
   patrolSpan:span,
   phase:i*1.15,
  });
 }

 const stationGuests:[string,number,number,number,T.Material,number,ResidentRole][]=[
  ['Customs visitor',79.8,-102.8,0.15,p.ochre,5,'converse'],
  ['Bakery patron',94.8,-114.2,-Math.PI/2,p.purple,2,'converse'],
  ['Cafe guest',76.2,-154.0,0.5,p.ochre,1,'converse'],
  ['Workshop apprentice',94.8,-157.0,-Math.PI/2,p.purple,5,'maskmaker'],
  ['Plaza violinist',78.5,-128.5,0.55,p.dark,0,'musician-violin'],
  ['Plaza accordionist',84.5,-128.5,-0.55,p.rose,3,'musician-accordion'],
  ['Plaza folkloric dancer 1',80.0,-133.2,0.15,p.pink,1,'dancer'],
  ['El Mirador stargazer 1',36.8,-95.5,Math.PI,p.teal,3,'stargazer'],
  ['Cascade overlook guest 1',23.8,-150.0,Math.PI,p.purple,2,'stargazer'],
  // Spirited waiting lines outside the Afterlife workshops
  ['Bakery queue citizen 1',92.4,-116.5,Math.PI/2,p.teal,1,'stroll-basket'],
  ['Bakery queue citizen 2',91.4,-116.5,Math.PI/2,p.rose,4,'stroll-lantern'],
  ['Flower shop queue citizen 1',92.4,-131.5,Math.PI/2,p.pink,2,'stroll-basket'],
  ['Flower shop queue citizen 2',91.4,-131.5,Math.PI/2,p.purple,5,'stroll-lantern'],
  ['Cafe queue citizen 1',77.6,-151.4,Math.PI,p.rose,3,'stroll-lantern'],
 ];
 for(const [i,[label,gx,gz,yaw,col,variant,role]] of stationGuests.entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  npc.group.name=label;
  npc.group.position.set(gx,FLOOR_TOP,gz);
  npc.group.rotation.y=yaw;
  if(role==='musician-violin'||role==='musician-accordion')addPropForRole(npc.torso,role);
  else if(role==='maskmaker'||role==='stroll-lantern'||role==='stroll-basket')addPropForRole(npc.elbows[1],role);
  dynamicGroup.add(npc.group);
  addRectSolid(solids,gx-0.44,gx+0.44,gz-0.44,gz+0.44,label);
  residents.push({
   id:`guest-${i+1}`,
   name:label,
   role,
   ...npc,
   homeX:gx,
   homeY:FLOOR_TOP,
   homeZ:gz,
   baseYaw:yaw,
   phase:i*1.45,
   shopkeeper:true,
  });
 }
 // Upper-storey mezzanine balcony citizens & musicians overlooking the 2-storey workshops (y = FLOOR_TOP + 4.7)
 for(const [bi,[label,bx,bz,yaw,col,variant,role]] of ([
  ['Workshop mezzanine musician citizen 1',104.2,-115.0,-Math.PI/2,p.ochre,2,'musician-violin'],
  ['Workshop mezzanine musician citizen 2',104.2,-145.0,-Math.PI/2,p.teal,6,'guitarist'],
 ] as [string,number,number,number,T.Material,number,ResidentRole][]).entries()){
  const npc=createSpiritNeighbor(p,col,variant);
  const by=FLOOR_TOP+4.70;
  npc.group.name=label;
  npc.group.position.set(bx,by,bz);
  npc.group.rotation.y=yaw;
  addPropForRole(role==='guitarist'||role==='musician-violin'?npc.torso:npc.elbows[1],role);
  dynamicGroup.add(npc.group);
  residents.push({
   id:`mezzanine-${bi+1}`,
   name:label,
   role,
   ...npc,
   homeX:bx,
   homeY:by,
   homeZ:bz,
   baseYaw:yaw,
   phase:bi*1.9,
   shopkeeper:true,
  });
 }
 for(const [id,x,z,role,variant] of [
  ['bread-counter',116.87,-117.30,'baker',4],['chocolate-counter',116.87,-127.7,'baker',1],
  ['came-for-bread',115.0,-117.9,'stargazer',7],['came-for-chocolate',114.85,-127.02,'stargazer',9],
 ] as const){
  const npc=createSpiritNeighbor(p,[p.ochre,p.teal,p.purple,p.rose][variant%4],variant);
  const yaw=role==='baker'?-Math.PI/2:Math.PI/2;
  npc.group.name='Lantern Court '+id;
  npc.group.position.set(x,FLOOR_TOP,z);npc.group.rotation.y=yaw;
  dynamicGroup.add(npc.group);
  residents.push({id,name:npc.group.name,role,...npc,homeX:x,homeZ:z,baseYaw:yaw,phase:variant*.7,shopkeeper:true});
 }
 for(const r of residents)compactResident(r,own);

 // Every declared landmark must have been built: a missing one would leave a silent hole in a district.
 const missingLandmarks=afterlifeDistrictLandmarks.filter(l=>!builtLandmarks.some(b=>b.spec.id===l.id));
 if(missingLandmarks.length)throw new Error(`Afterlife landmarks declared without geometry: ${missingLandmarks.map(l=>l.id).join(', ')}`);

 function update(time:number,motion:number,cameraPos?:T.Vector3){
  if(motion>0){fillMiradorMotes(time);miradorMoteGeo.attributes.position.needsUpdate=true;scopePivot.rotation.y=Math.sin(time*0.35)*0.18*motion;}
  const nearFalls=!cameraPos||Math.abs(cameraPos.x-26.5)<95&&Math.abs(cameraPos.z+145)<95;
  fallsGroup.visible=nearFalls;
  if(nearFalls&&motion>0)poseCascade(time);
  for(const r of residents){
   const baseY=r.homeY??FLOOR_TOP;
   let wx=r.homeX,wz=r.homeZ,yaw=r.baseYaw;
   const t=time*motion+r.phase;
   if(!r.shopkeeper&&r.patrolAxis&&r.patrolSpan){
    const walkPhase=time*0.42*motion+r.phase;
    const offset=Math.sin(walkPhase)*r.patrolSpan*0.5;
    const dir=Math.cos(walkPhase)>=0?1:-1;
    if(r.patrolAxis==='z'){wz+=offset;yaw=dir>0?0:Math.PI;}
    else{wx+=offset;yaw=dir>0?Math.PI/2:-Math.PI/2;}
    const stride=Math.sin(time*3.1*motion+r.phase)*0.28*motion;
    r.legs[0].rotation.x=stride;r.legs[1].rotation.x=-stride;
    r.knees[0].rotation.x=Math.max(0,-stride*0.6);r.knees[1].rotation.x=Math.max(0,stride*0.6);
   }
   if(cameraPos){
    const dist=Math.hypot(cameraPos.x-wx,cameraPos.z-wz);
    if(dist<5.5&&Math.abs(cameraPos.y-baseY)<5)yaw=Math.atan2(cameraPos.x-wx,cameraPos.z-wz);
   }
   r.group.position.set(wx,baseY,wz);
   r.group.rotation.y=yaw;

   // Role-authentic expressive animations (zero robotic identical arm swinging!)
   if(r.role==='guitarist'){
    r.arms[0].rotation.set(-0.78,-0.25,0.18);r.elbows[0].rotation.x=-0.52;
    r.arms[1].rotation.set(-0.82+Math.sin(t*7.2)*0.14*motion,0.18,-0.12);r.elbows[1].rotation.x=-0.55+Math.cos(t*7.2)*0.16*motion;
    r.torso.rotation.z=Math.sin(t*1.8)*0.05*motion;r.head.rotation.x=Math.sin(t*3.6)*0.08*motion;
   }else if(r.role==='musician-violin'){
    r.arms[0].rotation.set(-1.12,0.28,0.18);r.elbows[0].rotation.x=-0.70;
    r.arms[1].rotation.set(-0.85+Math.sin(t*6.4)*0.18*motion,-0.15,-0.25);r.elbows[1].rotation.x=-0.65+Math.sin(t*6.4)*0.25*motion;
    r.head.rotation.z=0.14+Math.sin(t*2.1)*0.06*motion;r.torso.rotation.y=Math.sin(t*1.6)*0.10*motion;
   }else if(r.role==='musician-accordion'){
    const squeeze=Math.sin(t*4.2)*0.16*motion;
    r.arms[0].rotation.set(-0.75,-0.18,0.22+squeeze);r.arms[1].rotation.set(-0.75,0.18,-0.22-squeeze);
    r.elbows[0].rotation.x=-0.75;r.elbows[1].rotation.x=-0.75;
    r.torso.rotation.z=Math.sin(t*2.1)*0.06*motion;
   }else if(r.role==='baker'){
    r.arms[0].rotation.set(-0.62+Math.sin(t*3.0)*0.14*motion,0,0.08);
    r.arms[1].rotation.set(-0.75+Math.cos(t*3.0)*0.18*motion,0,-0.08);
    r.elbows[0].rotation.x=-0.65;r.elbows[1].rotation.x=-0.65;
    r.head.rotation.y=Math.sin(t*1.3)*0.18*motion;
   }else if(r.role==='florist'){
    r.arms[0].rotation.set(-0.55+Math.sin(t*2.2)*0.12*motion,-0.15,0.14);
    r.arms[1].rotation.set(-0.88,0.18,-0.12);r.elbows[1].rotation.x=-0.55+Math.sin(t*1.9)*0.10*motion;
    r.head.rotation.z=Math.sin(t*1.4)*0.07*motion;
   }else if(r.role==='painter'||r.role==='maskmaker'){
    r.arms[0].rotation.set(-0.65,-0.22,0.14);r.elbows[0].rotation.x=-0.58;
    r.arms[1].rotation.set(-0.92+Math.sin(t*4.8)*0.12*motion,0.18+Math.cos(t*3.2)*0.10*motion,-0.14);
    r.elbows[1].rotation.x=-0.52+Math.sin(t*4.8)*0.14*motion;
    r.head.rotation.x=0.10+Math.sin(t*1.6)*0.06*motion;
   }else if(r.role==='archivist'){
    r.arms[0].rotation.set(-0.52+Math.sin(t*1.7)*0.12*motion,-0.1,0.1);
    r.arms[1].rotation.set(-0.78,0.15,-0.12);r.elbows[1].rotation.x=-0.62;
    r.head.rotation.y=Math.sin(t*1.1)*0.22*motion;
   }else if(r.role==='dancer'){
    const bounce=Math.abs(Math.sin(t*4.6))*0.05*motion;
    r.group.position.y=FLOOR_TOP+bounce;
    r.legs[0].rotation.x=Math.sin(t*4.6)*0.22*motion;r.legs[1].rotation.x=-Math.sin(t*4.6)*0.22*motion;
    r.arms[0].rotation.set(-0.55,0,0.45+Math.sin(t*2.3)*0.22*motion);
    r.arms[1].rotation.set(-0.55,0,-0.45-Math.cos(t*2.3)*0.22*motion);
    r.torso.rotation.y=Math.sin(t*2.3)*0.16*motion;
   }else if(r.role==='stroll-lantern'){
    r.arms[0].rotation.x=Math.sin(time*3.1*motion+r.phase)*0.22*motion;
    r.arms[1].rotation.set(-0.95,0.08,-0.10);r.elbows[1].rotation.x=-0.35;
    r.head.rotation.y=Math.sin(t*1.1)*0.16*motion;
   }else if(r.role==='stroll-basket'){
    r.arms[0].rotation.x=Math.sin(time*3.1*motion+r.phase)*0.20*motion;
    r.arms[1].rotation.set(-0.58,0.12,-0.15);r.elbows[1].rotation.x=-0.82;
    r.head.rotation.y=Math.sin(t*1.4)*0.18*motion;
   }else if(r.role==='stargazer'){
    r.torso.rotation.x=0.06;
    r.arms[0].rotation.set(-0.22,0,0.08);
    r.arms[1].rotation.set(-0.72+Math.sin(t*1.2)*0.12*motion,0.10,-0.12);
    r.head.rotation.set(-0.10,Math.sin(t*0.8)*0.20*motion,0);
   }else{
    // Expressive conversational guest
    r.arms[0].rotation.set(-0.35+Math.sin(t*2.4)*0.14*motion,0.08,0.12);r.elbows[0].rotation.x=-0.55+Math.cos(t*2.4)*0.12*motion;
    r.arms[1].rotation.set(-0.42+Math.cos(t*2.1)*0.16*motion,-0.08,-0.12);r.elbows[1].rotation.x=-0.62+Math.sin(t*2.1)*0.14*motion;
    r.head.rotation.y=Math.sin(t*1.5)*0.22*motion;r.torso.rotation.y=Math.sin(t*0.9)*0.08*motion;
   }
  }
 }

 return {
  staticGroup,
  dynamicGroup,
  floorRects,
  solids,
  residents,
  landmarks:builtLandmarks,
  districts:afterlifeDistrictProfiles,
  update,
  dispose(){},
 };
}
