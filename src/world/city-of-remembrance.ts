import {softDot} from './glow';
import {createBlossomCorolla} from './flora';
import {stepLegs,kneeFlex,elbowSwing} from './character-motion';
import {createResidentAttention} from './npc-behavior.mjs';
import * as T from 'three';
import {createEverydayResident} from './everyday-resident';
import {sombreroGeo,hatBandGeo} from './anatomy';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {arch,ball,box,calavera,candle,cylinder,ensureIndexed,line,mesh,sign,cloneGeometry} from './objects';
import {createRemembranceSkin,type RemembranceTextures} from './remembrance-skin';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildLivingHomes} from './living-homes';
import {buildRemembranceHosts} from './remembrance-hosts';
import {createPortraitTexture} from './portraits';
import {collectFrontages,dressDistrict} from './facades';
import {InstancedProps} from './prop-instancing';
import {GOOD} from './market-goods';
import {placeCobblePatch} from './surface-dressing';
import {addLivingMoodEffects} from './living-mood-effects';
import {buildCempasuchilBridge} from './cempasuchil-bridge';
import {createOfrendaCandleController} from './ofrenda-candles';

/**
 * Opens the line of sight for tour stop 22, "Tomb 4 & side altars".
 *
 * The shipped camera sits on the seance apron at (61.25, 1.75, -28.6) looking north to the
 * stone at z = -31.5. A detached block of the artisan quarter stands in that line: it
 * covers 55% of the frame from 29 m away, which is what made the view read as a wall of
 * boxes instead of a grave. The block is hidden rather than rebuilt, and only the cells
 * that actually intersect the apron are touched, so the quarter's own stops are unchanged.
 */
export function clearSeanceApron(root:T.Object3D){
  const apron=new T.Box3(new T.Vector3(58.8,-2,-35.6),new T.Vector3(69.5,9,-24.2));
  root.updateMatrixWorld(true);
  // Names, not ancestry: the quarter's houses are built under the district group but some
  // of its cell batches are hoisted to the static root by the draw-call pass, so a search
  // limited to the district would miss exactly the meshes that block the view.
  // Instanced draws carry their per-prop transforms in the instance matrices, not in
  // their geometry, so their bounding box must come from those or every block looks as if
  // it were sitting at the origin.
  const blockers:T.Object3D[]=[];
  root.traverse(object=>{
    if(!(object instanceof T.Mesh))return;
    if(!/artisan-quarter/i.test(object.name))return;
    // Same rule the audit uses: instanced draws are measured per instance, everything else
    // from its real vertices. `Box3.setFromObject` on an InstancedMesh in three r180 only
    // covers the geometry, which leaves blocks sitting at the origin.
    const bounds=new T.Box3();
    const position=object.geometry?.getAttribute?.('position');
    if(!position)return;
    const matrix=new T.Matrix4();
    const point=new T.Vector3();
    if(object instanceof T.InstancedMesh){
      const stride=Math.max(1,Math.floor(position.count/24));
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,matrix);matrix.premultiply(object.matrixWorld);
        for(let v=0;v<position.count;v+=stride){
          bounds.expandByPoint(point.set(position.getX(v),position.getY(v),position.getZ(v)).applyMatrix4(matrix));
        }
      }
    }else{
      const stride=Math.max(1,Math.floor(position.count/400));
      for(let v=0;v<position.count;v+=stride){
        bounds.expandByPoint(point.set(position.getX(v),position.getY(v),position.getZ(v)).applyMatrix4(object.matrixWorld));
      }
    }
    if(bounds.intersectsBox(apron))blockers.push(object);
  });
  for(const object of blockers)object.visible=false;
  return blockers.length;
}

/** Original neighborhood and fictional cemetery, connected at the market's north lane. */
export function buildCityOfRemembrance(staticRoot:T.Group,dynamic:T.Group,p:Palette){
  const build=buildCityOfRemembranceSteps(staticRoot,dynamic,p);
  for(;;){const step=build.next();if(step.done)return step.value;}
}
export function* buildCityOfRemembranceSteps(staticRoot:T.Group,dynamic:T.Group,p:Palette,textures?:RemembranceTextures) {
  const district=new T.Group();district.name='City of Remembrance';staticRoot.add(district);
  // One surface set for the cemetery's stone, marble, paving and contact shadows.
  const skin=createRemembranceSkin(textures);
  const street=new T.Group();street.name='Family avenue architecture';district.add(street);
  const cemetery=new T.Group();cemetery.name='Decorated cemetery';district.add(cemetery);
  addLivingMoodEffects(district);
  const solid=<O extends T.Object3D>(object:O,name:string):O=>{object.userData.solid=name;return object;};
  const flowerGeo=new T.SphereGeometry(1,4,2),roundGeo=new T.SphereGeometry(1,6,4);
  const potGeo=new T.CylinderGeometry(.76,1,1,8),ringGeo=new T.TorusGeometry(1,.09,4,8);
  const leafGeo=new T.IcosahedronGeometry(1,0),archGeo=new T.TorusGeometry(1,.075,4,14,Math.PI);
  const pathGeo=new T.PlaneGeometry(1,1),lanternShadeGeo=new T.CylinderGeometry(.75,1,1,6);
  const vec=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  let courtyardWaterMap:T.DataTexture|undefined;
  const courtyardSteamSprites:T.Sprite[]=[];

  const corolla=createBlossomCorolla(flowerGeo);
  function blossom(parent:T.Object3D,x:number,y:number,z:number,r=.13,material:T.Material=p.orange) {
    mesh(parent,corolla,material,x,y+.02,z,r);
    mesh(parent,flowerGeo,p.yellow,x,y+r*.14,z,r*.45,r*.43,r*.45);
  }
  function flowers(parent:T.Object3D,x:number,y:number,z:number,w:number,d=.3) {
    for(let i=0;i<Math.ceil(w/.25);i++){
      const xx=x-w*.5+.13+i*.25;
      blossom(parent,xx,y+Math.sin(i*2.4)*.035,z,.14,i%4===1?p.yellow:p.orange);
      if(d>.35)blossom(parent,xx+.06,y+.015,z+d*.38,.12);
    }
  }
  function pot(parent:T.Object3D,x:number,z:number,r=.27,y=.05,material:T.Material=p.terra) {
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);
    solid(mesh(g,potGeo,material,0,r*.7,0,r,r*1.4,r),'remembrance flower pot');
    cylinder(g,p.gold,0,r*1.36,0,r*.8,.045);
    cylinder(g,p.dark,0,r*1.4,0,r*.68,.025);
    for(let i=0;i<7;i++){
      const a=i*2.4,rr=Math.sqrt(i/7)*r*.75;
      mesh(g,flowerGeo,p.leaf,Math.cos(a)*rr,r*1.54,Math.sin(a)*rr,r*.35,r*.17,r*.6);
      blossom(g,Math.cos(a)*rr,r*(1.8+(i%2)*.27),Math.sin(a)*rr,r*.46);
    }
  }
  function lantern(parent:T.Object3D,x:number,y:number,z:number,r=.2) {
    mesh(parent,lanternShadeGeo,p.flame,x,y,z,r,r*1.35,r);
    for(const side of [-1,1])cylinder(parent,p.iron,x,y+side*r*.75,z,r*.93,r*.15);
    for(const side of [-1,1])box(parent,p.iron,x+side*r*.7,y,z,.025,r*1.5,.025);
    cylinder(parent,p.iron,x,y+r,z,r*.15,r*.3);
  }
  function window(parent:T.Object3D,x:number,y:number,z:number,w=.9,h=1.3) {
    box(parent,p.cream,x,y,z,w+.22,h+.23,.12);
    box(parent,p.wood,x,y,z+.08,w,h,.08);
    box(parent,p.window,x,y,z+.13,w-.12,h-.12,.035);
    box(parent,p.woodLight,x,y,z+.16,.045,h-.1,.035);
    box(parent,p.woodLight,x,y-.05,z+.16,w-.1,.045,.035);
    box(parent,p.cream,x,y-h*.5-.12,z+.06,w+.34,.1,.32);
    for(const side of [-1,1]){
      const shutter=box(parent,p.woodLight,x+side*w*.66,y,z+.1,w*.19,h,.07);shutter.rotation.y=side*.35;
      for(const yy of [-.33,0,.33])box(parent,p.wood,x+side*w*.66,y+yy*h,z+.15,w*.15,.027,.035);
    }
  }
  function balcony(parent:T.Object3D,x:number,y:number,z:number,w:number) {
    box(parent,p.cream,x,y,z,w,.13,.7);
    box(parent,p.iron,x,y+.68,z+.31,w,.045,.04);
    for(let xx=-w*.46;xx<=w*.46;xx+=.28)box(parent,p.iron,x+xx,y+.36,z+.31,.025,.64,.025);
    box(parent,p.terra,x,y+.16,z+.38,w*.76,.22,.28);
    flowers(parent,x,y+.32,z+.4,w*.76);
  }
  function house(x:number,z:number,w:number,h:number,d:number,color:T.Material,angle:number,variant:number) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;street.add(g);
    // Detail lane: the avenue's elevations are recorded here so the dressing pass can put
    // balconies, banners and window altars on the real openings. The house's own balcony
    // is flagged so it is never doubled.
    g.name='Family avenue house frontage';
    g.userData.frontageWidth=w;
    g.userData.openings=[
      {x:0,bottom:0,top:2.36,width:1.05,kind:'door'},
      {x:-w*.3,bottom:1.05,top:2.15,width:.68,kind:'window'},
      {x:w*.3,bottom:1.05,top:2.15,width:.68,kind:'window'},
      {x:-w*.25,bottom:h*.74-.61,top:h*.74+.61,width:.79,kind:'window'},
      {x:w*.25,bottom:h*.74-.61,top:h*.74+.61,width:.79,kind:'window'},
      {x:0,bottom:h*.74-.8,top:h*.74+.4,width:w*.74,kind:'window',balcony:true},
    ];
    solid(box(g,color,0,h*.5,-d*.5,w,h,d),'family avenue house');
    box(g,p.terra,0,.32,.03,w,.64,.08);
    for(const yy of [h*.49,h-.1])box(g,p.cream,0,yy,.065,w+.13,.14,.16);
    box(g,p.terra,0,h+.05,-d*.5,w+.3,.19,d+.25);
    for(const side of [-1,1]){
      box(g,color,side*(w*.5-.08),h+.37,-d*.5,.17,.5,d);
      box(g,p.cream,side*(w*.5-.08),h+.65,-d*.5,.25,.08,d+.08);
    }
    box(g,color,0,h+.36,-d+.09,w,.5,.18);
    box(g,p.cream,0,h+.65,-d+.09,w+.16,.08,.23);
    box(g,p.wood,0,1.18,.08,1.05,2.36,.1);
    box(g,p.dark,0,1.24,.145,.82,2.18,.035);
    box(g,p.woodLight,-.28,1.13,.18,.12,2.15,.03);
    box(g,p.woodLight,.28,1.13,.18,.12,2.15,.03);
    box(g,p.gold,.26,1.18,.21,.055,.055,.035);
    const arch=mesh(g,archGeo,p.cream,0,2.41,.14,.64,.64,.64);
    arch.scale.y=.7;
    for(const xx of [-w*.3,w*.3])window(g,xx,1.6,.07,.68,1.1);
    for(const xx of [-w*.25,w*.25])window(g,xx,h*.74,.07,.79,1.22);
    balcony(g,0,h*.74-.8,.24,w*.74);
    // The shallow open porch belongs to the home, rather than enclosing the street.
    box(g,p.woodLight,0,2.65,.64,w*.78,.1,1.15);
    for(const xx of [-w*.36,w*.36])solid(box(g,p.wood,xx,1.33,1.05,.075,2.66,.075),'avenue porch column');
    for(let i=0;i<9;i++)box(g,i%2?p.terra:p.cream,-w*.39+(i+.5)*w*.78/9,2.53,1.2,w*.78/9,.2,.045);
    lantern(g,-w*.38,2.1,.22,.17);
    const roomW=w*.47,roomH=1.25+variant%3*.25,roomX=(variant%2?-.14:.18)*w;
    box(g,variant%2?p.ochre:p.rose,roomX,h+roomH*.5+.15,-d*.67,roomW,roomH,d*.46);
    box(g,p.terra,roomX,h+roomH+.2,-d*.67,roomW+.22,.13,d*.46+.16);
    window(g,roomX,h+roomH*.5+.15,-d*.43,.58,.66);
    for(let i=0;i<3;i++){
      const xx=-w*.24+i*w*.24;
      cylinder(g,p.terra,xx,h+.27,-d*.2,.18,.34);
      blossom(g,xx,h+.52,-d*.2,.19);
    }
    return g;
  }
  function bench(parent:T.Object3D,x:number,z:number,angle=0,w=1.9) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);
    for(const xx of [-w*.38,w*.38]){
      solid(box(g,p.iron,xx,.31,0,.065,.61,.52),'remembrance bench leg');
      box(g,p.iron,xx,.77,-.21,.045,1.05,.045);
      box(g,p.iron,xx,.74,.04,.045,.055,.5);
    }
    solid(box(g,p.wood,0,.52,0,w,.1,.52),'remembrance bench seat');
    for(const zz of [-.16,0,.16])box(g,p.woodLight,0,.585,zz,w,.045,.13);
    solid(box(g,p.wood,0,.95,-.23,w,.65,.07),'remembrance bench back');
    for(const yy of [.76,.97,1.17])box(g,p.woodLight,0,yy,-.18,w,.14,.035);
    return g;
  }
  function tree(parent:T.Object3D,x:number,z:number,h:number,r:number,variant=0) {
    const trunk=solid(cylinder(parent,p.wood,x,h*.35,z,.2+r*.035,h*.7),'remembrance tree trunk');trunk.rotation.z=.035;
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5+variant*.8;
      line(parent,p.wood,[vec(x,h*.42,z),vec(x+Math.cos(a)*r*.4,h*.65,z+Math.sin(a)*r*.4),vec(x+Math.cos(a)*r*.65,h*.8,z+Math.sin(a)*r*.65)],.095);
    }
    for(let i=0;i<9;i++){
      const a=i*2.4,rr=(i%3)*r*.34;
      const crown=mesh(parent,leafGeo,i%3===0?p.leaf:p.green,x+Math.cos(a)*rr,h+Math.sin(i*2.3)*.35,z+Math.sin(a)*rr,r*.68,r*.47,r*.72);
      crown.rotation.set(i*.19,i*.7,i*.1);
    }
    cylinder(parent,p.terra,x,.11,z,.75,.16);
    for(let i=0;i<10;i++){const a=i*Math.PI*.2;blossom(parent,x+Math.cos(a)*.59,.22,z+Math.sin(a)*.59,.13);}
  }

  // The continuous supported deck has a separately supported, unobstructed connector.
  box(district,p.floor,46.5,-.11,-20.15,39,.3,34.7);
  // The market deck joins this slab at z=-37.5; a third connector previously
  // doubled the avenue surface and competed with the market paving below it.
  box(street,p.terra,27.28,.052,-20.15,.16,.025,34.4);
  box(street,p.terra,35.5,.058,-3.12,16.5,.025,.18);
  yield;
  // Inset bands, irregular cobbles and radial tiles give the open avenues a human scale.
  for(const xx of [32.1,40.9])box(street,p.cream,xx,.052,-20.8,.13,.02,25);
  for(let row=0;row<24;row++)for(let col=0;col<2;col++){
    const tile=box(street,(row+col)%3?p.terra:p.cream,32.8+col*7.3,.06,-32+row*1.14,.24,.018,.44);
    tile.rotation.y=(row%3-1)*.11;
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const tile=box(street,i%2?p.cream:p.terra,35.7+Math.cos(a)*2.4,.061,-16.4+Math.sin(a)*2.4,.18,.018,.58);tile.rotation.y=-a;
  }
  // Catrina Courtyard: an intimate fountain court connected to the avenue by a
  // patterned stone walk. The dry stone rims are deliberately outside the walk line.
  const catrinaCourt=new T.Group();catrinaCourt.name='Catrina Courtyard';street.add(catrinaCourt);
  catrinaCourt.position.set(34.2,0,-28.5);
  box(catrinaCourt,p.terra,0,.035,0,7.2,.08,6.4);
  const courtTileDummy=new T.Object3D();
  const courtTileBatch=new T.InstancedMesh(new T.BoxGeometry(.72,.025,.72),new T.MeshStandardMaterial({color:'#ffffff',roughness:.88}),30);
  courtTileBatch.name='Catrina courtyard instanced paving';
  for(let row=0;row<5;row++)for(let col=0;col<6;col++){
    const i=row*6+col,mat=(row+col)%3?p.cream:p.ochre;
    courtTileDummy.position.set(-2.7+col*.9,.09,-2.05+row*.9);courtTileDummy.rotation.set(0,((row*3+col)%3-1)*.08,0);courtTileDummy.scale.set(1,1,1);courtTileDummy.updateMatrix();
    courtTileBatch.setMatrixAt(i,courtTileDummy.matrix);courtTileBatch.setColorAt(i,mat.color);
  }
  courtTileBatch.computeBoundingSphere();courtTileBatch.instanceMatrix.needsUpdate=true;catrinaCourt.add(courtTileBatch);
  // Three concentric stepped basins and a small, still central bowl.
  cylinder(catrinaCourt,p.cream,0,.24,0,1.48,.28);
  cylinder(catrinaCourt,p.terra,0,.43,0,1.24,.16);
  cylinder(catrinaCourt,p.cream,0,.59,0,.98,.16);
  const waterPixels=new Uint8Array(8*8*4);
  for(let i=0;i<64;i++){const x=i%8,y=Math.floor(i/8),ripple=Math.sin((x+y)*Math.PI/2),blue=150+Math.round(ripple*22);waterPixels.set([31,blue,171,255],i*4);}
  courtyardWaterMap=new T.DataTexture(waterPixels,8,8,T.RGBAFormat);courtyardWaterMap.wrapS=T.RepeatWrapping;courtyardWaterMap.wrapT=T.RepeatWrapping;courtyardWaterMap.repeat.set(2,2);courtyardWaterMap.needsUpdate=true;
  const waterMaterial=new T.MeshStandardMaterial({map:courtyardWaterMap,color:'#89d9e6',metalness:.2,roughness:.22,transparent:true,opacity:.86});
  cylinder(catrinaCourt,waterMaterial,0,.70,0,.79,.045);
  cylinder(catrinaCourt,p.cream,0,.81,0,.48,.12);
  cylinder(catrinaCourt,waterMaterial,0,.89,0,.32,.035);
  cylinder(catrinaCourt,p.cream,0,.99,0,.20,.10);
  const fountainSkullGeo=new T.SphereGeometry(1,10,8);
  const skullGlow=new T.MeshStandardMaterial({color:'#fff0c8',emissive:'#ffb546',emissiveIntensity:1.25,roughness:.48});
  const skullEyes=new T.MeshBasicMaterial({color:'#512a61'});
  const fountainSkulls=new T.InstancedMesh(fountainSkullGeo,skullGlow,8);fountainSkulls.name='Catrina fountain glowing calaveras';
  const eyeGeo=new T.SphereGeometry(1,6,4),eyes=new T.InstancedMesh(eyeGeo,skullEyes,16);eyes.name='Fountain calavera eye sockets';
  const fountainDummy=new T.Object3D();let eyeIndex=0;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=Math.cos(a)*1.07,z=Math.sin(a)*1.07,y=.50+(i%2)*.12;
    fountainDummy.position.set(x,y,z);fountainDummy.scale.set(.22,.19,.16);fountainDummy.rotation.y=-a;fountainDummy.updateMatrix();fountainSkulls.setMatrixAt(i,fountainDummy.matrix);
    for(const side of [-1,1]){fountainDummy.position.set(x+Math.cos(a)*.13,y+.035,z+Math.sin(a)*.13);fountainDummy.scale.set(.055,.06,.04);fountainDummy.updateMatrix();eyes.setMatrixAt(eyeIndex++,fountainDummy.matrix);}
  }
  fountainSkulls.computeBoundingSphere();eyes.computeBoundingSphere();catrinaCourt.add(fountainSkulls,eyes);
  // A small dressed Catrina effigy gives the courtyard its namesake without using
  // any real person's likeness; the skull is the project's shared generic calavera.
  const catrinaEffigy=new T.Group();catrinaEffigy.name='Generic Catrina courtyard effigy';catrinaEffigy.position.set(2.45,.12,1.72);catrinaEffigy.rotation.y=-.42;catrinaEffigy.scale.setScalar(.48);catrinaCourt.add(catrinaEffigy);
  mesh(catrinaEffigy,new T.ConeGeometry(.66,.72,10),p.purple,0,.45,0,1,1,1);
  mesh(catrinaEffigy,new T.CylinderGeometry(.18,.13,.34,8),p.cream,0,.98,0,1,1,1);
  const shareAvenueSkull=(skull:T.Group)=>skull.traverse(o=>{
    if(o instanceof T.Mesh)o.userData.reuseAvenueSkull=true;
  });
  const catrinaHead=calavera(p,true);shareAvenueSkull(catrinaHead);catrinaHead.position.set(0,1.36,.08);catrinaHead.scale.setScalar(.28);catrinaEffigy.add(catrinaHead);
  for(const side of [-1,1]){
    const sleeve=mesh(catrinaEffigy,new T.CylinderGeometry(.09,.13,.46,6),p.rose,side*.36,.79,0,1,1,1);sleeve.rotation.z=side*.55;
    blossom(catrinaEffigy,side*.56,.83,.04,.14,side>0?p.yellow:p.orange);
  }
  mesh(catrinaCourt,ringGeo,p.gold,0,.14,0,2.35,2.35,2.35).rotation.x=Math.PI/2;
  const courtFlowers=new T.InstancedMesh(flowerGeo,new T.MeshStandardMaterial({color:'#ffffff',roughness:.8}),24);courtFlowers.name='Catrina courtyard instanced marigold rosettes';
  for(let i=0;i<24;i++){
    const a=Math.floor(i/2)*Math.PI/6,inner=i%2===0,r=inner?2.48:2.65;
    courtTileDummy.position.set(Math.cos(a)*r,.16,Math.sin(a)*r);courtTileDummy.rotation.set(0,a,0);courtTileDummy.scale.set(.13,.075,.11);courtTileDummy.updateMatrix();
    courtFlowers.setMatrixAt(i,courtTileDummy.matrix);courtFlowers.setColorAt(i,i%2?p.orange.color:p.yellow.color);
  }
  courtFlowers.computeBoundingSphere();courtFlowers.instanceMatrix.needsUpdate=true;catrinaCourt.add(courtFlowers);
  // The sculpted gate marks the courtyard approach; its opening remains wide and clear.
  const catrinaGate=new T.Group();catrinaGate.name='Calavera archway town gate';catrinaGate.position.set(29.3,0,-28.5);street.add(catrinaGate);
  for(const x of [-2.35,2.35]){
    solid(box(catrinaGate,p.terra,x,1.45,0,.42,2.9,.48),'calavera town gate pier');
    box(catrinaGate,p.cream,x,2.95,0,.62,.18,.68);
    const skull=calavera(p,true,x<0);
    if(x<0)skull.traverse(o=>{if(o instanceof T.Mesh)o.userData.cityZone='crossing';});
    else shareAvenueSkull(skull);
    skull.position.set(x,2.92,.28);skull.scale.setScalar(.3);catrinaGate.add(skull);
  }
  const townGateArch=arch(catrinaGate,p,0,0,0,4.7,3.65);townGateArch.position.z=.03;
  box(catrinaGate,p.purple,0,3.42,0,4.7,.18,.36);
  for(let i=0;i<9;i++){
    const pennant=mesh(catrinaGate,pathGeo,i%2?p.pink:p.orange,-2.05+i*.51,3.2,.24,.38,.42,.03);pennant.rotation.y=Math.PI;
  }
  // Food carts flank the court. Three soft, static sprite wisps per cart suggest
  // warm steam without a particle emitter or per-frame instance churn.
  const steamCanvas=document.createElement('canvas');steamCanvas.width=32;steamCanvas.height=32;
  const steamCtx=steamCanvas.getContext('2d');if(steamCtx){const grad=steamCtx.createRadialGradient?.(16,16,2,16,16,15);if(grad){grad.addColorStop(0,'rgba(255,248,226,.72)');grad.addColorStop(1,'rgba(255,248,226,0)');steamCtx.fillStyle=grad;steamCtx.fillRect(0,0,32,32);}}
  const steamTexture=new T.CanvasTexture(steamCanvas),steamMaterial=new T.SpriteMaterial({map:steamTexture,transparent:true,depthWrite:false,opacity:.68});
  function foodCart(x:number,z:number,kind:'pan dulce'|'tamales'){
    const cart=new T.Group();cart.name=`Catrina courtyard ${kind} cart`;cart.position.set(x,0,z);street.add(cart);
    box(cart,p.wood,0,.66,0,1.38,.62,.86);box(cart,p.woodLight,0,1.0,0,1.5,.12,.96);
    for(const side of [-1,1]){const wheel=mesh(cart,ringGeo,p.iron,side*.52,.3,.24,.26,.26,.26);wheel.rotation.y=Math.PI/2;}
    for(let i=0;i<4;i++){
      const xx=-.48+i*.32;
      if(kind==='pan dulce'){mesh(cart,roundGeo,i%2?p.bread:p.ochre,xx,1.17,0,.15,.10,.13);box(cart,p.icing,xx,1.26,0,.10,.018,.025);}
      else {const tamal=box(cart,i%2?p.leaf:p.cream,xx,1.16,0,.25,.12,.14);tamal.rotation.z=(i%2?-.12:.12);}
    }
    for(let i=0;i<3;i++){const sprite=new T.Sprite(steamMaterial);sprite.position.set(x+(i-1)*.22,1.48+i*.2,z);sprite.userData.baseY=sprite.position.y;sprite.scale.set(.32,.42,1);sprite.renderOrder=3;dynamic.add(sprite);courtyardSteamSprites.push(sprite);}
  }
  foodCart(30.9,-25.4,'pan dulce');foodCart(37.4,-25.4,'tamales');

  yield;
  // Houses fill the perimeter; nothing is placed over the older market's north homes.
  house(29.35,-6.9,4.5,8.2,2.05,p.blue,Math.PI/2,3);
  house(34.6,-6.1,4.7,5.8,2.9,p.ochre,Math.PI,4);
  house(40.25,-6.1,4.7,7.2,2.9,p.rose,Math.PI,5);
  house(40.25,-30.8,4.8,6.6,2.5,p.teal,0,6);
  for(const [x,z] of [[30.3,-24.7],[30.3,-17.5],[30.4,-10.1],[42.1,-7.7],[37.1,-7.5]])pot(street,x,z,.29);

  // A real bicycle leans by a porch: thin tubes and spokes retain its airy silhouette.
  function bicycle(x:number,z:number,angle=0) {
    const g=new T.Group();street.add(g);g.position.set(x,.08,z);g.rotation.y=angle;
    solid(g,'parked bicycle');
    const a=vec(-.63,.39,0),b=vec(.63,.39,0),crank=vec(0,.37,0),saddle=vec(-.22,.9,0),handle=vec(.42,.93,0);
    for(const xx of [-.63,.63]){
      const wheel=mesh(g,ringGeo,p.iron,xx,.39,0,.39,.39,.39);
      for(let i=0;i<6;i++){const t=i*Math.PI/3;line(g,p.gold,[vec(xx,.39,0),vec(xx+Math.cos(t)*.37,.39+Math.sin(t)*.37,0)],.009);}
      wheel.rotation.z=.12;
    }
    for(const points of [[a,saddle,crank,a],[crank,handle,saddle],[b,handle],[crank,b]])line(g,p.paperTeal,points,.027);
    box(g,p.wood,saddle.x,saddle.y+.055,0,.3,.06,.2);
    line(g,p.iron,[handle,vec(.43,1.07,0),vec(.53,1.08,.2)],.024);
    line(g,p.iron,[crank,vec(.03,.29,.16),vec(.17,.29,.16)],.018);
    box(g,p.woodLight,.7,.86,.03,.38,.3,.38);
    flowers(g,.7,1.03,.03,.35);
  }
  bicycle(30.25,-19.6,Math.PI/2);
  bicycle(38.55,-7.4,.12);

  // Compact hand-pulled flower and pan carts repeat as lightweight, static street props.
  function remembranceCart(x:number,z:number,angle=0,variant=0) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;street.add(g);
    box(g,p.wood,0,.72,0,1.35,.58,.82);
    box(g,p.woodLight,0,1.04,-.02,1.48,.09,.94);
    for(const side of [-1,1]){
      const wheel=mesh(g,ringGeo,p.iron,side*.53,.31,.18,.28,.28,.28);wheel.rotation.y=Math.PI/2;
      cylinder(g,p.wood,side*.53,.31,.18,.07,.34);
    }
    for(const side of [-1,1])box(g,p.iron,side*.47,.42,-.56,.055,.055,.72);
    if(variant%2===0){for(let i=0;i<4;i++){const xx=-.45+i*.3;mesh(g,potGeo,i%2?p.teal:p.terra,xx,.99,0,.13,.18,.13);blossom(g,xx,1.22,0,.085,i%2?p.orange:p.yellow);}}
    else {
      for(let i=0;i<3;i++){
        cylinder(g,p.cream,-.34+i*.34,1.12,.02,.14,.035);
        mesh(g,roundGeo,p.bread,-.34+i*.34,1.20,.02,.13,.075,.11);
        box(g,p.icing,-.34+i*.34,1.27,.02,.12,.02,.025);
      }
    }
  }
  remembranceCart(28.8,-23.1,.15,0);
  remembranceCart(35.2,-28.8,-.18,1);
  remembranceCart(29.2,-13.1,Math.PI/2,0);

  function flowerStall(x:number,z:number,angle:number) {
    const g=new T.Group();g.name='Avenue flower stall';g.position.set(x,0,z);g.rotation.y=angle;street.add(g);
    solid(box(g,p.wood,0,.58,0,2.25,1.08,.77),'avenue flower stall');
    box(g,p.woodLight,0,1.17,0,2.43,.13,.94);
    for(const xx of [-1.13,1.13])solid(box(g,p.wood,xx,1.36,-.29,.07,2.72,.07),'flower stall canopy post');
    for(let i=0;i<9;i++){
      const canopy=box(g,i%2?p.cream:p.purple,-1.2+(i+.5)*2.4/9,2.62,.08,2.4/9,.05,1.6);canopy.rotation.x=.14;
      box(g,i%2?p.cream:p.purple,-1.2+(i+.5)*2.4/9,2.35,.87,2.4/9,.3,.045);
    }
    for(let i=0;i<5;i++){
      const xx=(i-2)*.43;
      mesh(g,potGeo,i%2?p.teal:p.terra,xx,1.35,.02,.17,.3,.17);
      for(let j=0;j<5;j++)blossom(g,xx+Math.cos(j*2.4)*.13,1.59+(j%2)*.07,.02+Math.sin(j*2.4)*.13,.11);
    }
    for(const xx of [-.8,.8])lantern(g,xx,2.16,.68,.15);
    pot(g,-1.4,.35,.28);pot(g,1.4,.25,.32);
  }
  flowerStall(40.5,-26.1,-Math.PI/2);
  flowerStall(40.8,-12.7,-Math.PI/2);
  bench(street,32.6,-12.8,Math.PI/2,2.1);
  bench(street,37.7,-10.3,Math.PI,2.1);
  tree(street,32.6,-10.6,5.8,2,1);
  tree(street,40.7,-16.8,6.2,2.05,2);

  // Street lamps along the living avenue — iron posts with glowing flame shades
  function streetLamp(parent:T.Object3D,x:number,z:number,angle=0){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;parent.add(g);
    solid(cylinder(g,p.iron,0,2.4,0,.08,.12),'avenue street lamp post');
    solid(box(g,p.iron,0,2.55,0,.22,.05,.22),'avenue street lamp arm');
    lantern(g,0,2.7,0,.16);
    lantern(g,0,2.7,0.22,.12);
    solid(cylinder(g,p.stone,0,.04,0,.32,.10),'avenue street lamp base');
  }
  // Pairs flanking the avenue at regular intervals
  for(const z of [-26.5,-19.8,-13,-6.2]){
    streetLamp(street,30.2,z);
    streetLamp(street,34.8,z);
  }
  for(const z of [-23,-16.3,-9.5]){
    streetLamp(street,39.8,z);
    streetLamp(street,42.2,z);
  }

  // Four children play an original ring-and-stepping-stone courtyard game.
  const gameCenter=vec(35.7,.07,-16.4);
  const gameRing=mesh(street,new T.RingGeometry(1.55,1.61,32),p.cream,gameCenter.x,gameCenter.y,gameCenter.z);gameRing.rotation.x=-Math.PI/2;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const tile=box(street,[p.teal,p.rose,p.ochre,p.blue][i%4],gameCenter.x+Math.cos(a)*1.09,.078,gameCenter.z+Math.sin(a)*1.09,.38,.018,.38);tile.rotation.y=-a;
    const inset=mesh(street,new T.RingGeometry(.08,.095,10),p.cream,tile.position.x,.09,tile.position.z);inset.rotation.x=-Math.PI/2;
  }
  const playBall=mesh(new T.Group(),roundGeo,p.ochre,35.7,.22,-16.4,.16,.16,.16);
  const playDynamic=playBall.parent as T.Group;playDynamic.name='Courtyard play ball';dynamic.add(playDynamic);playBall.castShadow=false;

  // Upper strings make a festive ceiling while leaving the whole street at eye level open.
  for(const [z,height] of [[-27.5,4.8],[-19.8,5],[-10,4.7]]){
    const points=[vec(29.45,height,z),vec(35.2,height-.7,z+.2),vec(41.8,height-.1,z)];line(street,p.iron,points,.012);
    for(let i=0;i<15;i++){
      const t=(i+.5)/15,xx=29.45+t*12.35,yy=height-Math.sin(t*Math.PI)*.7;
      if(i%4===1)lantern(street,xx,yy-.2,z,.16);
      else {
        const flag=new T.Shape();flag.moveTo(-.24,0);flag.lineTo(.24,0);flag.lineTo(.24,-.55);flag.lineTo(.12,-.62);flag.lineTo(0,-.55);flag.lineTo(-.12,-.62);flag.lineTo(-.24,-.55);flag.closePath();
        for(const dx of [-.12,.12]){const hole=new T.Path();hole.absellipse(dx,-.22,.045,.065,0,Math.PI*2,true);flag.holes.push(hole);}
        mesh(street,new T.ShapeGeometry(flag),[p.orange,p.pink,p.paperTeal,p.purple][i%4],xx,yy-.06,z).rotation.y=i%2?Math.PI:0;
      }
    }
  }

  yield;
  // Low cemetery boundary: left gate leaves 4.9m open; east fence parts neatly around the guitarist's mausoleum.
  function fence(x:number,z:number,length:number,angle:number) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;cemetery.add(g);
    solid(box(g,p.wall,0,.28,0,length,.5,.25),'cemetery boundary plinth');
    box(g,p.cream,0,.55,0,length+.06,.1,.32);
    solid(box(g,p.iron,0,1.22,0,length,.045,.045),'cemetery fence upper rail');
    for(let xx=-length*.5+.12;xx<length*.5;xx+=.3){
      solid(box(g,p.iron,xx,.94,0,.025,.73,.025),'cemetery fence picket');
      mesh(g,roundGeo,p.gold,xx,1.35,0,.035,.08,.035);
    }
  }
  fence(44,-29.25,11.5,Math.PI/2);fence(44,-11,14.8,Math.PI/2);
  fence(54.8,-34.92,21.4,0);fence(65.5,-29.35,11,Math.PI/2);fence(65.5,-10.85,14.6,Math.PI/2);fence(54.75,-3.55,21.5,0);
  for(const zz of [-23.65,-18.35]){
    solid(box(cemetery,p.terra,44,1.68,zz,.52,3.28,.52),'cemetery entrance pier');
    box(cemetery,p.cream,44,3.38,zz,.72,.18,.72);
    lantern(cemetery,44,3.8,zz,.28);
    for(let i=0;i<10;i++)blossom(cemetery,43.69,.4+i*.28,zz,.16);
  }
  const gateArch=new T.Group();gateArch.position.set(44,0,-21);gateArch.rotation.y=Math.PI/2;cemetery.add(gateArch);
  const gateCurve=mesh(gateArch,new T.TorusGeometry(2.65,.12,6,24,Math.PI),p.iron,0,3.22,0);gateCurve.scale.y=.42;
  for(let i=0;i<20;i++){
    const a=i*Math.PI/19;
    blossom(gateArch,Math.cos(a)*2.65,3.22+Math.sin(a)*1.11,.03,.17);
  }
  // Open gate leaves sit against the side wings rather than crossing the doorway.
  for(const zz of [-24.7,-17.3]){
    box(cemetery,p.iron,44,1.04,zz,.06,1.3,1.6);
    box(cemetery,p.gold,43.96,1.04,zz,.015,.04,1.46);
    for(let i=0;i<5;i++)box(cemetery,p.gold,43.96,1.04,zz-.65+i*.32,.018,1.1,.022);
  }
  // Flush limestone paths branch cleanly from the gate without overlapping coplanar intersections.
  box(cemetery,p.wall,53.2,.056,-21,18.4,.026,2.6);
  box(cemetery,p.wall,54,.056,-13.9,2.65,.026,11.6);
  box(cemetery,p.wall,49.05,.056,-10.9,7.25,.026,1.35);
  const branch=box(cemetery,p.wall,57.1,.056,-13.3,4.2,.026,1.6);branch.rotation.y=-Math.PI/4;
  for(const zz of [-22.39,-19.61])box(cemetery,p.terra,53.2,.077,zz,18.4,.018,.08);
  for(let i=0;i<15;i++){
    const xx=44.8+i*1.18;
    for(const zz of [-22.1,-19.9])blossom(cemetery,xx,.115,zz,.095,i%3?p.orange:p.yellow);
  }
  buildCempasuchilBridge(cemetery,p);

  const portraitMaterials=new Map<T.Texture,T.MeshStandardMaterial>();
  function portrait(parent:T.Object3D,x:number,y:number,z:number,variant:number) {
    box(parent,p.wood,x,y,z,.39,.51,.065);box(parent,p.gold,x,y,z+.04,.33,.45,.025);
    const texture=createPortraitTexture(variant);
    let canvasMat=portraitMaterials.get(texture);
    if(!canvasMat){
      canvasMat=new T.MeshStandardMaterial({map:texture,roughness:.76});
      portraitMaterials.set(texture,canvasMat);
    }
    box(parent,canvasMat,x,y,z+.058,.28,.40,.014);
  }
  function acousticGuitar(parent:T.Object3D,x:number,y:number,z:number,ivory=false,scale=1) {
    const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);
    const body=ivory?p.white:p.bread,trim=ivory?p.gold:p.woodLight,neck=ivory?p.cream:p.wood;
    mesh(g,roundGeo,body,0,.24,0,.22,.26,.075);mesh(g,roundGeo,body,0,.58,0,.15,.19,.068);
    if(ivory){
      mesh(g,ringGeo,p.gold,0,.24,.065,.19,.22,.025);
      for(const side of [-1,1])box(g,p.gold,side*.08,.17,.082,.045,.018,.012);
    }
    box(g,neck,0,.97,0,.065,.62,.045);
    box(g,trim,0,.22,.075,.15,.032,.018);
    mesh(g,roundGeo,p.dark,0,.45,.073,.068,.068,.012);
    mesh(g,ringGeo,trim,0,.45,.075,.078,.078,.014);
    box(g,ivory?p.gold:p.wood,0,1.33,0,.11,.15,.045);
    if(ivory){
      mesh(g,roundGeo,p.white,0,1.34,.028,.045,.052,.022);
      for(const side of [-1,1])mesh(g,roundGeo,p.dark,side*.018,1.35,.047,.011,.013,.008);
    }
    for(let i=0;i<3;i++)for(const side of [-1,1])box(g,p.gold,side*.072,1.28+i*.038,0,.032,.011,.012);
    for(let i=0;i<6;i++)box(g,ivory?p.gold:p.cream,-.022+i*.0088,.76,.065,.003,.92,.003);
    return g;
  }
  function sugarSkullOrnament(parent:T.Object3D,x:number,y:number,z:number,scale=.13) {
    const sk=calavera(p,true);sk.position.set(x,y,z);sk.scale.setScalar(scale);parent.add(sk);return sk;
  }
  let communityOfrenda:ReturnType<typeof createOfrendaCandleController>|undefined;
  function cemeteryAltar(x:number,z:number,w:number,angle=0,hasArch=false,hasGuitar=false,interactive=false) {
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;cemetery.add(g);
    g.name='Cemetery family remembrance altar';
    const lightableFlames:T.Mesh[]=[];
    const addAltarCandle=(cx:number,cy:number,cz:number,height:number)=>{
      const flame=candle(g,p,cx,cy,cz,height);
      if(interactive)lightableFlames.push(flame);
      return flame;
    };
    const colors=[p.cloth,p.purple,p.rose];
    for(let tier=0;tier<3;tier++){
      const tw=w-tier*.34,td=.64-tier*.11,ty=.24+tier*.38,tz=-.22+tier*.08;
      solid(box(g,p.wood,0,ty,tz,tw,.44,td),'cemetery altar tier');
      box(g,colors[tier%3],0,ty+.23,tz,tw+.06,.035,td+.05);
      box(g,p.gold,0,ty+.05,tz+td/2+.02,tw+.04,.045,.02);
      for(let i=0;i<Math.max(4,Math.floor(tw/.24));i++)blossom(g,-tw/2+.14+i*.24,ty+.25,tz+td/2-.03,.085,i%2?p.orange:p.yellow);
    }
    portrait(g,0,1.62,-.18,hasArch?1:2);
    if(hasArch){
      const flowerArch=arch(g,p,0,0,-.34,w+.22,2.45);
      for(let i=0;i<15;i++){
        const a=i*Math.PI/14;
        blossom(flowerArch,Math.cos(a)*(w/2+.11),1.86+Math.sin(a)*.62,.14,.14,i%3===0?p.pink:p.orange);
      }
      for(const side of [-1,1])for(let yy=.4;yy<1.9;yy+=.32)blossom(flowerArch,side*(w/2+.11),yy,.12,.12);
      for(const xx of [-.68,.68])portrait(g,xx,1.44,-.14,xx>0?0:3);
    }
    for(let i=0;i<6;i++){
      const cx=-w*.40+i*(w*.8/5);
      addAltarCandle(cx,.49+(i%2)*.38,.12-(i%2)*.14,.19+(i%3)*.06);
    }
    for(const side of [-1,1]){
      pot(g,side*(w*.48),.18,.18,.04);
      addAltarCandle(side*(w*.34),1.23,-.10,.26);
    }
    // Pan de muerto, water glass, copal chalice, and sugar skulls on the altar table.
    cylinder(g,p.cream,-.28,.50,.10,.13,.025);mesh(g,roundGeo,p.bread,-.28,.56,.10,.11,.055,.09);box(g,p.icing,-.28,.61,.10,.13,.02,.024);
    cylinder(g,p.water,.26,.57,.09,.05,.16);
    cylinder(g,p.terra,0,.53,.11,.075,.11);cylinder(g,p.terra,0,.62,.11,.105,.04);ball(g,p.flame,0,.65,.11,.04,.025,.04);
    sugarSkullOrnament(g,-.42,.95,-.02,.10);sugarSkullOrnament(g,.42,.95,-.02,.10);
    if(hasGuitar){
      const tribute=acousticGuitar(g,w*.46,.04,.16,false,.78);
      tribute.rotation.set(-.18,-.35,.16);
    }
    if(interactive)communityOfrenda=createOfrendaCandleController(dynamic,g,lightableFlames,new T.Vector3(0,1.0,0),4.7);
    return g;
  }
  function grave(x:number,z:number,variant:number) {
    const g=new T.Group();g.position.set(x,0,z);cemetery.add(g);g.name=`Fictional decorated grave ${variant+1}`;
    if(variant===16)g.rotation.y=-Math.PI/2;
    const w=1.15+(variant%3)*.15,d=2.04+(variant%2)*.3;
    solid(box(g,variant%3===0?p.terra:p.stone,0,.16,0,w,.24,d),'decorated grave stone');
    box(g,p.cream,0,.29,0,w+.1,.065,d+.1);
    box(g,variant%2?p.terra:p.wall,0,.33,0,w-.17,.025,d-.16);
    const headZ=-d*.5+.12;
    if(variant%4===0){
      solid(box(g,p.cream,0,.98,headZ,.16,1.35,.17),'grave memorial cross');
      solid(box(g,p.cream,0,1.28,headZ,.81,.15,.17),'grave memorial cross arm');
      for(let i=0;i<5;i++)blossom(g,0,.6+i*.2,headZ+.11,.095);
    }else if(variant%4===1){
      solid(box(g,p.wall,0,.82,headZ,w*.78,.98,.19),'rounded grave marker');
      const cap=mesh(g,roundGeo,p.wall,0,1.26,headZ,w*.39,.31,.095);solid(cap,'rounded grave marker crown');
      box(g,p.cream,0,.83,headZ+.11,w*.61,.65,.025);
    }else if(variant%4===2){
      solid(box(g,p.terra,0,.84,headZ,w*.83,1,.24),'tiled grave marker');
      for(const xx of [-w*.29,w*.29])for(let yy=.49;yy<1.2;yy+=.2)box(g,p.paperTeal,xx,yy,headZ+.13,.14,.14,.025);
      box(g,p.cream,0,.86,headZ+.14,w*.42,.71,.025);
    }else{
      solid(box(g,p.stone,0,.65,headZ,w*.82,.62,.24),'low grave marker');
      box(g,p.cream,0,.96,headZ,w*.94,.08,.31);
    }
    // Traditional golden marigold petal cross laid across the center of each grave bed.
    for(let i=0;i<6;i++)blossom(g,0,.36,-d*.15+i*d*.08,.075,p.orange);
    for(let i=-2;i<=2;i++)if(i!==0)blossom(g,i*.13,.36,d*.02,.075,p.yellow);
    for(const xx of [-w*.44,w*.44])for(let i=0;i<8;i++)blossom(g,xx,.37,-d*.43+i*d*.12,.11);
    flowers(g,0,.38,d*.42,w*.82);
    portrait(g,0,.65,headZ+.25,variant);
    for(const xx of [-w*.3,w*.3])candle(g,p,xx,.37,d*.28,.2+variant%3*.045);
    // Every grave plants itself: a soft contact shadow on the earth, and the grave bed
    // reads as raked soil rather than a floating slab.
    skin.under(g,0,.014,0,w*1.5,d*1.25,.5);
    if(variant%2===0)for(const xx of [-w*.36,w*.36])candle(g,p,xx,.37,-d*.25,.16);
    cylinder(g,p.terra,w*.29,.47,-d*.15,.12,.23);
    blossom(g,w*.29,.63,-d*.15,.17);
    if(variant%2===0)sugarSkullOrnament(g,-w*.28,.49,headZ+.25,.085);
    if(variant%3===0){cylinder(g,p.terra,0,.43,d*.22,.06,.11);ball(g,p.flame,0,.51,d*.22,.03,.02,.03);}
    if(variant%3===1){
      cylinder(g,p.cream,-w*.2,.39,0,.14,.03);
      mesh(g,roundGeo,p.bread,-w*.2,.46,0,.12,.065,.1);
      box(g,p.icing,-w*.2,.51,0,.14,.024,.025);
    }
    if(variant%3===2){
      cylinder(g,p.teal,-w*.21,.47,.05,.09,.22);
      const handle=mesh(g,ringGeo,p.teal,-w*.1,.48,.05,.075,.075,.075);handle.rotation.y=Math.PI/2;
    }
    // Circular marigold corona wreath propped against every second tomb stone.
    // Caretaker's folding stool and a watering can, as if the plot were being tended.
    if(variant%3===1){
      const stoolX=-w*.62,stoolZ=d*.30;
      for(const [sx,sz] of [[-.14,-.12],[.14,-.12],[-.14,.12],[.14,.12]] as const)cylinder(g,p.woodLight,stoolX+sx,.14,stoolZ+sz,.018,.28);
      box(g,p.wood,stoolX,.29,stoolZ,.36,.045,.30).name='grave tending stool';
      mesh(g,new T.CylinderGeometry(.075,.09,.2,10),p.teal,w*.62,.11,stoolZ,.9,1,.9).name='grave watering can';
      box(g,p.teal,w*.62+.11,.16,stoolZ,.13,.022,.022).name='grave watering can spout';
    }
    if(variant%2===1){
      const wreath=mesh(g,ringGeo,p.orange,w*.34,.72,headZ+.22,.22,.22,.22);
      wreath.rotation.x=.22;
      for(let k=0;k<6;k++){const a=k*Math.PI/3;blossom(g,w*.34+Math.cos(a)*.21,.72+Math.sin(a)*.21,headZ+.25,.058,k%2?p.pink:p.yellow);}
    }
  }
  const graveSites=[
    [47.7,-31.5],[52.05,-31.5],[56.5,-31.5],[61.25,-31.5],
    [47.6,-26.7],[51.9,-26.7],[56.5,-26.7],[61.3,-26.7],
    [47.6,-16.6],[50.4,-16.6],[58.8,-16.4],[62.4,-16.6],
    [47.6,-7.6],[51.5,-7.6],[62.5,-11.7],
    [47.6,-12.1],[60.9,-9.85],
  ];
  graveSites.forEach(([x,z],i)=>grave(x,z,i));

  yield;
  // Tour stop 22 frames the seance apron with the camera at z = -28.6 looking north to
  // the stone at z = -31.5. A detached block of the artisan quarter stands in that line of
  // sight - 55% of the frame, 29 m away - which is what made the view read as a wall of
  // boxes. The town group is only moved and hidden here, never rebuilt.

  // Tomb 4 (variant 3 at [61.25, -31.5]) is the room's shrine: a paved forecourt, a
  // marble headstone with cut lettering, stepped side altars with niches, a cempasúchil
  // arch and a canopy of papel picado - plus a keeper who tends it, because the view is
  // otherwise a room of furniture and graves and no living person.
  const tomb4SideAltars=new T.Group();tomb4SideAltars.name='Tomb 4 side altars';cemetery.add(tomb4SideAltars);
  {
    const SX=61.25;
    // Paved forecourt laid in front of the stone, with a contact shadow at the edge.
    box(tomb4SideAltars,skin.paving,SX,-.03,-30.9,4.9,.05,3.4).name='tomb 4 forecourt paving';
    for(const [x,z,w,d] of [[SX,-29.25,5.0,.22],[59.2,-30.9,.22,3.5],[63.3,-30.9,.22,3.5]] as const){
      box(tomb4SideAltars,skin.limestonePale,x,.005,z,w,.06,d).name='tomb 4 paving kerb';
    }
    // Marble headstone and plinth, replacing the bare variant-3 slab.
    box(tomb4SideAltars,skin.marble,SX,.30,-31.05,2.5,.20,1.1).name='tomb 4 plinth';
    box(tomb4SideAltars,skin.marble,SX,.92,-31.22,2.02,1.06,.28).name='tomb 4 marble headstone';
    box(tomb4SideAltars,skin.marblePale,SX,1.47,-31.19,2.14,.14,.34).name='tomb 4 headstone cap';
    // Cut lettering panel and a gold-framed memorial portrait.
    box(tomb4SideAltars,p.cream,SX,1.02,-31.07,1.62,.62,.03).name='tomb 4 inscription panel';
    portrait(tomb4SideAltars,SX,1.06,-31.04,3);
    // Marigold crown on the cap and a garland down each side.
    for(let i=0;i<9;i++)blossom(tomb4SideAltars,SX-1.0+i*.25,1.58,-31.12,.10,i%2?p.orange:p.yellow);
    for(const side of [-1,1])for(let i=0;i<5;i++)blossom(tomb4SideAltars,SX+side*1.03,1.3-i*.19,-31.1,.085,i%2?p.pink:p.orange);
    skin.under(tomb4SideAltars,SX,.03,-31.15,2.9,1.6,.6);
    // Tiered side altars: three stepped shelves each, with candle niches and offerings.
    for(const side of [-1,1]){
      const ax=SX+side*1.86,AZ=-31.05;
      for(let step=0;step<3;step++){
        const y=.22+step*.30,wide=.92-step*.16;
        box(tomb4SideAltars,skin.marblePale,ax,y,AZ,wide,.05,.9-step*.1).name='tomb 4 tiered altar shelf';
        solid(box(tomb4SideAltars,skin.limestone,ax,y-.15,AZ,wide*.9,.3,.8-step*.1),'cemetery altar tier').name='tomb 4 altar plinth';
        skin.under(tomb4SideAltars,ax,.03,AZ,.9,.9,.45);
        for(let c=0;c<3;c++)candle(tomb4SideAltars,p,ax+(c-1)*wide*.3,y+.03,AZ+(c%2?-.16:.14),.17+(step%2)*.05);
        blossom(tomb4SideAltars,ax,y+.05,AZ-.15,.075,p.orange);
        // A small tin nicho with a dark back on the top tier.
        if(step===2){
          box(tomb4SideAltars,p.gold,ax,y+.28,AZ-.23,.24,.34,.04).name='tomb 4 tin nicho';
          box(tomb4SideAltars,p.dark,ax,y+.28,AZ-.21,.18,.27,.02).name='tomb 4 nicho recess';
        }
      }
      // Tall sanctuary lamp beside each altar.
      cylinder(tomb4SideAltars,p.iron,ax+side*.62,.28,-29.95,.024,.56);
      cylinder(tomb4SideAltars,p.terra,ax+side*.62,.60,-29.95,.10,.10);
      candle(tomb4SideAltars,p,ax+side*.62,.66,-29.95,.16);
    }
    // Offerings laid between the altars: bread, fruit, salt and a water glass.
    box(tomb4SideAltars,skin.cloth,SX,.055,-30.05,1.35,.02,.62).name='tomb 4 offering cloth';
    for(const [ox,oz,k] of [[-.42,-30.05,0],[0,-30.02,1],[.42,-30.08,2]] as const){
      if(k===0){mesh(tomb4SideAltars,roundGeo,p.bread,SX+ox,.10,oz,.19,.09,.15).name='tomb 4 pan de muerto';}
      else if(k===1){cylinder(tomb4SideAltars,p.terra,SX+ox,.09,oz,.16,.11);for(let f=0;f<4;f++)ball(tomb4SideAltars,p.orange,SX+ox+(f%2-.5)*.14,.18,oz+(f<2?-.08:.08),.055);}
      else {for(let s=0;s<3;s++)ball(tomb4SideAltars,p.white,SX+ox,.10+s*.045,oz,.05,.04,.05);box(tomb4SideAltars,p.cream,SX+ox,.09,oz+.16,.14,.03,.09);}
    }
    for(const cx of [60.72,61.78])candle(tomb4SideAltars,p,cx,.10,-30.32,.18);
    // The cempasúchil arch over the headstone, with its canopy of cut paper above.
    arch(tomb4SideAltars,p,SX,0,-32.35,2.45,2.85);
    for(let i=0;i<13;i++){const a=i*Math.PI/12;blossom(tomb4SideAltars,SX+Math.cos(a)*1.22,2.3+Math.sin(a)*.72,-32.2,.10,i%2?p.orange:p.pink);}
    line(tomb4SideAltars,p.iron,[vec(SX-1.7,2.95,-30.2),vec(SX,3.25,-30.2),vec(SX+1.7,2.95,-30.2)],.012);
    for(let i=0;i<7;i++){
      const t=(i+.5)/7,x=SX-1.5+t*3.0,y=3.25-Math.sin(t*Math.PI)*.26;
      const flagTint=i%2?p.paperTeal:p.pink;
      box(tomb4SideAltars,flagTint,x,y-.17,-30.2,.34,.34,.012).name='tomb 4 canopy paper';
    }
    // Two benches for the family who keep the grave, and a stone flower urn.
    bench(tomb4SideAltars,SX-1.5,-29.55,0,1.5);
    skin.under(tomb4SideAltars,SX-1.5,.03,-29.55,1.8,.8,.5);
    cylinder(tomb4SideAltars,p.terra,SX+1.62,.24,-29.6,.26,.48).name='tomb 4 stone urn';
    for(let f=0;f<11;f++){const a=f*2.3,r=Math.sqrt(f/11)*.30;blossom(tomb4SideAltars,SX+1.62+Math.cos(a)*r,.52+(1-r)*.16,-29.6+Math.sin(a)*r,.10,f%3?p.orange:p.pink);}
    skin.under(tomb4SideAltars,SX+1.62,.03,-29.6,.8,.8,.45);
  }

  yield;
  // Living keepers: the cemetery is visited, not just furnished. One tends the grave bed
  // at Tomb 4 with a broom and a lantern, one crouches among the middle rows, and two
  // walk the path carrying flowers - the view then has faces, hands and lantern light in
  // it, not only stone.
  const graveKeepers:T.Object3D[]=[];
  const keeper=(x:number,z:number,angle:number,color:T.Material,variant:number,pose:'tend'|'crouch'|'walk')=>{
    const actor=resident(color,variant);
    actor.group.position.set(x,.06,z);
    actor.group.rotation.y=angle;
    actor.group.name=pose==='crouch'?'Grave tender':'Cemetery caretaker';
    if(pose==='tend'){
      actor.torso.rotation.x=.22;
      actor.arms[0].rotation.x=-.72;actor.arms[1].rotation.x=-.55;
      actor.elbows[0].rotation.x=-.42;actor.elbows[1].rotation.x=-.7;
      // Long-handled besom held across the body.
      cylinder(actor.torso,p.woodLight,.18,.86,.12,.016,1.35);
      for(let i=0;i<7;i++)box(actor.torso,p.bread,.18+.06,1.46-i*.02,.12,.1,.012,.03);
    }else if(pose==='crouch'){
      actor.group.position.y=-.30;
      actor.legs.forEach(leg=>leg.rotation.x=-.9);actor.knees.forEach(knee=>knee.rotation.x=1.7);
      actor.torso.rotation.x=.34;
      actor.arms[0].rotation.x=-.95;actor.arms[1].rotation.x=-.85;
      actor.elbows[0].rotation.x=-.5;actor.elbows[1].rotation.x=-.6;
    }else{
      actor.arms[0].rotation.x=-.35;actor.elbows[0].rotation.x=-.55;
      actor.arms[1].rotation.x=-.3;actor.elbows[1].rotation.x=-.45;
      // An armful of cempasúchil.
      for(let i=0;i<8;i++)blossom(actor.torso,-.22+(i%3)*.05,1.05+Math.floor(i/3)*.07,.16,.075,i%2?p.orange:p.yellow);
    }
    candle(actor.torso,p,pose==='crouch'?.2:-.26,pose==='crouch'?1.05:.95,pose==='crouch'?.18:.2,.2);
    skin.under(actor.group,0,-.05,0,.8,.8,.55);
    dynamic.add(actor.group);
    graveKeepers.push(actor.group);
    return actor;
  };
  keeper(63.55,-32.15,-2.35,p.ochre,31,'tend');
  keeper(53.15,-27.85,.7,p.teal,32,'crouch');
  keeper(48.85,-17.55,Math.PI*.72,p.rose,33,'walk');
  keeper(59.75,-13.35,-.35,p.rose,34,'walk');
  // A broom and a watering can left at the side of the Tomb 4 forecourt.
  {
    const g=new T.Group();g.position.set(60.0,0,-29.35);g.rotation.y=.4;cemetery.add(g);
    cylinder(g,p.woodLight,0,.68,0,.018,1.36);cylinder(g,p.iron,0,.07,0,.11,.16);
    for(let i=0;i<9;i++)box(g,p.bread,(i%3-.5)*.03,.03,(Math.floor(i/3)-.5)*.03,.012,.12,.012);
    skin.under(g,0,.02,0,.4,.4,.4);
  }

  // Freshly buried earthen mound ("Tumba de tierra") & floral wreath burial vigil at [50.2, 0, -12.35].
  const burialVigil=new T.Group();burialVigil.position.set(50.2,0,-12.35);burialVigil.name='Fresh earthen burial mound and vigil';cemetery.add(burialVigil);
  solid(box(burialVigil,p.woodLight,0,.09,0,1.45,.12,2.25),'burial grave timber surround');
  for(let m=0;m<5;m++)mesh(burialVigil,roundGeo,p.wood,0,.18+m*.015,(m-2)*.36,.52-m*.03,.18,.44);
  // Marigold petal cross pressed into the fresh earth.
  for(let i=-4;i<=4;i++)blossom(burialVigil,0,.35,i*.18,.078,p.orange);
  for(let i=-2;i<=2;i++)if(i!==0)blossom(burialVigil,i*.16,.35,-.18,.075,p.yellow);
  // Fresh wooden grave cross with silk ribbon and marigold crown.
  solid(box(burialVigil,p.wood,0,.78,-1.04,.14,1.34,.10),'burial wooden cross');
  solid(box(burialVigil,p.wood,0,1.08,-1.04,.74,.12,.10),'burial wooden cross arm');
  mesh(burialVigil,ringGeo,p.orange,0,1.08,-.98,.18,.18,.18);
  box(burialVigil,p.purple,0,.96,-.98,.15,.44,.025);
  // Floral coronas on wooden tripod easels beside the burial.
  for(const [cx,cz,rot] of [[-.82,-.78,.28],[.82,-.78,-.28]] as const){
    const easel=new T.Group();easel.position.set(cx,0,cz);easel.rotation.y=rot;burialVigil.add(easel);
    for(const lx of [-.20,.20])line(easel,p.woodLight,[vec(lx,0,.14),vec(0,1.18,-.08)],.028);
    line(easel,p.woodLight,[vec(0,0,-.22),vec(0,1.18,-.08)],.028);
    mesh(easel,ringGeo,p.green,0,.84,.08,.28,.28,.28);
    for(let k=0;k<8;k++){const a=k*Math.PI/4;blossom(easel,Math.cos(a)*.27,.84+Math.sin(a)*.27,.11,.065,k%2?p.orange:p.rose);}
  }
  // Woven petate vigil mat, veladora candles, and smoking copal censer.
  box(burialVigil,p.bread,0,.07,1.56,1.55,.024,.98);
  for(const cx of [-.55,0,.55])candle(burialVigil,p,cx,.10,1.02,.18);
  cylinder(burialVigil,p.terra,-.44,.19,1.22,.075,.14);ball(burialVigil,p.flame,-.44,.28,1.22,.035,.025,.035);
  // Leaning grave-digger spade and earth bucket neatly beside the head of the mound.
  const spade=new T.Group();spade.position.set(-.78,.08,.35);spade.rotation.set(-.28,0,-.22);burialVigil.add(spade);
  cylinder(spade,p.woodLight,0,.62,0,.022,1.12);box(spade,p.iron,0,.08,0,.18,.22,.025);box(spade,p.woodLight,0,1.18,0,.13,.04,.04);

  yield;
  // Historic perimeter stone family vaults & candle niches along the north cemetery wall.
  for(const vx of [48.6,59.4]){
    const vault=new T.Group();vault.position.set(vx,0,-34.15);cemetery.add(vault);vault.name='Perimeter family stone vault';
    solid(box(vault,p.wall,0,.95,0,2.7,1.9,1.1),'cemetery family vault');
    box(vault,p.cream,0,1.96,0,2.85,.18,1.24);
    box(vault,p.terra,0,2.24,0,2.15,.36,.95);
    box(vault,p.cream,0,2.62,0,.18,.44,.16);box(vault,p.cream,0,2.72,0,.44,.14,.16);
    for(const nx of [-.72,0,.72]){
      box(vault,p.dark,nx,1.05,.56,.52,.82,.04);
      box(vault,p.gold,nx,1.48,.58,.46,.04,.04);
      candle(vault,p,nx,.58,.66,.15);
    }
    flowers(vault,0,.12,.68,2.1);
  }
  // Three rich outdoor altars and a marigold carpet facing down the central corridor.
  cemeteryAltar(54,-33.2,2.4,0,true,false,true);
  for(let i=0;i<7;i++)blossom(cemetery,54+(i%2-.5)*.22,.09,-32.4+i*.25,.12,i%2?p.orange:p.yellow);
  cemeteryAltar(49.4,-23.8,1.85,0,false,false);
  cemeteryAltar(55.7,-23.85,1.9,0,false,true);

  // Plaza showpiece: thousands of individually placed, static petals form a broad
  // marigold approach to the central altar. Three batched meshes keep it inexpensive.
  const petalGeometry=new T.SphereGeometry(1,5,3);
  const petalMats=[p.orange,p.yellow,p.pink].map(material=>new T.MeshStandardMaterial({color:material.color,roughness:.9}));
  const petalBatches=petalMats.map((material,index)=>{
    const batch=new T.InstancedMesh(petalGeometry,material,1200);batch.name=`Ofrenda plaza instanced marigold petals ${index+1}`;batch.count=0;cemetery.add(batch);return batch;
  });
  const dummy=new T.Object3D();
  for(let i=0;i<3600;i++){
    // Deterministic low-discrepancy scatter, bounded to the open approach in front of the altar.
    const u=((i*0.61803398875)%1),v=((i*0.75487766625)%1);
    const x=51.35+u*5.3,z=-30.7+v*5.7;
    const batch=petalBatches[i%3],index=batch.count++;
    dummy.position.set(x,.105+(i%4)*.002,z);dummy.rotation.set(0,(i*2.399963)%Math.PI,((i%5)-2)*.08);
    const s=.035+(i%7)*.004;dummy.scale.set(s*1.65,s*.34,s*.72);dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);
  }
  for(const batch of petalBatches){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();}

  // Candle-sea rows use shared geometry/material and stay on the outer edges of the plaza.
  const candleGeo=new T.CylinderGeometry(.075,.09,.32,6),candleMat=new T.MeshStandardMaterial({color:p.cream.color,roughness:.8});
  const candleRows=new T.InstancedMesh(candleGeo,candleMat,112);candleRows.name='Ofrenda plaza static candle sea';cemetery.add(candleRows);
  for(let i=0;i<112;i++){
    const side=i%2?1:-1,row=Math.floor(i/2),z=-30.2+(row%14)*.43,x=54+side*(3.15+Math.floor(row/14)*.3);
    dummy.position.set(x,.23,z);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();candleRows.setMatrixAt(i,dummy.matrix);
  }
  candleRows.instanceMatrix.needsUpdate=true;candleRows.computeBoundingSphere();

  // A dense sugar-skull tableau crowns the central altar; each ivory face is an
  // instanced generic calavera form, never a portrait or a named likeness.
  const sugarGeo=new T.SphereGeometry(1,8,6),sugarMat=new T.MeshStandardMaterial({color:p.cream.color,roughness:.72});
  const sugarWall=new T.InstancedMesh(sugarGeo,sugarMat,48);sugarWall.name='Ofrenda plaza generic sugar skull wall';cemetery.add(sugarWall);
  for(let i=0;i<48;i++){
    const col=i%12,row=Math.floor(i/12);dummy.position.set(51.55+col*.445,1.05+row*.36,-32.62);
    dummy.rotation.set(0,(col%2)*.06,0);dummy.scale.set(.15,.13,.075);dummy.updateMatrix();sugarWall.setMatrixAt(i,dummy.matrix);
  }
  sugarWall.instanceMatrix.needsUpdate=true;sugarWall.computeBoundingSphere();
  // Papel picado canopy ribbons echo the cemetery palette over the plaza approach.
  const canopyGeo=new T.PlaneGeometry(.42,.58),canopyMats=[p.purple,p.orange,p.pink,p.paperTeal].map(m=>new T.MeshStandardMaterial({color:m.color,side:T.DoubleSide,roughness:.88}));
  for(let row=0;row<3;row++){
    const canopy=new T.InstancedMesh(canopyGeo,canopyMats[row],22);canopy.name=`Ofrenda plaza papel picado canopy ${row+1}`;cemetery.add(canopy);
    for(let i=0;i<22;i++){
      const t=i/21;dummy.position.set(48.2+t*11.6,5.3-Math.sin(t*Math.PI)*.45,-29.8+row*2.15);
      dummy.rotation.set(0,Math.PI/2,0);dummy.scale.setScalar(1);dummy.updateMatrix();canopy.setMatrixAt(i,dummy.matrix);
    }
    canopy.instanceMatrix.needsUpdate=true;canopy.computeBoundingSphere();
  }

  yield;
  // Overhead cemetery papel picado and warm lanterns along the main promenade (keeping x=55 sky clear for lettering).
  const cemAlpha=paperTexture(),cemPaper=[p.orange,p.pink,p.paperTeal,p.purple];
  const cemPaperMats=cemPaper.map(m=>new T.MeshStandardMaterial({color:m.color,alphaMap:cemAlpha,alphaTest:.5,side:T.DoubleSide,roughness:.85}));
  for(const [sx,h] of [[46.8,4.35],[50.8,4.55],[58.6,4.55]]){
    line(cemetery,p.iron,[vec(sx,h,-24.6),vec(sx,h-.55,-21),vec(sx,h,-17.4)],.013);
    for(let i=0;i<9;i++){
      const t=(i+.5)/9,zz=-24.6+t*7.2,yy=h-Math.sin(t*Math.PI)*.55;
      if(i%3===1)lantern(cemetery,sx,yy-.22,zz,.14);
      else{
        const f=mesh(cemetery,pathGeo,cemPaperMats[(i+Math.round(sx))%4],sx,yy-.31,zz,.44,.56,1);
        f.rotation.y=Math.PI/2;f.castShadow=false;
      }
    }
  }
  tree(cemetery,46.2,-33.15,6.5,2.3,0);tree(cemetery,64.75,-33.3,6.8,2.2,1);
  tree(cemetery,64.2,-25.4,6.5,2.15,2);tree(cemetery,46.3,-5.2,6.4,2.15,3);
  tree(cemetery,64,-4.9,7.6,2.5,4);
  bench(cemetery,46.6,-24.2,Math.PI/2,1.8);
  bench(cemetery,58.9,-26.7,0,2.1);
  bench(cemetery,49.1,-5.15,Math.PI,2.2);
  // Wall-mounted cemetery lanterns at intervals along the boundary wall for all-night vigils
  for(const [x,z] of [[45.2,-22],[45.2,-14],[52.5,-23.5],[52.5,-16],[60.5,-22.8],[60.5,-17]]){
    lantern(cemetery,x,2.2,z+0.28,.15);
  }
  // Ground lanterns flanking each cemetery altar
  for(const [ax,az] of [[49.4,-23.8],[55.7,-23.85]]){
    lantern(cemetery,ax-1.1,1.2,az,.13);
    lantern(cemetery,ax+1.1,1.2,az,.13);
  }
  for(const [x,z] of [[45.6,-18],[45.6,-24.1],[52.1,-24.1],[61.4,-23.1],[61.4,-18.9],[57.3,-9.1],[62.7,-8.8]])pot(cemetery,x,z,.26);

  yield;
  // Enterable Guitarist's Mausoleum ("Panteón del Cantor"), Coco-inspired grave home at x=62.4..68.9, z=-23.8..-18.2.
  const mausoleum=new T.Group();mausoleum.position.set(62.4,0,-21);cemetery.add(mausoleum);mausoleum.name='Enterable Guitarist Mausoleum';
  // Flush marble/limestone floor joining seamlessly at x=62.4 with a dark cross inlay and marigold petal runner.
  box(mausoleum,p.wall,3.25,.028,0,6.5,.08,5.6);
  box(mausoleum,p.cream,3.25,.075,0,6.2,.014,4.9);
  box(mausoleum,p.dark,3.25,.085,0,4.8,.006,.68);
  for(let i=0;i<11;i++)blossom(mausoleum,.3+i*.32,.085,(i%2-.5)*.22,.09,i%3?p.orange:p.yellow);
  // North, south and east walls, pierced by stained-glass lancet windows.
  const glassColors=['#ffb648','#38b2ac','#e0538b','#5c6bc0'].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.55,roughness:.35}));
  for(const side of [-1,1]){
    solid(box(mausoleum,p.cream,3.25,2.3,side*2.72,6.5,4.6,.28),'mausoleum side wall');
    box(mausoleum,p.terra,3.25,.42,side*2.72,6.56,.84,.34);
    box(mausoleum,p.wall,3.25,4.65,side*2.72,6.7,.22,.42);
    for(const lx of [1.65,4.65]){
      box(mausoleum,p.wall,lx,2.45,side*2.72,.18,2.3,.36);
      for(let r=0;r<4;r++)for(let c=0;c<2;c++)box(mausoleum,glassColors[(r+c)%4],lx-.22+c*.44,1.75+r*.42,side*2.55,.36,.36,.04);
      box(mausoleum,p.iron,lx,2.40,side*2.55,.04,1.9,.05);
    }
    candle(mausoleum,p,3.15,1.65,side*2.45,.26);
  }
  solid(box(mausoleum,p.cream,6.45,2.3,0,.28,4.6,5.68),'mausoleum east rear wall');
  box(mausoleum,p.terra,6.45,.42,0,.34,.84,5.74);
  for(let r=0;r<4;r++)for(let c=0;c<3;c++)box(mausoleum,glassColors[(r+c*2)%4],6.26,2.85+r*.32,(c-1)*.42,.04,.28,.36);
  // Open west entrance piers framing a clear 2.6m arched sanctuary portal.
  for(const side of [-1,1]){
    solid(box(mausoleum,p.cream,0,2.3,side*2.05,.32,4.6,1.5),'mausoleum entrance pier');
    box(mausoleum,p.terra,0,.42,side*2.05,.38,.84,1.54);
    cylinder(mausoleum,p.wall,-.24,2.05,side*1.32,.17,4.1);
    box(mausoleum,p.cream,-.24,4.18,side*1.32,.46,.22,.46);
    lantern(mausoleum,-.32,2.85,side*1.75,.21);
    // Open iron gates folded neatly flat against the outside piers, leaving the archway unobstructed.
    box(mausoleum,p.iron,-.25,1.22,side*2.02,.05,2.1,1.1);
    box(mausoleum,p.gold,-.28,1.22,side*2.02,.018,.045,.96);
  }
  box(mausoleum,p.cream,0,4.05,0,.38,1.15,2.82);
  arch(mausoleum,p,-.14,0,0,2.7,3.45,Math.PI/2);
  // Triangular classical stone pediment with golden guitar relief medallion above the portal.
  for(let step=0;step<4;step++)box(mausoleum,p.wall,0,4.74+step*.22,0,.46,.24,5.7-step*1.15);
  box(mausoleum,p.gold,-.26,4.86,0,.04,.66,.66);
  acousticGuitar(mausoleum,-.31,4.46,0,true,.44).rotation.y=-Math.PI/2;
  sign(mausoleum,'Panteón del Cantor\nThe Guitarist’s Tomb',-.23,3.90,0,2.35,.44,-Math.PI/2);
  // Vaulted ceiling, ribbed beams and octagonal cupola dome crowned by a golden spire.
  box(mausoleum,p.wall,3.25,4.62,0,6.6,.24,5.8);
  for(const lx of [1.2,3.25,5.3])box(mausoleum,p.wood,lx,4.42,0,.2,2.2,5.35).scale.set(1,.14,1);
  cylinder(mausoleum,p.cream,3.25,5.08,0,1.65,.78);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    box(mausoleum,p.flame,3.25+Math.cos(a)*1.62,5.08,Math.sin(a)*1.62,.16,.42,.28);
    box(mausoleum,p.wall,3.25+Math.cos(a+.39)*1.66,5.08,Math.sin(a+.39)*1.66,.16,.78,.16);
  }
  mesh(mausoleum,roundGeo,p.terra,3.25,5.55,0,1.68,.95,1.68);
  cylinder(mausoleum,p.gold,3.25,6.65,0,.07,.75);
  box(mausoleum,p.gold,3.25,6.88,0,.06,.06,.45);
  // Hanging wrought-iron chandelier glowing above the tomb.
  cylinder(mausoleum,p.iron,3.4,4.02,0,.028,1.0);
  mesh(mausoleum,ringGeo,p.gold,3.4,3.52,0,.62,.62,.62).rotation.x=Math.PI/2;
  for(let i=0;i<6;i++){const a=i*Math.PI/3;candle(mausoleum,p,3.4+Math.cos(a)*.62,3.52,Math.sin(a)*.62,.17);}
  // Interior festive papel picado banners high overhead.
  for(const lx of [1.8,4.7]){
    line(mausoleum,p.iron,[vec(lx,4.15,-2.45),vec(lx,3.88,0),vec(lx,4.15,2.45)],.01);
    for(let i=0;i<6;i++){
      const t=(i+.5)/6,zz=-2.2+t*4.4,yy=4.15-Math.sin(t*Math.PI)*.27;
      const banner=mesh(mausoleum,pathGeo,cemPaperMats[i%4],lx,yy-.22,zz,.34,.42,1);banner.rotation.y=Math.PI/2;banner.castShadow=false;
    }
  }
  // THE TOMB / COFFIN BIER (centerpiece at local x=4.1, z=0 -> world x=66.5, z=-21).
  const tomb=new T.Group();tomb.position.set(4.1,0,0);mausoleum.add(tomb);tomb.name='The guitarist tomb and coffin';
  solid(box(tomb,p.wall,0,.32,0,1.65,.54,.96),'guitarist sarcophagus bier');
  box(tomb,p.terra,0,.61,0,1.52,.07,.84);
  // Sculpted wooden and gold-trimmed coffin resting atop the stone bier.
  solid(box(tomb,p.wood,0,.82,0,1.44,.36,.72),'guitarist wooden coffin');
  box(tomb,p.woodLight,0,1.04,0,1.32,.11,.60);
  box(tomb,p.gold,0,1.11,0,.86,.032,.14);
  box(tomb,p.gold,-.22,1.11,0,.14,.032,.44);
  for(const sz of [-.38,.38])for(const sx of [-.45,0,.45])box(tomb,p.gold,sx,.82,sz,.16,.045,.04);
  for(let i=0;i<9;i++){
    const t=i/8;
    blossom(tomb,-.64+t*1.28,.66,-.44,.085);blossom(tomb,-.64+t*1.28,.66,.44,.085);
  }
  for(const sx of [-.95,.95])for(const sz of [-.68,.68]){
    cylinder(tomb,p.iron,sx,.52,sz,.04,1.0);cylinder(tomb,p.gold,sx,1.04,sz,.12,.04);candle(tomb,p,sx,1.06,sz,.28);
  }
  // Reverently mounted Coco-inspired ivory-and-gold skull acoustic guitar leaning against the head of the coffin.
  const heroGuitar=acousticGuitar(tomb,-.22,1.08,0,true,.92);
  heroGuitar.rotation.set(0,-Math.PI/2,-.34);
  // Towering 3-tier sanctuary ofrenda behind the tomb (local x=5.75 -> world x=68.15).
  const tombAltar=new T.Group();tombAltar.position.set(5.75,0,0);tombAltar.rotation.y=-Math.PI/2;mausoleum.add(tombAltar);
  for(let tier=0;tier<3;tier++){
    const tw=3.2-tier*.45,ty=.28+tier*.44,tz=-.15+tier*.12;
    solid(box(tombAltar,p.wood,0,ty,tz,tw,.50,.66),'mausoleum altar tier');
    box(tombAltar,p.cloth,0,ty+.26,tz,tw+.06,.035,.72);
    box(tombAltar,p.gold,0,ty+.05,tz+.36,tw+.04,.045,.02);
    for(let i=0;i<Math.floor(tw/.24);i++)blossom(tombAltar,-tw/2+.14+i*.24,ty+.28,tz+.32,.09);
  }
  portrait(tombAltar,0,1.98,-.08,0);
  // Golden-embroidered charro sombrero resting proudly beside the guitarist's portrait.
  cylinder(tombAltar,p.dark,.78,1.55,-.04,.30,.035);cylinder(tombAltar,p.gold,.78,1.56,-.04,.305,.014);
  cylinder(tombAltar,p.dark,.78,1.65,-.04,.13,.16);cylinder(tombAltar,p.gold,.78,1.61,-.04,.135,.035);
  for(let i=0;i<10;i++)candle(tombAltar,p,-1.3+i*.28,.55+(i%2)*.44,.16-(i%2)*.14,.22+(i%3)*.06);
  sugarSkullOrnament(tombAltar,-.72,1.44,-.02,.13);sugarSkullOrnament(tombAltar,.45,1.44,-.02,.12);
  cylinder(tombAltar,p.cream,-.42,.99,.18,.15,.03);mesh(tombAltar,roundGeo,p.bread,-.42,1.06,.18,.13,.065,.11);
  cylinder(tombAltar,p.water,.45,1.07,.16,.06,.20);
  // Side sanctuary flower urns & wall candles along the inner mausoleum corners (keeping aisles clear).
  for(const sz of [-2.12,2.12]){
    pot(mausoleum,5.88,sz,.22,.06);
    box(mausoleum,p.wood,3.8,1.25,sz*1.12,.9,.08,.28);
    candle(mausoleum,p,3.55,1.32,sz*1.12,.18);candle(mausoleum,p,4.05,1.32,sz*1.12,.21);
  }

  // A worn timber reclinatorio in front of the mourner, and a basket of marigolds beside it.
  const tombKneeler=new T.Group();tombKneeler.name='Timber reclinatorio inside the tomb';
  tombKneeler.position.set(66.72,0,-22.55);mausoleum.add(tombKneeler);
  box(tombKneeler,p.wood,0,.22,0,.34,.1,1.06);
  box(tombKneeler,p.cloth,0,.30,0,.30,.07,1.02);
  for(const zz of [-.42,.42]){box(tombKneeler,p.wood,-.1,.11,zz,.06,.22,.08);box(tombKneeler,p.wood,.1,.11,zz,.06,.22,.08);}
  const tombBasket=new T.Group();tombBasket.name='Marigold offering basket beside the coffin';
  tombBasket.position.set(66.35,0,-22.05);mausoleum.add(tombBasket);
  cylinder(tombBasket,p.woodLight,0,.17,0,.21,.34);
  for(let i=0;i<9;i++)blossom(tombBasket,(i%3-1)*.11,.35,(Math.floor(i/3)-1)*.11,.085,i%2?p.orange:p.yellow);
  // Coco-inspired vibrant Alebrije spirit guardian perched above the mausoleum entrance arch.
  const alebrije=new T.Group();alebrije.position.set(62.25,5.50,-21);alebrije.rotation.y=-Math.PI/2;dynamic.add(alebrije);
  alebrije.name='Alebrije spirit guardian';
  mesh(alebrije,roundGeo,p.paperTeal,0,.18,0,.18,.16,.34);
  mesh(alebrije,roundGeo,p.pink,0,.38,.28,.13,.13,.16);
  for(const side of [-1,1]){
    mesh(alebrije,roundGeo,p.gold,side*.08,.53,.23,.035,.15,.035);
    mesh(alebrije,roundGeo,p.flame,side*.08,.41,.41,.025,.025,.025);
  }
  const alebrijeTail=line(alebrije,p.purple,[vec(0,.16,-.32),vec(.16,.34,-.56),vec(-.05,.52,-.72)],.042);alebrijeTail.castShadow=false;
  const alebrijeWings:T.Group[]=[];
  for(const side of [-1,1]){
    const wing=new T.Group();wing.position.set(side*.14,.26,.04);alebrije.add(wing);
    const blade=box(wing,side<0?p.orange:p.pink,side*.36,.12,-.04,.64,.035,.32);blade.rotation.z=side*.32;
    const tip=box(wing,p.yellow,side*.64,.22,-.08,.26,.03,.24);tip.rotation.z=side*.45;
    wing.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    alebrijeWings.push(wing);
  }

  yield;
  // Friendly Xoloitzcuintli companion resting alertly beside the cemetery gate (inspired by Dante).
  const xolo=new T.Group();xolo.position.set(45.3,.06,-19.2);xolo.rotation.y=-2.2;dynamic.add(xolo);xolo.name='Xoloitzcuintli cemetery companion';
  mesh(xolo,roundGeo,p.dark,0,.38,0,.14,.14,.30);
  mesh(xolo,roundGeo,p.dark,0,.55,.22,.09,.15,.10);
  mesh(xolo,roundGeo,p.dark,0,.69,.32,.11,.10,.16);
  mesh(xolo,roundGeo,p.orange,0,.52,.22,.11,.05,.12);
  for(const side of [-1,1]){
    const ear=box(xolo,p.dark,side*.075,.81,.27,.035,.16,.075);ear.rotation.z=-side*.24;ear.rotation.x=.15;
    mesh(xolo,roundGeo,p.gold,side*.045,.72,.40,.016,.018,.014);
    cylinder(xolo,p.dark,side*.07,.20,.19,.035,.36);cylinder(xolo,p.dark,side*.07,.20,-.19,.038,.36);
  }
  const xoloTail=new T.Group();xoloTail.position.set(0,.42,-.26);xolo.add(xoloTail);
  box(xoloTail,p.dark,0,.14,-.10,.032,.26,.032).rotation.x=-.65;
  xolo.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});

  // The open memorial pavilion is a place to sit together, with no closed facade.
  const pavilion=new T.Group();pavilion.position.set(60.5,0,-6.2);cemetery.add(pavilion);pavilion.name='Open family memorial pavilion';
  box(pavilion,p.cream,0,.065,0,5.2,.08,4.4);
  for(const xx of [-2.25,2.25])for(const zz of [-1.8,1.8]){
    solid(box(pavilion,p.terra,xx,1.56,zz,.18,3,.18),'memorial pavilion column');
    box(pavilion,p.cream,xx,.23,zz,.34,.32,.34);box(pavilion,p.cream,xx,3.05,zz,.36,.22,.36);
  }
  for(const zz of [-1.8,1.8])box(pavilion,p.wood,0,3.12,zz,4.8,.2,.19);
  for(const xx of [-2.25,2.25])box(pavilion,p.wood,xx,3.12,0,.18,.2,3.8);
  for(const side of [-1,1]){
    const roof=box(pavilion,p.terra,side*1.22,3.65,0,2.65,.13,4.7);roof.rotation.z=side*-.37;
    for(let i=0;i<13;i++){
      const tile=box(pavilion,i%3?p.terra:p.ochre,side*1.22,3.73,-2.2+i*.36,2.66,.06,.045);tile.rotation.z=side*-.37;
    }
  }
  cylinder(pavilion,p.gold,0,4.2,0,.13,.32);
  bench(pavilion,0,-1.35,0,2.7);
  const table=solid(box(pavilion,p.wood,1.45,.68,-.7,.9,1.2,.55),'pavilion remembrance table');
  box(pavilion,p.cloth,1.45,1.3,-.7,1,.035,.65);portrait(pavilion,1.45,1.64,-.75,1);
  candle(pavilion,p,1.12,1.32,-.55,.26);pot(pavilion,1.75,-.6,.16,1.32);
  table.name='Fictional family remembrance table';
  lantern(pavilion,0,2.72,0,.25);

  yield;
  // The connected ground-level town now continues beyond the cemetery.
  // Articulated residents use a compact original everyday silhouette, not dancer costumes.
  const skins=[0xb77954,0xd3a079,0x955e45,0xc08b63].map(color=>new T.MeshStandardMaterial({color,roughness:.85}));
  const headGeo=new T.SphereGeometry(1,10,8),limbGeo=new T.CylinderGeometry(1,1,1,7);
  type Resident={group:T.Group;torso:T.Group;head:T.Group;arms:T.Group[];elbows:T.Group[];legs:T.Group[];knees:T.Group[]};
  function rigidBatch(group:T.Group) {
    const groups=new Map<T.Material,T.Mesh[]>();
    for(const child of [...group.children])if(child instanceof T.Group)rigidBatch(child);
    for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){
      const list=groups.get(child.material)??[];list.push(child);groups.set(child.material,list);
    }
    for(const [material,list] of groups)if(list.length>1){
      const geos=list.map(m=>{m.updateMatrix();return ensureIndexed(cloneGeometry(m.geometry).applyMatrix4(m.matrix));});
      const combined=mergeGeometries(geos,false);
      if(combined){list.forEach(m=>group.remove(m));group.add(new T.Mesh(combined,material));}
      geos.forEach(geo=>geo.dispose());
    }
  }
  function resident(color:T.Material,variant:number,child=false):Resident {
    // Townspeople share the sculpted anatomy used across both worlds.
    const {group,torso,head,arms,elbows,legs,knees}=createEverydayResident(p,color,variant);
    if(variant%4===0&&!child){
      mesh(head,sombreroGeo,p.woodLight,0,.10,-.01,.92,.9,.92);mesh(head,hatBandGeo,p.terra,0,.10,-.01,.92,.9,.92);
    }
    if(variant%3===1){
      // Work apron with marigold-orange ties.
      box(torso,p.cream,0,1.06,.103,.2,.24,.012);
      for(const side of [-1,1])box(torso,p.orange,side*.07,1.19,.104,.02,.1,.012);
    }
    if(child)group.scale.setScalar(.68+(variant%2)*.04);
    rigidBatch(group);group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
    return {group,torso,head,arms,elbows,legs,knees};
  }
  yield;
  const livingHomes=buildLivingHomes(district,dynamic,p,resident);
  // Detail lane: the family avenue's elevations get their own ornament - balconies above
  // the porch bands, banners beside the doors, window altars with tiny ofrendas on the
  // street-facing windows, printed notices on the blank piers - and the avenue's flower
  // stall trades fruit as well as flowers. One flush for the whole avenue, all static.
  const avenueProps=new InstancedProps(district);
  dressDistrict(avenueProps,'avenue',collectFrontages(district,/family avenue house|street home|family courtyard street wall/i),[
    // Paper and cotton over the avenue's two open crossings, above the porch bands.
    {x:35.5,y:4.10,z:-20.6,ry:0,width:15.0},
    {x:35.5,y:4.00,z:-13.2,ry:0,width:13.5},
  ]);
  // Worn setts across the avenue's paving, in all four variations.
  for(const [x,z,ry,sc,kind] of [[32.4,-12.2,.2,1.15,'fan'],[39.2,-16.4,-.5,1.05,'worn'],[35.6,-24.6,.7,1.1,'river'],
    [30.6,-21.4,.3,1,'fan'],[41.8,-9.6,-.3,1.05,'worn'],[35.2,-6.4,.6,.95,'fan'],
    [28.8,-8.6,.15,1,'border'],[43.4,-22.8,-.2,1,'border'],[37.6,-29.4,.4,1,'river'],[33.0,-31.6,-.6,.95,'worn']] as const)
    placeCobblePatch(avenueProps,{x,y:.062,z,ry,s:sc,kind});
  district.traverse(object=>{
    if(object.name==='Avenue flower stall')avenueProps.addOn(object,GOOD.fruitCrate,{x:0,y:1.24,z:.02,s:1});
  });
  avenueProps.flush();
  yield;
  const storyHosts=buildRemembranceHosts(dynamic,p,resident);
  const clusterData=[
    {name:'Family square residents',center:vec(35,1,-16),radius:25},
    {name:'Avenue neighbors',center:vec(35,1,-27),radius:25},
    {name:'Cemetery families',center:vec(54,1,-25),radius:28},
    {name:'Memorial pavilion family',center:vec(55,1,-8),radius:25},
  ];
  const clusters=clusterData.map(data=>{const group=new T.Group();group.name=data.name;dynamic.add(group);return {...data,group,sphere:new T.Sphere(data.center.clone(),data.radius)};});
  type Pose='idle'|'seated'|'walk'|'play'|'tend'|'kneel';
  const people:{actor:Resident;x:number;z:number;angle:number;pose:Pose;phase:number;cluster:number;walkClock:number;greet:number;headAim:number;attention:ReturnType<typeof createResidentAttention>}[]=[];
  // The vigil kept inside the mausoleum: nobody should stand in an empty tomb. A mourner keeps
  // the south side with hands folded and head bowed, and a mariachi plays at the foot of the
  // coffin. Both stand well beyond the doorway sightline so neither crowds the entrance camera,
  // and both are clear of the bier (x 65.7..67.3) and the sanctuary altar (x=68.15).
  const tombMourner=addPerson(2,67.0,-22.55,.2,p.purple,6);
  tombMourner.group.name='Mourner keeping vigil at the guitarist tomb';
  tombMourner.torso.rotation.x=.16;
  tombMourner.head.rotation.x=.34;
  for(const arm of tombMourner.arms)arm.rotation.x=-.62;
  for(const elbow of tombMourner.elbows)elbow.rotation.x=-1.05;
  const tombMusician=addPerson(2,67.0,-19.45,2.94,p.rose,9);
  tombMusician.group.name='Mariachi playing at the guitarist tomb';
  // His hands are on the neck and the body of the guitar he carries.
  acousticGuitar(tombMusician.torso,-.02,.62,.19,false,.54);
  tombMusician.arms[1].rotation.x=-.5;tombMusician.elbows[1].rotation.x=-.9;
  tombMusician.arms[0].rotation.x=-.34;tombMusician.elbows[0].rotation.x=-.98;
  for(const who of [tombMourner,tombMusician]){who.group.position.y=.075;who.group.traverse((o:T.Object3D)=>{o.userData.cityZone='cemetery';});}
  function addPerson(cluster:number,x:number,z:number,angle:number,color:T.Material,variant:number,pose:Pose='idle',child=false) {
    const actor=resident(color,variant,child);actor.group.position.set(x,.06,z);actor.group.rotation.y=angle;clusters[cluster].group.add(actor.group);
    actor.group.name=child?'Neighborhood child':pose==='seated'?'Seated family member':pose==='kneel'?'Kneeling mourner':'Neighborhood resident';
    if(pose==='seated'){
      actor.group.position.y=-.25;actor.legs.forEach(leg=>leg.rotation.x=-Math.PI*.45);actor.knees.forEach(knee=>knee.rotation.x=Math.PI*.47);
      actor.arms.forEach(arm=>arm.rotation.x=-.4);actor.elbows.forEach(elbow=>elbow.rotation.x=-.8);
    }else if(pose==='kneel'){
      // Shins rest flat across the padded y=0.25m cemetery prayer bench (reclinatorio)
      actor.group.position.y=-.24;actor.legs.forEach(leg=>leg.rotation.x=-.46);actor.knees.forEach(knee=>knee.rotation.x=2.03);
      actor.torso.rotation.x=.14;actor.arms[0].rotation.x=-.68;actor.arms[1].rotation.x=-.68;
      actor.elbows[0].rotation.x=-.92;actor.elbows[1].rotation.x=-.92;
    }else if(pose==='tend'){
      actor.torso.rotation.x=.17;actor.arms[0].rotation.x=-.6;actor.elbows[0].rotation.x=-.5;
    }else if(pose==='play'){
      actor.arms[0].rotation.z=-.45;actor.arms[1].rotation.z=.45;actor.elbows[0].rotation.x=-.6;
    }else{
      actor.arms[0].rotation.x=-.2;actor.elbows[0].rotation.x=-.45;
    }
    people.push({actor,x,z,angle,pose,phase:variant*1.7,cluster,walkClock:0,greet:0,headAim:0,attention:createResidentAttention([x,actor.group.position.y,z],angle,variant)});return actor;
  }
  addPerson(0,34.0,-16.1,1.35,p.pink,1,'play',true);
  addPerson(0,35.4,-18.2,.15,p.paperTeal,2,'play',true);
  addPerson(0,37.3,-16.4,-1.4,p.ochre,3,'play',true);
  addPerson(0,35.7,-14.6,Math.PI,p.blue,4,'play',true);
  addPerson(0,32.65,-12.8,Math.PI/2,p.rose,5,'seated');
  addPerson(0,37.7,-10.3,Math.PI,p.teal,6,'seated');
  addPerson(0,39.78,-12.7,Math.PI/2,p.cream,7,'tend');
  addPerson(1,39.48,-26.1,Math.PI/2,p.terra,8,'tend');
  addPerson(2,46.6,-24.2,Math.PI/2,p.blue,11,'seated');
  addPerson(2,58.7,-26.7,0,p.ochre,12,'seated');
  addPerson(2,50.55,-27.1,1.6,p.rose,13,'tend');
  addPerson(2,49.7,-28.5,.3,p.teal,14);
  addPerson(2,58.3,-25.2,-1.1,p.cream,15);
  addPerson(3,49.1,-5.15,Math.PI,p.rose,16,'seated');
  addPerson(3,60.05,-7.55,0,p.teal,17,'seated');
  addPerson(3,57.9,-7.1,.6,p.ochre,18);
  addPerson(3,58.6,-8.9,-.8,p.pink,19,'idle',true);
  yield;
  // Padded wooden cemetery prayer bench (reclinatorio) supporting the two kneeling mourners cleanly
  const prayerBench=new T.Group();prayerBench.name='Cemetery vigil prayer bench';prayerBench.position.set(50.2,0,-10.52);cemetery.add(prayerBench);
  solid(box(prayerBench,p.wood,0,.15,0,1.72,.08,.44),'cemetery prayer bench platform');
  box(prayerBench,p.rose,0,.22,.02,1.66,.07,.34);
  for(const lx of [-.78,0,.78])box(prayerBench,p.wood,lx,.42,-.20,.08,.82,.08);
  solid(box(prayerBench,p.wood,0,.85,-.22,1.72,.07,.24),'cemetery prayer bench rail');
  addPerson(3,49.75,-10.42,Math.PI,p.blue,21,'kneel');
  addPerson(3,50.65,-10.42,Math.PI,p.rose,22,'kneel');
  const vigilGuitarist=addPerson(3,53.0,-7.6,1.25,p.ochre,20);
  const heldGuitar=acousticGuitar(vigilGuitarist.torso,-.02,.65,.20,false,.56);
  heldGuitar.rotation.z=.82;heldGuitar.rotation.y=.12;
  vigilGuitarist.arms[1].rotation.x=-.48;vigilGuitarist.elbows[1].rotation.x=-.85;
  vigilGuitarist.arms[0].rotation.x=-.35;vigilGuitarist.elbows[0].rotation.x=-.95;

  // Living family mourners honoring the departed around the memorial candle table —
  // arranged with raised veladora candles and warm skyward gazes clearly visible from the Afterworld overlook above.
  const honorSpecs=[
    {x:53.20,z:-4.85,angle:Math.atan2(56-53.20,-5+4.85),color:p.rose,v:23},
    {x:53.35,z:-6.05,angle:Math.atan2(56-53.35,-5+6.05),color:p.teal,v:24},
    {x:58.95,z:-5.05,angle:Math.atan2(56-58.95,-5+5.05),color:p.ochre,v:25},
    {x:58.90,z:-6.30,angle:Math.atan2(56-58.90,-5+6.30),color:p.paperTeal,v:26},
  ];
  const honorMourners=honorSpecs.map((spec,idx)=>{
    const mourner=addPerson(3,spec.x,spec.z,spec.angle,spec.color,spec.v,'idle',false);
    mourner.group.name=`Living memorial mourner ${idx+1}`;
    mourner.arms[1].rotation.x=-.92;mourner.elbows[1].rotation.x=-.68;
    mourner.arms[0].rotation.x=-.48;mourner.elbows[0].rotation.x=-.55;
    candle(mourner.torso,p,-.24,1.22,.34,.22);
    return mourner;
  });

  // Warm ground marigold & veladora halo around (56, -5) plus upward-drifting remembrance embers visible 80m above in the Afterworld.
  const memorialHalo=new T.Group();memorialHalo.position.set(56,.05,-5);cemetery.add(memorialHalo);
  mesh(memorialHalo,new T.RingGeometry(2.05,2.38,32),p.flame,0,.01,0,1,1,1).rotation.x=-Math.PI/2;
  for(let i=0;i<12;i++){
    const a=(i/12)*Math.PI*2;
    candle(memorialHalo,p,Math.cos(a)*2.22,.02,Math.sin(a)*2.22,.16);
  }
  const emberCount=54,emberPos=new Float32Array(emberCount*3),emberSeed=new Float32Array(emberCount);
  for(let i=0;i<emberCount;i++){
    const angle=(i/emberCount)*Math.PI*6.3,rad=.35+(i%7)*.32;
    emberPos[i*3]=56+Math.cos(angle)*rad;
    emberPos[i*3+1]=1.2+(i/emberCount)*13.5;
    emberPos[i*3+2]=-5+Math.sin(angle)*rad;
    emberSeed[i]=i/emberCount;
  }
  const emberGeo=new T.BufferGeometry();
  emberGeo.setAttribute('position',new T.BufferAttribute(emberPos,3));
  const emberPoints=new T.Points(emberGeo,new T.PointsMaterial({map:softDot(),alphaTest:.01,color:'#ffd36e',size:.42,transparent:true,opacity:.82,depthWrite:false}));
  emberPoints.name='Living world remembrance embers';emberPoints.frustumCulled=false;dynamic.add(emberPoints);

  cemetery.traverse(object=>{if(object instanceof T.Mesh)object.userData.cityZone='cemetery';});
  let lastCityTime=0;
  return {resident,colliders:[...livingHomes.colliders,...storyHosts.colliders],personalSpaces:people.map(({actor,x,z},i)=>({minX:x-.38,maxX:x+.38,minZ:z-.38,maxZ:z+.38,minY:actor.group.position.y,maxY:actor.group.position.y+1.8,name:`resident personal space ${i}`})),hostAnchors:storyHosts.anchors,setHostSpeech:storyHosts.setSpeech,
    ofrendaStatus(position:T.Vector3){return communityOfrenda?.status(position)??'away';},
    lightOfrenda(position:T.Vector3){return communityOfrenda?.lightAt(position)??null;},
    update(time:number,motion:boolean,camera:T.Vector3,cull?:{frustum:T.Frustum}) {
    const lookingDownFromAfterworld=camera.y>55;
    for(let idx=0;idx<clusters.length;idx++){
      const c=clusters[idx];
      const maxR=idx===3&&lookingDownFromAfterworld?160:38+c.radius;
      c.group.visible=!cull||(camera.distanceToSquared(c.center)<=maxR*maxR&&cull.frustum.intersectsSphere(c.sphere));
    }
    livingHomes.update(time,motion,camera,cull);
    storyHosts.update(time,motion,camera,cull);
    communityOfrenda?.update(time,motion);
    const dt=Number.isFinite(time)?Math.min(.1,Math.max(0,time-lastCityTime)):0;
    if(Number.isFinite(time))lastCityTime=time;
    if(!motion)return;
    if(courtyardWaterMap&&camera.distanceToSquared(new T.Vector3(34.2,0,-28.5))<70*70){
      courtyardWaterMap.offset.set((time*.035)%1,(time*.018)%1);
      courtyardSteamSprites.forEach((sprite,index)=>{sprite.position.y=sprite.userData.baseY+Math.sin(time*1.25+index)*.035;});
    }
    const wrap=(a:number)=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
    if(lookingDownFromAfterworld||camera.distanceToSquared(clusters[3].center)<72*72){
      for(let i=0;i<emberCount;i++){
        const u=(emberSeed[i]+time*.045)%1,a=i*.47+time*.45,rad=.4+(i%7)*.32+u*.6;
        emberPos[i*3]=56+Math.cos(a)*rad;
        emberPos[i*3+1]=1.2+u*14.0;
        emberPos[i*3+2]=-5+Math.sin(a)*rad;
      }
      (emberGeo.attributes.position as T.BufferAttribute).needsUpdate=true;
      honorMourners.forEach((mourner,idx)=>{
        const sway=Math.sin(time*1.4+idx*1.3);
        mourner.head.rotation.x=lookingDownFromAfterworld?-.38+sway*.06:-.12+sway*.05;
        mourner.arms[1].rotation.x=-.95+sway*.14;
        mourner.elbows[1].rotation.x=-.68+Math.cos(time*1.4+idx)*.1;
      });
    }
    for(const pState of people){
      const {actor,x,z,angle,pose,phase,cluster}=pState;
      if(camera.distanceToSquared(clusters[cluster].center)>72*72)continue;
      const t=time+phase;
      const pos=actor.group.position;
      const dx=camera.x-pos.x,dz=camera.z-pos.z,camDist=Math.hypot(dx,dz);
      const nearVisitor=camDist<4.6&&Math.abs(camera.y-pos.y-1.1)<1.8;
      const attention=pState.attention.update(dt,camera);pState.greet=attention.wave;
      const camYaw=Math.atan2(dx,dz);
      const relHead=T.MathUtils.clamp(wrap(camYaw-actor.group.rotation.y),-.72,.72);
      const baseHead=Math.sin(t*.75)*.20;
      pState.headAim+=(attention.headYaw-pState.headAim)*Math.min(1,dt*6+0.12);
      actor.head.rotation.y=pState.headAim;
      actor.head.rotation.x=pose==='kneel'?T.MathUtils.lerp(.16+Math.sin(t*.6)*.04,-.08,pState.greet):Math.sin(t*1.1)*.04;
      actor.torso.rotation.z=Math.sin(t*.9)*.024;
      if(pose==='walk'){
        // Pause politely & turn smoothly when the visitor walks up to watch/greet on the avenue.
        if(!nearVisitor)pState.walkClock+=dt;
        const wt=pState.walkClock+phase;
        const distance=Math.sin(wt*.2)*1.1;
        actor.group.position.set(x+Math.sin(angle)*distance,.06,z+Math.cos(angle)*distance);
        const walkYaw=angle+(Math.cos(wt*.2)<0?Math.PI:0);
        const targetYaw=nearVisitor?camYaw:walkYaw;
        actor.group.rotation.y+=wrap(targetYaw-actor.group.rotation.y)*Math.min(1,dt*5+0.1);
        const stride=1-pState.greet;
        for(let i=0;i<2;i++){
          const step=Math.sin(wt*2.3+i*Math.PI)*.28*stride;
          actor.legs[i].rotation.x=step;actor.knees[i].rotation.x=kneeFlex(wt*2.3+i*Math.PI,.28*stride);
          actor.arms[i].rotation.x=-step*.7-(i===1?pState.greet*1.15:0);
          actor.elbows[i].rotation.x=elbowSwing(wt*2.3+i*Math.PI,stride)-(i===1?pState.greet*(.35+Math.sin(t*5.5)*.2):0);
        }
      }else if(pose==='play'){
        const hop=Math.max(0,Math.sin(t*(2.4+pState.greet*.8)));
        actor.group.position.y=.06+hop*(.095+pState.greet*.04);
        actor.torso.rotation.y=Math.sin(t*1.1)*.18;
        actor.arms[0].rotation.x=-.55+Math.sin(t*2.0)*.34;
        actor.arms[1].rotation.x=-.35+Math.cos(t*2.0)*.28-pState.greet*.75;
        stepLegs(actor,t*2.4,.24);
      }else if(pose==='kneel'){
        actor.torso.rotation.x=T.MathUtils.lerp(.14+Math.sin(t*.65)*.045,.04,pState.greet);
        actor.arms[0].rotation.x=-.65+Math.sin(t*.8)*.09;actor.arms[1].rotation.x=-.65+Math.cos(t*.8)*.09;
        actor.elbows[0].rotation.x=-.95+Math.sin(t*.8)*.08;
      }else if(pose==='tend'){
        actor.torso.rotation.y=Math.sin(t*.7)*.14;
        actor.arms[0].rotation.x=-.55+Math.sin(t*.9)*.18;actor.elbows[0].rotation.x=-.5+Math.sin(t*1.1)*.20;
        actor.arms[1].rotation.x=-.25+Math.cos(t*.8)*.12-pState.greet*.95;
        actor.elbows[1].rotation.x=-.14-pState.greet*(.3+Math.sin(t*5)*.18);
      }else{
        actor.torso.rotation.y=T.MathUtils.lerp(Math.sin(t*.55)*.12,T.MathUtils.clamp(wrap(camYaw-angle),-.45,.45),pState.greet);
        actor.arms[0].rotation.x=-.22+Math.sin(t*.75)*.12;
        actor.elbows[0].rotation.x=(pose==='seated'?-.8:-.45)+Math.sin(t*.85)*.11;
        if(pose!=='seated'){actor.arms[1].rotation.x=-pState.greet*1.15;actor.elbows[1].rotation.x=-.14-pState.greet*(.35+Math.sin(t*5.4)*.22);}
      }
    }
    if(camera.distanceToSquared(clusters[0].center)<72*72){playBall.position.x=35.7+Math.sin(time*.85)*.82;playBall.position.z=-16.4+Math.cos(time*.85)*.55;playBall.position.y=.23+Math.abs(Math.sin(time*1.9))*.16;}
    if(camera.distanceToSquared(clusters[2].center)<72*72){
      alebrije.position.y=5.50+Math.sin(time*2.2)*.14;alebrije.rotation.z=Math.sin(time*1.6)*.06;
      alebrijeWings[0].rotation.z=-.18+Math.sin(time*5.2)*.34;
      alebrijeWings[1].rotation.z=.18-Math.sin(time*5.2)*.34;
      const xoloDist=Math.hypot(camera.x-45.3,camera.z+19.2);
      const xoloAim=xoloDist<6?Math.atan2(camera.x-45.3,camera.z+19.2):-2.2+Math.sin(time*.9)*.12;
      xolo.rotation.y+=wrap(xoloAim-xolo.rotation.y)*Math.min(1,dt*4+0.1);
      xoloTail.rotation.y=Math.sin(time*(xoloDist<6?9.5:5.5))*(xoloDist<6?.65:.45);
      vigilGuitarist.torso.rotation.z=Math.sin(time*1.8)*.04;
      vigilGuitarist.elbows[0].rotation.x=-.95+Math.sin(time*3.8)*.18;
    }
  }};
}
