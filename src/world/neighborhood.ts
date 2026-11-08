import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createPalette,random,paperTexture,labelTexture} from './materials';
import {arch,ball,bouquet,box,calavera,candle,chair,cylinder,flower,frame,line,mesh,person,sign} from './objects';
import {buildFamilyHome} from './family-home';
import {buildEntranceHome} from './entrance-home';
import {buildCelebration} from './celebration';
import {buildUpperHome} from './upper-home';
import {buildHomeDoor} from './home-door';
import {buildWelcomeProcession} from './procession';
import {buildLanternQuarter} from './lantern-quarter';
import {buildCityOfRemembrance} from './city-of-remembrance';
import {buildCityEnvelope} from './city-envelope';
import {MEMORIAL} from './memorial-location.mjs';
import {createDomesticSurfaces} from './domestic-surfaces';
import {buildPlazuela} from './plazuela';
import {buildEverydayStreet} from './everyday-street';
import {createTownMaterials} from './town-materials';
import {buildStreetNeighbors} from './street-neighbors';
import {buildEveningResidents} from './evening-world';
import {eveningWalkers} from './evening-walkers.mjs';
import {createNightAtmosphere} from './night-atmosphere';
import {createMysticalPath} from './mystical-path';
import {paradeWalkers} from './marigold-path.mjs';
import {buildEastNeighborhood} from './east-neighborhood';
import {addResearchedOfrenda} from './ofrenda-details';

export type Hotspot={id:string;position:T.Vector3;chapter:string;label:string};
export type Collider={minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string};
export function createNeighborhood(scene:T.Scene) {
  const p=createPalette(),rng=random(319),staticRoot=new T.Group(),dynamic=new T.Group();scene.add(staticRoot,dynamic);
  const domestic=createDomesticSurfaces(p);
  const town=createTownMaterials(p);
  const streetNeighbors=buildStreetNeighbors(dynamic,p);
  const eveningNeighbors=buildStreetNeighbors(dynamic,p,eveningWalkers);
  const nightAtmosphere=createNightAtmosphere(dynamic);
  const mysticalPath=createMysticalPath(dynamic);
  const paradeCrowd=buildStreetNeighbors(dynamic,p,paradeWalkers);
  const hotspots:Hotspot[]=[],flames:T.Object3D[]=[],flags:T.Mesh[]=[],actors:ReturnType<typeof person>[]=[];
  const addHotspot=(id:string,position:number[],chapter:string,label:string)=>hotspots.push({id,position:new T.Vector3(...position as [number,number,number]),chapter,label});
  const addCandle=(parent:T.Object3D,x:number,y:number,z:number,h=.4)=>{const f=candle(parent,p,x,y,z,h);flames.push(f);};
  const solid=(m:T.Mesh,name:string)=>{m.userData.solid=name;return m;};
  buildCityEnvelope(staticRoot,p);
  const east=buildEastNeighborhood(staticRoot,p);
  const eastNeighbors=buildStreetNeighbors(dynamic,p,east.walkers);
  scene.userData.eastDistrict={houses:east.houses,residents:east.walkers.length};
  // Two shared practical lights support all of the cathedral's candles.
  const chancelLight=new T.PointLight('#ffb96b',44,18,2);chancelLight.position.set(-46,3.2,29);scene.add(chancelLight);
  const courtLight=new T.PointLight('#ffd39b',30,17,2);courtLight.position.set(-46,4.5,19.6);scene.add(courtLight);
  // Reuse the same two practical lights in the nearest evening interior.
  const chancelPosition=new T.Vector3(-46,3.2,29),courtPosition=new T.Vector3(-46,4.5,19.6);
  const candleHomePosition=new T.Vector3(-57,2.5,11),musicHomePosition=new T.Vector3(-35,2.5,11);
  // All important places occupy one continuous world, in meters.
  const streetGround=box(staticRoot,p.stone,-6.5,-.13,-32,42,.25,60);
  box(staticRoot,p.floor,9,.005,-54,12,.025,12);
  for(const side of [-1,1]){box(staticRoot,p.cream,side*3.7,.12,-18,1.05,.24,32);box(staticRoot,p.terra,side*3.2,.04,-18,.12,.08,32);}
  function building(side:number,z:number,color:T.Material,height=6.5,width=5.8,distance=4.25) {
    const g=new T.Group();g.position.set(side*distance,0,z);g.rotation.y=side<0?Math.PI/2:-Math.PI/2;staticRoot.add(g);
    solid(box(g,town.plaster,0,height/2,-1.7,width,height,3.4),'house');
    box(g,p.terra,0,.42,.035,width,.84,.08);box(g,p.cream,0,3.16,.08,width,.12,.18);
    box(g,p.cream,0,height-.1,.06,width+.2,.24,.26);box(g,p.terra,0,height+.1,-1.7,width+.3,.18,3.7);
    box(g,p.dark,0,1.23,.035,1.35,2.46,.065);arch(g,p,0,0,.1,1.45,2.75);
    for(const x of [-.5,-.25,0,.25,.5])box(g,p.wood,x,1.12,.09,.035,2.2,.07);
    ball(g,p.gold,.46,1.13,.2,.04);
    for(const x of [-1.8,1.8]) {
      box(g,p.cream,x,1.9,.04,.96,1.4,.09);box(g,p.window,x,1.9,.105,.79,1.2,.04);
      for(const dx of [-.27,0,.27])box(g,p.iron,x+dx,1.9,.18,.028,1.24,.04);
      box(g,p.iron,x,1.9,.18,.8,.035,.04);box(g,p.cream,x,1.15,.2,1.1,.1,.35);
    }
    for(const x of [-1.65,1.65]) {
      box(g,p.dark,x,4.62,.05,1.05,1.75,.08);box(g,p.window,x,4.62,.11,.8,1.55,.05);
      for(const dx of [-.48,.48])box(g,p.wood,x+dx,4.6,.15,.18,1.83,.12);
      box(g,p.cream,x,3.72,.4,1.55,.14,.85);
      for(let k=0;k<7;k++)cylinder(g,p.iron,x-.65+k*.216,4.06,.8,.018,.62);
      box(g,p.iron,x,4.38,.8,1.4,.035,.04);
      bouquet(g,p,x-.5,3.8,.55,.28);
    }
    for(let x=-width/2;x<width/2;x+=.24){const tile=cylinder(g,p.terra,x,height+.22,.05,.15,.6);tile.rotation.x=Math.PI/2;}
    box(g,p.iron,-1.1,2.6,.35,.03,.03,.65);box(g,p.iron,-1.1,2.23,.65,.22,.42,.22);box(g,p.window,-1.1,2.23,.65,.16,.32,.17);
    bouquet(g,p,-.97,.12,.5,.38);
    // Rear elevations are part of the town, visible from the canal and side lanes.
    for(const y of [1.85,4.55])for(const x of [-1.7,1.7]){
      box(g,p.cream,x,y,-3.46,.95,1.38,.12);box(g,p.window,x,y,-3.54,.76,1.18,.035);
      box(g,p.wood,x,y,-3.57,.045,1.2,.035);
    }
    for(const side of [-1,1])for(const y of [1.85,4.55]){
      box(g,p.cream,side*(width/2+.03),y,-1.7,.12,1.38,.95);box(g,p.window,side*(width/2+.11),y,-1.7,.035,1.18,.76);
    }
    return g;
  }
  const colors=[p.ochre,p.teal,p.rose,p.blue,p.terra];
  for(let i=0;i<5;i++){building(1,-6-i*5.9,colors[i],5.8+(i%3)*.6);if(i!==2&&i!==3)building(-1,-6-i*5.9,colors[(i+2)%5],6.4+(i%2)*.65,5.8,i===4?3.5:4.25);}
  sign(staticRoot,'CALLE DE LAS FLORES',-3.98,3,-6,2.2,.5,Math.PI/2);
  sign(staticRoot,'Panadería\nLa memoria',4.02,2.95,-12,1.9,.85,-Math.PI/2);
  addHotspot('about',[2.9,2.7,-14.5],'street','What is Día de Muertos?');
  // The welcome letters belong to a physical flower arch across the street.
  arch(staticRoot,p,0,0,-16.15,6.1,4.35);
  for(const x of [-3.05,3.05]){solid(box(staticRoot,p.cream,x,1.62,-16.15,.25,3.25,.3),'welcome arch');for(let y=.35;y<3.35;y+=.3)flower(staticRoot,p,x,y,-15.94,.18);}
  for(let i=0;i<25;i++){const a=i/24*Math.PI;flower(staticRoot,p,Math.cos(a)*3.05,3.3+Math.sin(a)*1.04,-15.94,.21,i%5?p.orange:p.pink);}
  // A living street: a bakery table, chairs, planted pots, baskets and folded textiles.
  solid(box(staticRoot,p.woodLight,2.5,.8,-13,1.2,.12,2.2),'bakery table');
  for(const z of [-13.8,-12.2])for(const x of [2.1,2.9])box(staticRoot,p.wood,x,.4,z,.06,.8,.06);
  for(let i=0;i<8;i++){const x=2.2+(i%2)*.4,z=-13.7+Math.floor(i/2)*.45;ball(staticRoot,p.bread,x,.95,z,.17,.1,.16);box(staticRoot,p.icing,x,1.04,z,.25,.025,.035);box(staticRoot,p.icing,x,1.04,z,.035,.025,.25);}
  chair(staticRoot,p,-2.7,-11,Math.PI/2);chair(staticRoot,p,2.7,-28,-Math.PI/2);
  for(const z of [-6,-13,-17,-27,-31])for(const side of [-1,1])bouquet(staticRoot,p,side*3.25,.16,z,.44);
  buildEntranceHome(staticRoot,p);
  // Ofrenda: textiles, tiers, offerings and an illustrative framed artwork.
  const altar=new T.Group();altar.position.set(-11.7,0,-21);altar.rotation.y=Math.PI/2;staticRoot.add(altar);
  for(let i=0;i<3;i++){
    solid(box(altar,p.wood,0,.34+i*.52,-i*.3,3.65-i*.6,.66,.95),'ofrenda');
    box(altar,p.cloth,0,.68+i*.52,-i*.3+.02,3.75-i*.6,.04,1.04);
    box(altar,p.cloth,0,.45+i*.52,.51-i*.3,3.75-i*.6,.47,.025);
    for(let x=-1.75+i*.3;x<1.8-i*.3;x+=.18)flower(altar,p,x,.64+i*.52,.57-i*.3,.1);
  }
  const illustration=new T.TextureLoader().load('/assets/catrina-reference.jpg');illustration.colorSpace=T.SRGBColorSpace;
  frame(altar,p,illustration,-1.36,1.18,-.10,.30,.40);
  addResearchedOfrenda(altar,p);
  frame(altar,p,labelTexture('Siempre\nen casa',{background:'#613740',size:60,height:500,width:400}),-1.1,1.7,-.37,.45,.58);
  for(const x of [-1.4,1.4])bouquet(altar,p,x,.69,-.05,.35);
  for(let i=0;i<11;i++)addCandle(altar,-1.5+i*.3,.72+(i%3===0?.52:0),.35-(i%3===0?.3:0),.21+(i%4)*.08);
  for(let i=0;i<3;i++){ball(altar,p.bread,-.65+i*.32,.82,.44,.2,.115,.18);box(altar,p.icing,-.65+i*.32,.92,.44,.26,.03,.035);box(altar,p.icing,-.65+i*.32,.92,.44,.035,.03,.26);}
  cylinder(altar,p.gold,.64,.76,.35,.16,.03);cylinder(altar,p.water,.64,.91,.35,.075,.26);
  const smallSkull=calavera(p,true);smallSkull.position.set(1,1.4,-.2);smallSkull.scale.setScalar(.18);altar.add(smallSkull);
  // Interactive anchors correspond to actual objects in the room.
  addHotspot('portrait',[-11.05,2.25,-21],'home','The portrait');addHotspot('bread',[-11.23,.92,-20.65],'home','Pan de muerto');
  addHotspot('water',[-11.28,.98,-21.65],'home','Water');addHotspot('flowers',[-11.2,1.3,-22.4],'home','Cempasúchil');addHotspot('candles',[-11.15,1.55,-20],'home','Candlelight');addHotspot('skull',[-11.3,1.6,-22],'home','Calaveritas');
  const altarLight=new T.PointLight('#ffb75c',27,9,2);altarLight.position.set(-10.3,2.4,-21);scene.add(altarLight);
  // Plaza: a bandstand, ribbons, a flower arch and community noticeboard.
  for(const z of [-36,-44]){building(-1,z,colors[z===-36?1:0],5.3,7,z===-36?12.8:9.5);building(1,z,colors[z===-36?2:1],5.8,7,9.5);}
  for(const [i,x] of [-8,-2,4].entries()){const backdrop=building(1,-53,colors[(i+1)%5],5.8+i*.35,5.9);backdrop.position.set(x,0,-53);backdrop.rotation.y=0;}
  solid(box(staticRoot,p.terra,0,.14,-47.2,6,.28,2.5),'bandstand');box(staticRoot,p.cream,0,.32,-47.5,5.5,.18,2);
  arch(staticRoot,p,0,.4,-47.7,4.3,4.1);
  for(let i=0;i<35;i++){const a=i/34*Math.PI;flower(staticRoot,p,Math.cos(a)*2.2,3.3+Math.sin(a)*1.3,-47.47,.24,i%4===0?p.pink:p.orange);}
  for(const x of [-2.2,2.2])for(let y=.6;y<3.3;y+=.3)flower(staticRoot,p,x,y,-47.45,.21);
  const board=new T.Group();board.position.set(-5.6,0,-44.5);board.rotation.y=.35;staticRoot.add(board);
  for(const x of [-.7,.7])box(board,p.wood,x,1.1,0,.1,2.2,.12);
  box(board,p.woodLight,0,2.1,0,1.9,1.6,.16);
  sign(board,'Talleres · Historias\nMemoria compartida',0,2.1,.1,1.7,1.4);
  board.userData.solid='community noticeboard';
  addHotspot('events',[-5.5,2.4,-44.4],'plaza','Open the community board');addHotspot('regions',[6,2.15,-43.4],'plaza','Traditions across Mexico');
  const regionBoard=sign(staticRoot,'MÉXICO\nMuchos lugares\nMuchas memorias',6,2.15,-43.5,1.8,1.4,-.2);for(const x of [-.7,.7])box(regionBoard,p.wood,x,-1.1,0,.07,1.4,.1);regionBoard.userData.solid='regional noticeboard';
  for(let i=0;i<8;i++){
    const a=person(p,[p.rose,p.teal,p.purple,p.ochre][i%4],i%3===0,i);a.group.position.set((i%4-1.5)*.8,0,-42-Math.floor(i/4)*1.8);a.group.userData.phase=i*1.2;a.group.userData.baseZ=a.group.position.z;
    if(i===0||i===3){const trumpet=cylinder(a.group,p.gold,.27,1.17,.37,.065,.4);trumpet.rotation.x=Math.PI/2;ball(a.group,p.gold,.27,1.17,.6,.13,.12,.035);a.arms[1].rotation.x=-.9;}
    if(i===4){cylinder(a.group,p.terra,0,1,.28,.21,.3);}
    dynamic.add(a.group);actors.push(a);
  }
  const host=person(p,p.cream);host.group.position.set(-5,0,-18.5);host.group.rotation.y=.65;dynamic.add(host.group);actors.push(host);
  // A quieter walled garden beyond the plaza.
  solid(box(staticRoot,p.teal,9,1.5,-60,12,3,.3),'garden back wall');
  for(const [z,depth] of [[-56.75,6.5],[-48.75,1.5]])solid(box(staticRoot,p.ochre,14,1.5,z,.3,3,depth),'garden side wall');
  arch(staticRoot,p,14,0,-51.5,4,3.7,Math.PI/2);
  solid(box(staticRoot,p.rose,4,1.5,-58,.3,3,4),'garden side wall');
  arch(staticRoot,p,7.4,0,-49,3.5,3.6);
  for(let i=0;i<15;i++)flower(staticRoot,p,5.65+i*.25,3.55+Math.sin(i/14*Math.PI)*.3,-48.94,.19);
  for(const x of [5.2,12.5])for(const originalZ of [-51.5,-58.2]){
    const z=x===12.5&&originalZ===-51.5?-53.8:originalZ;
    cylinder(staticRoot,p.terra,x,.24,z,.5,.48);cylinder(staticRoot,p.wood,x,1.6,z,.1,2.7);
    for(let i=0;i<9;i++){const a=i*2.4;ball(staticRoot,p.green,x+Math.sin(a)*.65,2.5+Math.cos(i)*.4,z+Math.cos(a)*.65,.65,.5,.55);}
    bouquet(staticRoot,p,x,.48,z,.6);
  }
  solid(box(staticRoot,p.cream,9.8,.34,-57.8,4.8,.68,1.15),'memorial table');box(staticRoot,p.terra,9.8,.72,-57.8,4.95,.08,1.25);
  for(let i=0;i<18;i++){const x=7.7+(i%9)*.52,z=-57.65-Math.floor(i/9)*.4;addCandle(staticRoot,x,.78,z,.2+(i%3)*.12);}
  // The interactive light belongs to the end of the cemetery walk, outdoors.
  solid(box(staticRoot,p.wood,56,.45,-5,3.6,.9,1.3),'final remembrance table');
  box(staticRoot,p.cloth,56,.94,-5,3.72,.08,1.42);
  for(let i=0;i<8;i++)addCandle(staticRoot,54.6+i*.4,1,-4.9,.18+(i%3)*.08);
  for(const x of [54.5,57.5])bouquet(staticRoot,p,x,.04,-5,.35);
  const memoryGroup=new T.Group();memoryGroup.position.fromArray(MEMORIAL.candle);dynamic.add(memoryGroup);
  const memoryFlame=candle(memoryGroup,p,0,0,0,.5);memoryFlame.visible=false;
  const memoryLight=new T.PointLight('#ffbc63',0,5,2);memoryLight.position.set(56,1.8,-5);scene.add(memoryLight);
  addHotspot('remember',[56,1.6,-5],'garden','Light a remembrance candle');
  chair(staticRoot,p,6.5,-55,Math.PI/2);chair(staticRoot,p,12.7,-55,-Math.PI/2);
  for(const z of [-50.5,-58.5])bouquet(staticRoot,p,9.7,.1,z,.55);
  // Petal paths follow the street, turn into the home, then return toward the garden.
  const petalGeo=new T.SphereGeometry(1,5,3),petals=new T.InstancedMesh(petalGeo,p.orange,1500),matrix=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),sc=new T.Vector3();
  for(let i=0;i<1500;i++){
    let x=(rng()-.5)*1.5,z=-rng()*57;
    if(i<350){x=-3-rng()*8.3;z=-21+(rng()-.5)*1.4;}
    if(i>1250){x=56+(rng()-.5)*1.5;z=-10+rng()*5;}
    v.set(x,.035+rng()*.025,z);q.setFromEuler(new T.Euler(rng()*.3,rng()*6.28,rng()*.2));sc.set(.04+rng()*.045,.012,.025+rng()*.025);matrix.compose(v,q,sc);petals.setMatrixAt(i,matrix);
  }staticRoot.add(petals);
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
  const flagBatches=paperMaterials.map(material=>{
    const source=flags.filter(f=>f.material===material);
    const batch=new T.InstancedMesh(new T.PlaneGeometry(1,1,3,6),material,source.length);
    source.forEach((f,i)=>{const dimensions=(f.geometry as T.PlaneGeometry).parameters;f.scale.set(dimensions.width,dimensions.height,1);f.updateMatrix();batch.setMatrixAt(i,f.matrix);dynamic.remove(f);f.geometry.dispose();});
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;dynamic.add(batch);return {batch,source};
  });
  // Strings of warm bulbs add depth without a point light per lamp.
  for(const z of [-5.5,-15.5,-29.5,-39.5,-46.5]){
    line(staticRoot,p.iron,[new T.Vector3(-4,4.8,z),new T.Vector3(0,3.8,z),new T.Vector3(4,4.8,z)],.012);
    for(let i=0;i<15;i++){const x=-3.8+i*.54;ball(staticRoot,p.flame,x,3.8+x*x*.06,z,.045,.075,.045);}
  }
  const skull=calavera(p);dynamic.add(skull);
  // An opaque threshold around the sockets reveals the actual destination through each eye.
  const maskShape=new T.Shape();maskShape.moveTo(-50,-30);maskShape.lineTo(50,-30);maskShape.lineTo(50,30);maskShape.lineTo(-50,30);maskShape.closePath();
  for(const x of [-.58,.58]){const hole=new T.Path();hole.absellipse(x,2.78,.54,.62,0,Math.PI*2,true);maskShape.holes.push(hole);}
  const maskMat=new T.MeshBasicMaterial({color:'#100f1b',transparent:true,depthWrite:false});const thresholdMask=mesh(dynamic,new T.ShapeGeometry(maskShape,40),maskMat,0,0,-.65);
  const key=new T.PointLight('#ffe0ae',24,11,2);key.position.set(-2,4,3);scene.add(key);
  const rim=new T.PointLight('#d25b88',12,7,2);rim.position.set(2,3,-1);scene.add(rim);
  const familyDynamic=new T.Group(),partyDynamic=new T.Group(),upperDynamic=new T.Group();dynamic.add(familyDynamic,partyDynamic,upperDynamic);
  const family=buildFamilyHome(staticRoot,familyDynamic,p),party=buildCelebration(staticRoot,partyDynamic,p);
  const plazuela=buildPlazuela(staticRoot,dynamic,p);
  buildEverydayStreet(staticRoot,p);
  const procession=buildWelcomeProcession(dynamic,p);
  const quarter=buildLanternQuarter(staticRoot,dynamic,p);
  const city=buildCityOfRemembrance(staticRoot,dynamic,p);
  buildEveningResidents(staticRoot,p,city.resident);
  addHotspot('night-cathedral',[-46,2.4,15.5],'any','Enter the cathedral');
  addHotspot('night-offerings',[-46,2.7,26.6],'any','The room of memories');
  city.hostAnchors.forEach(h=>addHotspot('host-'+h.id,h.position.toArray(),h.id,'Hear the host'));
  arch(staticRoot,p,-8.6,0,-32.4,3.2,3.7);
  for(let i=0;i<13;i++){const a=i/12*Math.PI;flower(staticRoot,p,-8.6+Math.cos(a)*1.6,2.85+Math.sin(a)*.86,-32.55,.16);}
  const upperHome=buildUpperHome(staticRoot,upperDynamic,p),doors=buildHomeDoor(dynamic,p);
  const familyCenter=new T.Vector3(-10.5,1.5,-12),partyCenter=new T.Vector3(-16,1.5,-28);
  // Keep the point-light count stable while distant household animation sleeps.
  const familyLights:T.PointLight[]=[];for(const group of [familyDynamic,upperDynamic])group.traverse(o=>{if(o instanceof T.PointLight)familyLights.push(o);});familyLights.forEach(light=>scene.add(light));
  // The fixed architecture owns the cached sun shadows. Moving details stay lit
  // without redrawing every building into a shadow map on every frame.
  dynamic.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  // Merge static primitives by shared material: detail without thousands of draw calls.
  staticRoot.updateMatrixWorld(true);
  // The household floors own their parcels. The former unbroken street slab
  // passed just 5 mm below them, producing competing depth samples at oblique
  // angles. Subtract the real authored floor bounds instead of stacking paving.
  let groundParcels=[{minX:-27.5,maxX:14.5,minZ:-62,maxZ:-2}];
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
  const colliders:Collider[]=[];staticRoot.traverse(o=>{if(o.userData.solid){const b=new T.Box3().setFromObject(o);colliders.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,minY:b.min.y,maxY:b.max.y,name:o.userData.solid});}});colliders.push(...doors.bounds,...city.colliders,...party.colliders,...plazuela.colliders);
  const batches=new Map<string,{material:T.Material;geos:T.BufferGeometry[]}>(),instances:T.InstancedMesh[]=[];
  const repeated=new Map<string,{key:string;material:T.Material;geometry:T.BufferGeometry;meshes:T.Mesh[]}>();
  const spatialZones=new Set(['city-boundary','street-north','street-south','plaza','garden','lantern-quarter','crossing','skyline','family-avenue','north-neighborhood','cemetery','plazuela','plazuela-street','evening-interiors','evening-residents']);
  staticRoot.traverse(o=>{
    if(o instanceof T.InstancedMesh){instances.push(o);return;}
    if(o instanceof T.Mesh && !Array.isArray(o.material)){
      const x=o.matrixWorld.elements[12],y=o.matrixWorld.elements[13],z=o.matrixWorld.elements[14],zone=o.userData.cityZone??(x>27&&z>-34?(x>43?'cemetery':z>-17?'north-neighborhood':'family-avenue'):x>49?'skyline':x>27?'lantern-quarter':x>14?'crossing':x<-13.2&&z>-17?(y>3.1?'upper-home':'stair-hall'):x<-7.8&&z>-16.7?'family':x<-8&&z>-33&&z<-23.5?'celebration':x<-4&&z<-17&&z>-26?'home':z<-49?'garden':z<-33?'plaza':z<-17?'street-south':'street-north');
      const cellSize=zone==='city-boundary'?40:12;
      const cell=spatialZones.has(zone)?zone+':'+Math.floor(x/cellSize)+':'+Math.floor(z/cellSize):zone;
      const key=cell+o.material.uuid,geometryKey=key+o.geometry.uuid;
      const entry:{key:string;material:T.Material;geometry:T.BufferGeometry;meshes:T.Mesh[]}=repeated.get(geometryKey)??{key,material:o.material,geometry:o.geometry,meshes:[]};entry.meshes.push(o);repeated.set(geometryKey,entry);
    }
  });
  for(const {key,material,geometry,meshes} of repeated.values()){
    if(meshes.length>=128){
      const batch=new T.InstancedMesh(geometry,material,meshes.length);
      batch.name=key.slice(0,-material.uuid.length);meshes.forEach((m,i)=>batch.setMatrixAt(i,m.matrixWorld));batch.computeBoundingSphere();batch.receiveShadow=true;batch.castShadow=material!==p.stone&&material!==p.floor&&material!==p.flame;instances.push(batch);
    }else{
      const entry=batches.get(key)??{material,geos:[]};
      for(const m of meshes){const geo=geometry.clone().applyMatrix4(m.matrixWorld);if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));entry.geos.push(geo);}
      batches.set(key,entry);
    }
  }
  staticRoot.clear();const introGround:T.Mesh[]=[];
  for(const [key,{material:mat,geos}] of batches){const merged=mergeGeometries(geos,false);if(merged){const m=new T.Mesh(merged,mat);m.name=key.slice(0,-mat.uuid.length);m.receiveShadow=true;m.castShadow=mat!==p.stone&&mat!==p.floor&&mat!==p.flame;staticRoot.add(m);if(m.name.startsWith('city-'))introGround.push(m);}geos.forEach(g=>g.dispose());}
  instances.forEach(o=>{staticRoot.add(o);if(o.name.startsWith('city-'))introGround.push(o);});
  // Spatial material batches retain Three.js' conservative native frustum
  // bounds. A doorway or sampled roof ray cannot safely hide an entire cell:
  // the same batch can contain walls, stairs and visible neighboring facades.
  // Airborne petals are restrained and distributed through the inhabited route.
  const drift=new T.InstancedMesh(petalGeo,p.orange,100),driftBase=Array.from({length:100},()=>new T.Vector3((rng()-.5)*7,.3+rng()*4,-rng()*57));dynamic.add(drift);
  return {p,hotspots,colliders,skull,thresholdMask,key,rim,memoryLight,memoryFlame,prepareNavigation:doors.update,setHostSpeech:city.setHostSpeech,
    update(time:number,progress:number,motion:boolean,memory:boolean,camera:T.Vector3) {
      introGround.forEach(m=>m.visible=progress>=.157);
      const approach=T.MathUtils.smoothstep(progress,.08,.205);maskMat.opacity=1-T.MathUtils.smoothstep(progress,.12,.157);thresholdMask.visible=progress<.157;
      skull.visible=progress<.24;key.intensity=24*(1-approach);rim.intensity=12*(1-approach);
      memoryFlame.visible=memory;memoryLight.intensity=memory?9:0;
      doors.update(camera);
      procession.update(time,motion,camera);
      quarter.update(time,motion,camera);
      city.update(time,motion,camera);
      plazuela.update(time,motion,camera);
      streetNeighbors.update(time,motion,camera);
      eveningNeighbors.update(time,motion,camera);
      paradeCrowd.update(time,motion,camera);
      eastNeighbors.update(time,motion,camera);
      mysticalPath.update(time,motion,camera);
      nightAtmosphere.update(time,motion);
      const inHome=camera.z>6&&camera.z<16&&(camera.x<-52||camera.x>-40&&camera.x<-30);
      chancelLight.position.copy(inHome?(camera.x<-52?candleHomePosition:musicHomePosition):chancelPosition);
      courtLight.position.copy(courtPosition);chancelLight.intensity=inHome?28:44;courtLight.intensity=inHome?0:30;
      // Distance limits CPU posing only; residents stay present through windows,
      // doorways and between storeys, with individual meshes frustum-culled.
      if(camera.distanceToSquared(familyCenter)<72*72){upperHome.update(time,motion);family.update(time,motion);}
      if(camera.distanceToSquared(partyCenter)<72*72)party.update(time,motion);
      if(!motion)return;
      flags.forEach((f,i)=>{f.rotation.x=Math.sin(time*1.35+i*.62)*.11;f.rotation.y=Math.sin(time*.7+i)*.05;});
      flagBatches.forEach(({batch,source})=>{source.forEach((f,i)=>{f.updateMatrix();batch.setMatrixAt(i,f.matrix);});batch.instanceMatrix.needsUpdate=true;});
      actors.forEach((a,i)=>{
        if(camera.distanceToSquared(a.group.position)>72*72)return;
        const t=time*2.7+i*1.2;a.torso.rotation.z=Math.sin(t)*.055;a.torso.rotation.y=Math.sin(t*.5)*.1;a.head.rotation.y=Math.sin(t*.4)*.13;
        a.legs[0].rotation.x=Math.sin(t)*.32;a.legs[1].rotation.x=-Math.sin(t)*.32;a.knees[0].rotation.x=Math.max(0,-Math.sin(t))*.35;a.knees[1].rotation.x=Math.max(0,Math.sin(t))*.35;
        a.group.position.y=Math.abs(Math.sin(t))*.035;a.skirt.rotation.z=Math.sin(t+.7)*.09;
        if(i<8){const angle=i/8*Math.PI*2+time*.12;a.group.position.x=Math.sin(angle)*4.6;a.group.position.z=-42.5+Math.cos(angle)*3;a.group.rotation.y=Math.atan2(Math.cos(angle)*4.6,-Math.sin(angle)*3);
          a.arms[0].rotation.z=-.65+Math.sin(t*.5)*.28;a.arms[1].rotation.z=.65-Math.sin(t*.5)*.28;a.arms[0].rotation.x=Math.sin(t)*.24;a.elbows[0].rotation.x=-.8+Math.sin(t)*.25;a.elbows[1].rotation.x=-.8-Math.sin(t)*.25;
        }else {a.arms[0].rotation.x=Math.sin(t*.35)*.12;}
      });
      flames.forEach((f,i)=>{f.scale.y=.08*(1+Math.sin(time*7+i)*.11);});
      driftBase.forEach((b,i)=>{v.set(b.x+Math.sin(time*.3+i)*.55,.2+(b.y+time*.12)%4.5,b.z+Math.sin(time*.23+i)*.5);q.setFromEuler(new T.Euler(time*.6+i,time*.3,Math.sin(time+i)));sc.set(.05,.018,.028);matrix.compose(v,q,sc);drift.setMatrixAt(i,matrix);});drift.instanceMatrix.needsUpdate=true;
    },
  };
}
