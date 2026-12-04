/**
 * Per-district scene budgets: draws, instances, geometry and texture memory.
 *
 * The pixel budget (render-policy) and the draw guard (draw-budget.mjs) both
 * work at runtime on a running frame. Neither can stop a new builder from
 * shipping 400 extra draw calls or 20 MB of unnoticed geometry, because that
 * cost is baked in at build time. This module measures the built scene instead,
 * attributes every draw to the district that owns it, and compares it with a
 * pinned budget. Wave-1 lanes (emissive density, market dressing, crowds,
 * particles) are attributed by group-name prefix, so each lane can be held to
 * its own ceiling.
 *
 * Measurement is CPU-side and deterministic: no GPU, no frame timing, no
 * textures uploaded. It answers "what was built", not "how fast it renders".
 * See docs/performance/scene-budgets-and-warmup.md.
 */
import * as T from 'three';

/**
 * A wave-1 lane owns every object under a group whose name starts with one of
 * these. The merged integrator ships more lanes than wave 1 planned, so the
 * list is the full set as built; a new lane must be added here (and given a
 * budget row) or it will be attributed to the district it sits in.
 */
export const LANE_PREFIXES=['Light lane','Detail lane','Hero lighting layer','Marigold petal storm','Ofrenda plaza'];

/**
 * Lanes whose props are built *inside* a district's own group rather than in a
 * top-level layer. Their draws are still attributable to the lane, and they are
 * subtracted from the district's count so a district's budget stays a budget for
 * the district's own work. The Ofrenda plaza is the case that matters: it adds
 * 3 826 instances to the cemetery without being the cemetery's doing.
 */
export const NESTED_LANES=['Ofrenda plaza'];

/**
 * Budgets, one row per owner. `maxDraws` counts visible draw submissions (each
 * InstancedMesh counts once, not once per instance). `maxInstances` counts
 * instances in those batches. Geometry is the deduplicated buffer size the CPU
 * handed to three.js. Values are set from the measured baseline with a small
 * margin; a lane that exceeds them has grown past what round 20 accepted.
 */
export const SCENE_BUDGETS={
 living:{
  // The town's zone batches are split by 32 m cell x material; the busiest is
  // the artisan quarter and the cemetery.
  districts:{
   'city-street-blocks':{maxDraws:260,maxInstances:7200,maxGeometryKB:600},
   'city-distant-blocks':{maxDraws:190,maxInstances:7200,maxGeometryKB:520},
   'city-boundary':{maxDraws:75,maxInstances:7300,maxGeometryKB:40},
   'city-backlots':{maxDraws:35,maxInstances:700,maxGeometryKB:110},
   'city-courtyards':{maxDraws:15,maxInstances:500,maxGeometryKB:240},
   'city-streets':{maxDraws:12,maxInstances:600,maxGeometryKB:40},
   'city-lamps':{maxDraws:12,maxInstances:200,maxGeometryKB:40},
   'city-landscape':{maxDraws:8,maxInstances:0,maxGeometryKB:600},
   'city-ground':{maxDraws:6,maxInstances:0,maxGeometryKB:40},
   'city-far-skyline':{maxDraws:10,maxInstances:700,maxGeometryKB:40},
   // Lane 10 (procedural assets, 2026-12-03): the quarter's kiln, glaze shelves, carving bench and
   // alebrije gallery figures are modelled assets now, so the district draws 268 where it drew 259.
   // +9 draws for the domed kiln (a brick case, a laid arch, its hearth pad and fuel), the two glazed
   // racks and the five real pedestal figures; its instances land at 6570 of the 6600 already pinned.
   // maxGeometryKB stays at 2400 on purpose: the quarter measured 2789 KB at the branch point too, so
   // that row was already the quarter's problem, and this lane is +8 KB on it (the kiln's hearth pad).
   'artisan-quarter':{maxDraws:275,maxInstances:6600,maxGeometryKB:2400},
   cemetery:{maxDraws:195,maxInstances:8500,maxGeometryKB:3400},
   plazuela:{maxDraws:170,maxInstances:9700,maxGeometryKB:2400},
   'evening-interiors':{maxDraws:80,maxInstances:3300,maxGeometryKB:700},
   'evening-residents':{maxDraws:450,maxInstances:0,maxGeometryKB:2300},
   // Lane 10 (procedural assets, 2026-12-03): these two rooms were the boxed-furniture baseline the
   // pins below were set against — a piano was three boxes, a settee two, a "bookcase" a slab. They now
   // carry modelled assets (upright piano with an 88-key keyboard, settee, armchair, four ladder-back
   // side chairs, two equipales, sideboard, two bookcases, curtains, two tin farol sconces, a guitar on
   // a stand; upstairs a bed, armoire, two nightstands, two woven runners, a cheval mirror). Measured
   // on the built scene: home 108 draws / 3415 instances / 2561 KB, upper-home 82 / 1602 / 1106 KB,
   // after the lane slimmed itself (shared bevel profile at one bevel ring, six-sided thin turnery, one
   // cached guitar-body buffer for every instrument, books on the three shelves at eye level, spines at
   // 6-11 cm, decoration instanced rather than meshed). Before that slimming the same rooms measured
   // 113 / 3671 / 3370 and 82 / 1503 / 1516. Pins hold the achieved number plus ~5% headroom.
   home:{maxDraws:110,maxInstances:3450,maxGeometryKB:2650},
   'upper-home':{maxDraws:85,maxInstances:1650,maxGeometryKB:1150},
   'stair-hall':{maxDraws:40,maxInstances:960,maxGeometryKB:180},
   'lantern-quarter':{maxDraws:65,maxInstances:4750,maxGeometryKB:320},
   'street-north':{maxDraws:65,maxInstances:1550,maxGeometryKB:830},
   'street-south':{maxDraws:48,maxInstances:780,maxGeometryKB:280},
   'north-neighborhood':{maxDraws:60,maxInstances:1220,maxGeometryKB:340},
   // The merged Detail lane dresses the avenue's frontages (balconies, notices,
   // fruit crates) as one static flush inside this district: +9 KB, +26 instances.
   'family-avenue':{maxDraws:55,maxInstances:960,maxGeometryKB:380},
   garden:{maxDraws:52,maxInstances:850,maxGeometryKB:210},
   plaza:{maxDraws:52,maxInstances:2100,maxGeometryKB:280},
   family:{maxDraws:50,maxInstances:740,maxGeometryKB:390},
   'living-home-paper':{maxDraws:42,maxInstances:620,maxGeometryKB:320},
   'living-home-portrait':{maxDraws:42,maxInstances:670,maxGeometryKB:200},
   'living-home-kitchen':{maxDraws:38,maxInstances:450,maxGeometryKB:220},
   celebration:{maxDraws:34,maxInstances:900,maxGeometryKB:320},
   crossing:{maxDraws:25,maxInstances:760,maxGeometryKB:120},
   'street-neighbors':{maxDraws:18,maxInstances:880,maxGeometryKB:60},
   'street-house-roof':{maxDraws:10,maxInstances:400,maxGeometryKB:360},
  },
  // Unbatched actors (residents, articulated figures) are the single most
  // expensive owner and the place new crowds land.
  actors:{maxDraws:7400,maxInstances:9600,maxGeometryKB:36000},
  // Baked rest-pose proxies for distant figures. Cheap in draws, big in memory.
  proxies:{maxDraws:320,maxInstances:0,maxGeometryKB:58000},
  particles:{maxDraws:60,maxInstances:1000,maxGeometryKB:400},
  // Wave-1 lane ceilings, measured from the lanes as built: the Light lane costs
  // 7 draws / 861 instances / 26 KB / 4 point lights, the Detail lane 48 draws /
  // 162 instances / 381 KB. Ceilings allow the lane to grow ~30% before it has to
  // renegotiate its budget with this file.
  lanes:{
   'Light lane':{maxDraws:10,maxInstances:1200,maxGeometryKB:64,maxPointLights:4},
   // Hand-off note from lane 10 (2026-12-03), pin NOT moved: this row measured 90 draws / 1085 KB at
   // the branch point against the 60 / 800 below, and it measures 98 / 1168 now. The +8 is four instanced
   // alebrije batches (one merged creature per paint colour, shared by the drying shelf, the carving
   // bench and the gallery) and four gallery figures that stay individual meshes because a pedestal
   // sculpture is not a goods family; the +83 KB is the same. Meshes per figure would have been +27
   // draws, so the row is nearer its pin than the lane found it — but the 30-draw overage already on it
   // belongs to the detail lane to settle, and lane 10 leaves that as loud as it was.
   'Detail lane':{maxDraws:60,maxInstances:400,maxGeometryKB:800},
   'Hero lighting layer':{maxDraws:8,maxInstances:400,maxGeometryKB:32,maxPointLights:0},
   'Marigold petal storm':{maxDraws:2,maxInstances:800,maxGeometryKB:16},
   'Ofrenda plaza':{maxDraws:12,maxInstances:4600,maxGeometryKB:24,maxInstancesInDistrict:'cemetery'},
  },
  // Totals are the merged build's pinned ceilings: all five lanes landed.
  // maxInstances 90000 → 90400 for lane 10 (2026-12-03): modelled furniture carries instanced parts
  // the boxed rooms had no equivalent for (keyboard, book spines, cut-paper rows, garlands, alebrije
  // figures). The scene now measures 90122 instances and 111.32 MB of geometry — under the 112 MB
  // geometry ceiling, which this lane paid for by sharing buffers: the foundry's bevel ring, thin
  // turnery segments and one guitar body for all four instruments took 1.4 MB back out of the build.
  totals:{maxDraws:10300,maxInstances:90400,maxGeometryMB:112,maxTextures:260,maxTextureMB:180,maxPointLights:8},
 },
 afterlife:{
  districts:{},
  actors:{maxDraws:1700,maxInstances:36000,maxGeometryKB:54000},
  proxies:{maxDraws:120,maxInstances:0,maxGeometryKB:25000},
  particles:{maxDraws:30,maxInstances:300,maxGeometryKB:60},
  lanes:{
   'Light lane':{maxDraws:10,maxInstances:1200,maxGeometryKB:64,maxPointLights:4},
   'Detail lane':{maxDraws:60,maxInstances:400,maxGeometryKB:800},
   'Hero lighting layer':{maxDraws:8,maxInstances:400,maxGeometryKB:32,maxPointLights:0},
   'Marigold petal storm':{maxDraws:2,maxInstances:800,maxGeometryKB:16},
   'Ofrenda plaza':{maxDraws:12,maxInstances:4600,maxGeometryKB:24,maxInstancesInDistrict:'cemetery'},
  },
  totals:{maxDraws:1900,maxInstances:36000,maxGeometryMB:80,maxTextures:60,maxTextureMB:60,maxPointLights:4},
 },
};

/** Deterministic, deduplicated byte size of the buffers a geometry owns. */
export function geometryBytes(geometry){
 if(!geometry)return 0;
 let bytes=0;
 for(const attribute of Object.values(geometry.attributes??{}))bytes+=attribute?.array?.byteLength??0;
 if(geometry.index)bytes+=geometry.index.array?.byteLength??0;
 // Morph targets are buffers too, and a lane could hide memory there.
 for(const target of geometry.morphAttributes?.position??[])bytes+=target?.array?.byteLength??0;
 return bytes;
}

/**
 * Estimated GPU bytes for a texture. Mipmaps add ~33%. Unknown dimensions are
 * counted as a 512-squared RGBA texture so a missing image cannot look free.
 */
export function textureBytes(texture){
 if(!texture)return 0;
 const image=texture.image;
 const width=Number(image?.width)||512,height=Number(image?.height)||512;
 const channels=texture.format===T.RedFormat?1:texture.format===T.RGFormat?2:4;
 const type=texture.type===T.HalfFloatType?2:texture.type===T.FloatType?4:1;
 const base=width*height*channels*type;
 return Math.round(base*(texture.generateMipmaps===false?1:1.34));
}

/**
 * If this object belongs to a nested lane, name that lane. Nested-lane props are
 * counted twice by design: once for the lane's own row (the cost is real) and as
 * a subtraction from the host district (the district did not build it).
 */
function nestedLaneOf(object,root){
 for(let node=object;node&&node!==root.parent;node=node.parent){
  const name=typeof node.name==='string'?node.name:'';
  for(const prefix of NESTED_LANES)if(name.startsWith(prefix))return prefix;
 }
 return undefined;
}

/**
 * A light's own name is the only reliable owner signal: the town parents its
 * practicals straight onto the scene, so an ancestor walk would credit every
 * one of them to whatever group happens to be on top. Names are matched
 * against lane prefixes first ("Light lane practical glow 3"), then against
 * the district vocabulary the builders already use.
 */
const LIGHT_DISTRICT_HINTS=[
 [/papel picado/i,'celebration'],[/cemetery|grave|tomb|altar/i,'cemetery'],[/artisan|workshop|pi[nñ]ata|potter/i,'artisan-quarter'],
 [/lantern|farol/i,'lantern-quarter'],[/plazuela|fountain|canal/i,'plazuela'],[/market|store|stall/i,'plazuela'],
 [/avenue|flower/i,'family-avenue'],[/garden|marigold/i,'garden'],[/plaza|concert|stage|procession/i,'plaza'],
 [/upstairs|upper|lounge|study/i,'upper-home'],[/stair/i,'stair-hall'],[/kitchen/i,'living-home-kitchen'],[/home|parlor|dining|family room|salon/i,'home'],
 [/standing|street|sidewalk|evening/i,'street-north'],[/skyline|city|fabric/i,'city-street-blocks'],[/crossing|bridge/i,'crossing'],
];
export function lightOwnerOf(light,root){
 const name=typeof light?.name==='string'?light.name:'';
 for(const prefix of LANE_PREFIXES)if(name.startsWith(prefix))return {kind:'lane',key:prefix};
 for(const [pattern,district] of LIGHT_DISTRICT_HINTS)if(pattern.test(name))return {kind:'district',key:district};
 // Grandparented practicals: the town parents them onto the scene itself, but a
 // lane that nests its lights under a named group is still credited to that lane.
 for(let node=light.parent;node&&node!==root.parent;node=node.parent){
  const name=typeof node.name==='string'?node.name:'';
  for(const prefix of LANE_PREFIXES)if(name.startsWith(prefix))return {kind:'lane',key:prefix};
 }
 return {kind:'lights',key:'unscoped lights'};
}

/** True only when the object and every ancestor is visible. */
function isShown(object){
 for(let node=object;node;node=node.parent)if(node.visible===false)return false;
 return true;
}

const MATERIAL_TEXTURE_KEYS=['map','lightMap','aoMap','emissiveMap','bumpMap','normalMap','displacementMap','roughnessMap','metalnessMap','alphaMap','envMap','specularMap','sheenColorMap','clearcoatMap','transmissionMap'];

/** Walks up to the nearest owner: a lane prefix, a city zone, or the top-level group. */
function ownerOf(object,root,lanes){
 for(let node=object;node&&node!==root.parent;node=node.parent){
  const name=typeof node.name==='string'?node.name:'';
  for(const prefix of LANE_PREFIXES){
   if(name.startsWith(prefix)){if(lanes&&prefix)return {kind:'lane',key:prefix};}
  }
 }
 for(let node=object;node&&node!==root.parent;node=node.parent){
  if(typeof node.userData?.cityZone==='string'&&node.userData.cityZone)return {kind:'district',key:node.userData.cityZone};
 }
 // Static town batches are named after their zone key, optionally with a cell suffix.
 for(let node=object;node&&node!==root.parent;node=node.parent){
  const name=typeof node.name==='string'?node.name:'';
  const base=name.split(':')[0];
  if(base&&SCENE_BUDGETS.living.districts[base])return {kind:'district',key:base};
 }
 const proxy=(object.userData&&object.userData.crowdProxy)||/Distance proxy/.test(object.name??'');
 if(proxy)return {kind:'proxies',key:'proxies'};
 if(object instanceof T.Points||/petals|blooms|motes|mist|smoke|wisps|sparks|glints|droplets|embers|steam|fireworks/i.test(object.name??''))
  return {kind:'particles',key:'particles'};
 return {kind:'actors',key:'actors'};
}

/**
 * Census the built scene. Pass the realm root (a Group or the Scene itself).
 * `visibleOnly:false` measures what was built even if a prewarm pass hid it.
 */
export function measureScene(root,{visibleOnly=true}={}){
 const owners=new Map(),textures=new Map(),allGeometries=new Set();
 let pointLights=0,lightInvisible=0;
 const rowFor=owner=>{
  let row=owners.get(owner.key);
  if(!row){row={key:owner.key,kind:owner.kind,draws:0,instances:0,particles:0,lights:0,geometries:new Set(),nested:new Map()};owners.set(owner.key,row);}
  return row;
 };
 const bump=(owner,field,amount=1)=>{rowFor(owner)[field]+=amount;};
 root.updateMatrixWorld(true);
 root.traverse(object=>{
  if(object instanceof T.Light){
   // Only point lights cost per-fragment; count them even when hidden so a
   // lane cannot dodge its budget by toggling visibility.
   if(object.isPointLight){pointLights++;bump(lightOwnerOf(object,root),'lights',1);}
   return;
  }
  const draw=object instanceof T.Mesh||object instanceof T.Points||object instanceof T.Line;
  if(!draw)return;
  const owner=ownerOf(object,root,true);
  rowFor(owner);
  // Memory is visibility-independent: a lane layer switched off between light-up
  // waves still holds its buffers and its textures. Only draws and instances are
  // gated on visibility, because only those are submissions.
  const geometry=object.geometry;
  if(geometry){owners.get(owner.key).geometries.add(geometry);allGeometries.add(geometry);}
  const shown=!visibleOnly||isShown(object);
  // A lane nested inside a district's group charges the district nothing: its
  // draws belong to the lane row. Record what to subtract so the district row
  // measures the district's own work only.
  const nested=owner.kind==='district'?nestedLaneOf(object,root):undefined;
  const nestedEntry=nested?owners.get(owner.key).nested.get(nested)??{draws:0,instances:0,geometries:new Set()}:undefined;
  if(nested&&geometry)nestedEntry.geometries.add(geometry);
  if(!shown)return;
  bump(owner,'draws',1);
  if(object instanceof T.InstancedMesh)bump(owner,'instances',object.count);
  if(object instanceof T.Points)bump(owner,'particles',1);
  if(nested){
   nestedEntry.draws+=1;
   if(object instanceof T.InstancedMesh)nestedEntry.instances+=object.count;
   owners.get(owner.key).nested.set(nested,nestedEntry);
  }
  const materials=Array.isArray(object.material)?object.material:[object.material];
  for(const material of materials){
   if(!material)continue;
   for(const key of MATERIAL_TEXTURE_KEYS){
    const texture=material[key];
    if(texture&&!textures.has(texture.uuid))textures.set(texture.uuid,texture);
   }
   // Shader materials sometimes carry textures in uniforms.
   for(const value of Object.values(material.uniforms??{}))if(value?.value?.isTexture&&!textures.has(value.value.uuid))textures.set(value.value.uuid,value.value);
  }
 });
 const rows=[...owners.values()].map(row=>{
  let geometry=0;for(const g of row.geometries)geometry+=geometryBytes(g);
  const nested={};
  for(const [lane,entry] of row.nested){
   let bytes=0;for(const g of entry.geometries)bytes+=geometryBytes(g);
   nested[lane]={draws:entry.draws,instances:entry.instances,geometryBytes:bytes};
   // Net the nested lane out of the district it was built inside.
   row.draws-=entry.draws;row.instances-=entry.instances;geometry-=bytes;
  }
  return {key:row.key,kind:row.kind,draws:row.draws,instances:row.instances,particles:row.particles,lights:row.lights,geometries:row.geometries.size,geometryBytes:Math.max(0,geometry),nested:Object.keys(nested).length?nested:undefined};
 }).sort((a,b)=>b.draws-a.draws);
 const totals={
  draws:rows.reduce((sum,row)=>sum+row.draws,0),
  instances:rows.reduce((sum,row)=>sum+row.instances,0),
  particles:rows.reduce((sum,row)=>sum+row.particles,0),
  geometries:allGeometries.size,
  geometryBytes:[...allGeometries].reduce((sum,geometry)=>sum+geometryBytes(geometry),0),
  textures:textures.size,
  textureBytes:[...textures.values()].reduce((sum,texture)=>sum+textureBytes(texture),0),
  pointLights,
 };
 return {rows,districts:Object.fromEntries(rows.filter(r=>r.kind==='district').map(r=>[r.key,r])),
  lanes:Object.fromEntries(rows.filter(r=>r.kind==='lane').map(r=>[r.key,r])),
  actors:rows.find(r=>r.key==='actors'),proxies:rows.find(r=>r.key==='proxies'),particles:rows.find(r=>r.key==='particles'),
  totals};
}

const MB=1048576;
const KB=1024;
/**
 * Compare a census against a budget row set. Returns every breach rather than
 * the first, so one run reports all the work needed.
 */
export function checkBudgets(census,budgets){
 const violations=[];
 const compare=(scope,row,budget)=>{
  if(!budget)return;
  const check=(metric,actual,limit,unit)=> {
   if(limit===undefined)return;
   if(actual>limit)violations.push({scope,metric,actual:unit==='KB'?+(actual/KB).toFixed(1):unit==='MB'?+(actual/MB).toFixed(2):actual,
    budget:unit==='KB'?+(limit/KB).toFixed(1):unit==='MB'?+(limit/MB).toFixed(2):limit,unit:unit??'count'});
  };
  check('draws',row?.draws??0,budget.maxDraws);
  check('instances',row?.instances??0,budget.maxInstances);
  check('lights',row?.lights??0,budget.maxPointLights);
  check('geometry',row?.geometryBytes??0,budget.maxGeometryKB!==undefined?budget.maxGeometryKB*KB:undefined,'KB');
 };
 for(const [key,budget] of Object.entries(budgets.districts??{})){
  const measured=census.districts[key];
  if(!measured){if(budget.required)violations.push({scope:key,metric:'missing',actual:0,budget:1,unit:'count'});continue;}
  compare(key,measured,budget);
 }
 for(const key of ['actors','proxies','particles'])compare(key,census[key],budgets[key]);
 for(const [key,budget] of Object.entries(budgets.lanes??{}))compare(key,census.lanes[key],budget);
 const totals=census.totals;
 // `actual` for MB metrics is bytes; the limit is written in MB by hand. Compare in bytes.
 const checkTotal=(metric,actual,limit,unit)=>{
  if(limit===undefined)return;
  const limitBytes=unit==='MB'?limit*MB:limit;
  if(actual>limitBytes)violations.push({scope:'total',metric,actual:unit==='MB'?+(actual/MB).toFixed(2):actual,budget:unit==='MB'?limit:limit,unit:unit??'count'});
 };
 checkTotal('draws',totals.draws,budgets.totals?.maxDraws);
 checkTotal('instances',totals.instances,budgets.totals?.maxInstances);
 checkTotal('geometryMB',totals.geometryBytes,budgets.totals?.maxGeometryMB,'MB');
 checkTotal('textures',totals.textures,budgets.totals?.maxTextures);
 checkTotal('textureMB',totals.textureBytes,budgets.totals?.maxTextureMB,'MB');
 checkTotal('pointLights',totals.pointLights,budgets.totals?.maxPointLights);
 // A budget row for a district that no longer exists is dead weight.
 const unknown=Object.keys(budgets.districts??{}).filter(key=>!census.districts[key]&&!budgets.districts[key].optional);
 return {ok:violations.length===0&&unknown.length===0,violations,unbudgeted:unknown,
  // Every owner that draws but has no row: new work must claim a budget.
  uncovered:census.rows.filter(row=>row.draws>0&&!budgets.districts?.[row.key]&&!budgets.lanes?.[row.key]&&!['actors','proxies','particles'].includes(row.key)).map(row=>row.key)};
}
