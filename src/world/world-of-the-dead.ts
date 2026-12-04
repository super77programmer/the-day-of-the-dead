import {releaseCharacterLife} from './anatomy';
import {softDot} from './glow';
import {stepLegs} from './character-motion';
import {theatreDancePose,beatAngle} from './theatre-performance.mjs';
import {operaScoreAt,arrivalCurtain} from './opera-score.mjs';
import {createRememberedElder} from './remembered-elder';
import {afterlifePlaces} from './afterlife-places.mjs';
import {galleryPendant,guardianFlightStart,concertPosition,concertLook,concertParadePose} from './afterlife-concert.mjs';
import {afterlifePose} from './afterlife-layout.mjs';
import {nightLightPulse} from './living-plaza.mjs';
import {AFTERLIFE_PRACTICAL_FLOOR} from './lighting';
import {buildInstancedStreetCrowd,generateAfterlifeCrowdSpecs} from './street-crowd-extra';
import {createResidentAttention} from './npc-behavior.mjs';
import {createCrowdLod} from './crowd-lod';
import {operaFloorWorld,operaCourtWorld,operaWorldRect,operaWallSolids,operaCourtSolids,operaStage,operaSupportWorld,operaExterior} from './opera-layout.mjs';
import {createAfterlifeTheatre} from './afterlife-theatre';
import {createAfterlifeDistricts} from './afterlife-districts';
import * as T from 'three';
import {petalCarpet,pomScatter} from './flora';
import {addSkull,pelvisGeo,torsoGeo,sleeveGeo,boneForearmGeo,boneHandGeo,trouserThighGeo,trouserShinGeo,shoeGeo,skirtGeo,skirtBandGeo,shawlGeo,sombreroGeo,hatBandGeo} from './anatomy';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {random,paperTexture} from './materials';
import {createFacadeMaterial,createArchitectureKit,archWallGeo,archFrameGeo} from './architecture';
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
export function createWorldOfTheDead(scene:T.Scene,p:Palette,options:{density?:{crowd?:number;particles?:number;effects?:number}}={}){
  // Density multipliers come from the quality preset; adaptive leaves every count unchanged.
  const localDensity={crowd:options.density?.crowd??1,particles:options.density?.particles??1,effects:options.density?.effects??1};
  const root=new T.Group();root.name='World of the Dead';root.visible=false;scene.add(root);
  const metropolis=new T.Group();metropolis.name='World of the Dead metropolis';root.add(metropolis);
  const rng=random(2026);
  const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,10,8),cylGeo=new T.CylinderGeometry(1,1,1,12),planeGeo=new T.PlaneGeometry(.62,.46);
  const disposables:{dispose():void}[]=[boxGeo,sphereGeo,cylGeo,planeGeo];
  const own=<D extends {dispose():void}>(d:D):D=>{disposables.push(d);return d;};

  // Lane 09 — persistent lighting state: the realm's single budgeted practical
  // starts at its steady floor (not 0), so every afterlife environment is lit
  // before it becomes visible — including frames taken before the first update.
  // The reveal terms in `update` only add warmth on top of this floor.
  const terraceLight=new T.PointLight('#ffbe66',AFTERLIFE_PRACTICAL_FLOOR,102,1.18);terraceLight.name='Afterlife shared practical';terraceLight.position.set(58,UNDERWORLD_Y+6.2,-115);root.add(terraceLight);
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
  const pathRings:T.Mesh[]=[];const pathGateSections:T.Group[]=[];
  for(const [index,u] of [.18,.38,.58,.78,.96].entries()){
    // Neighbouring arches share geometry batches, with separate lower and
    // upper bounds so the far end of the crossing can still be culled.
    if(index===0||index===2){
      const section=new T.Group();section.name='Marigold crossing arch section';
      pathGateSections.push(section);root.add(section);
    }
    const pt=underworldBridgePoint(u);
    const gate=new T.Group();gate.position.set(pt.x,pt.y-1.35,pt.z);pathGateSections.at(-1)!.add(gate);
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
    if(sombrero){
      mesh(head,sombreroGeo,p.dark,0,.105,-.01);mesh(head,hatBandGeo,trim,0,.105,-.01);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;ball(head,trim,Math.cos(a)*.31,.125,Math.sin(a)*.31-.01,.012);}
    }
    const jawObj=head.getObjectByName("Performance jaw");batchRigid(head,jawObj?new Set([jawObj]):undefined);
    if(skirt)batchRigid(skirt);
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
    const a=i/16*Math.PI*2;if(Math.abs(Math.sin(a))<.42||(Math.abs(Math.sin(a))>.9&&Math.abs(Math.cos(a))<.3))continue;
    const rx=Math.cos(a)*9.6,rz=Math.sin(a)*9.6;
    cylinder(terrace,p.cream,rx,1.95,rz,.26,3.9);cylinder(terrace,p.gold,rx,3.92,rz,.36,.16);
    candle(terrace,p,rx*.92,.06,rz*.92,.36);flower(terrace,p,rx*.86,.16,rz*.86,.18,i%2?p.orange:p.pink);
  }
  box(terrace,petalGlowMat,0,.085,-2.6,3.1,.02,11.6);
  arch(terrace,p,0,0,7.8,5.6,6.1);
  for(let i=0;i<=16;i++){const a=i/16*Math.PI;flower(terrace,p,Math.cos(a)*2.8,4.15+Math.sin(a)*1.4,7.8,.22,i%3===0?p.pink:p.orange);}
  sign(terrace,'BIENVENIDO A CASA\nTeatro de los Recuerdos',0,5.25,7.95,3.8,.56,Math.PI);

  // Small candle memory shrine on Arrival Terrace east edge
  box(terrace,p.wood,4.6,.48,-3.55,2.8,.96,1.3);box(terrace,p.cloth,4.6,.98,-3.55,2.9,.05,1.38);
  for(let k=0;k<4;k++)candle(terrace,p,3.65+k*.62,1.02,-3.55,.32);
  for(let m=0;m<5;m++)flower(terrace,p,3.4+m*.60,1.04,-2.95,.14,m%2?p.orange:p.pink);

  // Remembered loved one waiting warmly on Arrival Terrace -> walks visitor's named lantern into the Grand Opera Auditorium!
  const elder=createRememberedElder(p),recipient=elder.group,torso=elder.torso,head=elder.head,rArms=elder.arms,rElbows=elder.elbows;recipient.position.set(0,.06,.8);terrace.add(recipient);
  const carriedLantern=new T.Group();carriedLantern.name='Carried remembered lantern';carriedLantern.position.set(0,1.18,.52);carriedLantern.visible=false;recipient.add(carriedLantern);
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

  // The 10x monumental opera house sits on obsidian foundations (Royal Foyer + 80 m × 106 m Main Hall), with the outdoor procession court to its west.
  // ── GRAND OPERA EXTERIOR: colonial theatre building with facade depth ──
  // Replaces the former obsidian foundation boxes and generic window barriers
  // with a believable theatre facade: portico, columns, doors, stairs, decorative motifs.
  const exterior=new T.Group();exterior.name='Gran Teatro de los Recuerdos · exterior';grandPlaza.add(exterior);
  const kit=createArchitectureKit(p);
  const theatrePlaster=kit.plaster('#e8dcc8');
  const theatreStone=kit.stone;
  const theatreRoof=kit.roof;
  const theatreGold=p.gold;
  const theatreDark=p.dark;

  // Main theatre building: two-storey lime-plastered facade, cantera stone base, tiled roof
  // Footprint: x -14..10.2 (foyer width), z -36..11.5 (foyer depth), wall top y=9.6
  box(exterior,theatrePlaster,0,9.6/2,-12.5+0.15,24.2,9.3,11.5+36.0-0.3);            // front + side walls merged
  box(exterior,theatreStone,0,0.55,-12.65+0.15,24.4,1.1,11.8+36.0-0.3);              // stone dado/base
  box(exterior,theatreRoof,0,9.6+0.22,-12.55,24.8,0.55,11.6+36.0-0.35);              // eaves slab
  kit.eave(exterior,0,9.6+0.30,-12.55+0.18,24.9,0,0.85);                             // front eave
  kit.eave(exterior,0,9.6+0.30,11.45-0.18,24.9,Math.PI,0.85);                         // back eave
  kit.eave(exterior,-12.1+0.15,9.6+0.30,-1.0,11.9,Math.PI/2,0.85);                    // west eave
  kit.eave(exterior,12.1-0.15,9.6+0.30,-1.0,-Math.PI/2,0.85);                         // east eave

  // Portico columns at the front entrance (four Tuscan cantera columns)
  for(const cx of operaExterior.columns){
    kit.column(exterior,cx,0.55,operaExterior.columnZ,5.2,0.24,theatreStone);
  }
  // Portico entablature across the columns
  box(exterior,theatreStone,0,5.9,operaExterior.columnZ,9.2,0.7,0.5);
  box(exterior,theatreGold,0,6.6,operaExterior.columnZ,9.6,0.2,0.55);

  // Front facade wall between/above columns with central doorway
  box(exterior,theatrePlaster,-7.1,9.6/2,operaExterior.columnZ-0.2,3.4,9.0,0.3);     // left wing wall
  box(exterior,theatrePlaster,7.1,9.6/2,operaExterior.columnZ-0.2,3.4,9.0,0.3);      // right wing wall
  box(exterior,theatrePlaster,0,9.6/2+4.6,operaExterior.columnZ-0.2,7.6,4.6,0.3);    // center wall above door

  // Main entrance doors under round stone arch (centred on x=0, z=front)
  mesh(exterior,archWallGeo(4.4,5.2,4.4,3.5,0.32),theatrePlaster,0,0,operaExterior.front+0.18);
  mesh(exterior,archFrameGeo(4.4,5.2,0.24,0.18),theatreGold,0,0,operaExterior.front+0.5);
  box(exterior,theatreDark,0,0.15,operaExterior.front+0.55,1.3,.04,1.0);             // door leaves
  box(exterior,p.stone,0,2.7,operaExterior.front+0.55,4.6,.18,.4);                    // keystone lintel
  box(exterior,p.stone,0,-0.1,operaExterior.front+0.2,4.8,.22,.6);                    // threshold

  // Entrance stairs: three wide flights rising from plaza to portico level
  const stairW=7.0,stairD=4.6,stairRise=0.16,stairGoing=0.28;
  const nStairTreads=Math.round(5.2/stairGoing);
  for(let i=1;i<=nStairTreads;i++){
    const sy=i*stairRise,sz=operaExterior.front+i*stairGoing;
    box(exterior,theatreStone,0,sy-stairRise/2,sz,stairW,stairRise,stairGoing);     // tread
    box(exterior,p.wood,0,sy+stairRise*0.02,sz,stairW*0.85,0.015,stairGoing*0.85);  // carpet runner
    if(i<nStairTreads)box(exterior,theatreStone,0,sy-stairRise-stairRise/2,sz,stairW,stairRise,stairGoing);
  }
  // Landing at portico level
  box(exterior,theatreStone,0,5.2,operaExterior.front+nStairTreads*stairGoing+0.6,stairW+1.0,0.5,2.0);
  box(exterior,p.wood,0,5.2+0.06,operaExterior.front+nStairTreads*stairGoing+0.6,stairW*0.9,0.02,1.8);

  // Marquee lantern above the door (point light lives in a drawn lantern body)
  const [mlX,mlY,mlZ]=operaExterior.marqueeLantern;
  const lantern=box(exterior,p.iron,mlX,mlY,mlZ+1.0,0.5,0.5,0.5);
  lantern.name='Opera marquee lantern';
  const lanternLight=new T.PointLight('#ffcf86',20,14,1.5);
  lanternLight.position.set(mlX,mlY,mlZ);
  exterior.add(lanternLight);
  root.add(lanternLight);

  // Gilded sign above the entrance
  sign(exterior,'TEATRO DE LOS RECUERDOS\\nGran Teatro de los Recuerdos',0,8.2,operaExterior.front-0.35,7.2,1.0);

  // Adjacent colonial buildings flanking the theatre (left = customs house, right = ticket office)
  // Left flanking building
  kit.rowHouse(exterior,{x:-19.5,y:0.55,z:-2.5,width:8.6,height:7.4,color:'#c45a82',variant:1});
  kit.rowHouse(exterior,{x:-10.6,y:0.55,z:-2.5,width:8.6,height:7.4,color:'#c45a82',variant:2});
  // Right flanking building
  kit.rowHouse(exterior,{x:13.0,y:0.55,z:-2.5,width:8.6,height:7.4,color:'#d97a4a',variant:0});
  kit.rowHouse(exterior,{x:21.9,y:0.55,z:-2.5,width:8.6,height:7.4,color:'#d97a4a',variant:3});

  // Decorative facade motifs: pilasters, cornices, window surrounds on the theatre flanks
  for(const fx of [-10.2,10.2]){
    kit.column(exterior,fx,4.0,-8.0,3.2,0.20,theatreStone);
    kit.wallLamp(exterior,fx,3.2,-8.0,0.45);
  }
  // Corner quoins on the main theatre facade
  for(const qx of [-12.1,12.1])for(const qy of [1.5,4.0,6.5]){
    box(exterior,theatreStone,qx,qy,-11.9,0.5,0.8,0.5);
  }
  // The gate immediately beside the court leads to the theatre foyer.
  arch(grandPlaza,p,-14.18,0,6.6,1.90,3.90,Math.PI/2);
  box(grandPlaza,p.gold,-14.19,4.03,6.6,.22,.14,2.38);
  // Parapets edge the outdoor court; east side meets the theatre's west door and north leaves x = -36..-26 open for Mirador de las Cascadas.
  box(grandPlaza,p.stone,-37.5,.5,-7.8,3,1,.24);
  box(grandPlaza,p.stone,-20.0,.5,-7.8,12,1,.24);
  box(grandPlaza,p.stone,-26.5,.5,7.8,25,1,.24);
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

  // Elevated Monumental Concert Stage (North end of the 10x auditorium, y = 2.0 m, z = -139..-102)
  const stageY=2.04;
  arch(grandPlaza,p,0,stageY,-114.5,20.0,14.5);
  for(let i=0;i<=28;i++){const a=i/28*Math.PI;flower(grandPlaza,p,Math.cos(a)*10.0,stageY+8.4+Math.sin(a)*5.5,-114.2,.36,i%3===0?p.pink:p.orange);}
  sign(grandPlaza,'TEATRO DE LOS RECUERDOS\nPlaza de los Ancestros',0,stageY+15.6,-113.8,10.5,1.4);
  const afterSpotBeam=new T.Mesh(own(new T.ConeGeometry(4.2,12.0,24,1,true)),own(new T.MeshBasicMaterial({color:'#ffcf86',transparent:true,opacity:.11,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
  afterSpotBeam.name='Afterlife stage spotlight beam';afterSpotBeam.position.set(0,stageY+6.0,-108.0);grandPlaza.add(afterSpotBeam);
  const sideSpotBeams:T.Mesh[]=[];
  for(const x of [-6.8,6.8]){const beam=mesh(grandPlaza,own(new T.ConeGeometry(2.6,11.5,16,1,true)),own(new T.MeshBasicMaterial({color:x<0?'#eec2ff':'#ffd195',transparent:true,opacity:.065,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})),x,stageY+5.8,-108.0);beam.name='Opera side stage light beam';sideSpotBeams.push(beam);}
  const theatre=createAfterlifeTheatre(grandPlaza,p);

  // Afterlife Concert Performers: Diva Singer + Lead Guitarist + Full 5-Piece Calavera Mariachi Band
  const afterlifeCrooner=calaveraActor(p.rose,p.gold,false,pinkGlowMat,true);
  afterlifeCrooner.g.name='Afterlife opera singer';afterlifeCrooner.g.position.set(0,stageY,-108.0);grandPlaza.add(afterlifeCrooner.g);
  cylinder(afterlifeCrooner.torso,p.rose,0,.52,0,.34,.66);
  cylinder(grandPlaza,p.gold,0,stageY+.70,-107.35,.02,1.4);ball(grandPlaza,p.cream,0,stageY+1.42,-107.35,.045);

  const leadGuitarist=calaveraActor(p.dark,p.gold,true,cityGlowMat);
  leadGuitarist.g.name='Afterlife lead guitarist';leadGuitarist.g.position.set(-1.55,stageY,-108.3);grandPlaza.add(leadGuitarist.g);
  const leadGuitar=new T.Group();leadGuitar.position.set(0,1.02,.25);leadGuitar.rotation.z=.26;leadGuitarist.torso.add(leadGuitar);
  ball(leadGuitar,p.white,0,-.04,0,.20,.24,.065);ball(leadGuitar,p.white,0,.18,0,.14,.17,.058);
  ball(leadGuitar,p.gold,0,-.04,.065,.12,.14,.012);ball(leadGuitar,p.dark,0,.06,.068,.062,.062,.01);
  box(leadGuitar,p.cream,-.18,.34,.02,.055,.46,.032).rotation.z=.68;
  box(leadGuitar,p.gold,-.36,.48,.02,.10,.13,.036).rotation.z=.68;
  leadGuitarist.arms[0].rotation.x=-.85;leadGuitarist.arms[1].rotation.x=-.78;

  const afterlifeBand=[
    {x:-3.15,z:-108.8,rot:.16,inst:'violin'},
    {x:1.65,z:-108.4,rot:-.16,inst:'trumpet'},
    {x:3.15,z:-108.9,rot:-.22,inst:'guitarron'},
    {x:-4.25,z:-109.2,rot:.25,inst:'accordion'},
  ].map(b=>{
    const m=calaveraActor(p.dark,p.gold,true);m.g.name='Afterlife mariachi musician';m.g.position.set(b.x,stageY,b.z);m.g.rotation.y=b.rot;grandPlaza.add(m.g);
    if(b.inst==='violin'){ball(m.torso,p.woodLight,-.14,1.25,.24,.10,.13,.04);}
    else if(b.inst==='trumpet'){cylinder(m.torso,p.gold,.22,1.26,.38,.04,.38).rotation.x=Math.PI/2;}
    else if(b.inst==='guitarron'){ball(m.torso,p.terra,.04,1.0,.30,.24,.26,.12);}
    else{box(m.torso,p.rose,0,1.12,.26,.22,.22,.14);}
    return {m,inst:b.inst};
  });

  const pianist=calaveraActor(p.dark,p.gold,true);
  pianist.g.name='Opera pianist';pianist.g.position.set(6.15,stageY,-107.25);pianist.g.rotation.y=Math.PI;
  pianist.torso.position.y=-.36;
  for(const arm of pianist.arms)arm.rotation.x=-1.4;
  for(const elbow of pianist.elbows)elbow.rotation.x=-.5;
  for(const leg of pianist.legs){leg.position.y-=.36;leg.rotation.x=-Math.PI/2;}
  for(const knee of pianist.knees)knee.rotation.x=Math.PI/2;
  grandPlaza.add(pianist.g);

  // 4 Synchronized Stage Choreographers + 2 Harmony Backup Vocalists on stage
  const plazaCalaveras=[
    {x:-3.8,z:-105.4,col:p.pink,hat:false,phase:0},
    {x:3.8,z:-105.4,col:p.paperTeal,hat:false,phase:1.6},
    {x:-5.5,z:-104.7,col:p.ochre,hat:true,phase:3.1},
    {x:5.5,z:-104.7,col:p.purple,hat:false,phase:4.7},
  ].map(d=>{
    const c=calaveraActor(d.col,p.gold,d.hat);c.g.name='Afterlife plaza dancer';c.g.position.set(d.x,stageY,d.z);grandPlaza.add(c.g);
    return {c,baseX:d.x,baseZ:d.z,phase:d.phase};
  });

  const backupVocalists=[-2.2,2.2].map((vx,idx)=>{
    const v=calaveraActor(idx===0?p.purple:p.teal,p.gold,false,pinkGlowMat,true);
    v.g.name='Afterlife harmony vocalist';v.g.position.set(vx,stageY,-107.65);v.g.rotation.y=vx<0?.16:-.16;grandPlaza.add(v.g);
    cylinder(grandPlaza,p.gold,vx,stageY+.68,-107.15,.018,1.35);ball(grandPlaza,p.cream,vx,stageY+1.38,-107.15,.04);
    return {v,idx};
  });

  // Twin formal Opera House Ushers flanking the entrance red carpet (outside x = -2.2..+2.2 doorway)
  const theatreUshers=[-3.25,3.25].map((ux,idx)=>{
    const u=calaveraActor(p.dark,p.gold,true,cityGlowMat);
    u.g.name='Afterlife opera usher';u.g.position.set(ux,.08,13.2);u.g.rotation.y=ux<0?.35:-.35;grandPlaza.add(u.g);
    box(u.elbows[1],p.cream,0,-.22,.08,.18,.24,.025);
    return {u,idx,baseRot:ux<0?.35:-.35};
  });

  // Lively Procession Court spectators & plaza musicians cheering beside the auditorium (clear of parade lanes)
  const courtSpectators=[
    {x:-26.5,z:5.6,rot:Math.PI,col:p.rose,hat:false,prop:'lantern',phase:.2},
    {x:-24.5,z:5.6,rot:Math.PI*.9,col:p.teal,hat:true,prop:'trumpet',phase:1.4},
    {x:-28.5,z:-5.4,rot:0.15,col:p.ochre,hat:true,prop:'cheer',phase:2.5},
    {x:-24.5,z:-5.4,rot:-0.15,col:p.purple,hat:false,prop:'cheer',phase:3.7},
  ].map(cfg=>{
    const actor=calaveraActor(cfg.col,p.gold,cfg.hat);
    actor.g.name='Afterlife procession court spectator';
    actor.g.position.set(cfg.x,.08,cfg.z);actor.g.rotation.y=cfg.rot;grandPlaza.add(actor.g);
    if(cfg.prop==='lantern'){cylinder(actor.elbows[1],p.gold,0,-.22,.08,.07,.16);ball(actor.elbows[1],cityGlowMat,0,-.22,.08,.06,.08,.06);}
    else if(cfg.prop==='trumpet'){cylinder(actor.torso,p.gold,.20,1.26,.34,.04,.34).rotation.x=Math.PI/2;}
    batchRigid(actor.elbows[1]);
    batchRigid(actor.g,new Set([actor.torso]));
    return {actor,...cfg};
  });
  for(const stationary of [afterlifeCrooner,...afterlifeBand.map(b=>b.m),...backupVocalists.map(b=>b.v),...theatreUshers.map(u=>u.u)]){
    batchRigid(stationary.g,new Set([stationary.torso]));
  }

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
  const towerList:Block[]=[],domeList:Block[]=[],spireList:Block[]=[],footings:Block[]=[];
  const foundationTints=['#2c223d','#3e2b47','#43324c'].map(c=>new T.Color(c));
  function anchorTower(cx:number,cz:number,base:number,width:number,depth:number,i:number){
    // A projecting stone seat and solid foundation connect every tower to the lower city.
    const tint=foundationTints[i%foundationTints.length];
    footings.push({pos:[cx,(base+7)/2,cz],scl:[width*1.12,base-7,depth*1.12],tint});
    footings.push({pos:[cx,base-.37,cz],scl:[width*1.24,.74,depth*1.24],tint:foundationTints[(i+1)%foundationTints.length]});
  }
  for(let i=0;i<180;i++){
    const band=i%4,angle=(-0.9+i*0.031%1.8)*1.12;
    const radius=164+band*56+rng()*44;
    const cx=58+Math.sin(angle)*radius*1.18,cz=-156-Math.cos(angle)*radius;
    const baseY=32+band*12+rng()*10,w=6.5+rng()*9.5,d=6.5+rng()*9.5,h=18+band*12+rng()*34;
    const tint=towerTints[Math.floor(rng()*towerTints.length)].clone().multiplyScalar(.36+rng()*.18),crown=crownTints[i%4].clone().multiplyScalar(.42+rng()*.2);
    anchorTower(cx,cz,baseY,w,d,i);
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
  // Mid-ground illuminated Metropolis avenues, tiered colonial towers, & marigold viaduct sky-bridges (+0 draw calls!)
  for(const [mx,mz,mw,md,mh,ci] of [
    [-22,-225,11,11,34,0],[-38,-248,13,11,42,1],[-6,-270,12,12,38,2],[128,-220,11,11,36,3],[144,-248,13,11,44,0],[124,-272,12,12,40,1],
    [22,-282,12,12,44,2],[58,-295,15,14,50,3],[92,-282,12,12,44,0],[-46,-205,11,10,30,2],[162,-205,11,10,30,1],
    [-68,-265,14,12,46,3],[182,-265,14,12,46,2],[38,-325,14,14,52,1],[82,-325,14,14,52,0],
  ] as const){
    const baseY=62,tint=towerTints[ci%towerTints.length].clone().multiplyScalar(.45),crown=crownTints[ci%4].clone().multiplyScalar(.62);
    anchorTower(mx,mz,baseY,mw,md,ci);
    towerList.push({pos:[mx,baseY+mh/2,mz],scl:[mw,mh,md],tint},{pos:[mx,baseY+mh+.4,mz],scl:[mw*1.12,.8,md*1.12],tint:crown},{pos:[mx,baseY+mh+2.2,mz],scl:[mw*.56,3.4,md*.56],tint});
    domeList.push({pos:[mx,baseY+mh+4.0,mz],scl:[mw*.34,mw*.36,mw*.34],tint:crown});
  }
  // Glowing elevated sky-viaduct bridges linking the Metropolis towers across the horizon
  for(const [bx,by,bz,bw,bd,ci] of [
    [-14,88,-268,36,4.2,0],[58,92,-292,58,4.8,1],[116,88,-268,36,4.2,2],[58,96,-322,76,4.8,3],
  ] as const){
    const deck=crownTints[ci%4].clone().multiplyScalar(.55),pier=towerTints[ci%towerTints.length].clone().multiplyScalar(.42);
    towerList.push({pos:[bx,by,bz],scl:[bw,1.2,bd],tint:deck});
    for(const px of [-bw*.36,0,bw*.36])
      footings.push({pos:[bx+px,(by+7)/2,bz],scl:[2.6,by-7,bd*.9],tint:pier});
  }
  const instanced=(geo:T.BufferGeometry,material:T.Material,list:Block[])=>{
    const im=own(new T.InstancedMesh(geo,material,Math.max(1,list.length)));
    list.forEach((item,idx)=>{pos.set(...item.pos);quat.identity();scl.set(...item.scl);mat.compose(pos,quat,scl);im.setMatrixAt(idx,mat);im.setColorAt(idx,item.tint);});
    im.count=list.length;im.frustumCulled=false;if(im.instanceColor)im.instanceColor.needsUpdate=true;metropolis.add(im);
    return im;
  };
  const foothill=own(new T.MeshBasicMaterial({color:'#fff'}));
  instanced(towerGeo,foothill,footings).name='Metropolis grounded stone foundations';
  // The lower ridge continues across the base of the skyline rather than leaving a black void.
  const landform=own(new T.CylinderGeometry(.84,1,1,9));
  const ridge=[
    [58,-340,201,140,37],[-72,-288,129,92,20],[183,-282,117,110,26],[45,-255,93,70,14],
  ].map(([x,z,w,d,h]):Block=>({pos:[x,7-h/2,z],scl:[w,h,d],tint:new T.Color(0xffffff)}));
  landform.rotateY(.22);
  instanced(landform,obsidianMat,ridge).name='Metropolis foothills';
  instanced(towerGeo,towerMat,towerList);
  instanced(own(new T.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2)),crownMat,domeList);
  instanced(own(new T.ConeGeometry(1,1,8)),crownMat,spireList);

  // Animated Cascadas de Cempasúchil (Marigold Waterfalls) flanking the horizon beyond the 10x opera palace
  const waterfallCount=140,waterfallPos=new Float32Array(waterfallCount*3); // school-PC particle cap
  const wfAnchors=[[-32,-285,118,42],[148,-285,118,42],[-58,-325,132,48],[174,-325,132,48]];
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

  const districts=createAfterlifeDistricts(root,p,own);
  const districtStone=own(new T.MeshStandardMaterial({color:'#3a2b4b',roughness:.98}));
  const retainingWalls = [
    [58,-104,15.3,17.2,10.2], [58,-114,6.1,8.0,5.7], [88,-130.3,32.5,63.7,16.5],
    [113.75,-122.5,14.0,23.8,13.7], [38.95,-100.5,9.7,14.6,8.2],
  ];
  const underpinnings=own(new T.InstancedMesh(boxGeo,districtStone,retainingWalls.length));
  retainingWalls.forEach(([x,z,w,d,h],i)=>{
    mat.makeScale(w,h,d).setPosition(x,UNDERWORLD_Y-.36-h/2,z);
    underpinnings.setMatrixAt(i,mat);
  });
  underpinnings.name='Afterlife district stone foundations';root.add(underpinnings);
  const giantSculpt=createSculptedAlebrije(tealGlowMat,pinkGlowMat,petalGlowMat,6.2);
  const giantAlebrije=giantSculpt.group;giantAlebrije.name='Gran Alebrije Guardián';giantAlebrije.position.set(58+Math.sin(guardianFlightStart)*44,UNDERWORLD_Y+58+Math.sin(guardianFlightStart*2)*6.5,-158+Math.sin(guardianFlightStart*2)*16);metropolis.add(giantAlebrije);

  // Escort soaring Alebrijes circling the distant NW & NE Metropolis skyline & Horizon Waterfalls
  const escortAlebrijes=[
    {cx:-20,cy:120,cz:-272,rx:18,rz:14,speed:.32,phase:.4,sculpt:createSculptedAlebrije(pinkGlowMat,tealGlowMat,cityGlowMat,3.8)},
    {cx:134,cy:122,cz:-270,rx:18,rz:14,speed:.29,phase:2.8,sculpt:createSculptedAlebrije(cityGlowMat,purpleGlowMat,pinkGlowMat,3.8)},
  ];
  for(const [ei,ea] of escortAlebrijes.entries()){
    ea.sculpt.group.name=`Metropolis escort alebrije ${ei+1}`;
    ea.sculpt.group.position.set(ea.cx,ea.cy,ea.cz);
    metropolis.add(ea.sculpt.group);
  }

  // 4 Glowing Marigold Sky-Trolleys gliding across the elevated Metropolis viaducts
  const skyTrolleys=([
    {bx:-14,by:89.5,bz:-268,span:14,speed:.36,phase:0,accent:pinkGlowMat},
    {bx:58,by:93.5,bz:-292,span:24,speed:.28,phase:1.4,accent:tealGlowMat},
    {bx:116,by:89.5,bz:-268,span:14,speed:.34,phase:2.6,accent:cityGlowMat},
    {bx:58,by:97.5,bz:-322,span:32,speed:.24,phase:.9,accent:purpleGlowMat},
  ] as const).map((cfg,idx)=>{
    const car=new T.Group();car.name=`Metropolis marigold sky-trolley ${idx+1}`;
    box(car,obsidianMat,0,.45,0,5.2,1.15,2.2);
    box(car,cfg.accent,0,1.08,0,5.5,.22,2.4);
    box(car,cfg.accent,0,.55,0,4.6,.48,2.28);
    box(car,cfg.accent,-2.7,.45,0,.35,.75,1.8);
    box(car,cfg.accent,2.7,.45,0,.35,.75,1.8);
    batchRigid(car);
    car.position.set(cfg.bx,cfg.by,cfg.bz);
    metropolis.add(car);
    return {car,cfg};
  });

  // Ceremonial floating Marigold Gondola drifting on the cascade basin below Mirador de las Cascadas
  const cascadeGondola=new T.Group();cascadeGondola.name='Mirador cascade marigold gondola';
  box(cascadeGondola,obsidianMat,0,.18,0,1.4,.32,3.8);
  box(cascadeGondola,petalGlowMat,0,.38,0,1.5,.10,3.9);
  arch(cascadeGondola,p,0,.36,1.3,1.35,1.75);
  ball(cascadeGondola,cityGlowMat,0,1.55,1.3,.16,.22,.16);
  batchRigid(cascadeGondola);
  cascadeGondola.position.set(14.5,UNDERWORLD_Y-1.0,-146.5);
  metropolis.add(cascadeGondola);

  // Ornate Gilded Roof Vent Halo Ring & Rising Golden Petal Vortex around Grand Opera skylight exit (58, 122..130, -176)
  const ventHalo=mesh(metropolis,own(new T.TorusGeometry(4.4,.14,8,36)),cityGlowMat,58,125.0,-176);
  ventHalo.name='Opera roof vent gilded halo';ventHalo.rotation.x=Math.PI/2;
  const ventPetalCount=48,ventPetalPos=new Float32Array(ventPetalCount*3); // school-PC particle cap
  const fillVentPetals=(t:number)=>{
    for(let i=0;i<ventPetalCount;i++){
      const ph=((i/ventPetalCount)+t*.22)%1,a=i*2.399+t*1.4,rad=2.1+ph*2.3;
      ventPetalPos[i*3]=58+Math.cos(a)*rad;
      ventPetalPos[i*3+1]=114+ph*16.5;
      ventPetalPos[i*3+2]=-176+Math.sin(a)*rad;
    }
  };
  fillVentPetals(0);
  const ventPetalGeo=own(new T.BufferGeometry());ventPetalGeo.setAttribute('position',new T.BufferAttribute(ventPetalPos,3).setUsage(T.DynamicDrawUsage));
  const ventVortex=new T.Points(ventPetalGeo,own(new T.PointsMaterial({map:softDot(),alphaTest:.01,color:'#ffcc5c',size:.46,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
  ventVortex.name='Opera roof vent rising petal vortex';ventVortex.frustumCulled=false;metropolis.add(ventVortex);

  const afterlifeFireworks=[[-36,148,-305],[12,162,-325],[58,168,-318],[104,160,-322],[152,148,-305],[58,156,-360]].map((anchor,idx)=>{
    const dirs=Array.from({length:40},()=>{const az=rng()*Math.PI*2,z=rng()*2-1,s=Math.sqrt(1-z*z);return new T.Vector3(Math.cos(az)*s,z,Math.sin(az)*s);}); // school-PC particle cap
    const data=new Float32Array(dirs.length*3),geo=own(new T.BufferGeometry());
    geo.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
    const fMat=own(new T.PointsMaterial({color:['#ffd16e','#ff66ae','#54f0e0','#ffa238'][idx%4],...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:2.25,transparent:true,opacity:0,depthWrite:false,fog:false,blending:T.AdditiveBlending,toneMapped:false}));
    const pts=new T.Points(geo,fMat);pts.name=`Afterlife firework ${idx+1}`;pts.position.fromArray(anchor);pts.frustumCulled=false;metropolis.add(pts);
    return {dirs,data,geo,mat:fMat,pts,sphere:new T.Sphere(new T.Vector3(anchor[0],anchor[1],anchor[2]),48)};
  });
  const ascentSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y*.55,-66),56);
  const portalSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y+2,-104),14);
  const wfSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y-16,-305),165);
  const plazaPetalSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y+4,-124),26);
  const alebrijeSphere=new T.Sphere(new T.Vector3(58,UNDERWORLD_Y+58,-158),68);

  // Batch static pieces cleanly while skipping dynamic performers & arches
  const skipStatic=new Set<T.Object3D>([
    portalCrest,outerPortalRing,innerPortalRing,portalVeil,portalGlowDisc,
    recipient,burstHalo,afterCanopy,afterSpotBeam,...sideSpotBeams,
    afterlifeCrooner.g,leadGuitarist.g,pianist.g,...afterlifeBand.map(b=>b.m.g),
    ...backupVocalists.map(b=>b.v.g),...theatreUshers.map(u=>u.u.g),...courtSpectators.map(s=>s.actor.g),
    ...plazaCalaveras.map(c=>c.c.g),...afterlifeCitizens.map(c=>c.c.g),
    ...afterlifeParade.map(a=>a.g),giantAlebrije,...escortAlebrijes.map(e=>e.sculpt.group),
    ...skyTrolleys.map(s=>s.car),cascadeGondola,ventHalo,ventVortex,
    ...pathRings,...wfRipples.map(r=>r.mesh),
    terrace,grandPlaza,portalGate,...pathGateSections,districts.dynamicGroup,
  ]);
  const skyCrownNode=theatre.group.getObjectByName('Opera Sky Crown Belvedere');
  if(skyCrownNode)skipStatic.add(skyCrownNode);
  skipStatic.add(theatre.chandelier);
  root.traverse(o=>{if(o instanceof T.Mesh&&o.material===p.flame)skipStatic.add(o);});
  const mergeStaticContainer=(container:T.Object3D,localSkip?:Set<T.Object3D>)=>{
    container.updateMatrixWorld(true);
    const invContainer=new T.Matrix4().copy(container.matrixWorld).invert();
    const batches=new Map<T.Material,{geos:T.BufferGeometry[];meshes:T.Mesh[]}>();
    const visit=(node:T.Object3D)=>{
      for(const ch of [...node.children]){
        if(skipStatic.has(ch)||localSkip?.has(ch))continue;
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
  for(const c of [terrace,grandPlaza,metropolis,portalGate,...pathGateSections,districts.staticGroup])mergeStaticContainer(c);
  // Keep the belvedere as its own culling group and preserve its named
  // walkable surfaces. Its fixed pergolas, benches and telescope parts share materials.
  if(skyCrownNode)mergeStaticContainer(skyCrownNode,new Set(skyCrownNode.children.filter(child=>!!child.name)));
  for(const st of [afterlifeCrooner,leadGuitarist]){
    mergeStaticContainer(st.g,new Set<T.Object3D>([st.torso]));
    mergeStaticContainer(st.torso,new Set<T.Object3D>([st.head,...st.arms]));
    for(const e of st.elbows)mergeStaticContainer(e);
  }
  for(const st of [...afterlifeBand.map(b=>b.m),...backupVocalists.map(b=>b.v),...theatreUshers.map(u=>u.u)]){
    st.elbows.forEach(e=>{e.rotation.x=-0.55;});
    for(const a of st.arms)mergeStaticContainer(a);
    mergeStaticContainer(st.g,new Set<T.Object3D>([st.torso]));
    mergeStaticContainer(st.torso,new Set<T.Object3D>([st.head,...st.arms]));
  }
  for(const s of courtSpectators){
    const st=s.actor;
    st.arms[0].rotation.set(-0.28,0,.1);st.elbows[0].rotation.x=-0.5;
    st.elbows[1].rotation.x=s.prop==='trumpet'?-0.65:s.prop==='lantern'?-0.4:-0.55;
    mergeStaticContainer(st.arms[1]);
    mergeStaticContainer(st.g,new Set<T.Object3D>([st.torso]));
    mergeStaticContainer(st.torso,new Set<T.Object3D>([st.head,st.arms[1]]));
  }
  for(const entry of afterlifeParade)if(entry.kind==='marcher'&&entry.actor){
    const st=entry.actor;
    for(const a of st.arms)mergeStaticContainer(a);
    mergeStaticContainer(st.g,new Set<T.Object3D>([st.torso]));
    mergeStaticContainer(st.torso,new Set<T.Object3D>([st.head,...st.arms]));
  }
  for(const cit of afterlifeCitizens){
    const st=cit.c;
    st.elbows[0].rotation.x=-0.22;
    mergeStaticContainer(st.arms[0]);
    mergeStaticContainer(st.elbows[1]);
    mergeStaticContainer(st.g,new Set<T.Object3D>([st.torso]));
    mergeStaticContainer(st.torso,new Set<T.Object3D>([st.head,...st.arms]));
  }
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});

  // Batch fixed light fittings by geometry and district. Moving figures and
  // the chandelier keep their own bulbs so the light follows its fixture.
  const fittingBatches:{draw:T.InstancedMesh;entries:{position:T.Vector3;rotation:T.Quaternion;scale:T.Vector3;phase:number}[]}[]=[];
  const fittingTints=['#fff5de','#ffe9bf','#ffd99e','#fff0cb'].map(color=>new T.Color(color));
  for(const [district,zones] of [
    [root,[portalGate,terrace,grandPlaza]], [districts.staticGroup,[districts.staticGroup]],
  ] as const){
    district.updateMatrixWorld(true);
    const local=new T.Matrix4().copy(district.matrixWorld).invert();
    const sources=new Map<T.BufferGeometry,T.Mesh[]>();
    function collect(node:T.Object3D){
      if(node instanceof T.Mesh&&node.material===p.flame){
        const group=sources.get(node.geometry)??[];
        group.push(node);sources.set(node.geometry,group);
      }else if(!skipStatic.has(node))node.children.forEach(collect);
    }
    for(const zone of zones)zone.children.forEach(collect);
    for(const [geometry,fixtures] of sources){
      if(fixtures.length<2)continue;
      const draw=own(new T.InstancedMesh(geometry,p.flame,fixtures.length));
      draw.name=district.name+' · flickering light fittings';
      draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
      const entries=fixtures.map((fixture,i)=>{
        const position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();
        mat.multiplyMatrices(local,fixture.matrixWorld).decompose(position,rotation,scale);
        draw.setMatrixAt(i,mat);
        const phase=position.x*4.7+position.z*8.1;
        draw.setColorAt(i,fittingTints[Math.abs(Math.floor(phase*3))%fittingTints.length]);
        fixture.removeFromParent();
        return {position,rotation,scale,phase};
      });
      if(draw.instanceColor)draw.instanceColor.needsUpdate=true;
      draw.computeBoundingSphere();
      if(draw.boundingSphere)draw.boundingSphere.radius+=.15;
      district.add(draw);fittingBatches.push({draw,entries});
    }
  }
  const underworldFlames:{mesh:T.Mesh;baseScl:T.Vector3;baseY:number;phase:number}[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&o.material===p.flame)underworldFlames.push({mesh:o,baseScl:o.scale.clone(),baseY:o.position.y,phase:Math.abs(o.position.x*4.7+o.position.z*8.1)});});

  // Background street life is decorative: reserve the real tour, shop solids,
  // and the existing residents' patrols instead of adding navigation colliders.
  const guidedStreet:number[][]=[];
  for(let i=0;i<=3600;i++){
    const position=afterlifePose(i/3600).position;
    if(position[1]<UNDERWORLD_Y+5&&position[0]>70&&position[0]<95&&position[2]>-154&&position[2]<-106)guidedStreet.push(position);
  }
  const streetSolids=districts.solids.filter(s=>s.x0<92&&s.x1>72&&s.z0< -108&&s.z1> -152);
  const streetResidents=districts.residents.filter(r=>(r.homeY??UNDERWORLD_Y)<UNDERWORLD_Y+2&&r.homeX>70&&r.homeX<94&&r.homeZ> -153&&r.homeZ< -107);
  const streetBlocked=(x:number,z:number)=>{
    if(streetSolids.some(s=>x>=s.x0-.55&&x<=s.x1+.55&&z>=s.z0-.55&&z<=s.z1+.55))return true;
    if(guidedStreet.some(p=>(x-p[0])**2+(z-p[2])**2<1.5**2))return true;
    return streetResidents.some(r=>{
      const span=(r.patrolSpan??0)/2;
      const dx=Math.max(0,Math.abs(x-r.homeX)-(r.patrolAxis==='x'?span:0));
      const dz=Math.max(0,Math.abs(z-r.homeZ)-(r.patrolAxis==='z'?span:0));
      return dx*dx+dz*dz<1.15**2;
    });
  };
  // Crowd density follows the quality preset (24 adaptive, 34 on the local high preset).
  const streetCrowd=buildInstancedStreetCrowd(metropolis,
    generateAfterlifeCrowdSpecs(Math.round(24*localDensity.crowd),UNDERWORLD_Y+.055,streetBlocked),
    'Spirit Street evening procession',[82,UNDERWORLD_Y+1,-130],28);

  // A single texture-free point batch adds soft marigold glints above the
  // existing flower beds and candle shrine. No extra PointLights or shadows.
  const glowCount=40,glowPositions=new Float32Array(glowCount*3),glowSeeds=new Float32Array(glowCount),glowSizes=new Float32Array(glowCount),glowColors=new Float32Array(glowCount*3); // school-PC particle cap
  const glowRng=random(73912),glowColor=new T.Color();
  for(let i=0;i<glowCount;i++){
    let x:number,y:number,z:number;
    if(i<36){x=58+(glowRng()-.5)*2.8;y=UNDERWORLD_Y+.22+glowRng()*.48;z=-110-glowRng()*10;}
    else if(i<48){x=61.4+glowRng()*2.8;y=UNDERWORLD_Y+1.18+glowRng()*.42;z=-107.55+(glowRng()-.5)*.65;}
    else{const a=glowRng()*Math.PI*2,r=.25+glowRng()*1.25;x=81.5+Math.cos(a)*r;y=UNDERWORLD_Y+1.05+glowRng()*.75;z=-130+Math.sin(a)*r;}
    glowPositions.set([x,y,z],i*3);glowSeeds[i]=glowRng()*Math.PI*2;glowSizes[i]=.65+glowRng()*.5;
    glowColor.set(i%3===0?'#ffd780':i%3===1?'#ffac42':'#ffe6a2');
    glowColors.set([glowColor.r,glowColor.g,glowColor.b],i*3);
  }
  const glowGeo=own(new T.BufferGeometry());
  glowGeo.setAttribute('position',new T.BufferAttribute(glowPositions,3));
  glowGeo.setAttribute('aPhase',new T.BufferAttribute(glowSeeds,1));
  glowGeo.setAttribute('aSize',new T.BufferAttribute(glowSizes,1));
  glowGeo.setAttribute('aTint',new T.BufferAttribute(glowColors,3));
  glowGeo.computeBoundingSphere();if(glowGeo.boundingSphere)glowGeo.boundingSphere.radius+=.2;
  const glowMat=own(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{time:{value:0}},
    vertexShader:`uniform float time;attribute float aPhase;attribute float aSize;attribute vec3 aTint;
      varying vec3 vTint;varying float vGlow;
      void main(){vec3 p=position;p.x+=sin(time*.27+aPhase)*.08;p.y+=sin(time*.6+aPhase)*.06;
        vec4 view=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(190.0*aSize/max(1.0,-view.z),1.5,20.0);
        vTint=aTint;vGlow=.72+.18*sin(time*1.7+aPhase)+.10*sin(time*3.4+aPhase*1.6);}`,
    fragmentShader:`varying vec3 vTint;varying float vGlow;
      void main(){vec2 d=gl_PointCoord-.5;float alpha=exp(-dot(d,d)*15.0)*.22*vGlow;
        if(alpha<.004)discard;gl_FragColor=vec4(vTint,alpha);\n#include <colorspace_fragment>\n}`,
  }));
  const glowMotes=new T.Points(glowGeo,glowMat);glowMotes.name='Marigold and candle glow motes';metropolis.add(glowMotes);

  const places=afterlifePlaces;
  const actorSpaces=[...theatre.spaces,{g:recipient,radius:.55},...afterlifeCitizens.map(c=>({g:c.c.g,radius:.42})),...courtSpectators.map(s=>({g:s.actor.g,radius:.42})),...districts.residents.map(r=>({g:r.group,radius:.42})),...plazaCalaveras.map(c=>({g:c.c.g,radius:.48})),...afterlifeParade.map(c=>({g:c.g,radius:c.kind==='float'?1.35:c.kind==='mojiganga'?.72:.42}))];
  const spacePoint=new T.Vector3(),personalSpaces=actorSpaces.map(a=>({x:0,y:0,z:0,radius:a.radius}));
  let activeEscortProgress=0,musicEnergy=0,lastCrowdTime=0,ambienceTime=0,showArrival:number|undefined;
  const mus=(a:number,b:number)=>a+b;
  // Distant plaza crowds and parade figures draw as one baked mesh each.
  const crowdLod=createCrowdLod(root);let lodDetail=1;
  let lanternGiven=false,givenEase=0;

  return {
    root,
    terraceBounds:{x:58,z:-104,radius:9.8,floorY:UNDERWORLD_EYE_Y},
    plazaBounds:{x:58,z:-126,radius:11.2,floorY:UNDERWORLD_EYE_Y},
    theatreFloor:operaFloorWorld,
    theatreSupport:operaSupportWorld,
    theatreCourt:operaCourtWorld,
    theatreSolids:[...operaWallSolids,operaStage,...operaCourtSolids].map(operaWorldRect),
    districtFloors:districts.floorRects,
    districtSolids:districts.solids,
    concertSpawn:{position:[...concertPosition] as [number,number,number],look:[...concertLook] as [number,number,number]},
    places,
    expandedPlaces:places,
    cityPlaces:places,
    guardianPosition(){return root.visible&&metropolis.visible&&giantAlebrije.visible?giantAlebrije.position:undefined;},
    setMusicEnergy(value:number){musicEnergy=value;},
    setConnection(_value:number){},
    setLanternName(name:string){drawCarriedName(name);recipient.userData.dedication=name;},
    setEscortProgress(value:number){activeEscortProgress=value;},
    npcSpaces(){actorSpaces.forEach((a,i)=>{a.g.getWorldPosition(spacePoint);personalSpaces[i].x=spacePoint.x;personalSpaces[i].y=spacePoint.y;personalSpaces[i].z=spacePoint.z;});return personalSpaces;},
    recipientWorldPosition():[number,number,number]{return [58+recipient.position.x,UNDERWORLD_Y+recipient.position.y,recipient.position.z-104];},
    setVisible(visible:boolean){root.visible=visible;},
    setDetail(value:number){lodDetail=value;},
    setActivities(states:Record<string,Record<string,unknown>>){const terrace=states.terrace??{};lanternGiven=terrace.given===true;if(lanternGiven&&typeof terrace.name==='string'&&terrace.name){drawCarriedName(terrace.name);recipient.userData.dedication=terrace.name;}},
    get lanternGiven(){return lanternGiven;},
    setPrewarm(active:boolean){
      root.visible=true;metropolis.visible=active;burstHalo.visible=active;streetCrowd.group.visible=active;
      afterlifeFireworks.forEach(f=>{f.pts.visible=active;});crowdLod.setPrewarm(active);
    },
    update(time:number,motion:boolean,receive:number,worldReveal:number,portalPulse=0,horizonReveal=worldReveal,cameraPos?:T.Vector3,escortProgress=activeEscortProgress,frustum?:T.Frustum,residentTime=time){
      if(!root.visible)return;
      crowdLod.update(cameraPos,lodDetail,.55);
      const npcDt=Number.isFinite(residentTime)?Math.min(.08,Math.max(0,residentTime-lastCrowdTime)):0;if(Number.isFinite(residentTime))lastCrowdTime=residentTime;
      metropolis.visible=horizonReveal>.01;
      streetCrowd.update(residentTime,motion&&metropolis.visible,cameraPos,frustum);
      if(motion&&metropolis.visible)ambienceTime+=npcDt;
      glowMat.uniforms.time.value=ambienceTime;
      const inCourt=!!cameraPos&&cameraPos.x<43.4&&cameraPos.x>19.2&&cameraPos.z>-134&&cameraPos.z<-118.1&&cameraPos.y<89;
      const inGallery=!!cameraPos&&cameraPos.x>93&&cameraPos.x<106.5&&Math.abs(cameraPos.z+145)<5.9&&cameraPos.y<90;
      if(inGallery)terraceLight.position.fromArray(galleryPendant);
      else if(inCourt)terraceLight.position.set(35,UNDERWORLD_Y+2.64,-118.24);
      else terraceLight.position.set(58,UNDERWORLD_Y+6.2,-115);
      terraceLight.distance=inGallery?17:102;
      terraceLight.intensity=(inGallery?72:(inCourt?47:34)+receive*22+worldReveal*25+musicEnergy*6)*nightLightPulse(ambienceTime,.6);
      portalShimmerMat.opacity=.12+portalPulse*.18;portalAuraMat.opacity=.08+portalPulse*.12;
      portalVeil.scale.setScalar(1+portalPulse*.14);portalGlowDisc.scale.setScalar(1+portalPulse*.22);
      if(escortProgress>0.005){
        const walk=underworldRecipientWalk(escortProgress);
        elder.setSeated(walk.arrived);
        recipient.position.set(walk.x-58,(walk.y-UNDERWORLD_Y)+(motion&&!walk.arrived?Math.abs(Math.sin(time*5.2))*.035:0),walk.z+104);
        recipient.rotation.y=walk.yaw;carriedLantern.visible=true;
        carriedLantern.scale.setScalar(.8);carriedLantern.position.set(walk.arrived?-.16:-.46,(walk.arrived?.92:1.10)+(motion?Math.sin(time*3.2)*.02:0),.30);
        for(let side=0;side<2;side++){rArms[side].rotation.x=-.92;rArms[side].rotation.z=(side===0?-1:1)*.06;rElbows[side].rotation.x=-.68;}
        head.rotation.y=walk.arrived?-.36:0;
        head.rotation.x=walk.arrived?-.06+Math.sin(time*2)*.04:0;
        torso.rotation.z=walk.arrived?Math.sin(time*2.2)*.045:Math.sin(time*5.2)*.03;
      }else{
        elder.setSeated(false);
        head.rotation.y=0;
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
      // Anchor the reveal to the visitor's arrival: escortProgress reaches 1 exactly when they are in the
      // reserved seat, whether they walked the 58.9 s procession or a guided tour placed them there. The
      // floor is monotone, so once the drape has parted for an arrived visitor it does not drop again
      // while they stay; it resets when they leave and the ambient cycle takes over once more. A tour's
      // clock can jump backwards, which would strand the anchor in the future and hold the drape shut
      // forever, so any backwards step re-anchors to now.
      if(escortProgress>=1){if(showArrival===undefined||time<showArrival)showArrival=time;}else showArrival=undefined;
      theatre.openCurtain(motion?Math.max(operaScoreAt(time).curtain,arrivalCurtain(time,showArrival)):1);
      if(!motion)return;
      if(!cameraPos||cameraPos.y>UNDERWORLD_Y-18){
        for(const {draw,entries} of fittingBatches){
          entries.forEach(({position,rotation,scale,phase},i)=>{
            const swing=Math.cos(time*6.2+phase),lift=scale.y*Math.sin(time*7.5+phase)*.17;
            pos.copy(position);pos.y+=lift*.55;
            scl.set(scale.x*(1+swing*.07),scale.y+lift,scale.z*(1-swing*.05));
            draw.setMatrixAt(i,mat.compose(pos,rotation,scl));
          });
          draw.instanceMatrix.needsUpdate=true;
        }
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
      const pPulse=time*2.5;
      pianist.torso.rotation.z=Math.sin(time*1.6)*.02;pianist.head.rotation.x=.15+Math.sin(time*2)*.025;
      pianist.arms.forEach((arm,i)=>{arm.rotation.x=-1.4+Math.sin(time*5+i)*.035;pianist.elbows[i].rotation.x=-.5+Math.sin(time*7+i)*.06;});
      afterlifeCrooner.torso.rotation.z=Math.sin(pPulse*.6)*.06;afterlifeCrooner.torso.rotation.y=Math.sin(pPulse*.45)*.16;
      afterlifeCrooner.head.rotation.x=-.08+Math.sin(pPulse*1.1)*.06;
      if(afterlifeCrooner.jaw){afterlifeCrooner.jaw.position.y=-.012-(.5+.5*Math.sin(time*8.1))*(.012+musicEnergy*.016);afterlifeCrooner.jaw.rotation.x=(.5+.5*Math.sin(time*8.1))*.08;}
      afterlifeCrooner.arms[0].rotation.x=-.72+Math.sin(pPulse*.5)*.12;afterlifeCrooner.elbows[0].rotation.x=-.64;afterlifeCrooner.arms[1].rotation.x=-.50+Math.cos(pPulse*.45)*.18;afterlifeCrooner.elbows[1].rotation.x=-.48+Math.sin(pPulse*.45)*.10;if(afterlifeCrooner.skirt)afterlifeCrooner.skirt.rotation.z=Math.sin(pPulse*.6-.4)*.025;
      backupVocalists.forEach(({v,idx})=>{
        const ph=time*2.5+idx*.8;
        v.torso.rotation.z=Math.sin(ph*.6)*.05;v.head.rotation.x=-.05+Math.sin(ph*1.2)*.05;
        if(v.jaw){v.jaw.position.y=-.010-(.5+.5*Math.sin(time*7.8+idx))*(.010+musicEnergy*.012);}
        v.arms[0].rotation.x=-.62+Math.sin(ph*.7)*.14;v.arms[1].rotation.x=-.58+Math.cos(ph*.7)*.14;
      });
      theatreUshers.forEach(({u,idx,baseRot})=>{
        const w=Math.sin(time*1.6+idx*1.5);
        u.g.rotation.y=baseRot+w*.12;u.torso.rotation.z=w*.02;
        u.arms[0].rotation.x=-.35-Math.abs(w)*.35;u.arms[1].rotation.x=-.62;u.elbows[1].rotation.x=-.55;
      });
      leadGuitarist.torso.rotation.z=Math.sin(pPulse*.7)*.05;leadGuitarist.arms[1].rotation.x=-.78+Math.sin(time*8.5)*.22;
      afterlifeBand.forEach((b,bi)=>{
        b.m.torso.rotation.z=Math.sin(mus(5,bi))*.05;b.m.head.rotation.x=Math.sin(mus(2,bi))*.06;
        b.m.arms[0].rotation.x=-.85+Math.sin(mus(4,bi))*.12;b.m.arms[1].rotation.x=-.78+Math.cos(mus(2,bi))*.20;
      });
      plazaCalaveras.forEach(({c,baseX,baseZ,phase})=>{
        const pose=theatreDancePose(time,phase);
        c.g.position.set(baseX+pose.dx,stageY+pose.rise,baseZ+pose.dz);
        c.g.rotation.y=pose.yaw;c.torso.rotation.z=pose.sway;c.head.rotation.y=pose.head;
        c.arms[0].rotation.z=pose.leftArm;c.arms[1].rotation.z=pose.rightArm;
        c.arms[0].rotation.x=-.24;c.arms[1].rotation.x=-.24;
        c.elbows[0].rotation.x=pose.elbow;c.elbows[1].rotation.x=pose.elbow;
        stepLegs(c,pose.step,.45,.7);
        if(c.skirt){c.skirt.rotation.z=pose.skirt;c.skirt.rotation.y=-pose.yaw*.32;}
      });
      poseAfterlifeParade(time);
      courtSpectators.forEach((s,si)=>{
        const dt=time+s.phase;
        s.actor.head.rotation.y=Math.sin(dt*1.4)*.24;
        if(s.prop==='trumpet'){
          s.actor.arms[1].rotation.set(-1.12,.12,-.15);s.actor.elbows[1].rotation.x=-.65;
          s.actor.torso.rotation.z=Math.sin(dt*3.2)*.05;
        }else if(s.prop==='lantern'){
          s.actor.arms[1].rotation.set(-.95,.05,-.1);s.actor.elbows[1].rotation.x=-.35;
          s.actor.arms[0].rotation.x=-.25+Math.sin(dt*2.4)*.12;
        }else{
          s.actor.arms[0].rotation.set(-.55,0,.35+Math.sin(dt*3.8+si)*.24);
          s.actor.arms[1].rotation.set(-.62,0,-.35-Math.cos(dt*3.8+si)*.24);
          s.actor.torso.rotation.y=Math.sin(dt*1.9)*.12;
        }
      });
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
      afterSpotBeam.rotation.z=Math.sin(time*.65)*(.08+musicEnergy*.08);
      sideSpotBeams.forEach((b,bi)=>{b.rotation.z=(bi===0?.12:-.12)+Math.cos(time*.8+bi)*(.07+musicEnergy*.06);});
      theatre.update(time,motion,musicEnergy);
      ventHalo.rotation.z=time*.35;
      fillVentPetals(time);ventPetalGeo.attributes.position.needsUpdate=true;
      cascadeGondola.position.set(14.5+Math.sin(time*.25)*.45,UNDERWORLD_Y-1.0+Math.sin(time*1.4)*.03,-146.5+Math.sin(time*.18)*4.5);
      cascadeGondola.rotation.z=Math.sin(time*1.1)*.03;
      skyTrolleys.forEach(({car,cfg})=>{
        car.position.x=cfg.bx+Math.sin(time*cfg.speed+cfg.phase)*cfg.span;
        car.position.y=cfg.by+Math.sin(time*1.8+cfg.phase)*.06;
      });
      escortAlebrijes.forEach((ea,ei)=>{
        const ang=time*ea.speed+ea.phase;
        ea.sculpt.group.position.set(ea.cx+Math.cos(ang)*ea.rx,ea.cy+Math.sin(ang*2)*3.5,ea.cz+Math.sin(ang)*ea.rz);
        ea.sculpt.group.rotation.y=Math.atan2(-Math.sin(ang)*ea.rx,Math.cos(ang)*ea.rz);
        ea.sculpt.wings[0].rotation.z=-.20+Math.sin(time*4.2+ei)*.42;
        ea.sculpt.wings[1].rotation.z=.20-Math.sin(time*4.2+ei)*.42;
        ea.sculpt.tail.rotation.y=Math.sin(time*3.0+ei)*.20;
      });
      if(!frustum||frustum.intersectsSphere(plazaPetalSphere)){fillPlazaPetals(time);plazaPetalGeo.attributes.position.needsUpdate=true;}
      giantAlebrije.visible=!frustum||frustum.intersectsSphere(alebrijeSphere);
      if(giantAlebrije.visible){
        const ga=time*.28+guardianFlightStart;
        giantAlebrije.position.set(58+Math.sin(ga)*44,UNDERWORLD_Y+58+Math.sin(ga*2)*6.5,-158+Math.sin(ga*2)*16);
        giantAlebrije.rotation.y=Math.atan2(Math.cos(ga)*34,Math.cos(ga*2)*24);
        giantSculpt.wings[0].rotation.z=-.18+Math.sin(time*3.4)*.45;giantSculpt.wings[1].rotation.z=.18-Math.sin(time*3.4)*.45;
        giantSculpt.tail.rotation.y=Math.sin(time*2.6)*.22;
      }
      districts.update(time,motion?1:0,cameraPos,frustum);
      afterlifeFireworks.forEach((f,index)=>{
        if(frustum&&!frustum.intersectsSphere(f.sphere)){f.pts.visible=false;return;}
        const frame=fireworkFrame(time*1.15,index);f.pts.visible=frame.opacity>.001;f.mat.opacity=frame.opacity*1.2;
        if(!f.pts.visible)return;const scale=frame.radius*4.4;
        f.dirs.forEach((d,i)=>{f.data[i*3]=d.x*scale;f.data[i*3+1]=(frame.y-16)*1.4+d.y*scale;f.data[i*3+2]=d.z*scale;});
        f.geo.attributes.position.needsUpdate=true;
      });
    },
    dispose(){releaseCharacterLife(root);streetCrowd.dispose();elder.dispose();theatre.dispose();districts.dispose();root.removeFromParent();disposables.forEach(d=>d.dispose());},
  };
}
