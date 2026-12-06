import {combineStaticFinishSteps} from './static-finish-batches';
import {combineResidentDraws} from './resident-draw-batches';
import {packStaticPositions,packSmallIndex} from './pack-static-positions';
import {consolidateDetailProps,consolidateHomeFurniture} from './prop-instancing';
import * as T from 'three';
import {stepLegs} from './character-motion';
import {petalCarpet,pomScatter,farPomGeometry,bakeStaticPetalTail} from './flora';
import {buildTownFlagBatches} from './town-flag-batches';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {hiddenByThreshold} from './threshold-occlusion.mjs';
import {createPalette,random,paperTexture,labelTexture} from './materials';
import {arch,ball,batchRigid,bouquet,box,calavera,candle,chair,cylinder,ensureIndexed,flower,frame,line,mesh,person,sign,cloneGeometry} from './objects';
import {buildFamilyHome} from './family-home';
import {buildEntranceHomeSteps} from './entrance-home';
import {buildCelebration} from './celebration';
import {createAmbientMotion} from './ambient-motion';
import {buildUpperHomeSteps} from './upper-home';
import {buildHomeDoor} from './home-door';
import {buildWelcomeProcession} from './procession';
import {buildLanternQuarter} from './lantern-quarter';
import {buildCityOfRemembranceSteps,clearSeanceApron} from './city-of-remembrance';
import {buildRemembranceGarden} from './remembrance-garden';
import {buildRemembranceTextureSteps} from './remembrance-skin';
import {buildArtisanQuarter} from './artisan-quarter';
import {buildMemorialMarket} from './memorial-market';
import {createMarketInteriorLoader,marketInteriorAt} from '../interiors/market/index';
import {buildCityEnvelopeSteps} from './city-envelope';
import {MEMORIAL} from './memorial-location.mjs';
import {createDomesticSurfaces} from './domestic-surfaces';
import {buildPlazuela} from './plazuela';
import {createTownMaterials} from './town-materials';
import {buildStreetNeighbors} from './street-neighbors';
import {buildStreetFrontages} from './street-frontages';
import {buildCalaveraGate} from './calavera-gate';
import {buildEveningResidents} from './evening-world';
import {eveningWalkers} from './evening-walkers.mjs';
import {createNightAtmosphere} from './night-atmosphere';
import {createLightLane} from './light-lane';
import {MEMORY_LIGHT_BASE,PRACTICAL_GLIDE,PRACTICAL_SNAP_DISTANCE,TOMB_PRACTICAL} from './lighting';
import {createHeroLighting} from './hero-lighting';
import {createStreetFestoons} from './street-festoons';
import {createStreetLife} from './street-life';
import {createHomeInteriorLoader} from '../interiors/home/index';
import {buildCrowdLod} from './crowd-lod';
import {createTraffic} from '../vehicles/traffic';
import {livingParadePose,plazaStage,plazaAudience,plazaDancers} from './living-plaza.mjs';
import {buildPlazaBand} from './plaza-band';
import {buildCatrinaCourtyard} from './catrina-courtyard';

import {classCastById,classCastPlacements} from '../class-cast.mjs';
import {createClassCast} from './class-cast';

export type Hotspot={id:string;position:T.Vector3;chapter:string;label:string};
export type Collider={minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string};
/**
 * `detail` scales distance-based level of detail (1 = default, lower simplifies sooner).
 * `crowd` and `particles` are quality-preset density multipliers (1 = adaptive default).
 */
export type WorldCull={frustum:T.Frustum;far:number;inRoom?:boolean;detail?:number;near?:number;crowd?:number;particles?:number};
/**
 * `options.batch` is the shipped draw-call pass: it merges and instances every static
 * mesh, which is right for the game and useless for inspection, because a merged mesh
 * no longer knows which prop it came from. The remaster audit builds with
 * `batch:false` so it can judge individual graves, walls and mourners.
 */
type NeighborhoodOptions={batch?:boolean;extraStaticFinishes?:boolean};
/** The synchronous entry is used by census tools and the cinematic editor. */
export function createNeighborhood(scene:T.Object3D,options:NeighborhoodOptions={}){
  const build=buildNeighborhood(scene,options);
  for(;;){const step=build.next();if(step.done)return step.value;}
}
export function* buildNeighborhood(scene:T.Object3D,options:NeighborhoodOptions={}) {
  const batchStatic=options.batch!==false;
  const p=createPalette(),rng=random(319),staticRoot=new T.Group(),dynamic=new T.Group();scene.add(staticRoot,dynamic);
  const homeInteriorLoader=createHomeInteriorLoader(staticRoot);
  const marketInteriors=createMarketInteriorLoader(dynamic,p);
  const domestic=createDomesticSurfaces(p);
  const town=createTownMaterials(p);
  const streetNeighborsDyn=new T.Group(),eveningNeighborsDyn=new T.Group(),plazuelaDyn=new T.Group(),processionDyn=new T.Group();
  const quarterDyn=new T.Group(),cityDyn=new T.Group(),artisansDyn=new T.Group(),marketDyn=new T.Group(),eveningDyn=new T.Group(),entranceDyn=new T.Group(),plazaDyn=new T.Group();
  const trafficDyn=new T.Group();
  dynamic.add(streetNeighborsDyn,eveningNeighborsDyn,plazuelaDyn,processionDyn,quarterDyn,cityDyn,artisansDyn,marketDyn,eveningDyn,entranceDyn,plazaDyn,trafficDyn);
  const hotspots:Hotspot[]=[],flags:T.Mesh[]=[];
  const addHotspot=(id:string,position:number[],chapter:string,label:string)=>hotspots.push({id,position:new T.Vector3(...position as [number,number,number]),chapter,label});
  const addCandle=(parent:T.Object3D,x:number,y:number,z:number,h=.4)=>{candle(parent,p,x,y,z,h);};
  const solid=(m:T.Mesh,name:string)=>{m.userData.solid=name;return m;};
  const envelope=new T.Group();staticRoot.add(envelope);
  // Two shared practical lights support the cathedral, evening homes, cemetery altars and guitarist's mausoleum.
  // Lane 09 — named for the lighting audit; these are persistent: presence never changes, only position and level.
  const chancelLight=new T.PointLight('#ffb96b',44,18,2);chancelLight.name='Shared practical A';chancelLight.position.set(-46,3.2,29);scene.add(chancelLight);
  const courtLight=new T.PointLight('#ffd39b',30,17,2);courtLight.name='Shared practical B';courtLight.position.set(-46,4.5,19.6);scene.add(courtLight);
  // Reuse the same two practical lights in the nearest evening interior.
  const chancelPosition=new T.Vector3(-46,3.2,29),courtPosition=new T.Vector3(-46,4.5,19.6);
  const candleHomePosition=new T.Vector3(-57,2.5,11),musicHomePosition=new T.Vector3(-35,2.5,11);
  const tombLightPosition=new T.Vector3(66.4,2.55,-21),tombPortalPosition=new T.Vector3(62.2,2.85,-21),cemeteryAltarPosition=new T.Vector3(54,2.2,-31.8);
  const concertStagePosition=new T.Vector3(0,4.48,-47.55);
  const concertAudiencePosition=new T.Vector3(-4.75,3.33,-45.65);
  const plazuelaStagePosition=new T.Vector3(-42.5,3.4,-29.2),plazuelaStreetPosition=new T.Vector3(-37.8,3.2,-43.4);
  const marketStagePosition=new T.Vector3(35,3.8,-47.3),canalBridgePosition=new T.Vector3(21,3.2,-51.5);
  const avenuePorchPosition=new T.Vector3(29.8,3.2,-21.4),avenueSquarePosition=new T.Vector3(36.2,3.2,-17.5);
  // All important places occupy one continuous world, in meters.
  const streetGround=box(staticRoot,p.stone,-3.35,-.13,-32,35.7,.25,60);
  const gardenFloor=box(staticRoot,p.floor,9,.012,-54,12,.025,12);gardenFloor.userData.floorHeight=0;
  for(const side of [-1,1]){box(staticRoot,p.cream,side*3.7,.12,-18,1.05,.24,32);box(staticRoot,p.terra,side*3.2,.04,-18,.12,.08,32);}
  const {building,colors}=buildStreetFrontages(staticRoot,p,town.plaster);
  addHotspot('about',[2.9,2.7,-14.5],'street','What is Día de Muertos?');
  // The town gate stands on the paving seam where the approach road becomes the main street.
  buildCalaveraGate(staticRoot,p);
  // A living street: a bakery table, chairs, planted pots, baskets and folded textiles.
  solid(box(staticRoot,p.woodLight,2.5,.8,-13,1.2,.12,2.2),'bakery table');
  for(const z of [-13.8,-12.2])for(const x of [2.1,2.9])box(staticRoot,p.wood,x,.4,z,.06,.8,.06);
  for(let i=0;i<8;i++){const x=2.2+(i%2)*.4,z=-13.7+Math.floor(i/2)*.45;ball(staticRoot,p.bread,x,.95,z,.17,.1,.16);box(staticRoot,p.icing,x,1.04,z,.25,.025,.035);box(staticRoot,p.icing,x,1.04,z,.035,.025,.25);}
  chair(staticRoot,p,-2.7,-11,Math.PI/2);chair(staticRoot,p,2.7,-28,-Math.PI/2);
  for(const z of [-6,-13,-17,-27,-31])for(const side of [-1,1])bouquet(staticRoot,p,side*3.25,.16,z,.44);
  yield {name:'Traffic fleet',opening:true};
  yield 'Entrance and first street built';
  const traffic=createTraffic(trafficDyn);
  yield {name:'Street pedestrian rigs'};
  const streetNeighbors=buildStreetNeighbors(streetNeighborsDyn,p);
  yield {name:'Evening pedestrian rigs'};
  const eveningNeighbors=buildStreetNeighbors(eveningNeighborsDyn,p,eveningWalkers);
  yield {name:'Living night atmosphere and class cast'};
  const nightAtmosphere=createNightAtmosphere(dynamic);
  const schoolCast=createClassCast(dynamic,'living');
  for(const post of classCastPlacements){
    const actor=classCastById(post.actor)!;
    const offset=actor.look==='controller'?1.85:1.98;
    addHotspot(post.id,[post.position[0],post.position[1]+offset,post.position[2]],post.chapter,actor.name);
  }
  yield {name:'Opening family-house geometry'};
  const entrance=yield* buildEntranceHomeSteps(staticRoot,p,entranceDyn);
  yield {name:'Town envelope, landscape and back lots'};
  yield* buildCityEnvelopeSteps(envelope,p);
  const cityEnvelope=envelope.children[0];
  staticRoot.remove(envelope);staticRoot.add(cityEnvelope);
  staticRoot.children.unshift(staticRoot.children.pop()!);
  yield 'Street and town blocks built';
  yield {name:'Family ofrenda geometry'};
  // Ofrenda: textiles, tiers, cempasúchil arch, copal censer, offerings and an illustrative framed artwork.
  const altar=new T.Group();altar.position.set(-11.7,0,-21);altar.rotation.y=Math.PI/2;staticRoot.add(altar);
  for(let i=0;i<3;i++){
    solid(box(altar,p.wood,0,.34+i*.52,-i*.3,3.65-i*.6,.66,.95),'ofrenda');
    box(altar,p.cloth,0,.68+i*.52,-i*.3+.02,3.75-i*.6,.04,1.04);
    box(altar,p.cloth,0,.45+i*.52,.51-i*.3,3.75-i*.6,.47,.025);
    box(altar,p.gold,0,.65+i*.52,.515-i*.3,3.75-i*.6,.04,.025);
    for(let x=-1.75+i*.3;x<1.8-i*.3;x+=.18)flower(altar,p,x,.64+i*.52,.57-i*.3,.1);
  }
  // Towering marigold arch crowning the main home ofrenda.
  arch(altar,p,0,0,-.58,3.6,3.15);
  for(let i=0;i<=18;i++){
    const a=i/18*Math.PI;
    flower(altar,p,Math.cos(a)*1.8,2.39+Math.sin(a)*.75,-.50,.13,i%4===0?p.pink:p.orange);
  }
  for(const sx of [-1.8,1.8])for(let yy=.4;yy<2.4;yy+=.34)flower(altar,p,sx,yy,-.50,.11);
  const illustration=new T.TextureLoader().load('/assets/catrina-reference.jpg');illustration.colorSpace=T.SRGBColorSpace;
  frame(altar,p,illustration,0,2.22,-.62,.83,1.08);
  frame(altar,p,labelTexture('Siempre\nen casa',{background:'#613740',size:60,height:500,width:400}),-1.1,1.7,-.37,.45,.58);
  for(const x of [-1.4,1.4])bouquet(altar,p,x,.69,-.05,.35);
  for(let i=0;i<11;i++)addCandle(altar,-1.5+i*.3,.72+(i%3===0?.52:0),.35-(i%3===0?.3:0),.21+(i%4)*.08);
  for(let i=0;i<3;i++){ball(altar,p.bread,-.65+i*.32,.82,.44,.2,.115,.18);box(altar,p.icing,-.65+i*.32,.92,.44,.26,.03,.035);box(altar,p.icing,-.65+i*.32,.92,.44,.035,.03,.26);}
  cylinder(altar,p.gold,.64,.76,.35,.16,.03);cylinder(altar,p.water,.64,.91,.35,.075,.26);
  // Copal incense chalice & salt purification plate on the lower ofrenda tier.
  cylinder(altar,p.terra,0,.79,.40,.11,.15);cylinder(altar,p.terra,0,.90,.40,.14,.05);ball(altar,p.flame,0,.95,.40,.045,.03,.045);
  cylinder(altar,p.cream,1.05,.72,.38,.15,.022);box(altar,p.white,1.05,.74,.38,.18,.012,.03);box(altar,p.white,1.05,.74,.38,.03,.012,.18);
  const smallSkull=calavera(p,true);smallSkull.position.set(1,1.4,-.2);smallSkull.scale.setScalar(.18);altar.add(smallSkull);
  const smallSkullB=calavera(p,true);smallSkullB.position.set(-1,1.4,-.2);smallSkullB.scale.setScalar(.15);altar.add(smallSkullB);
  // Interactive anchors correspond to actual objects in the room.
  addHotspot('portrait',[-11.05,2.25,-21],'home','The portrait');addHotspot('bread',[-11.23,.92,-20.65],'home','Pan de muerto');
  addHotspot('water',[-11.28,.98,-21.65],'home','Water');addHotspot('flowers',[-11.2,1.3,-22.4],'home','Cempasúchil');addHotspot('candles',[-11.15,1.55,-20],'home','Candlelight');addHotspot('skull',[-11.3,1.6,-22],'home','Calaveritas');
  const altarLight=new T.PointLight('#ffb75c',16,10,1.8);altarLight.name='Family altar light';altarLight.position.set(-10.3,2.4,-21);scene.add(altarLight);
  yield 'Family home built';
  yield {name:'Concert plaza geometry and ensemble'};
  // Plaza: a bandstand, ribbons, a flower arch and community noticeboard.
  for(const z of [-36,-44]){building(-1,z,colors[z===-36?1:0],5.3,7,z===-36?12.8:9.5);building(1,z,colors[z===-36?2:1],5.8,7,9.5);}
  for(const [i,x] of [-8,-2,4].entries()){const backdrop=building(1,-53,colors[(i+1)%5],5.8+i*.35,5.9);backdrop.position.set(x,0,-53);backdrop.rotation.y=0;}
  const bandstand=new T.Group();bandstand.name='Santa Cecilia bandstand';staticRoot.add(bandstand);
  solid(box(bandstand,p.terra,plazaStage.x,.16,plazaStage.z,plazaStage.width,.32,plazaStage.depth),'bandstand');
  box(bandstand,p.woodLight,0,.37,plazaStage.z,plazaStage.width,.10,plazaStage.depth);
  box(bandstand,p.cream,0,.235,-45.77,8.9,.09,.18);
  for(const side of [-1,1]){
    // Raked stone stair treads at each wing leave the central apron clear.
    solid(box(bandstand,p.terra,side*3.4,.09,-45.60,1.2,.18,.39),'stage wing step');
    solid(box(bandstand,p.wood,side*4.1,2.27,-48.5,.24,3.68,.28),'stage canopy column');
    box(bandstand,p.gold,side*4.1,4.03,-48.5,.32,.19,.32);
    cylinder(bandstand,p.iron,side*4.0,.84,-45.96,.043,.84);
    ball(bandstand,p.flame,side*4.0,1.3,-45.96,.09,.13,.09);
    cylinder(bandstand,p.iron,side*4.75,1.63,-45.65,.055,3.26).userData.solid='plaza lamp post';
    box(bandstand,p.iron,side*4.75,3.17,-45.65,.26,.075,.27);
    box(bandstand,p.window,side*4.75,3.34,-45.65,.19,.27,.20);
    box(bandstand,p.iron,side*4.75,3.51,-45.65,.28,.075,.27);
  }
  box(bandstand,p.wood,0,4.10,-48.5,8.35,.23,.34);
  arch(bandstand,p,0,.42,-48.46,4.72,4.28);
  box(bandstand,p.iron,0,4.31,-47.55,6.9,.10,.12);
  for(const x of [-2.55,0,2.55]){
    box(bandstand,p.iron,x,4.45,-48.00,.10,.07,1.08);
    box(bandstand,p.iron,x,4.42,-47.55,.22,.15,.28);
    box(bandstand,p.window,x,4.34,-47.50,.17,.045,.18);
  }
  for(let i=0;i<=26;i++){
    const a=i/26*Math.PI;
    flower(bandstand,p,Math.cos(a)*2.42,3.28+Math.sin(a)*1.27,-48.27,.20,i%4===0?p.pink:p.orange);
  }
  for(let i=-10;i<=10;i++){
    flower(bandstand,p,i*.39,.33,-45.69,.13,i%3===0?p.pink:p.orange);
    flower(bandstand,p,i*.33,.029,-42.6,.12,i%2===0?p.orange:p.yellow);
  }
  sign(bandstand,'PLAZA DE SANTA CECILIA\nConcierto en vivo',0,4.67,-48.35,3.3,.52);
  // Central stage ensemble: a solo female singer with vintage brass microphone stand, guitarist, and mariachi trumpeter.
  const singer=person(p,p.rose,true,1);singer.group.position.set(0,plazaStage.floor,-46.9);singer.group.name='Plaza concert female singer';
  box(singer.torso,p.gold,0,.85,0,.36,.07,.24);
  for(let f=0;f<5;f++)flower(singer.head,p,-.14+f*.07,.18,.04,.07,f%2===0?p.orange:p.pink);
  batchRigid(singer.head);singer.head.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  plazaDyn.add(singer.group);
  // Vintage brass microphone stand right before the singer.
  const micStand=new T.Group();micStand.position.set(0,plazaStage.floor,-46.48);plazaDyn.add(micStand);
  cylinder(micStand,p.iron,0,.03,0,.14,.04);cylinder(micStand,p.gold,0,.72,0,.018,1.38);
  const micHead=box(micStand,p.gold,0,1.42,-.04,.06,.09,.07);micHead.rotation.x=-.35;ball(micStand,p.cream,0,1.43,-.055,.038,.045,.038);
  const guitarist=person(p,p.ochre,false,2);guitarist.group.position.set(-1.37,plazaStage.floor,-47.24);guitarist.group.rotation.y=.22;
  const stageGuitar=new T.Group();stageGuitar.position.set(0,.98,.22);stageGuitar.rotation.z=.28;guitarist.torso.add(stageGuitar);
  cylinder(stageGuitar,p.bread,0,0,0,.17,.08);ball(stageGuitar,p.woodLight,.16,.14,.02,.11,.13,.04);box(stageGuitar,p.wood,-.26,.22,.02,.46,.04,.03);
  guitarist.arms[0].rotation.x=-.75;guitarist.elbows[0].rotation.x=-.95;guitarist.arms[1].rotation.x=-.85;guitarist.elbows[1].rotation.x=-.8;
  plazaDyn.add(guitarist.group);
  const stageTrumpeter=person(p,p.teal,false,3);stageTrumpeter.group.position.set(1.37,plazaStage.floor,-47.24);stageTrumpeter.group.rotation.y=-.22;
  const stageHorn=cylinder(stageTrumpeter.torso,p.gold,.24,1.25,.38,.05,.42);stageHorn.rotation.x=Math.PI/2;
  ball(stageTrumpeter.torso,p.gold,.24,1.25,.61,.12,.11,.035);stageTrumpeter.arms[1].rotation.x=-.95;
  plazaDyn.add(stageTrumpeter.group);
  // Warm volumetric stage spotlight cone illuminating the Living Singer without an extra PointLight.
  const livingSpotBeam=new T.Mesh(new T.ConeGeometry(1.55,3.8,24,1,true),new T.MeshBasicMaterial({color:'#ffd382',transparent:true,opacity:.09,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  livingSpotBeam.name='Living stage spotlight beam';livingSpotBeam.position.set(0,2.3,-46.75);livingSpotBeam.rotation.x=-.12;plazaDyn.add(livingSpotBeam);
  addHotspot('concert',[2.35,2.25,-43.5],'plaza','Plaza Concert · Live Singer');
  addHotspot('concert-market',[35,2.05,-55.2],'market','Lantern Market Serenata Concert');
  addHotspot('concert-plazuela',[-41.5,1.85,-29.2],'plazuela','Plazuela Courtyard Serenata');
  addHotspot('concert-afterlife',[58,84.8,-234.0],'any','Grand Afterlife Concert Stage');
  addHotspot('marigold-waterfalls',[16.5,88.8,-146.7],'underworld','Cascadas de Cempasúchil');
  addHotspot('afterlife-alebrije',[58,125.2,-178.0],'underworld','Gran Alebrije Guardián');
  addHotspot('underworld-lantern-court',[105.5,84.7,-122.5],'underworld','Visit the Lantern Court');
  addHotspot('underworld-overlook',[39.0,84.2,-94.0],'underworld','El Mirador · Living World Below');
  addHotspot('underworld-concert',[58,84.6,-188.0],'underworld','Grand Concert & Guitarist');
  addHotspot('family-shoemaker',[-48.55,1.65,-21.775],'plazuela','Visit the family shoemaker');
  addHotspot('host-west-study',[-24.6,4.6,-12.2],'west-study','West Study · books & paper flowers');
  addHotspot('music-salon',[-6.0,1.5,-12.6],'music-salon','Villa music & reading salon');
  addHotspot('hearth-parlor',[-18.8,1.5,-20.5],'hearth-parlor','West hearth parlor');
  addHotspot('elder-memory',[-12.1,1.45,-26.2],'celebration','Abuela’s keepsake portrait');
  addHotspot('burial-vigil',[50.2,1.5,-11.5],'graves','Traditional graveside burial vigil');
  // Grand Opera exterior hotspots on physically meaningful objects
  addHotspot('opera-entrance',[58,82.15,-113.95],'underworld','Gran Teatro de los Recuerdos · main doors');
  addHotspot('opera-marquee',[58,93,-112.4],'underworld','Marquee lantern over the entrance');
  addHotspot('opera-sign',[58,90.2,-114.85],'underworld','Teatro de los Recuerdos sign');
  addHotspot('opera-ticket-office',[79.9,83,-128.5],'underworld','Ticket office · enter the theatre');
  addHotspot('opera-customs-house',[38.5,83,-128.5],'underworld','Customs house · district services');
  addHotspot('mother-portrait',[-11.15,4.15,-12.92],'family','Portrait of her mother');
  addHotspot('ps5-game',[-22.1,4.9,-12.35],'playroom','🎮 Play DDE 6 on PS5');
  // Vibrant Coco-inspired owl alebrije spirit perched above the Plaza Concert arch.
  const plazaAlebrije=new T.Group();plazaAlebrije.name='Plaza marigold alebrije';plazaAlebrije.position.set(2.35,4.18,-47.1);plazaDyn.add(plazaAlebrije);
  ball(plazaAlebrije,p.paperTeal,0,0,0,.18,.22,.28);ball(plazaAlebrije,p.pink,0,.20,.20,.14,.14,.14);
  const plazaAlebrijeWings:T.Mesh[]=[];
  for(const sx of [-1,1]){
    const w=box(plazaAlebrije,p.gold,sx*.28,.08,0,.44,.04,.22);w.rotation.z=sx*.25;plazaAlebrijeWings.push(w);
    ball(plazaAlebrije,p.orange,sx*.07,.24,.28,.032,.032,.032);
  }
  const board=new T.Group();board.position.set(-5.6,0,-44.5);board.rotation.y=.35;staticRoot.add(board);
  for(const x of [-.7,.7])box(board,p.wood,x,1.1,0,.1,2.2,.12);
  box(board,p.woodLight,0,2.1,0,1.9,1.6,.16);
  sign(board,'Talleres · Historias\nMemoria compartida',0,2.1,.1,1.7,1.4);
  board.userData.solid='community noticeboard';
  addHotspot('events',[-5.5,2.4,-44.4],'plaza','Open the community board');addHotspot('regions',[6,2.15,-43.4],'plaza','Traditions across Mexico');
  const regionBoard=sign(staticRoot,'MÉXICO\nMuchos lugares\nMuchas memorias',6,2.15,-43.5,1.8,1.4,-.2);for(const x of [-.7,.7])box(regionBoard,p.wood,x,-1.1,0,.07,1.4,.1);regionBoard.userData.solid='regional noticeboard';
  const watchers=plazaAudience.map(({x,z},i)=>{
    const audienceMember=person(p,[p.rose,p.teal,p.cream,p.ochre,p.purple,p.paperTeal][i%6],i%3===2,15+i);
    const yaw=Math.atan2(-x,-46.9-z);
    audienceMember.group.name='Santa Cecilia concert audience '+(i+1);
    audienceMember.group.position.set(x,0,z);
    audienceMember.group.rotation.y=yaw;
    audienceMember.elbows.forEach(elbow=>elbow.rotation.x=-.6);
    plazaDyn.add(audienceMember.group);
    return {audienceMember,yaw};
  });
  // Mariachi band, dancing couples and clapping spectators. Lives in plazaDyn so the plaza cull and motion gate apply.
  const plazaBand=buildPlazaBand(plazaDyn);
  const dancers=plazaDancers.map(({x,z},i)=>{
    const dancer=person(p,[p.pink,p.paperTeal,p.rose,p.cream][i],false,9+i);
    dancer.group.name='Plaza folklorico dancer';
    dancer.group.position.set(x,plazaStage.floor,z);
    cylinder(dancer.torso,i%2?p.paperTeal:p.gold,0,.44,0,.26,.46);
    for(let f=0;f<3;f++)flower(dancer.head,p,-.09+f*.09,.19,.04,.065,i%2?p.pink:p.orange);
    batchRigid(dancer.head);
    plazaDyn.add(dancer.group);
    return {dancer,x,z};
  });
  const host=person(p,p.cream);host.group.position.set(-5,0,-18.5);host.group.rotation.y=.65;dynamic.add(host.group);
  yield 'Concert plaza built';
  yield {name:'Concert plaza parade rigs'};
  // Living Town Plaza Parade: marigold parade float, two towering mojiganga stilt puppets, and drum/banner marchers circling the outer plaza!
  const livingParade:{group:T.Group;kind:'float'|'mojiganga'|'marcher';actor?:ReturnType<typeof person>;limbs?:T.Group[]}[]=[];
  const paradeFloat=new T.Group();paradeFloat.name='Living town marigold parade float';plazaDyn.add(paradeFloat);
  box(paradeFloat,p.wood,0,.36,0,1.15,.18,1.85);box(paradeFloat,p.gold,0,.48,0,1.22,.08,1.92);
  for(const wx of [-.62,.62])for(const wz of [-.62,.62])cylinder(paradeFloat,p.terra,wx,.19,wz,.19,.08).rotation.z=Math.PI/2;
  arch(paradeFloat,p,0,.46,0,1.05,1.85);
  for(let i=0;i<=8;i++){const a=i/8*Math.PI;flower(paradeFloat,p,Math.cos(a)*.52,1.65+Math.sin(a)*.55,0,.13,i%2?p.orange:p.pink);}
  const floatCrest=calavera(p,true);floatCrest.position.set(0,1.02,.18);floatCrest.scale.setScalar(.55);paradeFloat.add(floatCrest);
  candle(paradeFloat,p,-.35,.52,.65,.18);candle(paradeFloat,p,.35,.52,.65,.18);
  batchRigid(paradeFloat);
  paradeFloat.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  livingParade.push({group:paradeFloat,kind:'float'});
  for(const [idx,label,col,hatCol] of [[0,'Living town mojiganga Catrina',p.pink,p.gold],[1,'Living town mojiganga Catrín',p.purple,p.cream]] as const){
    const puppet=new T.Group();puppet.name=label;plazaDyn.add(puppet);
    cylinder(puppet,p.wood,0,.95,0,.04,1.9);
    cylinder(puppet,col,0,1.55,0,.42,1.15);
    box(puppet,p.gold,0,2.15,0,.48,.10,.30);
    const sk=calavera(p,true);sk.position.set(0,2.62,.02);sk.scale.setScalar(.62);puppet.add(sk);
    cylinder(puppet,hatCol,0,2.94,0,.44,.04);cylinder(puppet,col,0,3.04,0,.18,.18);
    if(idx===0)for(let f=0;f<5;f++)flower(puppet,p,-.22+f*.11,3.0,.14,.07,p.orange);
    const armL=new T.Group(),armR=new T.Group();armL.position.set(-.34,2.15,0);armR.position.set(.34,2.15,0);
    cylinder(armL,col,0,-.32,0,.055,.64);cylinder(armR,col,0,-.32,0,.055,.64);
    puppet.add(armL,armR);batchRigid(puppet,new Set([armL,armR]));puppet.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    livingParade.push({group:puppet,kind:'mojiganga',limbs:[armL,armR]});
  }
  for(let m=0;m<4;m++){
    const marcher=person(p,[p.rose,p.paperTeal,p.ochre,p.purple][m],m%2===0,m+20);
    marcher.group.name='Living town parade marcher';plazaDyn.add(marcher.group);
    if(m%2===0){
      // Snare / fiesta drum slung in front of the marcher.
      cylinder(marcher.torso,p.gold,0,.92,.28,.16,.20);cylinder(marcher.torso,p.cream,0,1.03,.28,.15,.03);
    }else{
      // Tall marigold & papel picado parade banner pole.
      cylinder(marcher.arms[0],p.wood,0,-.12,.10,.02,1.5);
      box(marcher.arms[0],m===1?p.pink:p.paperTeal,.22,.46,.10,.44,.34,.025);
      flower(marcher.arms[0],p,0,.68,.10,.11,p.orange);
      batchRigid(marcher.arms[0]);
    }
    marcher.group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    livingParade.push({group:marcher.group,kind:'marcher',actor:marcher});
  }
  const paradeSpaces=livingParade.map(({kind})=>({
    minX:0,maxX:0,minZ:0,maxZ:0,minY:0,maxY:2.7,name:'plaza procession '+kind,
  }));
  const poseLivingParade=(time:number)=>{

    livingParade.forEach((entry,idx)=>{
      const {x:px,z:pz,yaw}=livingParadePose(idx*Math.PI*2/livingParade.length+time*.22);
      entry.group.position.set(px,entry.kind==='marcher'?Math.abs(Math.sin(time*3.2+idx))*.04:0,pz);
      entry.group.rotation.y=yaw;
      const half=entry.kind==='marcher'?.29:entry.kind==='mojiganga'?.53:.78, space=paradeSpaces[idx];
      space.minX=px-half;space.maxX=px+half;space.minZ=pz-half;space.maxZ=pz+half;
      if(entry.kind==='mojiganga'&&entry.limbs){
        entry.group.rotation.z=Math.sin(time*2.2+idx)*.07;
        entry.limbs[0].rotation.z=-.35+Math.sin(time*3.0+idx)*.28;entry.limbs[1].rotation.z=.35-Math.sin(time*3.0+idx)*.28;
      }else if(entry.kind==='marcher'&&entry.actor){
        const step=Math.sin(time*3.2+idx);
        stepLegs(entry.actor,time*3.2+idx,.32);
        entry.actor.torso.rotation.z=step*.04;entry.actor.head.rotation.y=Math.sin(time*1.2+idx)*.15;
        entry.actor.arms[0].rotation.x=-.45+Math.sin(time*4.5+idx)*.18;entry.actor.arms[1].rotation.x=-.55-Math.sin(time*4.5+idx)*.22;
      }
    });
  };
  poseLivingParade(0);
  yield 'Procession built';
  const remembranceTextures=yield* buildRemembranceTextureSteps();
  yield {name:'Remembrance garden geometry'};
  // The walled remembrance garden and its candle tables live in their own module so the
  // room can be audited, instanced and remastered without rebuilding the whole town.
  const garden=buildRemembranceGarden(staticRoot,dynamic,p,addCandle,remembranceTextures);
  const memoryGroup=garden.memoryGroup,memoryFlame=garden.memoryFlame;
  const memoryLight=new T.PointLight('#ffbc63',MEMORY_LIGHT_BASE,5,2);memoryLight.name='Remembrance table light';memoryLight.position.set(56,1.8,-5);scene.add(memoryLight);
  addHotspot('remember',[56,1.6,-5],'garden','Light a remembrance candle');
  yield {name:'Petal paths, lanterns and papel picado'};
  // Petal paths follow the street, turn into the home, then return toward the garden.
  const petalGeo=new T.SphereGeometry(1,5,3),matrix=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),sc=new T.Vector3();
  // A glowing carpet down the street, as in the key art: dense at the centre, thinning to the kerbs, then into the home and on to the garden.
  const orangeCarpet=petalCarpet(staticRoot,p.orange,5200,(r,i)=>{
    const across=(r()+r()+r()-1.5)*1.25;let x=across,z=-r()*57;
    if(i<900){x=-3-r()*8.3;z=-21+across*.75;}
    if(i>4500){x=56+across;z=-10+r()*5;}
    return [x,.034+r()*.03,z];
  });
  const yellowCarpet=petalCarpet(staticRoot,p.yellow,1100,(r,i)=>{const across=(r()+r()-1)*1.5;return i<200?[-3-r()*8.3,.04+r()*.03,-21+across*.7]:[across,.04+r()*.03,-r()*57];},207);
  {
    // Blooms and low candles mark both edges of the path.
    const blooms:[number,number,number][]=[],lights=new T.Group();lights.name='Petal path candles';staticRoot.add(lights);
    for(let k=0;k<130;k++){const z=-1.2-k*.43,side=k%2?1:-1;blooms.push([side*(1.5+rng()*.28),.075,z+rng()*.2]);if(k%3===0)blooms.push([side*(1.72+rng()*.2),.07,z+.2]);if(k%9===4)candle(lights,p,side*1.95,0,z,.2+rng()*.12);}
    pomScatter(staticRoot,[p.orange,p.yellow,p.orange],blooms,.105);batchRigid(lights);
  }
  // Paper is cut through alpha, then gently catches the same breeze as the petals.
  const alpha=paperTexture(),paperColors=['#e63980','#edb133','#39afab','#9a59ba','#ee6647'];
  const paperMaterials=paperColors.map(color=>new T.MeshStandardMaterial({color,alphaMap:alpha,alphaTest:.5,side:T.DoubleSide,roughness:.85}));
  for(const z of [-3,-8,-13,-18,-27,-32,-37,-43,-48]){
    line(staticRoot,p.wood,[new T.Vector3(-4.2,5.5,z),new T.Vector3(0,4.2,z),new T.Vector3(4.2,5.5,z)],.018);
    for(let i=0;i<11;i++){const x=-3.8+i*.76,y=4.2+(x*x/16)*1.25;
      const flag=mesh(dynamic,new T.PlaneGeometry(.62,.8,3,6),paperMaterials[(i+Math.abs(z))%5],x,y-.39,z);flag.userData.phase=i+z;flags.push(flag);
    }
  }
  for(const z of [-18.2,-23.7]){
    line(staticRoot,p.wood,[new T.Vector3(-12.3,3.18,z),new T.Vector3(-8,2.94,z),new T.Vector3(-3.8,3.18,z)],.016);
    for(let i=0;i<10;i++){const flag=mesh(dynamic,new T.PlaneGeometry(.56,.65),paperMaterials[i%5],-12+i*.87,2.58+Math.abs(4.5-i)*.06,z);flags.push(flag);}
  }
  const {batches:flagBatches,sway:paperSway}=buildTownFlagBatches(dynamic,flags,paperMaterials[0]);
  // Strings of warm bulbs add depth without a point light per lamp.
  for(const z of [-5.5,-15.5,-29.5,-39.5,-46.5]){
    line(staticRoot,p.iron,[new T.Vector3(-4,4.8,z),new T.Vector3(0,3.8,z),new T.Vector3(4,4.8,z)],.012);
    for(let i=0;i<15;i++){const x=-3.8+i*.54;ball(staticRoot,p.flame,x,3.8+x*x*.06,z,.045,.075,.045);}
  }
  let cityEntrance=false;
  const skull=calavera(p);skull.position.set(0,2.3,0);dynamic.add(skull);
  // An opaque threshold around the sockets reveals the actual destination through each eye.
  const maskShape=new T.Shape();maskShape.moveTo(-50,-30);maskShape.lineTo(50,-30);maskShape.lineTo(50,30);maskShape.lineTo(-50,30);maskShape.closePath();
  for(const x of [-.58,.58]){const hole=new T.Path();hole.absellipse(x,2.78,.54,.62,0,Math.PI*2,true);maskShape.holes.push(hole);}
  const maskMat=new T.MeshBasicMaterial({color:'#100f1b',transparent:true,depthWrite:false});const thresholdMask=mesh(dynamic,new T.ShapeGeometry(maskShape,40),maskMat,0,0,-.65);
  const key=new T.PointLight('#ffe0ae',24,11,2);key.name='Threshold key light';key.position.set(-2,4,3);scene.add(key);
  const rim=new T.PointLight('#d25b88',12,7,2);rim.name='Threshold rim light';rim.position.set(2,3,-1);scene.add(rim);
  yield 'Street decorations built';
  yield {name:'Family house and celebration geometry'};
  const familyDynamic=new T.Group(),partyDynamic=new T.Group(),upperDynamic=new T.Group();dynamic.add(familyDynamic,partyDynamic,upperDynamic);
  const family=buildFamilyHome(staticRoot,familyDynamic,p),party=buildCelebration(staticRoot,partyDynamic,p);
  yield;
  yield {name:'Plazuela geometry'};
  const plazuela=buildPlazuela(staticRoot,plazuelaDyn,p);
  yield;
  yield {name:'Street procession models'};
  const procession=buildWelcomeProcession(processionDyn,p);
  yield;
  yield {name:'Lantern Quarter geometry'};
  const quarter=buildLanternQuarter(staticRoot,quarterDyn,p);
  yield;
  yield {name:'Cemetery and family avenue geometry'};
  const city=yield* buildCityOfRemembranceSteps(staticRoot,cityDyn,p,remembranceTextures);
  yield;
  yield {name:'Artisan Quarter geometry'};
  const artisans=buildArtisanQuarter(staticRoot,artisansDyn,p,city.resident);
  yield;
  yield {name:'Memorial Market geometry'};
  const memorialMarket=buildMemorialMarket(staticRoot,marketDyn,p,city.resident);
  yield;
  yield {name:'Catrina Courtyard geometry'};
  const catrinaRoot=new T.Group();catrinaRoot.position.set(80.8,0,-78);staticRoot.add(catrinaRoot);
  const catrinaCourtyard=buildCatrinaCourtyard(catrinaRoot,p,resource=>resource,{stone:town.limestone,wood:town.wood},dynamic);
  yield;
  yield {name:'Evening residents and exhibit anchors'};
  const eveningResidents=buildEveningResidents(eveningDyn,p,city.resident);
  addHotspot('artisan-courtyard',[53.5,1.8,-49.5],'artisan-courtyard','Barrio de los Artesanos');
  addHotspot('pottery-studio',[60.4,1.6,-41.3],'artisan-courtyard','Taller de Alfarería y Velas');
  addHotspot('alebrije-workshop',[65.2,1.6,-51.1],'artisan-courtyard','Casa de Alebrijes y Papel');
  addHotspot('luthier-home',[55.1,1.6,-60.3],'artisan-courtyard','Casa del Laudero y Música');
  addHotspot('chocolate-brazier',[40.95,1.5,-48.32],'market','Pan de Muerto & Chocolate Caliente');
  addHotspot('canal-flowers',[33.5,1.35,-49.5],'market','Canal de Flores y Velas');
  addHotspot('cemetery-copal',[48.0,1.45,-26.5],'cemetery','Copal incense & candle vigil');
  addHotspot('night-supper-court',[-36,2.8,-49.05],'any','Visit the bread & atole court');
  addHotspot('night-cathedral',[-46,2.4,15.5],'any','Enter the cathedral');
  addHotspot('night-offerings',[-46,2.7,26.6],'any','The room of memories');
  addHotspot('night-tomb',[57.4,2.2,-21],'any','Enter the guitarist’s tomb');
  addHotspot('tomb-shrine',[66.4,1.95,-21],'any','The guitarist’s tomb & altar');
  addHotspot('tomb-4-altars',[61.25,1.8,-30.5],'any','Tomb 4 & side altars');
  addHotspot('enter-other-world',[56.5,2.2,-16.0],'any','Cross to the World of the Dead ✨');
  addHotspot('cemetery-altar',[54,2.1,-32.2],'cemetery','Community cemetery altar');
  addHotspot('alebrije',[45.3,1.45,-19.2],'cemetery','Spirit guides & alebrijes');
  city.hostAnchors.forEach(h=>addHotspot('host-'+h.id,h.position.toArray(),h.id,'Hear the host'));
  arch(staticRoot,p,-8.6,0,-32.4,3.2,3.7);
  for(let i=0;i<13;i++){const a=i/12*Math.PI;flower(staticRoot,p,-8.6+Math.cos(a)*1.6,2.85+Math.sin(a)*.86,-32.55,.16);}
  yield 'Districts and cemetery built';
  yield {name:'Upper home and Playroom geometry'};
  const upperHome=yield* buildUpperHomeSteps(staticRoot,upperDynamic,p),doors=buildHomeDoor(dynamic,p);
  const familyCenter=new T.Vector3(-10.5,1.5,-12),partyCenter=new T.Vector3(-16,1.5,-28);
  // Keep the point-light count stable while distant household animation sleeps.
  const familyLights:T.PointLight[]=[];for(const group of [familyDynamic,upperDynamic])group.traverse(o=>{if(o instanceof T.PointLight)familyLights.push(o);});familyLights.forEach(light=>scene.add(light));
  // The fixed architecture owns the cached sun shadows. Moving details stay lit
  // without redrawing every building into a shadow map on every frame.
  dynamic.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  yield 'Playroom and upper home built';
  yield {name:'Static transforms, floor parcels and collision bounds'};
  // Merge static primitives by shared material: detail without thousands of draw calls.
  staticRoot.updateMatrixWorld(true);
  // The household floors own their parcels. The former unbroken street slab
  // passed just 5 mm below them, producing competing depth samples at oblique
  // angles. Subtract the real authored floor bounds instead of stacking paving.
  let groundParcels=[{minX:-21.2,maxX:14.5,minZ:-62,maxZ:-2}];
  staticRoot.traverse(object=>{
    if(object.userData.floorHeight!==0)return;
    const floor=new T.Box3().setFromObject(object);
    groundParcels=groundParcels.flatMap(parcel=>{
      const left=Math.max(parcel.minX,floor.min.x),right=Math.min(parcel.maxX,floor.max.x),south=Math.max(parcel.minZ,floor.min.z),north=Math.min(parcel.maxZ,floor.max.z);
      if(left>=right||south>=north)return [parcel];
      return [
        {minX:parcel.minX,maxX:left,minZ:parcel.minZ,maxZ:parcel.maxZ},
        {minX:right,maxX:parcel.maxX,minZ:parcel.minZ,maxZ:parcel.maxZ},
        {minX:left,maxX:right,minZ:parcel.minZ,maxZ:south},
        {minX:left,maxX:right,minZ:north,maxZ:parcel.maxZ},
      ].filter(part=>part.maxX-part.minX>.00001&&part.maxZ-part.minZ>.00001);
    });
  });
  staticRoot.remove(streetGround);
  for(const parcel of groundParcels)box(staticRoot,p.stone,(parcel.minX+parcel.maxX)/2,-.13,(parcel.minZ+parcel.maxZ)/2,parcel.maxX-parcel.minX,.25,parcel.maxZ-parcel.minZ);
  staticRoot.updateMatrixWorld(true);
  const colliders:Collider[]=[];staticRoot.traverse(o=>{if(o.userData.solid){const b=new T.Box3().setFromObject(o);colliders.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,minY:b.min.y,maxY:b.max.y,name:o.userData.solid});}});colliders.push(...doors.bounds,...city.colliders,...party.colliders,...plazuela.colliders,...marketInteriors.colliders);
  const audienceSpaces=plazaAudience.map(({x,z},i)=>({
    minX:x-.32,maxX:x+.32,minZ:z-.32,maxZ:z+.32,minY:0,maxY:1.8,name:'concert spectator '+(i+1),
  }));
  const plazaPerformanceSpace={minX:-6.9,maxX:6.9,minZ:-45.35,maxZ:-34.45,minY:0,maxY:2,
    name:'concert and parade reservation'};
  // Street pedestrians yield the court to performers and the local audience.
  const npcGeometry=[...colliders,...city.personalSpaces,plazaPerformanceSpace];
  streetNeighbors.setObstacles(npcGeometry);eveningNeighbors.setObstacles(npcGeometry);
  yield;
  yield {name:'Resident navigation and flame extraction'};
  const pedestrianAgents=[...streetNeighbors.agents,...eveningNeighbors.agents];
  const pedestrianSpaces=pedestrianAgents.map(a=>({minX:a.x-a.radius,maxX:a.x+a.radius,minZ:a.z-a.radius,maxZ:a.z+a.radius,minY:.035,maxY:a.height+.035,name:'moving resident '+a.id}));
  const householdNeighbors:{id:string;x:number;z:number;floor:number;height:number;eyeY:number;role:string}[]=[];
  dynamic.updateMatrixWorld(true);dynamic.traverse(node=>{if(!node.userData.householdRole&&!node.userData.householdGreetingRole)return;const at=node.getWorldPosition(new T.Vector3()),floor=Number(node.userData.floorHeight)||0,seated=!!node.userData.householdSeated;householdNeighbors.push({id:node.name,x:at.x,z:at.z,floor,height:seated?1.25:1.65,eyeY:floor+(seated?1.10:1.5),role:node.userData.householdRole??node.userData.householdGreetingRole});});
  const householdSpaces=householdNeighbors.map(a=>({minX:a.x-.28,maxX:a.x+.28,minZ:a.z-.28,maxZ:a.z+.28,minY:a.floor+.02,maxY:a.floor+a.height,name:'household resident '+a.id}));
  const npcColliders=[...city.personalSpaces,...artisans.personalSpaces,...pedestrianSpaces,...householdSpaces,...memorialMarket.visitorSpaces,...audienceSpaces,...paradeSpaces];
  const updateNpcSpaces=()=>pedestrianAgents.forEach((a,i)=>{const s=pedestrianSpaces[i];s.minX=a.x-a.radius;s.maxX=a.x+a.radius;s.minZ=a.z-a.radius;s.maxZ=a.z+a.radius;});
  // Extract every flame/bulb mesh (p.flame) from staticRoot into animated InstancedMesh batches so ALL 300+ candles & lanterns flicker without static-batch freeze or extra shadow cost.
  type FlameEntry={pos:T.Vector3;quat:T.Quaternion;scl:T.Vector3;phase:number;isCandle:boolean};
  const flameGroups=new Map<string,{geo:T.BufferGeometry;entries:FlameEntry[]}>();
  const flameSources:T.Mesh[]=[];
  staticRoot.traverse(o=>{
    if(o instanceof T.Mesh&&o.material===p.flame&&o.parent){
      flameSources.push(o);
      const pos=new T.Vector3(),quat=new T.Quaternion(),scl=new T.Vector3();
      o.matrixWorld.decompose(pos,quat,scl);
      const cellKey=`${o.geometry.uuid}:${Math.floor(pos.x/24)}:${Math.floor(pos.z/24)}`;
      let grp=flameGroups.get(cellKey);
      if(!grp){grp={geo:o.geometry,entries:[]};flameGroups.set(cellKey,grp);}
      const phase=Math.abs(pos.x*3.17+pos.z*5.43+pos.y*1.91);
      grp.entries.push({pos,quat,scl,phase,isCandle:scl.y<.20&&scl.x<.13});
    }
  });
  for(const m of flameSources)m.parent?.remove(m);
  const dynamicFlames:{mesh:T.Mesh;baseScl:T.Vector3;phase:number;owner:T.Object3D|null}[]=[];
  dynamic.traverse(o=>{
    if(o instanceof T.Mesh&&o.material===p.flame&&o!==memoryFlame){
      let cur:T.Object3D|null=o;while(cur&&cur.parent!==dynamic)cur=cur.parent;
      dynamicFlames.push({mesh:o,baseScl:o.scale.clone(),phase:Math.abs(o.position.x*4.1+o.position.z*7.3),owner:cur});
    }
  });
  const flamePos=new T.Vector3(),flameScl=new T.Vector3(),flameQuat=new T.Quaternion(),flameMat4=new T.Matrix4(),flameSwirl=new T.Quaternion(),flameEuler=new T.Euler();
  yield;
  yield {name:'Flame instancing and halo setup'};
  const flameBatches=[...flameGroups.values()].map(({geo,entries},idx)=>{
    const im=new T.InstancedMesh(geo,p.flame,entries.length);
    im.name=`Town flickering candle and lantern flames ${idx+1}`;
    const b=new T.Box3();entries.forEach(e=>b.expandByPoint(e.pos));
    const sphere=b.getBoundingSphere(new T.Sphere());sphere.radius+=1.4;
    im.boundingSphere=sphere;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.castShadow=false;im.frustumCulled=true;
    dynamic.add(im);
    return {im,entries,sphere};
  });
  const haloSprites:{sp:T.Sprite;sphere:T.Sphere}[]=[];
  if(typeof document!=='undefined'){
    const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64;
    const hc=haloCanvas.getContext('2d');
    if(hc&&typeof hc.createRadialGradient==='function'){const gr=hc.createRadialGradient(32,32,0,32,32,32);if(gr){gr.addColorStop(0,'rgba(255,222,150,0.92)');gr.addColorStop(0.35,'rgba(255,165,68,0.34)');gr.addColorStop(1,'rgba(255,120,25,0)');hc.fillStyle=gr;hc.fillRect(0,0,64,64);}}
    const haloTex=new T.CanvasTexture(haloCanvas);haloTex.colorSpace=T.SRGBColorSpace;
    const haloMat=new T.SpriteMaterial({map:haloTex,color:'#ffb854',transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    const lanterns=[...flameGroups.values()].flatMap(g=>g.entries).filter(e=>!e.isCandle&&e.pos.x>-48&&e.pos.x<76&&e.pos.z>-72&&e.pos.z<14);
    for(let i=0;i<lanterns.length&&i<56;i++){
      const e=lanterns[i],sp=new T.Sprite(haloMat);
      sp.position.copy(e.pos);
      const s=Math.max(.55,Math.min(1.6,Math.max(e.scl.x,e.scl.y)*4.8));
      sp.scale.set(s,s,1);
      dynamic.add(sp);
      haloSprites.push({sp,sphere:new T.Sphere(e.pos.clone(),s)});
    }
  }
  const canSee=(sphere:T.Sphere,camera:T.Vector3,cull:WorldCull,maxDist=cull.far)=>{
    const r=Math.min(maxDist,cull.far)+sphere.radius;
    return sphere.center.distanceToSquared(camera)<=r*r&&cull.frustum.intersectsSphere(sphere);
  };
  yield 'Navigation and street lighting prepared';
  yield {name:'Practical lights, festoons and street-life rigs'};
  // LIGHT LANE: dense instanced emissive glow (windowsill veladoras, doorway farolitos,
  // path luminarias, lit ofrendas) plus a capped pool of camera-near practical lights.
  // Anchors are scanned before static batching merges the facades away.
  const lightLane=createLightLane(staticRoot,flameBatches.flatMap(fb=>fb.entries));
  scene.add(lightLane.group);
  // HERO LIGHTING: warm pools, god-rays, wet-cobble reflections and beat-synced breathing
  // on the cathedral, plaza stage and big ofrendas — no new PointLights, all instanced.
  const hero=createHeroLighting(lightLane.reflectAnchors);
  scene.add(hero.group);
  // WAVE 3: overhead papel picado garlands on the remaining main streets + marigold petal trails.
  const festoons=createStreetFestoons(p,paperColors);
  scene.add(festoons.group);
  let breathValue=1;
  // R35: district-scheduled street life — sweeping, cooking, papel picado tending,
  // guitar, dancing, visiting pairs, baskets, children and greeters, all instanced.
  const streetLife=createStreetLife(dynamic,p);
  scene.add(streetLife.group);
  const poseFlames=(time:number,camera?:T.Vector3,cull?:WorldCull)=>{
    for(const {im,entries,sphere} of flameBatches){
      if(cull&&camera&&!canSee(sphere,camera,cull,82)){im.visible=false;continue;}
      im.visible=true;
      for(let i=0;i<entries.length;i++){
        const e=entries[i];
        const w1=Math.sin(time*7.4+e.phase),w2=Math.sin(time*13.2+e.phase*2.1),w3=Math.cos(time*5.8+e.phase*1.3);
        const ampY=e.isCandle?.18:.05,ampXZ=e.isCandle?.09:.03;
        const sy=e.scl.y*(1+w1*ampY+w2*(ampY*.45));
        const sx=e.scl.x*(1+w3*ampXZ),sz=e.scl.z*(1-w3*(ampXZ*.7));
        flamePos.copy(e.pos);
        if(e.isCandle)flamePos.y+=(sy-e.scl.y)*.55;
        if(e.isCandle){flameEuler.set(w2*.055,0,w3*.065);flameSwirl.setFromEuler(flameEuler);flameQuat.copy(e.quat).multiply(flameSwirl);}
        else flameQuat.copy(e.quat);
        flameScl.set(sx,sy,sz);
        flameMat4.compose(flamePos,flameQuat,flameScl);
        im.setMatrixAt(i,flameMat4);
      }
      im.instanceMatrix.needsUpdate=true;
    }
    for(const d of dynamicFlames){
      if(cull&&d.owner&&!d.owner.visible)continue;
      const w=Math.sin(time*7.8+d.phase);
      d.mesh.scale.set(d.baseScl.x*(1+Math.cos(time*6.1+d.phase)*.07),d.baseScl.y*(1+w*.16),d.baseScl.z*(1-Math.cos(time*6.1+d.phase)*.05));
    }
  };
  poseFlames(0);
  yield 'Street effects prepared';
  yield {name:'Collect static mesh batches'};
  const batches=new Map<string,{material:T.Material;geos:T.BufferGeometry[];shadow?:boolean}>(),instances:T.InstancedMesh[]=[];
  const repeated=new Map<string,{key:string;material:T.Material;geometry:T.BufferGeometry;meshes:T.Mesh[]}>();
  const tm=createTownMaterials(p);
  const spatialZones=new Set(['plaza','garden','lantern-quarter','artisan-quarter','crossing','skyline','family-avenue','north-neighborhood','cemetery','plazuela','plazuela-street','evening-interiors','evening-residents','city-boundary']);
  const noShadowZone=/^(city-|skyline|cemetery|artisan-quarter|lantern-quarter)/;
  const noShadowMats=new Set<T.Material>([p.stone,p.floor,p.flame,p.orange,p.yellow,p.pink,p.leaf,p.water,p.wax,p.bread,p.icing,tm.paving,tm.leaf,tm.window]);
  const geoSizeVec=new T.Vector3();
  const geoMaxDim=(g:T.BufferGeometry)=>{if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingBox)return 1;g.boundingBox.getSize(geoSizeVec);return Math.max(geoSizeVec.x,geoSizeVec.y,geoSizeVec.z);};
  staticRoot.traverse(o=>{
    if(o instanceof T.InstancedMesh){instances.push(o);return;}
    if(o instanceof T.Mesh && !Array.isArray(o.material)){
      const x=o.matrixWorld.elements[12],y=o.matrixWorld.elements[13],z=o.matrixWorld.elements[14],zone=o.userData.cityZone??(x>48.5&&z<=-37.5?'artisan-quarter':x>27&&z>-34?(x>43?'cemetery':z>-17?'north-neighborhood':'family-avenue'):x>49?'skyline':x>27?'lantern-quarter':x>14?'crossing':x<-13.2&&z>-17?(y>3.1?'upper-home':'stair-hall'):x<-7.8&&z>-16.7?'family':x<-8&&z>-33&&z<-23.5?'celebration':x<-4&&z<-17&&z>-26?'home':z<-49?'garden':z<-33?'plaza':z<-17?'street-south':'street-north');
      // A 32 m cemetery grid split material batches and increased visible draws
      // at the cemetery and inside the tomb, so keep the measured 40 m grid.
      // The narrow first street is normally seen lengthwise. Share its material batches
      // across the centreline of each district; keep the north and south owners separate.
      // Keep blended surfaces in their original cells so their depth ordering does not change.
      // All original transforms/materials stay intact; other districts keep their culling cells.
      const streetZone=(zone==='street-north'||zone==='street-south')&&!o.material.transparent;
      // Both sides of the artisan storefronts and family avenue are visible
      // down their corridors. Group opaque materials across their width, not
      // between successive blocks. Blended props keep their existing cells.
      const courtStrip=(zone==='artisan-quarter'||zone==='family-avenue')&&!o.material.transparent;
      const reusable=zone==='family-avenue'&&o.userData.reuseAvenueSkull;
      if(reusable)o.userData.reuseDenseStatic=true;
      const cell=zone==='crossing'&&!o.material.transparent?'crossing:bridge':reusable?`family-avenue:calavera-court`:streetZone?`${zone}:spine`:courtStrip?`${zone}:strip:${Math.floor(z/32)}`:zone==='cemetery'?`${zone}:${Math.floor((x-41)/40)}:${Math.floor((z+37)/40)}`:
        spatialZones.has(zone)?`${zone}:${Math.floor(x/32)}:${Math.floor(z/32)}`:zone;
      const key=cell+o.material.uuid,geometryKey=key+o.geometry.uuid;
      const entry:{key:string;material:T.Material;geometry:T.BufferGeometry;meshes:T.Mesh[]}=repeated.get(geometryKey)??{key,material:o.material,geometry:o.geometry,meshes:[]};entry.meshes.push(o);repeated.set(geometryKey,entry);
    }
  });
  if(!batchStatic)for(const entry of repeated.values())for(const m of entry.meshes)if(!m.parent)m.parent=staticRoot;
  function packStaticSurfaceAttributes(geometry:T.BufferGeometry){
    const normal=geometry.getAttribute('normal'),uv=geometry.getAttribute('uv');
    if(normal){
      const packed=new T.Int8BufferAttribute(new Int8Array(normal.count*3),3,true);
      for(let i=0;i<normal.count;i++)packed.setXYZ(i,normal.getX(i),normal.getY(i),normal.getZ(i));
      geometry.setAttribute('normal',packed);
    }
    if(uv){
      const packed=new T.Float16BufferAttribute(new Uint16Array(uv.count*2),2);
      for(let i=0;i<uv.count;i++)packed.setXY(i,uv.getX(i),uv.getY(i));
      geometry.setAttribute('uv',packed);
    }
  }
  const reusableSources=new Map<T.BufferGeometry,number>();
  for(const {key,geometry,meshes} of repeated.values())
    if(key.startsWith('crossing:')&&meshes.every(m=>m.userData.reuseDenseStatic))
      reusableSources.set(geometry,(reusableSources.get(geometry)??0)+1);
  const packedTemplates=new Map<T.BufferGeometry,{geometry:T.BufferGeometry;decode:T.Matrix4|null}>();
  for(const {key,material,geometry,meshes} of repeated.values()){
    yield {name:'Prepare static batch: '+key.slice(0,-material.uuid.length)};
    const reuse=batchStatic&&meshes.every(m=>m.userData.reuseDenseStatic);
    if(meshes.length>=12||(reuse&&(meshes.length>=2||(reusableSources.get(geometry)??0)>1))){
      // Shared architectural templates retain their topology. Quantize once
      // in template space, independent of colour, instance count or material.
      let template=packedTemplates.get(geometry);
      if(reuse&&!template){
        const instanceGeometry=mergeVertices(geometry,1e-7),packing=packStaticPositions(instanceGeometry);
        const decode=packing?new T.Matrix4().makeScale(packing.scale,packing.scale,packing.scale).setPosition(packing.center):null;
        packStaticSurfaceAttributes(instanceGeometry);
        template={geometry:instanceGeometry,decode};
        packedTemplates.set(geometry,template);
      }
      const instanceGeometry=reuse&&template?template.geometry:geometry;
      const decode=reuse&&template?template.decode:null;
      const batch=new T.InstancedMesh(instanceGeometry,material,meshes.length);
      batch.name=key.slice(0,-material.uuid.length);
      let maxWorldDim=0;
      const gMax=geoMaxDim(geometry);
      for(let i=0;i<meshes.length;i++){
        const m=meshes[i];
        batch.setMatrixAt(i,decode?m.matrixWorld.clone().multiply(decode):m.matrixWorld);
        if(maxWorldDim<.42){
          const ms=Math.max(Math.abs(m.scale.x),Math.abs(m.scale.y),Math.abs(m.scale.z))*gMax;
          if(ms>maxWorldDim)maxWorldDim=ms;
        }
      }
      batch.computeBoundingSphere();batch.receiveShadow=true;
      batch.castShadow=!noShadowZone.test(batch.name)&&!noShadowMats.has(material)&&maxWorldDim>=.42;
      instances.push(batch);
    }else{
      const entry=batches.get(key)??{material,geos:[]};
      for(const m of meshes){entry.geos.push(ensureIndexed(cloneGeometry(geometry).applyMatrix4(m.matrixWorld)));}
      batches.set(key,entry);
    }
  }
  if(!batchStatic){
    // The audit judges the same rooms the tour does, so the town is opened up exactly as
    // the shipped build does before batching would have merged it.
    clearSeanceApron(scene);
    repeated.clear();
  }
  yield {name:'Combine static material finishes'};
  if(batchStatic){yield* combineStaticFinishSteps(batches,(name,mat)=>!noShadowZone.test(name)&&!noShadowMats.has(mat),options.extraStaticFinishes);staticRoot.clear();}
  yield 'Static surfaces grouped';
  const introGround:T.Mesh[]=[];
  if(batchStatic)for(const [key,{material:mat,geos,shadow}] of batches){
    yield {name:'Merge static geometry: '+key.slice(0,-mat.uuid.length)};
    let merged=mergeGeometries(geos,false);
    if(merged){
      const name=key.slice(0,-mat.uuid.length);
      const compact=/^(home|upper-home|stair-hall|street-north|street-south|artisan-quarter|family-avenue|crossing|north-neighborhood)(:|$)/.test(name);
      if(compact){
        if(shadow===undefined){
          const welded=mergeVertices(merged,1e-7);
          merged.dispose();
          merged=welded;
        }
        // These surfaces are baked in world coordinates. Keep positions and triangle order,
        // and pack surface normals and UVs without introducing extra material batches.
        packStaticSurfaceAttributes(merged);
        if(name.startsWith('crossing:'))packSmallIndex(merged);
      }
      const m=new T.Mesh(merged,mat);
      if(mat instanceof T.MeshStandardMaterial&&!mat.displacementMap&&
        (shadow!==undefined||mat.onBeforeCompile===T.Material.prototype.onBeforeCompile)&&
        /^(home|upper-home|street-north|street-south|family-avenue|crossing)(:|$)/.test(name)){
        const packed=packStaticPositions(merged,name.startsWith('crossing:')?.00075:.0005);
        if(packed){m.position.copy(packed.center);m.scale.setScalar(packed.scale);}
      }
      m.name=name;m.receiveShadow=true;m.castShadow=shadow??(!noShadowZone.test(name)&&!noShadowMats.has(mat));
      staticRoot.add(m);if(name.startsWith('city-'))introGround.push(m);
    }
    geos.forEach(g=>g.dispose());
  }
  yield {name:'Assemble and consolidate static geometry'};
  instances.forEach(o=>{staticRoot.add(o);if(o.name.startsWith('city-'))introGround.push(o);});
  if(batchStatic){
    staticRoot.updateMatrixWorld(true);
    consolidateDetailProps(staticRoot);
    consolidateHomeFurniture(staticRoot);
    // Keep exactly the old seeded path. Only the static representation of the
    // doorstep and garden scatter changes; airborne petals still animate.
    bakeStaticPetalTail(orangeCarpet,340);
    bakeStaticPetalTail(yellowCarpet,1100);
    bakeStaticPetalTail(garden.pathMesh,280);
    const fixedScatter=staticRoot.children.filter((o):o is T.InstancedMesh=>
      o instanceof T.InstancedMesh&&o.material===p.orange&&!o.castShadow&&
      o.geometry.getAttribute('position').count===24);
    const market=fixedScatter.find(o=>o.userData.cityZone==='artisan-quarter'&&o.name==='Marigold petal carpet');
    const house=fixedScatter.find(o=>o.name==='home'&&o.count>=16);
    const southern=fixedScatter.find(o=>o.name==='street-south:spine'&&o.count>=16);
    if(market)bakeStaticPetalTail(market,60);
    if(house){
      const baked=bakeStaticPetalTail(house,16);
      if(baked)baked.userData.cityZone='home';
    }
    if(southern)bakeStaticPetalTail(southern,16);
  }
  yield 'Static geometry packed';
  // These zone batches own baked transforms. Doors, flames and actors live in dynamic.
  staticRoot.updateMatrixWorld(true);
  staticRoot.children.forEach(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false;});
  const SMALL_DETAIL_SIZE=.5,SMALL_DETAIL_RANGE=90;
  // Freeze offscreen entrance actors, but preserve doorway or window framing. The generous
  // envelope includes all adjoining entrances and is intentionally conservative.
  const foyerVisibilityBox=new T.Box3(new T.Vector3(-25.2,-.4,-25.7),new T.Vector3(-3.2,6.8,-8.4));
  yield;
  yield {name:'Static visibility bounds'};
  const staticEntries=staticRoot.children.map(o=>{
    // A group can only survive on the root when the merge pass was skipped for the
    // remaster audit; it is culled as one unit from the bounds of its whole rig.
    let sphere:T.Sphere=o instanceof T.Mesh||o instanceof T.InstancedMesh?new T.Sphere().set(new T.Vector3(),0):new T.Box3().setFromObject(o).getBoundingSphere(new T.Sphere());
    // Batches made only of petals, candles and similar small pieces stop drawing once they are a few pixels across.
    let range=Infinity;
    if(o instanceof T.InstancedMesh){
      if(!o.boundingSphere)o.computeBoundingSphere();sphere=(o.boundingSphere??new T.Sphere()).clone();if(o.count===0)sphere.radius=0;
      const unit=geoMaxDim(o.geometry),e=o.instanceMatrix.array;let largest=0;
      for(let i=0;i<o.count&&largest<SMALL_DETAIL_SIZE;i++){const k=i*16;largest=Math.max(largest,unit*Math.sqrt(Math.max(e[k]*e[k]+e[k+1]*e[k+1]+e[k+2]*e[k+2],e[k+4]*e[k+4]+e[k+5]*e[k+5]+e[k+6]*e[k+6],e[k+8]*e[k+8]+e[k+9]*e[k+9]+e[k+10]*e[k+10])));}
      // Lights read from across town at night, so glowing pieces and the far skyline always draw.
      const m=o.material as T.MeshStandardMaterial,glows=Array.isArray(o.material)||!(m instanceof T.MeshStandardMaterial)||(m.emissiveIntensity>=.4&&m.emissive.getHex()!==0);
      if(o.count>0&&largest<SMALL_DETAIL_SIZE&&!glows&&!o.name.startsWith('city-'))range=SMALL_DETAIL_RANGE;
    }
    else if(o instanceof T.Mesh){const m=o;if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();sphere=(m.geometry.boundingSphere??new T.Sphere()).clone().applyMatrix4(m.matrixWorld);}
    return {o,isCity:o.name.startsWith('city-'),isFar:/skyline|far-city|city-boundary/i.test(o.name),nearBloom:o instanceof T.InstancedMesh&&o.name==='Slim marigold blooms'?o.geometry:null,sphere,range};
  });
  const thresholdHidden:T.Object3D[]=[],thresholdSphere=new T.Sphere();
  const deferBehindThreshold=(camera:T.Vector3)=>{
    if(maskMat.opacity!==1||!thresholdMask.visible)return;
    staticRoot.updateMatrixWorld(true);dynamic.updateMatrixWorld(true);
    for(const root of [staticRoot,dynamic])root.traverseVisible(o=>{
      if(!(o instanceof T.Mesh)||o===thresholdMask||o.castShadow||o.children.length>0)return;
      if(o instanceof T.InstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();if(!o.boundingSphere)return;thresholdSphere.copy(o.boundingSphere);}
      else {if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();if(!o.geometry.boundingSphere)return;thresholdSphere.copy(o.geometry.boundingSphere);}
      thresholdSphere.applyMatrix4(o.matrixWorld);
      if(hiddenByThreshold(thresholdSphere,camera,maskMat.opacity)){o.visible=false;thresholdHidden.push(o);}
    });
  };
  const livingWorldSphere=new T.Sphere(new T.Vector3(10,12,-24),135);
  const groupSphere=(g:T.Object3D,pad=5)=>{const b=new T.Box3().setFromObject(g);const s=b.isEmpty()?new T.Sphere(new T.Vector3(0,0,0),1):b.getBoundingSphere(new T.Sphere());s.radius+=pad;return s;};
  const streetWalkSphere=streetNeighbors.sphere.clone();streetWalkSphere.radius+=2;
  const eveningWalkSphere=eveningNeighbors.sphere.clone();eveningWalkSphere.radius+=2;
  const plazuelaSphere=groupSphere(plazuelaDyn,5);
  const trafficSphere=groupSphere(trafficDyn,6);
  const processionSphere=groupSphere(processionDyn,8);
  const quarterSphere=groupSphere(quarterDyn,5);
  const citySphere=groupSphere(cityDyn,5);
  const artisansSphere=groupSphere(artisansDyn,5);
  const memorialMarketSphere=groupSphere(marketDyn,5);
  const eveningDynSphere=groupSphere(eveningDyn,5);
  const entranceSphere=groupSphere(entranceDyn,3);
  const familySphere=groupSphere(familyDynamic,3);
  const partySphere=groupSphere(partyDynamic,3);
  const upperSphere=groupSphere(upperDynamic,3);
  const plazaDynSphere=new T.Sphere(new T.Vector3(0,2.2,-42.5),12.7);
  const hostSphere=new T.Sphere(new T.Vector3(-5,1.0,-18.5),2.5);
  const doorsSphere=new T.Sphere(new T.Vector3(-3.85,1.5,-21),4.5);
  const driftSphere=new T.Sphere(new T.Vector3(0,2.3,-28.5),30);
  const skyLanternSphere=new T.Sphere(new T.Vector3(27,17,-36),44);
  const copalSphere=new T.Sphere(new T.Vector3(56,2.5,-26),24);
  // Spatial material batches retain Three.js' conservative native frustum
  // bounds. A doorway or sampled roof ray cannot safely hide an entire cell:
  // the same batch can contain walls, stairs and visible neighboring facades.
  // Airborne petals are restrained and distributed through the inhabited route.
  const drift=new T.InstancedMesh(petalGeo,p.orange,100),driftBase=Array.from({length:100},()=>new T.Vector3((rng()-.5)*7,.3+rng()*4,-rng()*57));dynamic.add(drift);
  const driftEuler=new T.Euler(),homeCourtLightPos=new T.Vector3();
  const skyLanternSeeds=Array.from({length:16},(_,i)=>({x:(i<6?0:i<11?24:54)+(rng()-.5)*22,z:(i<6?-42:i<11?-50:-22)+(rng()-.5)*20,y0:7+(i%5)*3.4,speed:.42+(i%4)*.11,phase:i*.95}));
  const skyLanternGeo=new T.CylinderGeometry(.22,.16,.44,8),skyLanternGlowMat=new T.MeshBasicMaterial({color:'#ffbc54',toneMapped:false});
  const skyLanterns=new T.InstancedMesh(skyLanternGeo,skyLanternGlowMat,skyLanternSeeds.length);skyLanterns.name='Sky remembrance lanterns';skyLanterns.frustumCulled=false;dynamic.add(skyLanterns);
  const poseSkyLanterns=(time:number)=>{
    skyLanternSeeds.forEach((s,i)=>{
      const y=7+((s.y0-7+time*s.speed)%20);
      v.set(s.x+Math.sin(time*.25+s.phase)*1.2,y,s.z+Math.cos(time*.22+s.phase)*1.0);
      driftEuler.set(Math.sin(time*.8+s.phase)*.05,time*.2+s.phase,Math.cos(time*.7+s.phase)*.05);
      q.setFromEuler(driftEuler);
      sc.set(1,1,1);matrix.compose(v,q,sc);skyLanterns.setMatrixAt(i,matrix);
    });
    skyLanterns.instanceMatrix.needsUpdate=true;
  };
  poseSkyLanterns(0);
  const copalOrigins=[[54.0,1.25,-32.2],[48.0,0.85,-26.5],[66.4,1.25,-21.0]] as const;
  const copalCount=30,copalPos=new Float32Array(copalCount*3);
  const fillCopal=(time:number)=>{
    for(let i=0;i<copalCount;i++){
      const o=copalOrigins[i%3],ph=((i/10)+time*.18)%1;
      copalPos[i*3]=o[0]+Math.sin(time*1.3+i*1.7)*(.08+ph*.26);
      copalPos[i*3+1]=o[1]+ph*2.6;
      copalPos[i*3+2]=o[2]+Math.cos(time*1.1+i*1.9)*(.08+ph*.22);
    }
  };
  fillCopal(0);
  const copalGeo=new T.BufferGeometry();copalGeo.setAttribute('position',new T.BufferAttribute(copalPos,3).setUsage(T.DynamicDrawUsage));
  const copalWisps=new T.Points(copalGeo,new T.PointsMaterial({color:'#e5ddff',size:.22,transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending}));
  copalWisps.name='Cemetery copal incense wisps';copalWisps.frustumCulled=false;dynamic.add(copalWisps);
  const ambientMotion=createAmbientMotion(dynamic);
  // Built last, once every resident and prop is in place: distant figures draw as one baked mesh each.
  yield 'Visibility bounds prepared';
  yield {name:'Crowd proxy baking'};
  const crowdLod=yield* buildCrowdLod(dynamic,undefined,combineResidentDraws);
  let interactionBoost=0,interactionPos=new T.Vector3();
  // Lane 09 — shared practical glide state: the pair converges on its new post
  // instead of teleporting the instant a region box is entered, so illumination
  // never "changes on arrival" and neighbouring areas cross-fade during traversal.
  let lastPracticalTime=-1;const lastPracticalCam=new T.Vector3(NaN,NaN,NaN);
  return {p,hotspots,colliders,npcColliders,householdNeighbors,npcAgents:pedestrianAgents,skull,thresholdMask,key,rim,memoryLight,memoryFlame,prepareNavigation:doors.update,setHostSpeech:city.setHostSpeech,lightLane,hero,catrinaCourtyard,festoons,streetLife,traffic,marketInteriors,insertPlayroomDisc:upperHome.insertDisc,resetPlayroomDisc:upperHome.resetDisc,
    /** Music beat breathing (0..~1.12) from the runtime's shared beat follower. */
    setBreath(value:number){breathValue=Number.isFinite(value)?Math.max(.5,Math.min(1.3,value)):1;},
    ofrendaStatus(position:T.Vector3){return city.ofrendaStatus(position);},
    lightOfrenda(position:T.Vector3){return city.lightOfrenda(position);},
    setCityEntrance(value:boolean){
      cityEntrance=value;
      if(value){skull.visible=false;thresholdMask.visible=false;}
    },
    setPrewarm(active:boolean){
      staticRoot.visible=true;dynamic.visible=true;
      staticEntries.forEach(e=>{e.o.visible=e.o instanceof T.InstancedMesh?e.o.count>0:true;});
      [streetNeighborsDyn,eveningNeighborsDyn,plazuelaDyn,processionDyn,quarterDyn,cityDyn,artisansDyn,eveningDyn,entranceDyn,familyDynamic,partyDynamic,upperDynamic,plazaDyn,trafficDyn,host.group,doors.group,drift,skyLanterns,memoryFlame].forEach(g=>{g.visible=true;});
      thresholdMask.visible=!cityEntrance;skull.visible=!cityEntrance;
      flameBatches.forEach(fb=>{fb.im.visible=true;});flagBatches.forEach(fb=>{fb.batch.visible=true;});
      haloSprites.forEach(h=>{h.sp.visible=true;});nightAtmosphere.setVisible(active);crowdLod.setPrewarm(active);
      schoolCast.update(0,false);
      lightLane.prewarm();
      hero.prewarm();
      festoons.prewarm();
      streetLife.prewarm();
    },
    triggerInteraction(kind:string,pos:T.Vector3){interactionBoost=kind==='hearth'?26:22;interactionPos.copy(pos);},
    update(time:number,progress:number,motion:boolean,memory:boolean,camera:T.Vector3,cull?:WorldCull,residentTime=time) {
      thresholdHidden.splice(0).forEach(o=>{o.visible=true;});
      interactionBoost=Math.max(0,interactionBoost-.35);
      if(cull&&!cull.frustum.intersectsSphere(livingWorldSphere)){
        staticRoot.visible=false;dynamic.visible=false;
        // Lane 09 — the practical lights keep their presence for the realm's whole
        // lifetime; nothing draws while the town is off-screen, and flipping light
        // visibility here would recompile every shader when it comes back.
        nightAtmosphere.setVisible(false);
        lightLane.group.visible=false;
        hero.group.visible=false;
        festoons.group.visible=false;
        streetLife.group.visible=false;
        return;
      }
      staticRoot.visible=true;dynamic.visible=true;
      schoolCast.update(residentTime,motion,cull?camera:undefined,cityEntrance?progress:undefined);
      marketInteriors.update(camera,time,motion);
      if(motion){paperSway.value=time;ambientMotion.update(time,true);}
      catrinaCourtyard.update(time,motion?1:0,camera,cull?.frustum);
      // An unculled update (pause, study backdrop, audits) shows every figure in full, like the rest of the town.
      const detail=cull?.detail??1;
      // Density and particle profiles remain separate from the capped crowd switch range.
      crowdLod.update(cull?camera:undefined,detail*(cull?.crowd??1),cull?.near??0);
      const inClosedRoom=!!cull&&cull.far<40;
      const canSeeFoyer=!cull||foyerVisibilityBox.containsPoint(camera)||cull.frustum.intersectsBox(foyerVisibilityBox);
      for(const e of staticEntries){
        if(e.nearBloom&&e.o instanceof T.InstancedMesh){
          // One batch and the original matrices/bounds; use the cheaper shape only
          // when even the closest edge of the whole batch is beyond the LOD range.
          const distance=camera.distanceTo(e.sphere.center)-e.sphere.radius;
          const far=!!cull&&distance>(e.o.geometry===farPomGeometry?23:27);
          e.o.geometry=far?farPomGeometry:e.nearBloom;
        }
        if(e.o instanceof T.InstancedMesh&&e.o.count===0){e.o.visible=!cull&&(!e.isCity||cityEntrance||progress>=.157);continue;}
        const baseVis=!e.isCity||cityEntrance||progress>=.157;
        e.o.visible=baseVis&&(!cull||((!inClosedRoom||!e.isFar)&&canSee(e.sphere,camera,cull,e.range*detail)));
      }
      for(const h of haloSprites)h.sp.visible=!cull||canSee(h.sphere,camera,cull,72);
      const approach=T.MathUtils.smoothstep(progress,.08,.205);maskMat.opacity=1-T.MathUtils.smoothstep(progress,.12,.157);thresholdMask.visible=!cityEntrance&&progress<.157;
      skull.visible=!cityEntrance&&progress<.24;
      // Lane 09 — persistent lighting state: the practicals stay resident and all
      // state (threshold approach, memory moments) rides on intensity. Never flip
      // a light's `visible` inside the realm: it recompiles every lit material and
      // makes illumination appear to switch on only after the player arrives.
      key.intensity=24*(1-approach);rim.intensity=12*(1-approach);
      altarLight.distance=12;altarLight.decay=1.6;
      // The altar keeps its light before anyone arrives — figures and altars read
      // the same from every approach, with only the flicker and interaction lift.
      altarLight.intensity=18+(motion?Math.sin(time*5.2)*1.0:0)+interactionBoost*.35;
      const memoryMoment=memory||interactionBoost>4;
      memoryFlame.visible=memoryMoment;
      // A permanent floor keeps the remembrance table readable; the memory moment
      // brightens the light instead of switching it on.
      memoryLight.intensity=MEMORY_LIGHT_BASE+(memoryMoment?4.6+interactionBoost*.45+(motion?Math.sin(time*6.4)*.8:0):0);
      if(memoryMoment&&motion)memoryFlame.scale.set(.036*(1+Math.cos(time*6.4)*.08+interactionBoost*.01),.085*(1+Math.sin(time*7.9)*.18+interactionBoost*.02),.036);
      doors.group.visible=!cull||canSee(doorsSphere,camera,cull,76);
      doors.update(camera);
      if(processionDyn.visible=!cull||canSee(processionSphere,camera,cull,74))procession.update(time,motion,camera);
      if(quarterDyn.visible=!cull||canSee(quarterSphere,camera,cull,46))quarter.update(time,motion,camera);
      if(artisansDyn.visible=!cull||canSee(artisansSphere,camera,cull,42))artisans.update(residentTime,motion,camera);
      if(marketDyn.visible=!cull||canSee(memorialMarketSphere,camera,cull,44))memorialMarket.update(residentTime,motion,camera);
      if(cityDyn.visible=!cull||canSee(citySphere,camera,cull,52))city.update(residentTime,motion,camera,cull);
      if(eveningDyn.visible=!cull||canSee(eveningDynSphere,camera,cull,44))eveningResidents.update(residentTime,motion,camera);
      if(plazuelaDyn.visible=!cull||canSee(plazuelaSphere,camera,cull,44))plazuela.update(time,motion,camera);
      if(trafficDyn.visible=!cull||canSee(trafficSphere,camera,cull,60))traffic.update(time,motion,camera);
      if(streetNeighborsDyn.visible=!cull||canSee(streetWalkSphere,camera,cull,72))streetNeighbors.update(residentTime,motion,camera);
      if(eveningNeighborsDyn.visible=!cull||canSee(eveningWalkSphere,camera,cull,46))eveningNeighbors.update(residentTime,motion,camera);
      updateNpcSpaces();
      nightAtmosphere.setVisible(!cull||(progress>=.157&&!cull.inRoom&&camera.y<38));
      nightAtmosphere.update(time,motion);
      lightLane.update(time,motion,camera,cull,progress,breathValue);
      hero.update(time,motion,camera,cull,lightLane.lightUp,breathValue);
      festoons.update(time,motion,camera,cull);
      streetLife.update(time,motion,camera,cull,progress,breathValue);
      const inHome=camera.z>6&&camera.z<16&&(camera.x<-52||camera.x>-40&&camera.x<-30);
      const inVilla=camera.x>-28&&camera.x<-3.0&&camera.z>-26.5&&camera.z<-3.0;
      const inArtisan=camera.x>46&&camera.x<68&&camera.z>-12&&camera.z<20;
      const inArtisanQuarter=camera.x>44&&camera.x<73.5&&camera.z>=-86&&camera.z<=-36;
      const inMemorialMarket=camera.x>=73.5&&camera.x<90&&camera.z>=-58&&camera.z<=-40;
      const inEastHomes=camera.x>22&&camera.x<42&&camera.z>-14&&camera.z<18;
      const inCemetery=camera.x>42&&camera.z>-36&&camera.z<-2;
      const inTomb=camera.x>59&&camera.z>-25&&camera.z<-17;
      const inCelebration=camera.x>-22&&camera.x<-8&&camera.z>-33&&camera.z<-23;
      const inPlaza=Math.abs(camera.x)<12&&camera.z<-31&&camera.z>-53;
      const inSupperCourt=camera.x>-49&&camera.x<-26&&camera.z<-46.5&&camera.z>-59;
      const inPlazuela=camera.x<-24&&camera.z<-20&&camera.z>-50;
      const inMarket=camera.x>14&&camera.x<=44&&camera.z<-36&&camera.z>-64;
      const workroomCenter=[-28.1,-21.4,-13.9].find(z=>Math.abs(camera.z-z)<3.5&&camera.x>18.8&&camera.x<31.5);
      const inAvenue=camera.x>=18&&camera.x<=42&&camera.z>=-36&&camera.z<-4;
      const marketShop=marketInteriorAt(camera);
      // Lane 09 — snapshot before the region chain writes its targets; the pair
      // glides to them afterwards, so the practicals travel ahead of the player
      // instead of snapping on arrival (and a camera teleport snaps cleanly).
      const chancelPrevPos=chancelLight.position.clone(),courtPrevPos=courtLight.position.clone();
      const chancelPrevI=chancelLight.intensity,courtPrevI=courtLight.intensity;
      const chancelPrevD=chancelLight.distance,courtPrevD=courtLight.distance;
      const chancelPrevK=chancelLight.decay,courtPrevK=courtLight.decay;
      const practicalDt=lastPracticalTime<0?1/30:Math.max(1/120,Math.min(.25,time-lastPracticalTime));lastPracticalTime=time;
      const practicalSnap=Number.isNaN(lastPracticalCam.x)||lastPracticalCam.distanceTo(camera)>PRACTICAL_SNAP_DISTANCE;
      lastPracticalCam.copy(camera);
      const practicalGlide=practicalSnap?1:1-Math.exp(-practicalDt*PRACTICAL_GLIDE);
      chancelLight.distance=inVilla?22:(inArtisanQuarter||inMemorialMarket?27:22);chancelLight.decay=inVilla?1.48:1.68;
      courtLight.distance=inVilla?22:(inArtisanQuarter||inMemorialMarket?27:22);courtLight.decay=inVilla?1.48:1.68;
      chancelLight.color.set(inVilla&&camera.x<-12.8&&camera.z<-16.8&&camera.y<=3.2?'#ffcb82':'#ffb96b');
      courtLight.color.set(inVilla&&camera.x<-12.8&&camera.z<-16.8&&camera.y<=3.2?'#ffa95c':'#ffd39b');
      if(memorialMarket.placePracticalLights(camera,chancelLight,courtLight)){
        // Both points sit inside supported lamp fittings.
      }else if(inTomb){
        // Lane 09 — task 9: the emissive flames, halos and slabs carry the glow;
        // the practicals step back to TOMB_PRACTICAL so the coffin, guitar and
        // altar keep their modelling instead of washing out.
        chancelLight.position.copy(tombLightPosition);courtLight.position.copy(tombPortalPosition);
        chancelLight.distance=courtLight.distance=TOMB_PRACTICAL.distance;
        chancelLight.decay=courtLight.decay=TOMB_PRACTICAL.decay;
        chancelLight.intensity=TOMB_PRACTICAL.key+interactionBoost*.4;courtLight.intensity=TOMB_PRACTICAL.fill;
      }else if(inCemetery){
        chancelLight.position.copy(tombLightPosition);courtLight.position.copy(cemeteryAltarPosition);
        chancelLight.intensity=16+interactionBoost*.35;courtLight.intensity=14+interactionBoost*.35;
      }else if(inPlaza){
        chancelLight.position.copy(concertAudiencePosition);courtLight.position.copy(concertStagePosition);
        chancelLight.distance=25;courtLight.distance=25;
        chancelLight.decay=1.52;courtLight.decay=1.52;
        chancelLight.intensity=27;courtLight.intensity=51;
      }else if(inCelebration){
        // Reuse the existing practical lights rather than add shadow-casting lights.
        chancelLight.distance=22;courtLight.distance=22;
        chancelLight.position.set(-18.5,3.4,-27.5);courtLight.position.set(-12.5,3.4,-28.5);
        chancelLight.intensity=42;courtLight.intensity=36;
      }else if(inSupperCourt){
        chancelLight.position.set(-43.4,2.23,-53.6);courtLight.position.set(-31.4,2.23,-53.6);
        chancelLight.intensity=36;courtLight.intensity=36;
        chancelLight.distance=19;courtLight.distance=19;
      }else if(inPlazuela){
        // Brighten the Plazuela fountain & surrounding arcade stalls warmly.
        chancelLight.distance=22;courtLight.distance=24;
        chancelLight.position.copy(plazuelaStagePosition);courtLight.position.set(-38,4.1,-28);
        chancelLight.intensity=38+(motion?Math.sin(time*2.2)*1.5:0);courtLight.intensity=48;
      }else if(marketShop){
        // Reuse the neighborhood's two practical lights in the active shop; no per-store lights.
        const deep=marketShop.depth*.72,front=marketShop.depth*.34,yaw=marketShop.yaw;
        chancelLight.position.set(marketShop.x-Math.sin(yaw)*deep,2.85,marketShop.z-Math.cos(yaw)*deep);
        courtLight.position.set(marketShop.x-Math.sin(yaw)*front,2.75,marketShop.z-Math.cos(yaw)*front);
        chancelLight.distance=13;courtLight.distance=13;chancelLight.decay=1.55;courtLight.decay=1.55;
        chancelLight.intensity=30+interactionBoost*.32+(motion?Math.sin(time*2.4)*.8:0);courtLight.intensity=23;
      }else if(inArtisanQuarter){
        // Reuse the two lights at built pendant positions, including the upper galleries.
        const above=camera.y>4.1;
        if(camera.z<-56&&camera.x>62.5){
          chancelLight.position.set(67.4,above?6.45:2.82,above?-68.68:-60.68);
          courtLight.position.set(67.4,above?6.45:2.82,above?-78.68:-75.68);
        }else if(camera.z<-56){
          chancelLight.position.set(53.5,above?6.45:2.92,above?-62.68:-60.18);
          courtLight.position.set(53.5,above?6.45:2.92,above?-79.18:-76.18);
        }else if(camera.z<-46){
          chancelLight.position.set(65.5,2.82,-50.78);
          courtLight.position.set(67.4,2.82,-60.68);
        }else{
          chancelLight.position.set(above?57.5:56.2,above?6.4:2.82,above?-42.68:-40.48);
          courtLight.position.set(66.4,above?6.4:2.82,above?-40.38:-42.88);
        }
        chancelLight.intensity=40+interactionBoost*.4;courtLight.intensity=38;
      }else if(inMarket){
        chancelLight.position.copy(marketStagePosition);courtLight.position.copy(canalBridgePosition);
        chancelLight.intensity=28+(motion?Math.cos(time*2.5)*1.5:0);courtLight.intensity=24;
      }else if(inArtisan){
        chancelLight.position.set(camera.x,2.55,camera.z);courtLight.position.set(54.5,2.35,6.5);
        chancelLight.intensity=18+interactionBoost*.4+(motion?Math.sin(time*3.1)*1.2:0);courtLight.intensity=14;
      }else if(inVilla){
        const flicker=motion?Math.sin(time*3.4)*1.0:0;
        if(camera.y>3.2){
          if(camera.x<-14.2){
            chancelLight.position.set(-20.4,5.72,-12.2);courtLight.position.set(-10.5,5.72,-12.4);
            chancelLight.intensity=20+interactionBoost*.4+flicker;courtLight.intensity=18;
          }else{
            chancelLight.position.set(-10.5,5.72,-14.5);courtLight.position.set(-10.5,5.72,-9.6);
            chancelLight.intensity=20+interactionBoost*.4+flicker;courtLight.intensity=19;
          }
        }else if(camera.x<-12.8&&camera.z<-16.8){
          chancelLight.position.set(-16.7,2.72,-20.2);courtLight.position.set(-22.2,1.5,-20.2);
          chancelLight.intensity=20+interactionBoost*.4+flicker;courtLight.intensity=17+flicker*.6;
        }else if(camera.x>-8.6&&camera.z>=-17.0){
          chancelLight.position.set(-5.8,2.75,-12.8);courtLight.position.set(-10.5,2.72,-11.5);
          chancelLight.intensity=20+interactionBoost*.4+flicker;courtLight.intensity=16;
        }else if(camera.z>=-17.0){
          chancelLight.position.set(-10.5,2.72,-10.5);courtLight.position.set(-20.2,2.65,-12.2);
          chancelLight.intensity=20+interactionBoost*.4+flicker;courtLight.intensity=17;
        }else{
          chancelLight.position.set(-7.6,2.75,-21.0);courtLight.position.set(-16.6,2.65,-20.2);
          chancelLight.intensity=20+interactionBoost*.4+flicker;courtLight.intensity=18;
        }
      }else if(inEastHomes){
        chancelLight.position.set(camera.x,2.45,camera.z);courtLight.position.set(32,2.5,2);
        chancelLight.intensity=18+interactionBoost*.4+(motion?Math.sin(time*3.0)*1.0:0);courtLight.intensity=12;
      }else if(workroomCenter!==undefined){
        chancelLight.position.set(22.6,2.55,workroomCenter-1.25);
        courtLight.position.set(27.8,2.55,workroomCenter+1.25);
        chancelLight.intensity=24;courtLight.intensity=19;
        chancelLight.distance=courtLight.distance=13;
        chancelLight.decay=courtLight.decay=1.5;
      }else if(inAvenue){
        chancelLight.position.copy(avenuePorchPosition);courtLight.position.copy(avenueSquarePosition);
        chancelLight.intensity=15;courtLight.intensity=16;
      }else{
        chancelLight.position.copy(inHome?(camera.x<-52?candleHomePosition:musicHomePosition):chancelPosition);
        courtLight.position.copy(inHome?homeCourtLightPos.set(camera.x,2.4,10.2):courtPosition);
        chancelLight.intensity=(inHome?17:20)+interactionBoost*.4;courtLight.intensity=inHome?12:16;
      }
      // Lane 09 — converge on the region targets above (position and level), so
      // neighbouring areas stay lit through the transition instead of popping.
      chancelLight.position.lerpVectors(chancelPrevPos,chancelLight.position,practicalGlide);
      courtLight.position.lerpVectors(courtPrevPos,courtLight.position,practicalGlide);
      chancelLight.intensity=chancelPrevI+(chancelLight.intensity-chancelPrevI)*practicalGlide;
      courtLight.intensity=courtPrevI+(courtLight.intensity-courtPrevI)*practicalGlide;
      chancelLight.distance=chancelPrevD+(chancelLight.distance-chancelPrevD)*practicalGlide;
      courtLight.distance=courtPrevD+(courtLight.distance-courtPrevD)*practicalGlide;
      chancelLight.decay=chancelPrevK+(chancelLight.decay-chancelPrevK)*practicalGlide;
      courtLight.decay=courtPrevK+(courtLight.decay-courtPrevK)*practicalGlide;
      // Distance limits CPU posing only; residents stay present through windows,
      // doorways and between storeys, with individual meshes frustum-culled.
      if(entranceDyn.visible=canSeeFoyer&&(!cull||canSee(entranceSphere,camera,cull,38)))entrance.update(residentTime,motion,camera);
      if(upperDynamic.visible=!cull||canSee(upperSphere,camera,cull,38))upperHome.update(residentTime,motion,camera);
      if(familyDynamic.visible=!cull||canSee(familySphere,camera,cull,38))family.update(residentTime,motion);
      homeInteriorLoader.update(camera,residentTime,motion);
      if(partyDynamic.visible=!cull||canSee(partySphere,camera,cull,42))party.update(time,motion,camera);
      host.group.visible=!cull||canSee(hostSphere,camera,cull,72);
      plazaDyn.visible=!cull||canSee(plazaDynSphere,camera,cull,78);
      if(!motion){deferBehindThreshold(camera);return;}
      if(plazaDyn.visible){
        plazaBand.update(time,camera,motion);
        const pulse=time*2.8;
        singer.torso.rotation.z=Math.sin(pulse*.6)*.05;singer.torso.rotation.y=Math.sin(pulse*.45)*.14;
        singer.head.rotation.x=-.08+Math.sin(pulse*1.2)*.05;singer.head.rotation.y=Math.sin(pulse*.55)*.16;
        singer.arms[0].rotation.x=-.95+Math.sin(pulse)*.22;singer.elbows[0].rotation.x=-.95;
        singer.arms[1].rotation.x=-.65+Math.sin(pulse*.85)*.28;singer.arms[1].rotation.z=.22+Math.cos(pulse*.5)*.12;
        singer.skirt.rotation.z=Math.sin(pulse*.6)*.06;
        guitarist.torso.rotation.z=Math.sin(pulse*.7)*.04;guitarist.elbows[0].rotation.x=-.95+Math.sin(pulse*4.5)*.16;
        stageTrumpeter.torso.rotation.z=-Math.sin(pulse*.7)*.04;stageTrumpeter.head.rotation.x=-.06+Math.sin(pulse)*.05;
        plazaAlebrije.position.y=4.18+Math.sin(time*2.6)*.12;plazaAlebrije.rotation.y=Math.sin(time*1.1)*.22;
        plazaAlebrijeWings[0].rotation.z=-.25-Math.sin(time*9.5)*.38;
        plazaAlebrijeWings[1].rotation.z=.25+Math.sin(time*9.5)*.38;
        poseLivingParade(time);
        dancers.forEach(({dancer:a,x,z},i)=>{
          const t=time*3.2+i*Math.PI*.56, flourish=Math.sin(t*.5), side=Math.sign(x), step=Math.sin(t);
          a.group.position.set(x+step*.13,plazaStage.floor+Math.max(0,step)*.045,z+Math.cos(t)*.10);
          a.group.rotation.y=-side*.24+flourish*.28;
          a.torso.rotation.z=step*.075;
          a.skirt.rotation.z=Math.sin(t+.7)*.14;
          a.head.rotation.y=Math.sin(t*.52)*.12;
          stepLegs(a,t,.28,1.12);
          a.arms[0].rotation.set(-.32+step*.24,0,-.72+flourish*.32);
          a.arms[1].rotation.set(-.32-step*.24,0,.72+flourish*.32);
          a.elbows[0].rotation.x=-.62+Math.cos(t)*.23;
          a.elbows[1].rotation.x=-.62-Math.cos(t)*.23;
        });
        watchers.forEach(({audienceMember:a,yaw},i)=>{
          const phase=time*1.6+i*.67, applaud=i%4===0&&Math.sin(time*.8+i*.45)>.35;
          a.group.rotation.y=yaw+Math.sin(phase*.25)*.075;
          a.torso.rotation.z=Math.sin(phase)*.026;
          a.head.rotation.set(-.07+Math.cos(phase)*.06,Math.sin(phase*.42)*.14,0);
          for(const [hand,arm] of a.arms.entries()){
            arm.rotation.x=applaud?-.9+Math.sin(phase*4+hand*.2)*.15:-.19;
            arm.rotation.z=applaud?(hand===0?-.20:.20):(hand===0?-.09:.09);
            a.elbows[hand].rotation.x=applaud?-1.16:-.43;
          }
        });
      }
      const deepRearHome=camera.x<-13.2&&camera.x>-27.5&&camera.z>-16.8&&camera.z<-7;
      if(!deepRearHome){
        let visFlags=false;
        for(const fb of flagBatches){
          fb.batch.visible=!cull||canSee(fb.sphere,camera,cull,74);
          visFlags=fb.batch.visible||visFlags;
        }
        if(visFlags){
          flags.forEach((f,i)=>{f.rotation.x=Math.sin(time*1.35+i*.62)*.11;f.rotation.y=Math.sin(time*.7+i)*.05;});
          flagBatches.forEach(({batch,source})=>{if(!batch.visible)return;source.forEach((f,i)=>{f.updateMatrix();batch.setMatrixAt(i,f.matrix);});batch.instanceMatrix.needsUpdate=true;});
        }
        drift.visible=!cull||canSee(driftSphere,camera,cull,64);
        if(drift.visible){
          driftBase.forEach((b,i)=>{v.set(b.x+Math.sin(time*.3+i)*.55,.2+(b.y+time*.12)%4.5,b.z+Math.sin(time*.23+i)*.5);driftEuler.set(time*.6+i,time*.3,Math.sin(time+i));q.setFromEuler(driftEuler);sc.set(.05,.018,.028);matrix.compose(v,q,sc);drift.setMatrixAt(i,matrix);});drift.instanceMatrix.needsUpdate=true;
        }
        skyLanterns.visible=progress>.16&&(!cull||(!cull.inRoom&&canSee(skyLanternSphere,camera,cull,180)));
        if(skyLanterns.visible)poseSkyLanterns(time);
        copalWisps.visible=progress>.16&&(!cull||(!cull.inRoom&&canSee(copalSphere,camera,cull,42)));
        if(copalWisps.visible){fillCopal(time);copalGeo.attributes.position.needsUpdate=true;}
        poseFlames(time,camera,cull);
      }else{
        flagBatches.forEach(fb=>{fb.batch.visible=false;});
        drift.visible=false;skyLanterns.visible=false;copalWisps.visible=false;
        flameBatches.forEach(fb=>{fb.im.visible=false;});
      }
      if(host.group.visible){
        const h=time*1.35;
        host.torso.rotation.y=Math.sin(h*.55)*.14;host.head.rotation.y=.12+Math.sin(h*.8)*.18;
        host.head.rotation.x=Math.sin(h*1.4)*.05;
        host.arms[0].rotation.x=-.42+Math.sin(h)*.20;host.elbows[0].rotation.x=-.65+Math.cos(h)*.15;
        host.arms[1].rotation.x=-.28-Math.sin(h*.8)*.14;host.arms[1].rotation.z=.22+Math.sin(h*.7)*.10;
      }
      deferBehindThreshold(camera);
    },
  };
}
