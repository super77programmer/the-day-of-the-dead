import {releaseCharacterLife} from './anatomy';
import {softDot} from './glow';
import {stepLegs} from './character-motion';
import {theatreDancePose,beatAngle} from './theatre-performance.mjs';
import {curtainFor} from './celebration-motion.mjs';
import {operaScoreAt} from './opera-score.mjs';
import {createRememberedElder} from './remembered-elder';
import {createMemoryWindow} from './memory-window';
import {afterlifePlaces} from './afterlife-places.mjs';
import {concertPosition,concertLook,concertParadePose} from './afterlife-concert.mjs';
import {createAfterlifeActivityProps} from './afterlife-activity-props';
import {createResidentAttention} from './npc-behavior.mjs';
import {createCrowdLod} from './crowd-lod';
import {createMemoryConnections} from './memory-connections';
import {operaFloorWorld,operaCourtWorld,operaWorldRect,operaWallSolids,operaCourtSolids,operaStage,operaSupportWorld} from './opera-layout.mjs';
import {createAfterlifeTheatre} from './afterlife-theatre';
import {createOperaExterior} from './opera-exterior';
import {operaExterior,operaOrigin} from './opera-layout.mjs';
import {createAfterlifeDistricts} from './afterlife-districts';
import {afterlifeExtraPlaces} from './afterlife-layout.mjs';
import * as T from 'three';
import {petalCarpet,pomScatter} from './flora';
import {addSkull,pelvisGeo,torsoGeo,sleeveGeo,boneForearmGeo,boneHandGeo,trouserThighGeo,trouserShinGeo,shoeGeo,skirtGeo,skirtBandGeo,shawlGeo,sombreroGeo,hatBandGeo} from './anatomy';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {random,paperTexture} from './materials';
import {createFacadeMaterial} from './architecture';
import type {Palette} from './materials';
import {arch,ball,batchRigid,bouquet,box,calavera,candle,cylinder,ensureIndexed,flower,mesh,sign,cloneGeometry} from './objects';
import {createPortraitTexture} from './portraits';
import {UNDERWORLD_EYE_Y,UNDERWORLD_Y,fireworkFrame,underworldBridgePoint,underworldRecipientWalk} from './celebration-motion.mjs';

/**
 * Focused World of the Dead finale:
 * High-altitude sky ascent -> Calavera Sky Portal (y=38) -> Marigold Sky-Bridge ->
 * Arrival Terrace (y=82) with Sky Overlook & Loved-One Reception ->
 * Marigold Promenade -> Plaza de los Ancestros Concert, 5-Piece Band & Calavera Parade.
 */
export function createWorldOfTheDead(scene:T.Scene,p:Palette){
  const root=new T.Group();root.name='World of the Dead';root.visible=false;scene.add(root);
  const metropolis=new T.Group();metropolis.name='World of the Dead metropolis';root.add(metropolis);
  const rng=random(2026);
  const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,10,8),cylGeo=new T.CylinderGeometry(1,1,1,12),planeGeo=new T.PlaneGeometry(.62,.46);
  const disposables:{dispose():void}[]=[boxGeo,sphereGeo,cylGeo,planeGeo];
  const own=<D extends {dispose():void}>(d:D):D=>{disposables.push(d);return d;};

  const terraceLight=new T.PointLight('#ffbe66',0,115,1.2);/* carried by the marquee lantern over the opera door */terraceLight.position.set(operaOrigin[0]+operaExterior.marqueeLantern[0],operaOrigin[1]+operaExterior.marqueeLantern[1],operaOrigin[2]+operaExterior.marqueeLantern[2]+.5);root.add(terraceLight);const marqueeLightPosition=terraceLight.position.clone();
  let sparkMap:T.CanvasTexture|undefined;
  if(typeof document!=='undefined'){
    const sc=document.createElement('canvas');sc.width=sc.height=64;const sctx=sc.getContext('2d');
    if(sctx&&typeof sctx.createRadialGradient==='function'){const sg=sctx.createRadialGradient(32,32,0,32,32,32);if(sg){sg.addColorStop(0,'rgba(255,255,255,1)');sg.addColorStop(.32,'rgba(255,220,160,.55)');sg.addColorStop(1,'rgba(255,160,80,0)');sctx.fillStyle=sg;sctx.fillRect(0,0,64,64);}}
    sparkMap=own(new T.CanvasTexture(sc));sparkMap.colorSpace=T.SRGBColorSpace;
  }
  const cityGlowMat=own(new T.MeshBasicMaterial({color:'#ffbe55',toneMapped:false}));
  const petalGlowMat=own(new T.MeshBasicMaterial({color:'#ff962a',toneMapped:false}));
  const pinkGlowMat=own(new T.MeshBasicMaterial({color:'#ff58a6',toneMapped:false}));
  const tealGlowMat=own(new T.MeshBasicMaterial({color:'#48e5d5',toneMapped:false}));
  const purpleGlowMat=own(new T.MeshBasicMaterial({color:'#b56dff',toneMapped:false}));
  const portalShimmerMat=own(new T.MeshBasicMaterial({color:'#ffd37a',transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const portalAuraMat=own(new T.MeshBasicMaterial({color:'#ff6eb8',transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const skullMat=own(new T.MeshStandardMaterial({color:'#f8edd4',roughness:.58}));
  const skullDarkMat=own(new T.MeshStandardMaterial({color:'#1f1426',roughness:.72}));
  const obsidianMat=own(new T.MeshStandardMaterial({color:'#231733',roughness:.62,metalness:.14}));

  // 0. High-Climbing Takeoff Petal Spiral from cemetery table (56, 1.65, -5) -> Sky Portal (57.2, 38.0, -28).
  const ascentCount=220,ascentPos=new Float32Array(ascentCount*3);
  const fillAscent=(phase:number)=>{
    for(let i=0;i<ascentCount;i++){
      const t=((i/(ascentCount-1))+phase)%1,s=t*t*(3-2*t),ang=t*Math.PI*8+phase*Math.PI*2;
      ascentPos[i*3]=56+s*1.2+Math.cos(ang)*(1.6-t*.85);
      ascentPos[i*3+1]=1.65+s*36.35+Math.sin(ang*1.5)*.45;
      ascentPos[i*3+2]=-5-s*23+Math.sin(ang)*.55;
    }
  };
  fillAscent(0);
  const ascentGeo=own(new T.BufferGeometry());ascentGeo.setAttribute('position',new T.BufferAttribute(ascentPos,3).setUsage(T.DynamicDrawUsage));
  const ascentMat=own(new T.PointsMaterial({color:'#ffba47',...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:.78,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const ascentPts=new T.Points(ascentGeo,ascentMat);ascentPts.frustumCulled=false;root.add(ascentPts);

  // 1. HIGH-ALTITUDE CALAVERA & MARIGOLD SKY PORTAL at [57.2, 38.0, -28]
  const portalGate=new T.Group();portalGate.name='Día de Muertos Sky Portal';portalGate.position.set(57.2,38.0,-28);root.add(portalGate);
  arch(portalGate,p,0,-2.55,0,6.4,7.6);
  for(let y=-2.2;y<3.2;y+=.48){flower(portalGate,p,-3.2,y,.22,.22,p.orange);flower(portalGate,p,3.2,y,.22,.22,p.orange);}
  for(let i=0;i<=18;i++){const a=i/18*Math.PI;flower(portalGate,p,Math.cos(a)*3.2,3.22+Math.sin(a)*1.82,.22,.24,i%3===0?p.pink:p.orange);}
  const portalCrest=calavera(p,true);portalCrest.position.set(0,6.4,.28);portalCrest.scale.setScalar(.82);portalGate.add(portalCrest);
  sign(portalGate,'Camino de las Flores\nPortal al Mictlán',0,5.25,.26,3.4,.55);
  const outerPortalRing=mesh(portalGate,own(new T.TorusGeometry(2.65,.085,12,48)),cityGlowMat,0,.2,0);
  const innerPortalRing=mesh(portalGate,own(new T.TorusGeometry(2.38,.055,10,48)),pinkGlowMat,0,.2,.08);
  const portalVeil=mesh(portalGate,own(new T.RingGeometry(1.55,2.62,48)),portalShimmerMat,0,.2,0);
  const portalGlowDisc=mesh(portalGate,own(new T.RingGeometry(.75,2.3,48)),portalAuraMat,0,.2,-.05);
  if(sparkMap){
    const coreHaloMat=own(new T.SpriteMaterial({map:sparkMap,color:'#ffb95c',transparent:true,opacity:.52,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
    const coreHalo=new T.Sprite(coreHaloMat);coreHalo.position.set(0,.2,-.1);coreHalo.scale.set(8.2,8.2,1);portalGate.add(coreHalo);
    const stageHaloMat=own(new T.SpriteMaterial({map:sparkMap,color:'#ff9ed0',transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
    const stageHalo=new T.Sprite(stageHaloMat);stageHalo.position.set(58,UNDERWORLD_Y+5.0,-134.5);stageHalo.scale.set(14,8.5,1);metropolis.add(stageHalo);
  }
  const portalMoteCount=72,portalMotePos=new Float32Array(portalMoteCount*3);
  const portalMoteSeeds=Array.from({length:portalMoteCount},(_,i)=>({r:.6+rng()*2.05,ang:i*2.399,z:(rng()-.5)*.9,speed:.55+rng()*.7}));
  const fillPortalMotes=(time:number)=>{
    for(let i=0;i<portalMoteCount;i++){
      const m=portalMoteSeeds[i],a=m.ang+time*m.speed;
      portalMotePos[i*3]=Math.cos(a)*m.r;portalMotePos[i*3+1]=.2+Math.sin(a)*m.r;portalMotePos[i*3+2]=m.z+Math.sin(time*1.6+i)*.18;
    }
  };
  fillPortalMotes(0);
  const portalMoteGeo=own(new T.BufferGeometry());portalMoteGeo.setAttribute('position',new T.BufferAttribute(portalMotePos,3).setUsage(T.DynamicDrawUsage));
  const portalMoteMat=own(new T.PointsMaterial({color:'#ffe48a',...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:.54,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const portalMotes=new T.Points(portalMoteGeo,portalMoteMat);portalMotes.frustumCulled=false;portalGate.add(portalMotes);
  for(const sx of [-3.45,3.45]){cylinder(portalGate,p.terra,sx,-2.65,.15,.48,.42);candle(portalGate,p,sx,-2.44,.15,.58);}

  // The ascent is carried by petals and light, with no rigid staircase above town.
  // Keep the authored flight trajectory; the stream below marks its path to the city.
  const mat=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),scl=new T.Vector3();

  // Papel picado is cut paper: the same punched pattern as the living town, in the Afterlife's brighter colours.
  const cutPaperMap=own(paperTexture()),paperMats=['#ff5fa8','#ffab35','#3fe0d2','#b06cff'].map(color=>own(new T.MeshBasicMaterial({color,map:cutPaperMap,alphaTest:.45,side:T.DoubleSide,toneMapped:false})));
  const flagGeo=own(new T.PlaneGeometry(.86,1.06));
  const pathRings:T.Mesh[]=[];const pathGates:T.Group[]=[];
  for(const u of [.18,.38,.58,.78,.96]){
    const pt=underworldBridgePoint(u);
    const gate=new T.Group();gate.position.set(pt.x,pt.y-1.35,pt.z);root.add(gate);pathGates.push(gate);
    arch(gate,p,0,-.35,0,5.8,6.2);
    pathRings.push(mesh(gate,own(new T.TorusGeometry(2.15,.055,8,40)),u<.5?petalGlowMat:tealGlowMat,0,1.85,0));
    for(let k=-3;k<=3;k++)mesh(gate,planeGeo,paperMats[(Math.abs(k)+Math.round(u*10))%paperMats.length],k*.62,4.25-(1-Math.abs(k)/4)*.45,0);
    for(let y=.25;y<=3.2;y+=.9){flower(gate,p,-2.9,y,.18,.18,p.orange);flower(gate,p,2.9,y,.18,.18,p.pink);}
  }
  const streamCount=340,streamPos=new Float32Array(streamCount*3);
  const streamOffsets=Array.from({length:streamCount},()=>({dx:(rng()-.5)*7.8,dy:(rng()-.5)*3.2,dz:(rng()-.5)*2.4,phase:rng()}));
  const fillStream=(shift:number)=>{
    for(let i=0;i<streamCount;i++){
      const o=streamOffsets[i],u=(i/streamCount+shift)%1,pt=underworldBridgePoint(u);
      streamPos[i*3]=pt.x+o.dx+Math.sin(shift*18+i)*.28;streamPos[i*3+1]=pt.y-1.2+o.dy+Math.cos(shift*14+o.phase*6)*.22;streamPos[i*3+2]=pt.z+o.dz;
    }
  };
  fillStream(0);
  const streamGeo=own(new T.BufferGeometry());streamGeo.setAttribute('position',new T.BufferAttribute(streamPos,3).setUsage(T.DynamicDrawUsage));
  const streamMat=own(new T.PointsMaterial({map:softDot(),alphaTest:.01,color:'#ffb647',size:.65,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const streamPts=new T.Points(streamGeo,streamMat);streamPts.frustumCulled=false;root.add(streamPts);

  // Polished Painted Calavera Head & Sculpted Alebrije Builders
  function createPaintedSkullHead(accentMat:T.Material,headScale=1,articulated=false){
    const h=new T.Group();h.scale.setScalar(headScale*1.22);
    const face=addSkull(h,skullMat,accentMat),jaw=face.children[1];if(articulated)jaw.name="Performance jaw";
    flower(face,p,0,.150,.045,.046,p.orange);
    for(const side of [-1,1])flower(face,p,side*.07,.128,.04,.036,p.pink);
    batchRigid(h,articulated?new Set([jaw]):undefined);
    return h;
  }

  function createSculptedAlebrije(bodyMat:T.Material,wingMat:T.Material,crestMat:T.Material,scale=1){
    const al=new T.Group();al.scale.setScalar(scale);
    mesh(al,sphereGeo,bodyMat,0,0,0,.38,.28,.64);
    mesh(al,sphereGeo,wingMat,0,.22,.48,.22,.26,.22);
    mesh(al,sphereGeo,bodyMat,0,.44,.70,.24,.22,.30);
    mesh(al,sphereGeo,crestMat,0,.40,.95,.13,.11,.15);
    for(const side of [-1,1]){
      const horn=mesh(al,cylGeo,cityGlowMat,side*.12,.68,.64,.035,.32,.035);horn.rotation.set(-.45,0,side*.45);
      mesh(al,sphereGeo,cityGlowMat,side*.14,.49,.86,.042,.042,.028);
      for(let s=0;s<3;s++)mesh(al,sphereGeo,crestMat,side*.28,.08+s*.02,.25-s*.26,.07,.07,.07);
    }
    for(let sp=0;sp<5;sp++){const spine=mesh(al,cylGeo,sp%2?wingMat:crestMat,0,.30-sp*.02,.38-sp*.20,.035,.22,.06);spine.rotation.x=-.45;}
    const wings:T.Group[]=[];
    for(const side of [-1,1]){
      const wg=new T.Group();wg.position.set(side*.28,.18,.18);al.add(wg);
      for(let f=0;f<4;f++){const len=.95-f*.14,ang=(f-1.5)*.22;const feather=box(wg,f%2?wingMat:crestMat,side*(len*.5),0,-f*.13,len,.05,.22);feather.rotation.y=side*ang;}
      box(wg,cityGlowMat,side*.32,.03,.08,.56,.05,.09);wings.push(wg);
    }
    const tail=new T.Group();tail.position.set(0,.06,-.60);al.add(tail);
    mesh(tail,cylGeo,crestMat,0,.18,-.26,.07,.55,.07).rotation.x=-.75;
    mesh(tail,sphereGeo,wingMat,0,.38,-.52,.18,.10,.26);
    mesh(tail,sphereGeo,cityGlowMat,0,.42,-.72,.11,.08,.18);
    batchRigid(al,new Set([...wings,tail]));batchRigid(tail);
    return {group:al,wings,tail};
  }

  function calaveraActor(coat:T.Material,trim:T.Material,sombrero=true,accent:T.Material=cityGlowMat,singing=false){
    const g=new T.Group();
    const torso=new T.Group();g.add(torso);
    // Tailored festival clothes over a skeleton: shaped jacket or dress, bone forearms, finger bones and shoes.
    const dress=!sombrero,skirt=dress?new T.Group():undefined;
    mesh(torso,torsoGeo(1.27,dress),coat,0,0,0,1.08,1,1.1);
    for(let k=0;k<3;k++)cylinder(torso,skullMat,0,1.372+k*.03,0,.03,.022);
    cylinder(torso,trim,0,.875,0,.11,.05).scale.x=.165;
    if(dress){
      skirt!.name="Festival dress · flowing skirt";skirt!.position.y=.86;torso.add(skirt!);
      mesh(skirt!,skirtGeo(.70,.36,.16,12),coat,0,0,0);mesh(skirt!,skirtBandGeo(.70,.36,.90,.985,.16,12),trim,0,0,0);mesh(skirt!,skirtBandGeo(.70,.36,.72,.78,.16,12),accent,0,0,0);
      mesh(torso,shawlGeo(1.27),accent,0,0,0,1.08,1,1.1);
    }else{
      mesh(torso,pelvisGeo,p.dark,0,.86,0,1.08,1,1.1);box(torso,p.cream,0,1.13,.108,.06,.30,.012);for(let i=0;i<4;i++)ball(torso,trim,0,1.01+i*.07,.117,.011);
      for(const side of [-1,1]){const lapel=box(torso,trim,side*.055,1.21,.11,.016,.2,.012);lapel.rotation.z=-side*.22;}
      for(const side of [-1,1])ball(torso,accent,side*.032,1.34,.075,.032,.02,.01);
    }
    const head=createPaintedSkullHead(accent,1.0,singing);head.position.set(0,1.49,0);torso.add(head);
    if(sombrero){mesh(head,sombreroGeo,p.dark,0,.105,-.01);mesh(head,hatBandGeo,trim,0,.105,-.01);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;ball(head,trim,Math.cos(a)*.31,.125,Math.sin(a)*.31-.01,.012);}}
    const arms:T.Group[]=[],elbows:T.Group[]=[],legs:T.Group[]=[],knees:T.Group[]=[];
    for(const side of [-1,1]){
      const arm=new T.Group();arm.position.set(side*.25,1.27,0);torso.add(arm);
      mesh(arm,sleeveGeo,coat,0,0,0,1.1,1,1.1);cylinder(arm,trim,0,-.258,0,.06,.022);
      const elbow=new T.Group();elbow.position.set(0,-.26,0);arm.add(elbow);
      mesh(elbow,boneForearmGeo,skullMat,0,0,0,1.1,.92,1.1);mesh(elbow,side<0?boneHandGeo.left:boneHandGeo.right,skullMat,0,-.215,0,1.3,1.3,1.3);
      arms.push(arm);elbows.push(elbow);
      const leg=new T.Group();leg.position.set(side*.10,.82,0);g.add(leg);
      const knee=new T.Group();knee.position.set(0,-.40,0);leg.add(knee);
      if(dress){cylinder(leg,skullMat,0,-.2,0,.022,.4);ball(leg,skullMat,0,-.4,0,.03);cylinder(knee,skullMat,-.012,-.19,0,.016,.38);cylinder(knee,skullMat,.014,-.19,0,.012,.38);}
      else{mesh(leg,trouserThighGeo,p.dark,0,0,0);mesh(knee,trouserShinGeo,p.dark,0,0,0,1,1.08,1);for(let i=0;i<4;i++)ball(knee,trim,side*.066,-.06-i*.08,0,.009);}
      mesh(knee,shoeGeo,p.iron,0,-.43,0,1.05,1.05,1.05);
      legs.push(leg);knees.push(knee);
      batchRigid(elbow);batchRigid(arm,new Set([elbow]));batchRigid(knee);batchRigid(leg,new Set([knee]));
    }
    batchRigid(torso,new Set<T.Object3D>([head,...arms,...(skirt?[skirt]:[])]));
    g.traverse(o=>{o.userData.npcPart=true;});
    return {g,torso,head,arms,elbows,legs,knees,skirt,jaw:head.getObjectByName("Performance jaw")};
  }

  // 3. ARRIVAL TERRACE (y=82, z=-104) + SKY OVERLOOK BALCONY (z=-95.2)
  const terrace=new T.Group();terrace.name='World of the Dead Arrival Terrace';terrace.position.set(58,UNDERWORLD_Y,-104);root.add(terrace);
  cylinder(terrace,obsidianMat,0,-.28,0,10.2,.56);
  cylinder(terrace,p.terra,0,.02,0,9.8,.08);
  cylinder(terrace,p.gold,0,.068,0,4.6,.024);
  petalCarpet(terrace,p.orange,1900,r=>[(r()+r()+r()-1.5)*1.4,.10+r()*.03,(r()-.5)*19],321);
  petalCarpet(terrace,p.yellow,600,r=>{const a=r()*Math.PI*2,d=4.2+r()*.5;return [Math.cos(a)*d,.10+r()*.03,Math.sin(a)*d];},322);
  pomScatter(terrace,[p.orange,p.yellow],Array.from({length:72},(_,k)=>{const a=k/72*Math.PI*2;return [Math.cos(a)*4.62,.12,Math.sin(a)*4.62] as [number,number,number];}),.13);
  for(let i=0;i<16;i++){
    // No column due south either: that one stood on the processional axis, 0.9 m in front of the opera door.
    const a=i/16*Math.PI*2;if(Math.abs(Math.sin(a))<.42||(Math.abs(Math.sin(a))>.9&&Math.abs(Math.cos(a))<.3))continue;
    const rx=Math.cos(a)*9.6,rz=Math.sin(a)*9.6;
    cylinder(terrace,p.cream,rx,1.95,rz,.26,3.9);cylinder(terrace,p.gold,rx,3.92,rz,.36,.16);
    candle(terrace,p,rx*.92,.06,rz*.92,.36);flower(terrace,p,rx*.86,.16,rz*.86,.18,i%2?p.orange:p.pink);
  }
  box(terrace,petalGlowMat,0,.085,-2.6,3.1,.02,11.6);
  arch(terrace,p,0,0,7.8,5.6,6.1);
  for(let i=0;i<=16;i++){const a=i/16*Math.PI;flower(terrace,p,Math.cos(a)*2.8,4.15+Math.sin(a)*1.4,7.8,.22,i%3===0?p.pink:p.orange);}
  sign(terrace,'BIENVENIDO A CASA\nPlaza de los Ancestros',0,5.25,7.95,3.8,.56,Math.PI);

  // Sky Overlook Balcony overlooking the Living World cemetery below (z = -95.2)
  const overlook=new T.Group();overlook.name='Afterlife Sky Overlook';overlook.position.set(58,UNDERWORLD_Y,-95.2);root.add(overlook);
  box(overlook,obsidianMat,0,-.15,0,17.2,.30,3.2);
  box(overlook,p.terra,0,.02,0,16.8,.05,2.9);
  // Keep the full rectangle the walking rules expose continuously floored. The terrace is a circle,
  // so its edges leave triangular gaps beneath the rectangular overlook; the north edge also needs
  // its own paving after the distant bridge was removed. These measured fillers meet the existing
  // balcony and El Mirador surfaces without moving either authored route or changing collisions.
  for(const [x0,x1,z0,z1] of [
    [49.40,51.15,-99.10,-96.80],
    [64.85,66.60,-99.10,-96.80],
    [54.95,66.60,-93.75,-93.25],
  ] as [number,number,number,number][]){
    const lx0=x0-58,lx1=x1-58,lz0=z0+95.2,lz1=z1+95.2;
    box(overlook,obsidianMat,(lx0+lx1)/2,-.16,(lz0+lz1)/2,lx1-lx0,.30,lz1-lz0);
    box(overlook,p.terra,(lx0+lx1)/2,.0225,(lz0+lz1)/2,lx1-lx0,.045,lz1-lz0);
  }
  for(const sx of [-8.2,-4.6,4.6,8.2]){
    cylinder(overlook,p.gold,sx,.55,1.38,.09,1.06);candle(overlook,p,sx,1.12,1.38,.24);
  }
  box(overlook,p.gold,-6.4,1.02,1.38,4.0,.08,.12);box(overlook,p.gold,6.4,1.02,1.38,4.0,.08,.12);
  // Below the handrail, so it never stands between the visitor and the memory window.
  sign(overlook,'EL MIRADOR\nMemorias del mundo vivo',0,.62,1.38,2.6,.38,Math.PI);

  // Small candle memory shrine on Arrival Terrace east edge
  box(terrace,p.wood,4.6,.48,-3.55,2.8,.96,1.3);box(terrace,p.cloth,4.6,.98,-3.55,2.9,.05,1.38);
  for(let k=0;k<4;k++)candle(terrace,p,3.65+k*.62,1.02,-3.55,.32);
  for(let m=0;m<5;m++)flower(terrace,p,3.4+m*.60,1.04,-2.95,.14,m%2?p.orange:p.pink);

  // Remembered loved one waiting warmly on Arrival Terrace -> walks visitor's named lantern to Plaza Concert!
  const elder=createRememberedElder(p),recipient=elder.group,torso=elder.torso,head=elder.head,rArms=elder.arms,rElbows=elder.elbows;recipient.position.set(0,.06,.8);terrace.add(recipient);
  createMemoryWindow(root,p);
  const carriedLantern=new T.Group();carriedLantern.name='Carried remembered lantern';carriedLantern.position.set(0,1.18,.52);carriedLantern.visible=false;recipient.add(carriedLantern);
  // Opaque paper body, never transparent, with the glow as a separate core inside it: the lantern is a
  // solid object in her hands from the handover to the seat, not a translucent shell that reads as empty
  // or invisible from some angles. It is only made transparent while it is released and fading away.
  const cPaper=own(new T.MeshStandardMaterial({name:'Carried lantern paper body',color:'#f3b765',emissive:'#d9611c',emissiveIntensity:.42,roughness:.82,side:T.DoubleSide,flatShading:true}));
  mesh(carriedLantern,own(new T.LatheGeometry([new T.Vector2(.15,-.24),new T.Vector2(.24,-.12),new T.Vector2(.27,.11),new T.Vector2(.17,.33),new T.Vector2(.001,.36)],12)),cPaper,0,0,0);
  ball(carriedLantern,cityGlowMat,0,-.12,0,.05,.10,.05);
  const carriedNameCanvas=typeof document!=='undefined'?document.createElement('canvas'):undefined;
  let carriedNameTex:T.CanvasTexture|undefined;
  const drawCarriedName=(labelText:string)=>{
    if(!carriedNameCanvas)return;
    carriedNameCanvas.width=512;carriedNameCanvas.height=128;
    const cx=carriedNameCanvas.getContext('2d');if(!cx)return;
    cx.fillStyle='#8c452c';cx.fillRect(0,0,512,128);
    cx.strokeStyle='#ffe8be';cx.lineWidth=4;cx.strokeRect(8,8,496,112);
    cx.fillStyle='#ffe8be';cx.font='600 44px Fraunces, Georgia';cx.textAlign='center';cx.textBaseline='middle';
    cx.fillText((labelText||'Nuestra Familia').slice(0,22),256,64,468);
    if(carriedNameTex)carriedNameTex.needsUpdate=true;
  };
  if(carriedNameCanvas){
    drawCarriedName('Nuestra Familia');
    carriedNameTex=own(new T.CanvasTexture(carriedNameCanvas));carriedNameTex.colorSpace=T.SRGBColorSpace;
    mesh(carriedLantern,own(new T.PlaneGeometry(.40,.11)),own(new T.MeshBasicMaterial({map:carriedNameTex,toneMapped:false})),0,0,.275);
    mesh(carriedLantern,own(new T.PlaneGeometry(.40,.11)),own(new T.MeshBasicMaterial({map:carriedNameTex,toneMapped:false})),0,0,-.275).rotation.y=Math.PI;
  }

  // Warm reception burst halo around the loved one
  const sparkCount=48,sparkData=new Float32Array(sparkCount*3);
  const sparkSeeds=Array.from({length:sparkCount},(_,i)=>({a:i*2.399,r:.5+rng()*1.9,y:rng()*1.8}));
  const sparkGeo=own(new T.BufferGeometry());sparkGeo.setAttribute('position',new T.BufferAttribute(sparkData,3).setUsage(T.DynamicDrawUsage));
  const sparkMat=own(new T.PointsMaterial({color:'#ffe08c',...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:.52,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const burstHalo=new T.Points(sparkGeo,sparkMat);burstHalo.position.set(0,1.25,.8);burstHalo.frustumCulled=false;terrace.add(burstHalo);

  // Welcoming Afterlife Citizens greeting visitors on Arrival Terrace
  const afterlifeCitizens=[
    {wx:54.2,wz:-100.5,rot:.45,col:p.teal,hat:true,phase:0},
    {wx:61.8,wz:-100.5,rot:-.45,col:p.ochre,hat:false,phase:1.1},
    {wx:52.8,wz:-105.0,rot:Math.PI/2,col:p.purple,hat:false,phase:2.2},
    {wx:63.2,wz:-105.0,rot:-Math.PI/2,col:p.paperTeal,hat:true,phase:3.3},
    {wx:55.0,wz:-109.2,rot:.25,col:p.rose,hat:false,phase:4.4},
    {wx:61.0,wz:-109.2,rot:-.25,col:p.cream,hat:true,phase:5.5},
  ].map(cfg=>{
    const c=calaveraActor(cfg.col,p.gold,cfg.hat);c.g.name='Afterlife welcoming citizen';
    c.g.position.set(cfg.wx-58,.08,cfg.wz+104);c.g.rotation.y=cfg.rot;terrace.add(c.g);
    return {c,wx:cfg.wx,wz:cfg.wz,baseRot:cfg.rot,phase:cfg.phase,greet:0,attention:createResidentAttention([cfg.wx,UNDERWORLD_Y+.08,cfg.wz],cfg.rot,cfg.phase)};
  });

  // 4. MARIGOLD APPROACH -> ENCLOSED TEATRO DE LOS RECUERDOS AND ITS OUTDOOR PROCESSION COURT
  const grandPlaza=new T.Group();grandPlaza.name='Grand Afterlife Plaza';grandPlaza.position.set(58,UNDERWORLD_Y,-126);root.add(grandPlaza);
  // Connecting marigold bridge-promenade from Arrival Terrace (z=-111) into Plaza (z=-117)
  box(grandPlaza,obsidianMat,0,-.24,11.0,6.6,.48,9.5);
  box(grandPlaza,petalGlowMat,0,.02,11.0,3.1,.04,9.6);
  for(const sx of [-3.1,3.1])for(const pz of [8.2,11.0,13.8]){cylinder(grandPlaza,p.gold,sx,.55,pz,.07,1.06);candle(grandPlaza,p,sx,1.12,pz,.24);}
  // The promenade is a bed of loose glowing petals edged with blooms, not a flat strip.
  petalCarpet(grandPlaza,p.orange,2000,r=>[(r()+r()+r()-1.5)*1.45,.075+r()*.03,6.2+r()*9.6],311);
  petalCarpet(grandPlaza,p.yellow,700,r=>[(r()+r()-1)*1.5,.08+r()*.03,6.2+r()*9.6],312);
  petalCarpet(grandPlaza,p.orange,1100,r=>[(r()+r()+r()-1.5)*1.3,.085+r()*.03,r()*6.2],313);
  pomScatter(grandPlaza,[p.orange,p.yellow,p.pink],Array.from({length:96},(_,k)=>[(k%2?1:-1)*(1.62+(k%3)*.12),.11,6.2+(k>>1)*.2] as [number,number,number]),.12);

  // The monumental opera house is a supported enclosed hall, with an outdoor procession court to its west.
  box(grandPlaza,obsidianMat,-1.9,-.30,-5.5,24.8,.60,34.8);
  box(grandPlaza,obsidianMat,-26.5,-.30,0,25,.60,16);
  box(grandPlaza,p.terra,-26.5,.02,0,25,.09,16);
  // Parapets edge the outdoor court; the east side meets the theatre's side door.
  for(const z of [-7.8,7.8])box(grandPlaza,p.stone,-26.5,.5,z,25,1,.24);
  box(grandPlaza,p.stone,-38.8,.5,0,.24,1,16);
  // Plaza Canopy Papel Picado Banners & Floating Marigold Petals
  const afterCanopy=new T.Group();afterCanopy.name='Afterlife plaza papel picado';grandPlaza.add(afterCanopy);
  const flagRows=paperMats.map(()=>[] as {x:number;y:number;z:number;phase:number}[]);
  for(let r=0;r<4;r++)for(let k=-5;k<=5;k++){
    flagRows[(Math.abs(k)+r)%4].push({x:k*1.5,y:5.05-(1-Math.abs(k)/6)*.35,z:12.2+r*1.0,phase:r*.8+k*.4});
  }
  const flagPose=new T.Object3D();
  const flagBatches=flagRows.map((flags,i)=>{
    const batch=own(new T.InstancedMesh(flagGeo,paperMats[i],flags.length));
    batch.name=`Afterlife plaza flags · colour ${i+1}`;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);afterCanopy.add(batch);
    return {batch,flags};
  });
  const poseAfterFlags=(time:number)=>{for(const {batch,flags} of flagBatches){
    flags.forEach((f,i)=>{flagPose.position.set(f.x,f.y,f.z);flagPose.rotation.set(0,0,Math.sin(time*1.5+f.phase)*.13);flagPose.updateMatrix();batch.setMatrixAt(i,flagPose.matrix);});
    batch.instanceMatrix.needsUpdate=true;
  }};
  poseAfterFlags(0);
  // Leave room for the full animated swing when culling the shared batches.
  for(const {batch} of flagBatches){batch.computeBoundingSphere();if(batch.boundingSphere)batch.boundingSphere.radius+=.2;}
  const plazaPetalCount=96,plazaPetalPos=new Float32Array(plazaPetalCount*3);
  const plazaPetalSeeds=Array.from({length:plazaPetalCount},(_,i)=>({a:i*2.399,r:1.5+rng()*9.2,y:.6+rng()*5.2,sp:.4+rng()*.5}));
  const fillPlazaPetals=(t:number)=>{
    for(let i=0;i<plazaPetalCount;i++){
      const s=plazaPetalSeeds[i];
      plazaPetalPos[i*3]=Math.cos(s.a+t*.25)*Math.min(s.r,6.2);plazaPetalPos[i*3+1]=2.2+((s.y-t*s.sp)%4+4)%4;plazaPetalPos[i*3+2]=-7+Math.sin(s.a+t*.25)*2.5;
    }
  };
  fillPlazaPetals(0);
  const plazaPetalGeo=own(new T.BufferGeometry());plazaPetalGeo.setAttribute('position',new T.BufferAttribute(plazaPetalPos,3).setUsage(T.DynamicDrawUsage));
  const plazaPetals=new T.Points(plazaPetalGeo,own(new T.PointsMaterial({map:softDot(),alphaTest:.01,color:'#ffad38',size:.34,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
  plazaPetals.name='Afterlife plaza petals';plazaPetals.frustumCulled=false;grandPlaza.add(plazaPetals);

  // Elevated Monumental Concert Stage (North side of Plaza, x = -9.6..8.6, z = -19.5..-4.4)
  box(grandPlaza,obsidianMat,-.5,.38,-11.95,18.2,.76,15.1);box(grandPlaza,p.gold,-.5,.78,-11.95,18.2,.08,15.1);
  arch(grandPlaza,p,-.5,.78,-12.0,10.6,7.6);
  for(let i=0;i<=24;i++){const a=i/24*Math.PI;flower(grandPlaza,p,-.5+Math.cos(a)*5.3,5.2+Math.sin(a)*2.9,-11.85,.22,i%3===0?p.pink:p.orange);}
  sign(grandPlaza,'TEATRO DE LOS RECUERDOS\nPlaza de los Ancestros',-.5,8.45,-11.7,4.8,.66);
  const afterSpotBeam=new T.Mesh(own(new T.ConeGeometry(2.1,5.2,24,1,true)),own(new T.MeshBasicMaterial({color:'#ffcf86',transparent:true,opacity:.11,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
  afterSpotBeam.name='Afterlife stage spotlight beam';afterSpotBeam.position.set(0,3.22,-7.1);grandPlaza.add(afterSpotBeam);
  for(const x of [-4.8,4.8]){const beam=mesh(grandPlaza,own(new T.ConeGeometry(1.35,5,16,1,true)),own(new T.MeshBasicMaterial({color:x<0?'#eec2ff':'#ffd195',transparent:true,opacity:.065,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})),x,3.30,-7.1);beam.name='Opera side stage light beam';}
  const theatre=createAfterlifeTheatre(grandPlaza,p);
  createOperaExterior(grandPlaza,p);

  // Afterlife Concert Performers: Diva Singer + Lead Guitarist + Full 5-Piece Calavera Mariachi Band
  const afterlifeCrooner=calaveraActor(p.rose,p.gold,false,pinkGlowMat,true);
  afterlifeCrooner.g.name='Afterlife opera singer';afterlifeCrooner.g.position.set(0,.82,-7.1);grandPlaza.add(afterlifeCrooner.g);
  cylinder(afterlifeCrooner.torso,p.rose,0,.52,0,.34,.66);
  cylinder(grandPlaza,p.gold,0,1.52,-6.45,.02,1.4);ball(grandPlaza,p.cream,0,2.24,-6.45,.045);

  const leadGuitarist=calaveraActor(p.dark,p.gold,true,cityGlowMat);
  leadGuitarist.g.name='Afterlife lead guitarist';leadGuitarist.g.position.set(-1.35,.82,-7.3);grandPlaza.add(leadGuitarist.g);
  const leadGuitar=new T.Group();leadGuitar.position.set(0,1.02,.25);leadGuitar.rotation.z=.26;leadGuitarist.torso.add(leadGuitar);
  ball(leadGuitar,p.white,0,-.04,0,.20,.24,.065);ball(leadGuitar,p.white,0,.18,0,.14,.17,.058);
  ball(leadGuitar,p.gold,0,-.04,.065,.12,.14,.012);ball(leadGuitar,p.dark,0,.06,.068,.062,.062,.01);
  box(leadGuitar,p.cream,-.18,.34,.02,.055,.46,.032).rotation.z=.68;
  box(leadGuitar,p.gold,-.36,.48,.02,.10,.13,.036).rotation.z=.68;
  leadGuitarist.arms[0].rotation.x=-.85;leadGuitarist.arms[1].rotation.x=-.78;

  const afterlifeBand=[
    {x:-2.75,z:-7.7,rot:.16,inst:'violin'},
    {x:1.45,z:-7.4,rot:-.16,inst:'trumpet'},
    {x:2.75,z:-7.8,rot:-.22,inst:'guitarron'},
    {x:-3.55,z:-8.1,rot:.25,inst:'accordion'},
  ].map(b=>{
    const m=calaveraActor(p.dark,p.gold,true);m.g.name='Afterlife mariachi musician';m.g.position.set(b.x,.82,b.z);m.g.rotation.y=b.rot;grandPlaza.add(m.g);
    if(b.inst==='violin'){ball(m.torso,p.woodLight,-.14,1.25,.24,.10,.13,.04);}
    else if(b.inst==='trumpet'){cylinder(m.torso,p.gold,.22,1.26,.38,.04,.38).rotation.x=Math.PI/2;}
    else if(b.inst==='guitarron'){ball(m.torso,p.terra,.04,1.0,.30,.24,.26,.12);}
    else{box(m.torso,p.rose,0,1.12,.26,.22,.22,.14);}
    return {m,inst:b.inst};
  });

  const pianist=calaveraActor(p.dark,p.gold,true);
  pianist.g.name='Opera pianist';pianist.g.position.set(5,.82,-6.4);pianist.g.rotation.y=Math.PI;
  pianist.torso.position.y=-.36;
  for(const arm of pianist.arms)arm.rotation.x=-1.4;
  for(const elbow of pianist.elbows)elbow.rotation.x=-.5;
  for(const leg of pianist.legs){leg.position.y-=.36;leg.rotation.x=-Math.PI/2;}
  for(const knee of pianist.knees)knee.rotation.x=Math.PI/2;
  grandPlaza.add(pianist.g);

  // 4 Dancing Plaza Calaveras
  // Inward of the float's orbit so the swinging legs never touch its merged bounding box.
  const plazaCalaveras=[
    {x:-3.2,z:-4.9,col:p.pink,hat:false,phase:0},
    {x:3.2,z:-4.9,col:p.paperTeal,hat:false,phase:1.6},
    {x:-1.05,z:-4.9,col:p.ochre,hat:true,phase:3.1},
    {x:1.05,z:-4.9,col:p.purple,hat:false,phase:4.7},
  ].map(d=>{
    const c=calaveraActor(d.col,p.gold,d.hat);c.g.name='Afterlife plaza dancer';c.g.position.set(d.x,.82,d.z);grandPlaza.add(c.g);
    return {c,baseX:d.x,baseZ:d.z,phase:d.phase};
  });

  // The parade moves in side lanes, leaving the central stage sightline open from the concert viewpoint.
  const afterlifeParade:{g:T.Group;offset:number;kind:'float'|'mojiganga'|'marcher';actor?:ReturnType<typeof calaveraActor>;limbs?:T.Group[]}[]=[];
  const aFloat=new T.Group();aFloat.name='Afterlife marigold parade float';grandPlaza.add(aFloat);
  box(aFloat,obsidianMat,0,.42,0,1.45,.24,2.2);box(aFloat,petalGlowMat,0,.58,0,1.52,.10,2.28);
  for(const wx of [-.78,.78])for(const wz of [-.75,.75])cylinder(aFloat,cityGlowMat,wx,.22,wz,.22,.09).rotation.z=Math.PI/2;
  arch(aFloat,p,0,.58,0,1.25,2.1);
  for(let i=0;i<=8;i++){const a=i/8*Math.PI;ball(aFloat,i%2?petalGlowMat:pinkGlowMat,Math.cos(a)*.62,1.9+Math.sin(a)*.62,0,.14,.14,.14);}
  const aFloatCrest=calavera(p,true);aFloatCrest.scale.setScalar(.36);aFloatCrest.position.set(0,1.18,.2);aFloat.add(aFloatCrest);
  batchRigid(aFloat);afterlifeParade.push({g:aFloat,offset:0,kind:'float'});

  for(const [idx,label,col] of [[0,'Afterlife mojiganga Catrina',p.pink],[1,'Afterlife mojiganga Catrín',p.teal]] as const){
    const puppet=new T.Group();puppet.name=label;grandPlaza.add(puppet);
    cylinder(puppet,p.gold,0,1.0,0,.045,2.0);cylinder(puppet,col,0,1.65,0,.46,1.25);
    const sk=calavera(p,true);sk.scale.setScalar(.32);sk.position.set(0,2.62,.02);puppet.add(sk);
    cylinder(puppet,p.cream,0,3.12,0,.48,.05);cylinder(puppet,col,0,3.24,0,.20,.20);
    const armL=new T.Group(),armR=new T.Group();armL.position.set(-.38,2.26,0);armR.position.set(.38,2.26,0);
    cylinder(armL,col,0,-.34,0,.06,.68);cylinder(armR,col,0,-.34,0,.06,.68);
    puppet.add(armL,armR);batchRigid(puppet,new Set([armL,armR]));
    afterlifeParade.push({g:puppet,offset:(idx+1)*Math.PI*.66,kind:'mojiganga',limbs:[armL,armR]});
  }
  for(let m=0;m<4;m++){
    const marcher=calaveraActor([p.purple,p.rose,p.ochre,p.teal][m],p.gold,m%2===0);
    marcher.g.name='Afterlife parade marcher';grandPlaza.add(marcher.g);
    if(m%2===0){cylinder(marcher.torso,p.gold,0,.95,.28,.17,.22);cylinder(marcher.torso,cityGlowMat,0,1.07,.28,.16,.03);}
    else{cylinder(marcher.arms[0],p.gold,0,-.12,.10,.022,1.6);box(marcher.arms[0],m===1?pinkGlowMat:tealGlowMat,.24,.50,.10,.48,.36,.025);ball(marcher.arms[0],petalGlowMat,0,.74,.10,.12,.12,.12);}
    afterlifeParade.push({g:marcher.g,offset:m*Math.PI*.5+.35,kind:'marcher',actor:marcher});
  }
  afterlifeParade.forEach((entry,i)=>{entry.offset=i*Math.PI*2/afterlifeParade.length;});
  const poseAfterlifeParade=(time:number)=>{
    afterlifeParade.forEach((entry,idx)=>{
      const pose=concertParadePose(time,idx,afterlifeParade.length);
      entry.g.position.set(pose.x,entry.kind==='marcher'?Math.abs(Math.sin(time*3.2+idx))*.05:.06,pose.z);
      entry.g.rotation.y=pose.rotation;
      if(entry.kind==='mojiganga'&&entry.limbs){entry.g.rotation.z=Math.sin(time*2.2+idx)*.07;entry.limbs[0].rotation.z=-.38+Math.sin(time*3.0+idx)*.28;entry.limbs[1].rotation.z=.38-Math.sin(time*3.0+idx)*.28;}
      else if(entry.kind==='marcher'&&entry.actor){entry.actor.torso.rotation.z=Math.sin(time*3.2+idx)*.05;entry.actor.head.rotation.y=Math.sin(time*1.3+idx)*.18;entry.actor.arms[0].rotation.x=-.45+Math.sin(time*4.4+idx)*.20;entry.actor.arms[1].rotation.x=-.55-Math.sin(time*4.4+idx)*.22;}
    });
  };
  poseAfterlifeParade(0);

  // 5. HORIZON WORLD OF THE DEAD SKYLINE, MARIGOLD FALLS, GIANT ALEBRIJE & FIREWORKS (centered cleanly around y=82)
  // Towers are shaded from a dark footing to a moonlit crown and vary in tint, so the skyline reads as
  // stacked plaster buildings with domes and spires instead of flat blocks.
  const towerGeo=own(new T.BoxGeometry(1,1,1));
  const towerMat=own(createFacadeMaterial({glow:1})),crownMat=own(new T.MeshBasicMaterial({color:'#ffffff'}));
  const towerTints=['#4a3384','#a8387c','#c9683a','#2a8c9c','#6a48b0','#d08a3e'].map(c=>new T.Color(c));
  const crownTints=['#ffb64a','#ff7fae','#63d6cf','#ffd98a'].map(c=>new T.Color(c));
  type Block={pos:[number,number,number];scl:[number,number,number];tint:T.Color};
  const towerList:Block[]=[],domeList:Block[]=[],spireList:Block[]=[];
  for(let i=0;i<180;i++){
    const band=i%4,angle=(-0.9+i*0.031%1.8)*1.12;
    const radius=46+band*54+rng()*42;
    const cx=58+Math.sin(angle)*radius*1.22,cz=-126-Math.cos(angle)*radius;
    const baseY=32+band*12+rng()*10,w=6.5+rng()*9.5,d=6.5+rng()*9.5,h=18+band*12+rng()*34;
    const tint=towerTints[Math.floor(rng()*towerTints.length)].clone().multiplyScalar(.36+rng()*.18),crown=crownTints[i%4].clone().multiplyScalar(.42+rng()*.2);
    towerList.push({pos:[cx,baseY+h/2,cz],scl:[w,h,d],tint},{pos:[cx,baseY+h+.3,cz],scl:[w*1.1,.7,d*1.1],tint:crown},{pos:[cx,baseY+h*.52,cz],scl:[w*1.04,.45,d*1.04],tint:crown},{pos:[cx,baseY+h+2.1,cz],scl:[w*.58,3.2,d*.58],tint});
    // A smaller inhabited tier and a projecting terrace make each silhouette
    // read as a stack of homes rather than a single box. Both sit on the roof.
    const tierW=w*.58,tierD=d*.58,tierY=baseY+h+.65;
    towerList.push({pos:[cx,tierY+.12,cz],scl:[w*.82,.24,d*.82],tint:crown});
    if(i%2===0){
      const annexW=w*.22,annexD=d*.28,annexH=2.0;
      towerList.push({pos:[cx+tierW*.26,tierY+annexH/2,cz],scl:[annexW,annexH,annexD],tint});
      towerList.push({pos:[cx+tierW*.26,tierY+annexH+.09,cz],scl:[annexW*1.12,.18,annexD*1.12],tint:crown});
    }
    const top=baseY+h+3.7,cap=Math.min(w,d)*.58;
    if(i%3===0||band===0)domeList.push({pos:[cx,top,cz],scl:[cap*.56,cap*.62,cap*.56],tint:crown});
    else if(i%3===1)spireList.push({pos:[cx,top+cap*.9,cz],scl:[cap*.6,cap*1.8,cap*.6],tint:crown});
    else towerList.push({pos:[cx,top+1.2,cz],scl:[cap*.5,2.4,cap*.5],tint},{pos:[cx,top+2.6,cz],scl:[cap*.66,.4,cap*.66],tint:crown});
  }
  const instanced=(geo:T.BufferGeometry,material:T.Material,list:Block[])=>{
    const im=own(new T.InstancedMesh(geo,material,Math.max(1,list.length)));
    list.forEach((item,idx)=>{pos.set(...item.pos);quat.identity();scl.set(...item.scl);mat.compose(pos,quat,scl);im.setMatrixAt(idx,mat);im.setColorAt(idx,item.tint);});
    im.count=list.length;im.frustumCulled=false;if(im.instanceColor)im.instanceColor.needsUpdate=true;metropolis.add(im);
  };
  instanced(towerGeo,towerMat,towerList);
  instanced(own(new T.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2)),crownMat,domeList);
  instanced(own(new T.ConeGeometry(1,1,8)),crownMat,spireList);

  // Animated Cascadas de Cempasúchil (Marigold Waterfalls) flanking the horizon
  const waterfallCount=260,waterfallPos=new Float32Array(waterfallCount*3);
  const wfAnchors=[[12,-154,112,42],[104,-154,112,42],[-12,-188,126,48],[128,-188,126,48]];
  const wfRipples:{mesh:T.Mesh;phase:number}[]=[];
  for(const [idx,[wx,wz,wTop,wHeight]] of wfAnchors.entries()){
    box(metropolis,obsidianMat,wx,wTop-wHeight-2,wz+5,14,3.2,10);
    mesh(metropolis,cylGeo,petalGlowMat,wx,wTop-wHeight-.2,wz+5,5.8,.4,4.2);
    const ripple=mesh(metropolis,own(new T.TorusGeometry(4.4,.18,6,28)),cityGlowMat,wx,wTop-wHeight+.35,wz+5);
    ripple.rotation.x=Math.PI/2;wfRipples.push({mesh:ripple,phase:idx*1.1});
  }
  const fillWaterfalls=(t:number)=>{
    for(let i=0;i<waterfallCount;i++){
      const wf=wfAnchors[i%wfAnchors.length],phase=((i/waterfallCount)*3+t*.32)%1;
      waterfallPos[i*3]=wf[0]+Math.sin(i*1.9+t*3)*1.8;waterfallPos[i*3+1]=wf[2]-phase*wf[3];waterfallPos[i*3+2]=wf[1]+phase*6.5;
    }
  };
  fillWaterfalls(0);
  const wfGeo=own(new T.BufferGeometry());wfGeo.setAttribute('position',new T.BufferAttribute(waterfallPos,3).setUsage(T.DynamicDrawUsage));
  const waterfalls=new T.Points(wfGeo,own(new T.PointsMaterial({map:softDot(),alphaTest:.01,color:'#ffad3b',size:1.65,transparent:true,opacity:.88,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
  waterfalls.name='Afterlife marigold waterfalls';waterfalls.frustumCulled=false;metropolis.add(waterfalls);

  const giantSculpt=createSculptedAlebrije(tealGlowMat,pinkGlowMat,petalGlowMat,6.2);
  const giantAlebrije=giantSculpt.group;giantAlebrije.name='Gran Alebrije Guardián';giantAlebrije.position.set(58,UNDERWORLD_Y+24,-128);metropolis.add(giantAlebrije);

  const afterlifeFireworks=[[-18,136,-180],[20,152,-205],[58,158,-195],[96,150,-200],[136,136,-180],[58,144,-240]].map((anchor,idx)=>{
    const dirs=Array.from({length:80},()=>{const az=rng()*Math.PI*2,z=rng()*2-1,s=Math.sqrt(1-z*z);return new T.Vector3(Math.cos(az)*s,z,Math.sin(az)*s);});
    const data=new Float32Array(dirs.length*3),geo=own(new T.BufferGeometry());
    geo.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
    const fMat=own(new T.PointsMaterial({color:['#ffd16e','#ff66ae','#54f0e0','#ffa238'][idx%4],...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:2.25,transparent:true,opacity:0,depthWrite:false,fog:false,blending:T.AdditiveBlending,toneMapped:false}));
    const pts=new T.Points(geo,fMat);pts.name=`Afterlife firework ${idx+1}`;pts.position.fromArray(anchor);pts.frustumCulled=false;metropolis.add(pts);
    return {dirs,data,geo,mat:fMat,pts,sphere:new T.Sphere(new T.Vector3(anchor[0],anchor[1],anchor[2]),48)};
  });
  const ascentSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y*.55,-66),56);
  const portalSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y+2,-104),14);
  const wfSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y-16,-162),110);
  const plazaPetalSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y+4,-124),26);
  const alebrijeSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y+24,-132),52);

  // Batch static pieces cleanly while skipping dynamic performers & arches
  const skipStatic=new Set<T.Object3D>([
    portalCrest,outerPortalRing,innerPortalRing,portalVeil,portalGlowDisc,
    recipient,burstHalo,afterCanopy,afterSpotBeam,
    afterlifeCrooner.g,leadGuitarist.g,pianist.g,...afterlifeBand.map(b=>b.m.g),
    ...plazaCalaveras.map(c=>c.c.g),...afterlifeCitizens.map(c=>c.c.g),
    ...afterlifeParade.map(a=>a.g),giantAlebrije,...pathRings,...wfRipples.map(r=>r.mesh),
    overlook,terrace,grandPlaza,portalGate,...pathGates,
    // The opera's grand drape parts on the performance timeline, so its two halves must survive the
    // plaza-wide merge below; merged into the static velvet batch they could never move again.
    ...theatre.curtainHalves,
  ]);
  root.traverse(o=>{if(o instanceof T.Mesh&&o.material===p.flame)skipStatic.add(o);});
  const mergeStaticContainer=(container:T.Object3D)=>{
    container.updateMatrixWorld(true);
    const invContainer=new T.Matrix4().copy(container.matrixWorld).invert();
    const batches=new Map<T.Material,{geos:T.BufferGeometry[];meshes:T.Mesh[]}>();
    const visit=(node:T.Object3D)=>{
      for(const ch of [...node.children]){
        if(skipStatic.has(ch))continue;
        if(ch instanceof T.Mesh&&!(ch instanceof T.InstancedMesh)&&!Array.isArray(ch.material)){
          let entry=batches.get(ch.material);if(!entry){entry={geos:[],meshes:[]};batches.set(ch.material,entry);}
          const localM=new T.Matrix4().multiplyMatrices(invContainer,ch.matrixWorld);
          const geo=ensureIndexed(cloneGeometry(ch.geometry).applyMatrix4(localM));
          for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')geo.deleteAttribute(k);
          entry.geos.push(geo);entry.meshes.push(ch);
        }else if(ch.children.length)visit(ch);
      }
    };
    visit(container);
    for(const [material,entry] of batches){
      if(entry.meshes.length<2){entry.geos.forEach(g=>g.dispose());continue;}
      const merged=mergeGeometries(entry.geos,false);entry.geos.forEach(g=>g.dispose());
      if(!merged)continue;
      entry.meshes.forEach(m=>m.removeFromParent());
      const m=new T.Mesh(own(merged),material);m.castShadow=false;m.receiveShadow=false;container.add(m);
    }
  };
  for(const c of [overlook,terrace,grandPlaza,metropolis,portalGate,...pathGates])mergeStaticContainer(c);
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});

  const underworldFlames:{mesh:T.Mesh;baseScl:T.Vector3;baseY:number;phase:number}[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh&&o.material===p.flame)underworldFlames.push({mesh:o,baseScl:o.scale.clone(),baseY:o.position.y,phase:Math.abs(o.position.x*4.7+o.position.z*8.1)});});

  const districts=createAfterlifeDistricts(root,p);
  const connections=createMemoryConnections(root);
  const places=afterlifePlaces;
  const actorSpaces=[...theatre.spaces,{g:recipient,radius:.55},...afterlifeCitizens.map(c=>({g:c.c.g,radius:.42})),...plazaCalaveras.map(c=>({g:c.c.g,radius:.48})),...afterlifeParade.map(c=>({g:c.g,radius:c.kind==='float'?1.35:c.kind==='mojiganga'?.72:.42}))];
  const spacePoint=new T.Vector3(),personalSpaces=actorSpaces.map(a=>({x:0,y:0,z:0,radius:a.radius}));
  let activeEscortProgress=0,musicEnergy=0,lastCrowdTime=0,curtainSeen=0;
  // Visit-anchored show timing, in resident seconds; see the curtain block below.
  let hallEnter:number|null=null,showStart:number|null=null;
  /** Seconds the visitor may stand in the hall before the curtain parts without them sitting down. */
  const HALL_DWELL=10;
  // Distant plaza crowds and parade figures draw as one baked mesh each.
  const crowdLod=createCrowdLod(root);let lodDetail=1;
  // What the visitor has made at each stop; built after batching so the pieces stay individually changeable.
  const activityProps=createAfterlifeActivityProps(root,p);let lanternGiven=false,givenEase=0;

  return {
    root,
    terraceBounds:{x:58,z:-104,radius:9.8,floorY:UNDERWORLD_EYE_Y},
    plazaBounds:{x:58,z:-126,radius:11.2,floorY:UNDERWORLD_EYE_Y},
    theatreFloor:operaFloorWorld,
    theatreSupport:operaSupportWorld,
    theatreCourt:operaCourtWorld,
    theatreSolids:[...operaWallSolids,operaStage,...operaCourtSolids].map(operaWorldRect),
    concertSpawn:{position:[...concertPosition] as [number,number,number],look:[...concertLook] as [number,number,number]},
    places,
    expandedPlaces:places,
    cityPlaces:places,
    setMusicEnergy(value:number){musicEnergy=value;connections.setMusicEnergy(value);},
    setConnection(value:number){connections.setEnergy(value);},
    setLanternName(name:string){drawCarriedName(name);recipient.userData.dedication=name;},
    setEscortProgress(value:number){activeEscortProgress=value;},
    npcSpaces(){actorSpaces.forEach((a,i)=>{a.g.getWorldPosition(spacePoint);personalSpaces[i].x=spacePoint.x;personalSpaces[i].y=spacePoint.y;personalSpaces[i].z=spacePoint.z;});return [...personalSpaces,...districts.spaces()];},
    recipientWorldPosition():[number,number,number]{return [58+recipient.position.x,UNDERWORLD_Y+recipient.position.y,recipient.position.z-104];},
    setVisible(visible:boolean){root.visible=visible;},
    setDetail(value:number){lodDetail=value;},
    /** Show every stop's saved activity state: the lantern in Abuela's hands, the loaf, the banners and the rest. */
    setActivities(states:Record<string,Record<string,unknown>>){const terrace=states.terrace??{};lanternGiven=terrace.given===true;if(lanternGiven&&typeof terrace.name==='string'&&terrace.name){drawCarriedName(terrace.name);recipient.userData.dedication=terrace.name;}activityProps.apply(states);},
    get lanternGiven(){return lanternGiven;},
    setPrewarm(active:boolean){
      root.visible=true;metropolis.visible=active;burstHalo.visible=active;
      afterlifeFireworks.forEach(f=>{f.pts.visible=active;});crowdLod.setPrewarm(active);
    },
    update(time:number,motion:boolean,receive:number,worldReveal:number,portalPulse=0,horizonReveal=worldReveal,cameraPos?:T.Vector3,escortProgress=activeEscortProgress,frustum?:T.Frustum,residentTime=time){
      if(!root.visible)return;
      crowdLod.update(cameraPos,lodDetail,.55);
      activityProps.update(residentTime,motion);
      const npcDt=Number.isFinite(residentTime)?Math.min(.08,Math.max(0,residentTime-lastCrowdTime)):0;if(Number.isFinite(residentTime))lastCrowdTime=residentTime;
      connections.update(time,cameraPos,horizonReveal);
      if(cameraPos)districts.update(residentTime,motion,cameraPos,frustum);
      metropolis.visible=horizonReveal>.01;
      // One local light serves the whole realm and must reach surfaces wherever the visitor is. It is the
      // marquee lantern over the opera door; while the visitor is at or inside the Gran Mercado it becomes
      // the hall chandelier, fading between the two so the light is never visibly in two places at once.
      // tests/phase12-presentation-polish.test.mjs pins that the realm never uses more than one PointLight.
      const hallShare=cameraPos?districts.mercado.lightShare(cameraPos):0,marqueeLight=24+receive*22+worldReveal*24+musicEnergy*8;
      if(hallShare>.5){terraceLight.position.copy(districts.mercado.lamp);terraceLight.distance=30;terraceLight.intensity=44*(hallShare*2-1);}
      else{terraceLight.position.copy(marqueeLightPosition);terraceLight.distance=115;terraceLight.intensity=marqueeLight*(1-hallShare*2);}
      portalShimmerMat.opacity=.12+portalPulse*.18;portalAuraMat.opacity=.08+portalPulse*.12;
      portalVeil.scale.setScalar(1+portalPulse*.14);portalGlowDisc.scale.setScalar(1+portalPulse*.22);
      if(escortProgress>0.005){
        const walk=underworldRecipientWalk(escortProgress);
        elder.setSeated(walk.arrived);
        recipient.position.set(walk.x-58,(walk.y-UNDERWORLD_Y)+(motion&&!walk.arrived?Math.abs(Math.sin(time*5.2))*.035:0),walk.z+104);
        recipient.rotation.y=walk.yaw;carriedLantern.visible=true;
        // Carried out to her left and forward, not centred on her spine. In the centre it was completely
        // hidden by her own back from the camera that follows her: measured at progress 0.2, 0.5 and 0.8,
        // the sight line from the follow camera to the lantern hit her body every time, so the lantern
        // the whole story is about was never actually on screen during the walk. Offset to the side it
        // clears her silhouette from behind, and her hands still frame it.
        carriedLantern.scale.setScalar(.8);
        carriedLantern.position.set(walk.arrived?-.16:-.46,(walk.arrived?.92:1.10)+(motion?Math.sin(time*3.2)*.02:0),.30);
        for(let side=0;side<2;side++){rArms[side].rotation.x=-.92;rArms[side].rotation.z=(side===0?-1:1)*.06;rElbows[side].rotation.x=-.68;}
        head.rotation.x=walk.arrived?-.06+Math.sin(time*2)*.04:0;
        torso.rotation.z=walk.arrived?Math.sin(time*2.2)*.045:Math.sin(time*5.2)*.03;
      }else{
        elder.setSeated(false);
        recipient.position.set(0,.06,.8);recipient.rotation.y=0;
        // Once the visitor hands over the lantern she keeps it in both hands, here on the terrace.
        givenEase=motion?T.MathUtils.clamp(givenEase+(lanternGiven?1:-1)*npcDt*1.6,0,1):lanternGiven?1:0;const held=givenEase*givenEase*(3-2*givenEase);
        // Held at waist height so her face stays clear above it.
        carriedLantern.visible=held>.01;carriedLantern.scale.setScalar(Math.max(.001,held*.8));carriedLantern.position.set(0,.9+(motion?Math.sin(time*3.2)*.02:0),.46);
        const reach=Math.sin(Math.min(1,receive/.65)*Math.PI/2),hug=Math.max(0,(receive-.65)/.35);
        for(let side=0;side<2;side++){const sign=side===0?-1:1;rArms[side].rotation.x=T.MathUtils.lerp(-.25-reach*1.05+hug*.35,-.5,held);rArms[side].rotation.z=sign*T.MathUtils.lerp(.14-.10*hug,.06,held);rElbows[side].rotation.x=T.MathUtils.lerp(-.25-.45*hug,-.85,held);}
        head.rotation.x=-.12*(1-receive)+.08*hug-.1*held;torso.rotation.x=.06*hug*(1-held);torso.rotation.z=held*Math.sin(time*1.6)*.02;
      }
      const haloPhase=Math.max(0,(receive-.55)/.45);burstHalo.visible=haloPhase>.01;
      if(burstHalo.visible){
        burstHalo.scale.setScalar(.3+haloPhase*2.4);sparkMat.opacity=(1-haloPhase*.55)*haloPhase*.95;
        for(let i=0;i<sparkCount;i++){const s=sparkSeeds[i],rad=s.r*(.2+haloPhase*2.6);sparkData[i*3]=Math.cos(s.a+time*.6)*rad;sparkData[i*3+1]=s.y*haloPhase+.35;sparkData[i*3+2]=Math.sin(s.a+time*.6)*rad;}
        sparkGeo.attributes.position.needsUpdate=true;
      }else sparkMat.opacity=0;
      // Visibility must follow the camera even when animation is disabled.
      // Otherwise looking away and back can leave scenery missing until motion resumes.
      waterfalls.visible=!frustum||frustum.intersectsSphere(wfSphere);
      giantAlebrije.visible=!frustum||frustum.intersectsSphere(alebrijeSphere);
      for(const f of afterlifeFireworks)f.pts.visible=(!frustum||frustum.intersectsSphere(f.sphere))&&f.mat.opacity>.001;
      // The grand drape parts on the performance timeline, and like visibility above it is applied
      // BEFORE the reduced-motion gate. Driving it only inside the animated branch would leave a
      // visitor who has turned motion off staring at a closed curtain for the whole visit, with the
      // performance never revealed at all. With motion off the drape is held fully open instead of
      // animating: the show is visible, nothing moves.
      // The curtain is anchored to the visit, not to the world clock: it parts once the visitor has taken
      // their reserved seat (or has been in the hall for HALL_DWELL seconds), and closes again on leaving.
      // A score cycle running on world time would open the drape at an arbitrary moment - the visitor can
      // arrive while the cycle is at the fall - so the reveal would be missed. The show timeline still
      // sets the pace of the drape (RAISE_BARS at the score tempo) and of the whole company.
      // The drape is anchored to the visit, not to the world clock. A score cycle running on world time
      // reaches its fall at an arbitrary moment, so a visitor could sit down to a curtain that was
      // already shutting and miss the reveal entirely. Instead the drape parts `curtainFor(showSeconds)`
      // after the visitor takes their seat - or after they have stood in the hall for HALL_DWELL seconds
      // without sitting, or as soon as the company has been walked to the seats - and the show timeline
      // still sets the pace (RAISE_BARS at the score tempo) and drives the whole performance.
      //
      // `showSeconds` is measured in the world's own resident time rather than accumulated frame deltas,
      // so it does not depend on how often update() happens to be called: a paused tab, a slow frame or
      // a test sampling at 5 s intervals all give the same reveal.
      const performed=escortProgress>=0.999;
      const inHall=!!cameraPos&&Math.abs(cameraPos.x-58)<9.8&&cameraPos.z<-114.8&&cameraPos.z>-137.2&&cameraPos.y<93;
      const seated=inHall&&Math.hypot(cameraPos!.x-concertPosition[0],cameraPos!.z-concertPosition[2])<1.2;
      if(inHall&&hallEnter===null)hallEnter=residentTime;
      if(!inHall)hallEnter=null;
      const inHallLong=inHall&&hallEnter!==null&&residentTime-hallEnter>=HALL_DWELL;
      const cued=performed||seated||inHallLong;
      if(cued&&showStart===null)showStart=residentTime;
      if(!cued)showStart=null;
      const showSeconds=showStart===null?0:Math.max(0,residentTime-showStart);
      if(cameraPos){
        // With Motion off the drape is held fully open rather than animating: the show is visible,
        // nothing moves, and a visitor who turned animation off is not left staring at a shut curtain.
        curtainSeen=theatre.openCurtain(!motion?1:inHall||performed?curtainFor(showSeconds):operaScoreAt(time).curtain);
      }else curtainSeen=theatre.openCurtain(motion?operaScoreAt(time).curtain:1);
      if(!motion)return;
      if(!cameraPos||cameraPos.y>UNDERWORLD_Y-18){
        underworldFlames.forEach(f=>{
          const w=Math.sin(time*7.5+f.phase);
          f.mesh.scale.set(f.baseScl.x*(1+Math.cos(time*6.2+f.phase)*.07),f.baseScl.y*(1+w*.17),f.baseScl.z*(1-Math.cos(time*6.2+f.phase)*.05));
          f.mesh.position.y=f.baseY+(f.mesh.scale.y-f.baseScl.y)*.55;
        });
      }
      if(!frustum||frustum.intersectsSphere(ascentSphere)){fillAscent((time*.11)%1);ascentGeo.attributes.position.needsUpdate=true;}
      if(!frustum||frustum.intersectsSphere(portalSphere)){
        fillPortalMotes(time);portalMoteGeo.attributes.position.needsUpdate=true;
        fillStream((time*.035)%1);streamGeo.attributes.position.needsUpdate=true;
      }
      outerPortalRing.rotation.z=time*.42;innerPortalRing.rotation.z=-time*.65;
      pathRings.forEach((ring,idx)=>{ring.rotation.z=time*(idx%2?.45:-.45)+idx;});
      if(receive<.1){torso.rotation.z=Math.sin(time*1.3)*.03;rArms[1].rotation.z=.22+Math.sin(time*2.2)*.08;}
      if(!metropolis.visible)return;
      if(!frustum||frustum.intersectsSphere(wfSphere)){
        waterfalls.visible=true;fillWaterfalls(time);wfGeo.attributes.position.needsUpdate=true;
        wfRipples.forEach(rp=>{rp.mesh.scale.setScalar(.75+((time*.55+rp.phase)%1)*.85);});
      }else waterfalls.visible=false;
      // The company plays to the score's beat rather than to the world clock. Every rate below was an
      // arbitrary rad/s with no common pulse - the pianist's arms at time*5, the singer's jaw at
      // time*8.1, the band at time*2 and time*3.5 - so nothing on stage agreed with anything else, and
      // none of it could follow a track. Each has been converted to the nearest number of BEATS that
      // divides the cycle's 160 beats exactly, which keeps every movement periodic over the show (so
      // the cycle wraps without a jump) and re-times the whole company when the tempo changes. The
      // amplitudes are untouched: this locks the timing, it does not redraw the performance.
      const score=operaScoreAt(time);
      /** Angle for a movement repeating every `beats` beats, optionally offset per performer. */
      const mus=(beats:number,offset=0)=>beatAngle(score.cycle,beats,offset);
      pianist.torso.rotation.z=Math.sin(mus(8))*.02;pianist.head.rotation.x=.15+Math.sin(mus(5))*.025;
      pianist.arms.forEach((arm,i)=>{arm.rotation.x=-1.4+Math.sin(mus(2,i))*.035;pianist.elbows[i].rotation.x=-.5+Math.sin(mus(1,i))*.06;});
      afterlifeCrooner.torso.rotation.z=Math.sin(mus(8))*.06;afterlifeCrooner.torso.rotation.y=Math.sin(mus(10))*.16;
      afterlifeCrooner.head.rotation.x=-.08+Math.sin(mus(4))*.06;
      // The jaw vibrato is one cycle per beat, so the singer's mouth moves with the pulse; musicEnergy
      // still opens it further when real audio is playing.
      if(afterlifeCrooner.jaw){afterlifeCrooner.jaw.position.y=-.012-(.5+.5*Math.sin(mus(1)))*(.012+musicEnergy*.016);afterlifeCrooner.jaw.rotation.x=(.5+.5*Math.sin(mus(1)))*.08;}
      afterlifeCrooner.arms[0].rotation.x=-.72+Math.sin(mus(8))*.12;afterlifeCrooner.elbows[0].rotation.x=-.64;afterlifeCrooner.arms[1].rotation.x=-.50+Math.cos(mus(10))*.18;afterlifeCrooner.elbows[1].rotation.x=-.48+Math.sin(mus(10))*.10;if(afterlifeCrooner.skirt)afterlifeCrooner.skirt.rotation.z=Math.sin(mus(8)-.4)*.025;
      leadGuitarist.torso.rotation.z=Math.sin(mus(5))*.05;leadGuitarist.arms[1].rotation.x=-.78+Math.sin(mus(1))*.22;
      afterlifeBand.forEach((b,bi)=>{
        b.m.torso.rotation.z=Math.sin(mus(5,bi))*.05;b.m.head.rotation.x=Math.sin(mus(2,bi))*.06;
        b.m.arms[0].rotation.x=-.85+Math.sin(mus(4,bi))*.12;b.m.arms[1].rotation.x=-.78+Math.cos(mus(2,bi))*.20;
      });
      plazaCalaveras.forEach(({c,baseX,baseZ,phase})=>{
        // The dance is the score's four phrases, held at the entrance tableau while the drape is shut, so
        // the company faces the house and is in position for the reveal rather than mid-turn behind it.
        const pose=theatreDancePose(time,phase);
        // While the drape is still shut the company holds the phrase's opening position: travel, turn and
        // footwork are scaled by how far the drape has parted, so nobody is caught mid-turn behind a
        // curtain that is about to open. `theatreDancePose` carries only the fields the dance uses -
        // reading an invented one (`pose.bow`) is how a NaN quaternion got into a dancer's rig.
        const live=curtainSeen;
        c.g.position.set(baseX+pose.dx*live,.82+pose.rise*live,baseZ+pose.dz*live);
        c.g.rotation.y=pose.yaw*live;c.torso.rotation.z=pose.sway;c.head.rotation.y=pose.head*live;
        c.arms[0].rotation.z=pose.leftArm*live;c.arms[1].rotation.z=pose.rightArm*live;
        c.arms[0].rotation.x=-.24;c.arms[1].rotation.x=-.24;
        c.elbows[0].rotation.x=pose.elbow;c.elbows[1].rotation.x=pose.elbow;
        stepLegs(c,pose.step*live,.14,.7);
        if(c.skirt){c.skirt.rotation.z=pose.skirt;c.skirt.rotation.y=-pose.yaw*.32;}
      });
      poseAfterlifeParade(time);
      afterlifeCitizens.forEach((cit,ci)=>{
        const dt=time+cit.phase,look=cit.attention.update(npcDt,cameraPos??new T.Vector3(1000,0,1000));
        cit.greet=look.wave;
        cit.c.g.rotation.y=cit.baseRot+look.headYaw*.18;
        cit.c.head.rotation.y=look.headYaw*.82;cit.c.head.rotation.x=look.headPitch;
        cit.c.torso.rotation.z=Math.sin(dt*.8)*.018;cit.c.arms[0].rotation.x=-.28+Math.sin(dt*1.1)*.08;
        cit.c.arms[1].rotation.x=-.25-cit.greet*(1.05+Math.sin(time*5+ci)*.12);
        cit.c.elbows[1].rotation.x=-.2-cit.greet*(.75+Math.sin(time*5+ci)*.25);cit.c.elbows[0].rotation.x=-.22+Math.sin(dt*1.1)*.06;cit.c.torso.rotation.y=Math.sin(dt*.45)*.05;
      });
      poseAfterFlags(time);towerMat.uniforms.time.value=time;
      if(!frustum||frustum.intersectsSphere(plazaPetalSphere)){fillPlazaPetals(time);plazaPetalGeo.attributes.position.needsUpdate=true;}
      giantAlebrije.visible=!frustum||frustum.intersectsSphere(alebrijeSphere);
      if(giantAlebrije.visible){
        const ga=time*.28;
        giantAlebrije.position.set(58+Math.sin(ga)*34,UNDERWORLD_Y+24+Math.sin(ga*2)*5.5,-132+Math.sin(ga*2)*12);
        giantAlebrije.rotation.y=Math.atan2(Math.cos(ga)*34,Math.cos(ga*2)*24);
        giantSculpt.wings[0].rotation.z=-.18+Math.sin(time*3.4)*.45;giantSculpt.wings[1].rotation.z=.18-Math.sin(time*3.4)*.45;
        giantSculpt.tail.rotation.y=Math.sin(time*2.6)*.22;
      }
      afterlifeFireworks.forEach((f,index)=>{
        if(frustum&&!frustum.intersectsSphere(f.sphere)){f.pts.visible=false;return;}
        const frame=fireworkFrame(time*1.15,index);f.pts.visible=frame.opacity>.001;f.mat.opacity=frame.opacity*1.2;
        if(!f.pts.visible)return;const scale=frame.radius*4.4;
        f.dirs.forEach((d,i)=>{f.data[i*3]=d.x*scale;f.data[i*3+1]=(frame.y-16)*1.4+d.y*scale;f.data[i*3+2]=d.z*scale;});
        f.geo.attributes.position.needsUpdate=true;
      });
    },
    dispose(){releaseCharacterLife(root);activityProps.dispose();elder.dispose();theatre.dispose();districts.dispose();connections.dispose();root.removeFromParent();disposables.forEach(d=>d.dispose());},
  };
}
