import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {random} from './materials';
import type {Palette} from './materials';
import {arch,ball,batchRigid,bouquet,box,calavera,candle,cylinder,ensureIndexed,flower,line,mesh,sign} from './objects';
import {createPortraitTexture} from './portraits';
import {UNDERWORLD_EYE_Y,UNDERWORLD_Y,fireworkFrame,underworldBridgePoint,underworldRecipientWalk} from './celebration-motion.mjs';

/**
 * Portal gateway, steep ascending marigold sky-path, arrival terrace at y=148m
 * overlooking the living world below, and the multi-district World of the Dead metropolis.
 */
export function createWorldOfTheDead(scene:T.Scene,p:Palette){
  const root=new T.Group();root.name='World of the Dead';root.visible=false;scene.add(root);
  const metropolis=new T.Group();metropolis.name='World of the Dead metropolis';root.add(metropolis);
  const rng=random(2026);
  const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,10,8),cylGeo=new T.CylinderGeometry(1,1,1,12),planeGeo=new T.PlaneGeometry(.62,.46);
  const disposables:{dispose():void}[]=[boxGeo,sphereGeo,cylGeo,planeGeo];
  const own=<D extends {dispose():void}>(d:D):D=>{disposables.push(d);return d;};

  // Single terrace PointLight stays dormant until the finale reveals the elevated World of the Dead.
  const terraceLight=new T.PointLight('#ffbe66',0,115,1.2);terraceLight.position.set(58,UNDERWORLD_Y+6.2,-156);root.add(terraceLight);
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

  // 0. Glowing Takeoff Petal Trail climbing from the cemetery candle table (56, 1.65, -5) directly into the Entry Portal mouth (56.8, 17.5, -18).
  const ascentCount=180,ascentPos=new Float32Array(ascentCount*3);
  const fillAscent=(phase:number)=>{
    for(let i=0;i<ascentCount;i++){
      const t=((i/(ascentCount-1))+phase)%1,s=t*t*(3-2*t),ang=t*Math.PI*6+phase*Math.PI*2;
      ascentPos[i*3]=56+s*.8+Math.cos(ang)*(1.4-t*.75);
      ascentPos[i*3+1]=1.65+s*15.85+Math.sin(ang*1.5)*.35;
      ascentPos[i*3+2]=-5-s*13+Math.sin(ang)*.45;
    }
  };
  fillAscent(0);
  const ascentGeo=own(new T.BufferGeometry());ascentGeo.setAttribute('position',new T.BufferAttribute(ascentPos,3).setUsage(T.DynamicDrawUsage));
  const ascentMat=own(new T.PointsMaterial({color:'#ffba47',...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:.72,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const ascentPts=new T.Points(ascentGeo,ascentMat);ascentPts.frustumCulled=false;root.add(ascentPts);

  // 1. GRAND CALAVERA & MARIGOLD THRESHOLD PORTAL at [56.8, 17.5, -18].
  const portalGate=new T.Group();portalGate.name='Día de Muertos Sky Portal';portalGate.position.set(56.8,17.5,-18);root.add(portalGate);
  arch(portalGate,p,0,-2.55,0,6.4,7.6);
  for(let y=-2.2;y<3.2;y+=.48){
    flower(portalGate,p,-3.2,y,.22,.22,p.orange);
    flower(portalGate,p,3.2,y,.22,.22,p.orange);
  }
  for(let i=0;i<=18;i++){
    const a=i/18*Math.PI;
    flower(portalGate,p,Math.cos(a)*3.2,3.22+Math.sin(a)*1.82,.22,.24,i%3===0?p.pink:p.orange);
  }
  const portalCrest=calavera(p,true);portalCrest.position.set(0,6.4,.28);portalCrest.scale.setScalar(.82);portalGate.add(portalCrest);
  sign(portalGate,'Camino de las Flores\nPortal al Mictlán',0,5.25,.26,3.4,.55);
  const outerPortalRing=mesh(portalGate,own(new T.TorusGeometry(2.65,.085,12,48)),cityGlowMat,0,.2,0);
  const innerPortalRing=mesh(portalGate,own(new T.TorusGeometry(2.38,.055,10,48)),pinkGlowMat,0,.2,.08);
  const portalVeil=mesh(portalGate,own(new T.RingGeometry(1.55,2.62,48)),portalShimmerMat,0,.2,0);
  const portalGlowDisc=mesh(portalGate,own(new T.RingGeometry(.75,2.3,48)),portalAuraMat,0,.2,-.05);
  if(sparkMap){
    const coreHaloMat=own(new T.SpriteMaterial({map:sparkMap,color:'#ffb95c',transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
    const coreHalo=new T.Sprite(coreHaloMat);coreHalo.position.set(0,.2,-.1);coreHalo.scale.set(7.6,7.6,1);portalGate.add(coreHalo);
    const customsHaloMat=own(new T.SpriteMaterial({map:sparkMap,color:'#ff78ba',transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
    const customsHalo=new T.Sprite(customsHaloMat);customsHalo.position.set(58,UNDERWORLD_Y+3.8,-153.5);customsHalo.scale.set(9.5,6.8,1);metropolis.add(customsHalo);
    const stageHaloMat=own(new T.SpriteMaterial({map:sparkMap,color:'#ff9ed0',transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
    const stageHalo=new T.Sprite(stageHaloMat);stageHalo.position.set(58,UNDERWORLD_Y+5.0,-180.5);stageHalo.scale.set(14,8.5,1);metropolis.add(stageHalo);
  }
  const portalMoteCount=72,portalMotePos=new Float32Array(portalMoteCount*3);
  const portalMoteSeeds=Array.from({length:portalMoteCount},(_,i)=>({r:.6+rng()*2.05,ang:i*2.399,z:(rng()-.5)*.9,speed:.55+rng()*.7}));
  const fillPortalMotes=(time:number)=>{
    for(let i=0;i<portalMoteCount;i++){
      const m=portalMoteSeeds[i],a=m.ang+time*m.speed;
      portalMotePos[i*3]=Math.cos(a)*m.r;
      portalMotePos[i*3+1]=.2+Math.sin(a)*m.r;
      portalMotePos[i*3+2]=m.z+Math.sin(time*1.6+i)*.18;
    }
  };
  fillPortalMotes(0);
  const portalMoteGeo=own(new T.BufferGeometry());portalMoteGeo.setAttribute('position',new T.BufferAttribute(portalMotePos,3).setUsage(T.DynamicDrawUsage));
  const portalMoteMat=own(new T.PointsMaterial({color:'#ffe48a',...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:.54,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const portalMotes=new T.Points(portalMoteGeo,portalMoteMat);portalMotes.frustumCulled=false;portalGate.add(portalMotes);
  for(const sx of [-3.45,3.45]){
    cylinder(portalGate,p.terra,sx,-2.65,.15,.48,.42);
    candle(portalGate,p,sx,-2.44,.15,.58);
  }

  // 2. Luminous Marigold Sky-Bridge & Sequential Arches soaring from (56.8,17.5,-18) up to (58,149.4,-134).
  const bridgeCount=210;
  const bridgeMat=own(new T.MeshStandardMaterial({color:'#ffa726',emissive:'#ff6f00',emissiveIntensity:.92,roughness:.42}));
  const bridgePlanks=own(new T.InstancedMesh(boxGeo,bridgeMat,bridgeCount));
  const bridgePosts=own(new T.InstancedMesh(cylGeo,p.gold,bridgeCount*2));
  const bridgeOrbs=own(new T.InstancedMesh(sphereGeo,cityGlowMat,bridgeCount*2));
  const bridgePetals=own(new T.InstancedMesh(sphereGeo,petalGlowMat,bridgeCount*4));
  const mat=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),scl=new T.Vector3(),eul=new T.Euler();
  for(let i=0;i<bridgeCount;i++){
    const u=i/(bridgeCount-1),pt=underworldBridgePoint(u),next=underworldBridgePoint(Math.min(1,u+1/(bridgeCount-1)));
    const deckY=pt.y-1.38;
    const dz=Math.max(.001,pt.z-next.z),dy=next.y-pt.y,dx=next.x-pt.x;
    const pitch=Math.atan2(dy,dz),yaw=Math.atan2(dx,dz);
    pos.set(pt.x,deckY,pt.z);eul.set(pitch,yaw,0,'YXZ');quat.setFromEuler(eul);scl.set(4.8,.22,.96);mat.compose(pos,quat,scl);
    bridgePlanks.setMatrixAt(i,mat);
    for(let side=0;side<2;side++){
      const sx=pt.x+(side===0?-2.25:2.25);
      pos.set(sx,deckY+.55,pt.z);eul.set(0,0,0);quat.setFromEuler(eul);scl.set(.09,1.1,.09);mat.compose(pos,quat,scl);
      bridgePosts.setMatrixAt(i*2+side,mat);
      pos.set(sx,deckY+1.22,pt.z);scl.set(.20,.25,.20);mat.compose(pos,quat,scl);
      bridgeOrbs.setMatrixAt(i*2+side,mat);
      pos.set(pt.x+(side===0?-1.92:1.92),deckY+.20,pt.z);scl.set(.34,.18,.38);mat.compose(pos,quat,scl);
      bridgePetals.setMatrixAt(i*4+side,mat);
      pos.set(sx,deckY+.74,pt.z+.18);scl.set(.22,.22,.22);mat.compose(pos,quat,scl);
      bridgePetals.setMatrixAt(i*4+2+side,mat);
    }
  }
  root.add(bridgePlanks,bridgePosts,bridgeOrbs,bridgePetals);

  const paperMats=[pinkGlowMat,petalGlowMat,tealGlowMat,cityGlowMat];
  const pathRings:T.Mesh[]=[];
  const pathGates:T.Group[]=[];
  for(const u of [.14,.28,.42,.56,.70,.84,.98]){
    const pt=underworldBridgePoint(u);
    const gate=new T.Group();gate.position.set(pt.x,pt.y-1.35,pt.z);root.add(gate);pathGates.push(gate);
    arch(gate,p,0,-.35,0,5.8,6.2);
    const ring=mesh(gate,own(new T.TorusGeometry(2.15,.055,8,40)),u<.5?petalGlowMat:tealGlowMat,0,1.85,0);
    pathRings.push(ring);
    for(let k=-3;k<=3;k++){
      const bx=k*.62,by=4.25-(1-Math.abs(k)/4)*.45;
      mesh(gate,planeGeo,paperMats[(Math.abs(k)+Math.round(u*10))%paperMats.length],bx,by,0);
    }
    for(let y=.25;y<=3.2;y+=.9){
      flower(gate,p,-2.9,y,.18,.18,p.orange);
      flower(gate,p,2.9,y,.18,.18,p.pink);
    }
  }

  const streamCount=480,streamPos=new Float32Array(streamCount*3);
  const streamOffsets=Array.from({length:streamCount},()=>({dx:(rng()-.5)*7.8,dy:(rng()-.5)*3.4,dz:(rng()-.5)*2.5,phase:rng()}));
  const fillStream=(shift:number)=>{
    for(let i=0;i<streamCount;i++){
      const o=streamOffsets[i],u=(i/streamCount+shift)%1,pt=underworldBridgePoint(u);
      streamPos[i*3]=pt.x+o.dx+Math.sin(shift*18+i)*.28;
      streamPos[i*3+1]=pt.y-1.2+o.dy+Math.cos(shift*14+o.phase*6)*.22;
      streamPos[i*3+2]=pt.z+o.dz;
    }
  };
  fillStream(0);
  const streamGeo=own(new T.BufferGeometry());streamGeo.setAttribute('position',new T.BufferAttribute(streamPos,3).setUsage(T.DynamicDrawUsage));
  const streamMat=own(new T.PointsMaterial({color:'#ffb647',size:.65,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const streamPts=new T.Points(streamGeo,streamMat);streamPts.frustumCulled=false;root.add(streamPts);

  // True-proportioned painted calavera head builder (human-scale ~0.26m tall, never oversized bobblehead).
  function createPaintedSkullHead(accentMat:T.Material,headScale=1){
    const h=new T.Group();h.scale.setScalar(headScale);
    mesh(h,sphereGeo,skullMat,0,.02,0,.122,.132,.128); // Cranium
    box(h,skullMat,0,-.065,.032,.13,.095,.105); // Maxilla & jaw
    mesh(h,sphereGeo,skullDarkMat,0,.048,.105,.044,.018,.012); // Brow shading
    for(const side of [-1,1]){
      // Deep sculpted eye sockets + scalloped marigold petals & glowing pupils
      mesh(h,sphereGeo,skullDarkMat,side*.045,.02,.108,.033,.031,.018);
      mesh(h,sphereGeo,accentMat,side*.045,.02,.119,.014,.014,.008);
      mesh(h,sphereGeo,pinkGlowMat,side*.078,-.022,.088,.020,.020,.010); // Cheekbones swirl
    }
    mesh(h,sphereGeo,skullDarkMat,0,-.016,.122,.015,.024,.012); // Nasal hollow
    for(let i=-2;i<=2;i++)box(h,p.white,i*.020,-.075,.092,.015,.034,.016); // Painted teeth row
    flower(h,p,0,.135,.04,.048,p.orange);
    for(const side of [-1,1])flower(h,p,side*.075,.11,.02,.038,p.pink);
    batchRigid(h);
    return h;
  }

  // Sculpted Alebrije spirit-guide builder (arched neck, curved horns, multi-feather fanned wings, striped tail).
  function createSculptedAlebrije(bodyMat:T.Material,wingMat:T.Material,crestMat:T.Material,scale=1){
    const al=new T.Group();al.scale.setScalar(scale);
    mesh(al,sphereGeo,bodyMat,0,0,0,.38,.28,.64); // Muscular jaguar/dragon body
    mesh(al,sphereGeo,wingMat,0,.22,.48,.22,.26,.22); // Arched neck
    mesh(al,sphereGeo,bodyMat,0,.44,.70,.24,.22,.30); // Sculpted head
    mesh(al,sphereGeo,crestMat,0,.40,.95,.13,.11,.15); // Snout
    for(const side of [-1,1]){
      // Swept curved antlers/horns
      const horn=mesh(al,cylGeo,cityGlowMat,side*.12,.68,.64,.035,.32,.035);horn.rotation.set(-.45,0,side*.45);
      // Bright luminous eyes
      mesh(al,sphereGeo,cityGlowMat,side*.14,.49,.86,.042,.042,.028);
      // Dorsal spots along shoulders/flanks
      for(let s=0;s<3;s++)mesh(al,sphereGeo,crestMat,side*.28,.08+s*.02,.25-s*.26,.07,.07,.07);
    }
    // Dorsal crest spines
    for(let sp=0;sp<5;sp++){
      const spine=mesh(al,cylGeo,sp%2?wingMat:crestMat,0,.30-sp*.02,.38-sp*.20,.035,.22,.06);
      spine.rotation.x=-.45;
    }
    // Layered multi-feather wings (left & right groups can flap!)
    const wings:T.Group[]=[];
    for(const side of [-1,1]){
      const wg=new T.Group();wg.position.set(side*.28,.18,.18);al.add(wg);
      for(let f=0;f<4;f++){
        const len=.95-f*.14,ang=(f-1.5)*.22;
        const feather=box(wg,f%2?wingMat:crestMat,side*(len*.5),0,-f*.13,len,.05,.22);
        feather.rotation.y=side*ang;
      }
      box(wg,cityGlowMat,side*.32,.03,.08,.56,.05,.09);
      wings.push(wg);
    }
    // Curled feathered tail
    const tail=new T.Group();tail.position.set(0,.06,-.60);al.add(tail);
    mesh(tail,cylGeo,crestMat,0,.18,-.26,.07,.55,.07).rotation.x=-.75;
    mesh(tail,sphereGeo,wingMat,0,.38,-.52,.18,.10,.26);
    mesh(tail,sphereGeo,cityGlowMat,0,.42,-.72,.11,.08,.18);
    batchRigid(al,new Set([...wings,tail]));
    batchRigid(tail);
    return {group:al,wings,tail};
  }

  // 3. Grand Circular Arrival Terrace (center: [58, UNDERWORLD_Y=148, -142], radius: 11.5m).
  const terrace=new T.Group();terrace.position.set(58,UNDERWORLD_Y,-142);root.add(terrace);
  const obsidianMat=own(new T.MeshStandardMaterial({color:'#291c3a',roughness:.75}));
  const terraceBase=cylinder(terrace,obsidianMat,0,-.45,0,11.8,.9);terraceBase.receiveShadow=false;
  cylinder(terrace,p.terra,0,.02,0,11.2,.08);
  const sunRing=mesh(terrace,own(new T.RingGeometry(4.2,4.65,48)),cityGlowMat,0,.077,0);sunRing.rotation.x=-Math.PI/2;
  const outerRing=mesh(terrace,own(new T.RingGeometry(9.9,10.35,56)),petalGlowMat,0,.085,0);outerRing.rotation.x=-Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const spoke=box(terrace,p.gold,Math.cos(a)*7.1,.066,Math.sin(a)*7.1,5.4,.012,.18);spoke.rotation.y=-a;
    if(Math.abs(Math.sin(a))>.25||Math.cos(a)<-.2){
      const px=Math.cos(a)*10.7,pz=Math.sin(a)*10.7;
      cylinder(terrace,p.cream,px,.75,pz,.22,1.5);
      ball(terrace,petalGlowMat,px,1.72,pz,.26,.34,.26);
    }
  }
  for(let i=0;i<26;i++){
    const wz=8.2-i*.7;
    flower(terrace,p,(i%2-.5)*.9,.09,wz,.14,i%3?p.orange:p.pink);
  }
  for(let i=0;i<18;i++){
    const wz=-8.5-i*.72;
    flower(terrace,p,(i%2-.5)*.85,.09,wz,.14,i%3?p.orange:p.yellow);
  }
  arch(terrace,p,0,.04,8.6,5.6,5.8);
  arch(terrace,p,0,.04,-9.5,7.4,7.2);
  for(let i=0;i<19;i++){
    const a=i*Math.PI/18;
    ball(terrace,i%3?petalGlowMat:pinkGlowMat,Math.cos(a)*3.7,5.4+Math.sin(a)*1.7,-9.4,.28,.26,.28);
  }
  sign(terrace,'Te recordamos\nWelcome home',0,5.25,-9.35,4.2,.85);
  box(terrace,p.wood,4.6,.48,-3.6,2.2,.96,.9);box(terrace,p.cloth,4.6,.98,-3.6,2.35,.04,1.0);
  for(let i=0;i<5;i++)candle(terrace,p,3.8+i*.4,1.0,-3.55,.22+(i%2)*.07);
  const skull=calavera(p,true);skull.scale.setScalar(.16);skull.position.set(4.5,1.22,-3.55);terrace.add(skull);

  // 3b. EL MIRADOR DEL RECUERDO: Twin South Overlook Balconies overlooking the Living World 148m below!
  const overlook=new T.Group();overlook.name='South Overlook Balconies';terrace.add(overlook);
  for(const side of [-1,1]){
    const bx=side*6.35;
    box(overlook,obsidianMat,bx,-.42,8.0,6.1,.84,5.4);
    box(overlook,p.terra,bx,.02,8.0,5.7,.08,5.1);
    box(overlook,p.gold,bx,.10,10.52,5.8,.16,.18);
    box(overlook,p.gold,bx,.88,10.52,5.8,.08,.10);
    for(let k=0;k<7;k++)cylinder(overlook,p.cream,bx-2.5+k*.83,.48,10.52,.06,.76);
    cylinder(overlook,p.cream,bx-2.8,1.02,10.52,.18,1.88);
    ball(overlook,petalGlowMat,bx-2.8,2.14,10.52,.22,.28,.22);
    cylinder(overlook,p.cream,bx+2.8,1.02,10.52,.18,1.88);
    ball(overlook,tealGlowMat,bx+2.8,2.14,10.52,.22,.28,.22);
    for(let f=0;f<5;f++)flower(overlook,p,bx-1.8+f*.9,.09,10.12,.14,f%2?p.orange:p.yellow);
  }
  sign(overlook,'EL MIRADOR DEL RECUERDO\nLook Down · Living World Cemetery',-6.2,1.52,10.35,2.7,.56,Math.PI);

  // 4. The Waiting Remembered Loved One receiving the visitor's lantern at world (58, 148, -141.2).
  const recipient=new T.Group();recipient.position.set(0,.06,.8);terrace.add(recipient);recipient.name='Remembered loved one receiving the lantern';
  const skinMat=own(new T.MeshStandardMaterial({color:'#f8e4bd',roughness:.6}));
  const robeMat=own(new T.MeshStandardMaterial({color:'#962658',roughness:.78}));
  const shawlMat=own(new T.MeshStandardMaterial({color:'#2ab0a6',roughness:.75}));
  const torso=new T.Group();recipient.add(torso);
  mesh(torso,cylGeo,robeMat,0,.98,0,.22,.62,.16);
  mesh(torso,cylGeo,p.gold,0,.64,0,.25,.08,.18);
  mesh(torso,sphereGeo,shawlMat,0,1.25,0,.25,.12,.17);
  cylinder(torso,skinMat,0,1.38,0,.065,.12);
  const head=new T.Group();head.position.set(0,1.57,0);torso.add(head);
  head.add(createPaintedSkullHead(pinkGlowMat,1.02));
  mesh(head,sphereGeo,p.dark,0,.065,-.038,.145,.135,.13);
  for(const side of [-1,1])ball(head,petalGlowMat,side*.095,.14,.04,.07);
  ball(head,petalGlowMat,0,.17,.06,.085);
  for(const side of [-1,1])mesh(recipient,cylGeo,robeMat,side*.11,.34,0,.085,.66,.085);
  const rArms:T.Group[]=[],rElbows:T.Group[]=[];
  for(const side of [-1,1]){
    const arm=new T.Group();arm.name=side<0?'recipient-left-arm':'recipient-right-arm';arm.position.set(side*.25,1.24,0);torso.add(arm);
    mesh(arm,cylGeo,robeMat,0,-.15,0,.065,.30,.065);
    const elbow=new T.Group();elbow.position.set(0,-.30,0);arm.add(elbow);
    mesh(elbow,cylGeo,skinMat,0,-.13,0,.048,.26,.048);
    mesh(elbow,sphereGeo,skinMat,0,-.27,.015,.055,.065,.04);
    arm.rotation.z=side*.12;elbow.rotation.x=-.2;
    rArms.push(arm);rElbows.push(elbow);
  }
  const carriedLantern=new T.Group();carriedLantern.name='Carried remembered lantern';carriedLantern.position.set(0,1.15,.52);carriedLantern.visible=false;torso.add(carriedLantern);
  mesh(carriedLantern,cylGeo,petalGlowMat,0,0,0,.22,.36,.22);
  mesh(carriedLantern,cylGeo,cityGlowMat,0,0,0,.18,.32,.18);
  cylinder(carriedLantern,p.gold,0,.19,0,.24,.04);cylinder(carriedLantern,p.gold,0,-.19,0,.24,.04);
  const plaqueCanvas=document.createElement('canvas');plaqueCanvas.width=256;plaqueCanvas.height=128;
  const plaqueTex=own(new T.CanvasTexture(plaqueCanvas));plaqueTex.colorSpace=T.SRGBColorSpace;
  const plaqueMat=own(new T.MeshBasicMaterial({map:plaqueTex,transparent:true,side:T.DoubleSide,toneMapped:false}));
  const drawCarriedName=(label:string)=>{
    const ctx=plaqueCanvas.getContext('2d');if(!ctx)return;
    ctx.fillStyle='#2a1632';ctx.fillRect(0,0,256,128);
    ctx.strokeStyle='#ffb946';ctx.lineWidth=6;ctx.strokeRect(5,5,246,118);
    ctx.fillStyle='#ffcf74';ctx.font='700 22px serif';ctx.textAlign='center';
    ctx.fillText('EN MEMORIA DE',128,42);
    ctx.fillStyle='#ffffff';ctx.font='700 32px serif';
    ctx.fillText((label||'Nuestra Familia').slice(0,22),128,88);
    plaqueTex.needsUpdate=true;
  };
  drawCarriedName('Nuestra Familia');
  mesh(carriedLantern,own(new T.PlaneGeometry(.46,.22)),plaqueMat,0,0,.23);
  mesh(carriedLantern,own(new T.PlaneGeometry(.46,.22)),plaqueMat,0,0,-.23).rotation.y=Math.PI;
  const burstHalo=mesh(terrace,own(new T.TorusGeometry(.9,.035,6,32)),cityGlowMat,0,1.35,1.55);burstHalo.rotation.x=Math.PI/2;burstHalo.scale.setScalar(.01);burstHalo.visible=false;
  const sparkCount=48,sparkSeeds=Array.from({length:sparkCount},(_,i)=>({a:i*2.399,y:(rng()-.3)*1.8,r:.4+rng()*1.4}));
  const sparkData=new Float32Array(sparkCount*3),sparkGeo=own(new T.BufferGeometry());sparkGeo.setAttribute('position',new T.BufferAttribute(sparkData,3).setUsage(T.DynamicDrawUsage));
  const sparkMat=own(new T.PointsMaterial({color:'#ffd36e',size:.34,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const sparks=new T.Points(sparkGeo,sparkMat);sparks.position.set(0,1.35,1.55);sparks.frustumCulled=false;terrace.add(sparks);

  // 4b. GRAND AFTERLIFE PROMENADE, OFRENDA CUSTOMS BOOTHS, & CALLE DE LOS ESPÍRITUS SHOPS QUARTER ([58, UNDERWORLD_Y=148, -172]).
  const grandPlaza=new T.Group();grandPlaza.name='Grand Afterlife Plaza';grandPlaza.position.set(58,UNDERWORLD_Y,-172);metropolis.add(grandPlaza);
  box(grandPlaza,obsidianMat,0,-.42,15.5,5.8,.84,12.5);
  box(grandPlaza,p.terra,0,.02,15.5,5.4,.08,12.5);
  // Expanded Shops Promenade Deck flanking z = -153..-165 (local z = 7.0..19.0, x = -11.5..+11.5 around x=58)
  box(grandPlaza,obsidianMat,0,-.44,13.0,23.2,.86,12.4);
  box(grandPlaza,p.terra,0,.015,13.0,22.4,.07,11.6);
  for(const sx of [-9.4,9.4])box(grandPlaza,p.gold,sx,.062,13.0,.24,.014,11.2);
  for(const sz of [7.5,18.4])box(grandPlaza,cityGlowMat,0,.064,sz,21.6,.012,.18);

  // 4 Illuminated Open-Front Afterlife Shops + Stalls flanking Calle de los Espíritus
  const afterlifeShops:[number,number,number,string,T.Material,T.Material,'bakery'|'florist'|'alebrije'|'cafe'][]=[
    [-10.2,14.5,Math.PI/2,'PANADERÍA DEL MÁS ALLÁ\nPan de Muerto & Calaveritas',p.rose,cityGlowMat,'bakery'],
    [-10.2,8.5,Math.PI/2,'FLORERÍA CEMPASÚCHIL\nGuirnaldas & Altares',p.ochre,petalGlowMat,'florist'],
    [10.2,14.5,-Math.PI/2,'GALERÍA DE ALEBRIJES\nSpirit Guides & Crafts',p.teal,tealGlowMat,'alebrije'],
    [10.2,8.5,-Math.PI/2,'CAFÉ & CANTO NOCTURNO\nChocolate, Guitarra & Vida',p.purple,pinkGlowMat,'cafe'],
  ];
  const shopGroups:T.Group[]=[];
  for(const [lx,lz,rot,title,wallMat,trimMat,kind] of afterlifeShops){
    const shop=new T.Group();shop.name=title.split('\n')[0];shop.position.set(lx,0,lz);shop.rotation.y=rot;grandPlaza.add(shop);shopGroups.push(shop);
    box(shop,obsidianMat,0,.03,0,5.2,.08,3.6);
    box(shop,wallMat,0,1.9,-1.68,5.2,3.8,.22);
    for(const side of [-1,1])box(shop,wallMat,side*2.48,1.9,0,.24,3.8,3.4);
    box(shop,p.purple,0,3.85,0,5.4,.28,3.8);
    box(shop,trimMat,0,4.02,0,5.5,.08,3.9);
    arch(shop,p,0,.04,1.65,4.2,3.5);
    sign(shop,title,0,3.25,1.76,3.8,.52);
    box(shop,p.wood,0,.52,.85,3.4,1.02,.72);
    box(shop,trimMat,0,1.05,.85,3.5,.06,.78);
    for(const cx of [-1.8,1.8])ball(shop,trimMat,cx,3.25,1.82,.14,.18,.14);
    if(kind==='bakery'){
      for(let i=-2;i<=2;i++){cylinder(shop,p.cream,i*.55,1.10,.82,.18,.04);ball(shop,p.bread,i*.55,1.18,.82,.14,.08,.12);}
      for(const bx of [-1.2,0,1.2]){const sk=calavera(p,true);sk.scale.setScalar(.12);sk.position.set(bx,1.62,-1.35);shop.add(sk);}
    }else if(kind==='florist'){
      for(let i=-2;i<=2;i++)bouquet(shop,p,i*.62,1.08,.82,.30);
      for(let yy=1.2;yy<=2.5;yy+=.55)for(const fx of [-1.4,1.4])flower(shop,p,fx,yy,-1.48,.16,yy>1.8?p.pink:p.orange);
    }else if(kind==='alebrije'){
      for(const [idx,ax] of [-1.1,0,1.1].entries()){
        const sc=createSculptedAlebrije([pinkGlowMat,tealGlowMat,petalGlowMat][idx],[cityGlowMat,pinkGlowMat,tealGlowMat][idx],purpleGlowMat,.36);
        sc.group.position.set(ax,1.28,.85);sc.group.rotation.y=.3*(idx-1);shop.add(sc.group);
      }
    }else{
      for(const tx of [-1.1,1.1]){
        cylinder(shop,p.gold,tx,1.15,.85,.12,.16);
        cylinder(shop,p.cream,tx+.3,1.10,.85,.08,.06);
      }
      const cafGuitar=box(shop,p.woodLight,-1.4,1.65,-1.45,.32,.72,.08);cafGuitar.rotation.z=.22;
    }
    const vendor=calaveraActor(wallMat,p.gold,kind==='bakery'||kind==='cafe');
    vendor.g.position.set(0,.06,-.2);shop.add(vendor.g);
  }
  // Overhead illuminated city lanterns spanning Calle de los Espíritus
  for(const sz of [10.0,15.8]){
    line(grandPlaza,p.iron,[new T.Vector3(-8.2,4.4,sz),new T.Vector3(0,3.95,sz),new T.Vector3(8.2,4.4,sz)],.018);
    for(let k=0;k<7;k++){
      const t=(k+.5)/7,lx=-7.5+t*15,ly=4.4-Math.sin(t*Math.PI)*.45;
      ball(grandPlaza,k%2?cityGlowMat:tealGlowMat,lx,ly-.20,sz,.14,.18,.14);
    }
  }
  for(const sx of [-2.45,2.45]){
    box(grandPlaza,p.gold,sx,.12,15.5,.18,.18,12.2);
    for(let pz=10;pz<=20;pz+=2.5){
      cylinder(grandPlaza,p.cream,sx,.75,pz,.16,1.4);
      ball(grandPlaza,petalGlowMat,sx,1.62,pz,.20,.26,.20);
    }
  }
  const pavilionRoof=new T.Group();pavilionRoof.name='Ofrenda Customs Arrival Pavilion';pavilionRoof.position.set(0,0,18.2);grandPlaza.add(pavilionRoof);
  for(const pz of [-1.45,1.45]){
    arch(pavilionRoof,p,0,0,pz,7.4,6.4);
    for(let k=-6;k<=6;k++){
      const ang=(k+6)/12*Math.PI;
      ball(pavilionRoof,k%2?tealGlowMat:cityGlowMat,Math.cos(ang)*3.7,4.9+Math.sin(ang)*1.5,pz,.16,.16,.16);
    }
  }
  box(pavilionRoof,obsidianMat,0,6.25,0,6.8,.22,3.4);
  box(pavilionRoof,tealGlowMat,-1.6,6.18,0,2.2,.08,2.6);
  box(pavilionRoof,pinkGlowMat,1.6,6.18,0,2.2,.08,2.6);
  box(pavilionRoof,cityGlowMat,0,6.18,0,1.1,.08,2.8);
  sign(pavilionRoof,'DEPARTAMENTO DE LLEGADAS · OFRENDA CUSTOMS\nMarigold Crossing Registry',0,5.25,1.48,4.6,.68);
  for(const side of [-1,1]){
    const booth=new T.Group();booth.position.set(side*3.6,0,18.2);booth.rotation.y=side*-Math.PI/2;grandPlaza.add(booth);
    box(booth,obsidianMat,0,.55,0,2.4,1.1,1.15);box(booth,p.gold,0,1.12,0,2.55,.08,1.25);
    box(booth,tealGlowMat,0,.62,.59,1.8,.16,.03);
    for(const bx of [-1.05,1.05])cylinder(booth,p.cream,bx,1.65,-.42,.09,2.1);
    box(booth,p.purple,0,2.65,0,2.5,.32,1.35);
    box(booth,cityGlowMat,0,2.84,0,2.3,.06,1.38);
    sign(booth,'OFRENDA\nCUSTOMS',0,3.10,.02,1.9,.40);
    const clerkHead=createPaintedSkullHead(tealGlowMat,1.05);clerkHead.position.set(0,1.62,-.1);booth.add(clerkHead);
    cylinder(booth,p.cream,0,1.76,-.1,.28,.03);cylinder(booth,p.gold,0,1.82,-.1,.14,.12);
    box(booth,p.teal,0,1.28,-.1,.38,.36,.22);
    ball(booth,tealGlowMat,0,1.35,.42,.09,.12,.09);
    box(booth,p.terra,1.48,.24,.15,.65,.48,.48);box(booth,p.gold,1.48,.24,.40,.66,.06,.04);
    box(booth,p.rose,1.48,.62,.15,.48,.28,.38);
  }

  // Grand Afterlife Plaza circular floor & Piedra del Sol inlay
  const plazaBase=cylinder(grandPlaza,obsidianMat,0,-.45,0,12.6,.9);plazaBase.receiveShadow=false;
  cylinder(grandPlaza,p.terra,0,.02,0,12.0,.08);
  mesh(grandPlaza,own(new T.RingGeometry(4.8,5.25,48)),pinkGlowMat,0,.082,0).rotation.x=-Math.PI/2;
  mesh(grandPlaza,own(new T.RingGeometry(2.1,2.45,48)),cityGlowMat,0,.089,0).rotation.x=-Math.PI/2;
  mesh(grandPlaza,own(new T.RingGeometry(10.8,11.3,56)),tealGlowMat,0,.096,0).rotation.x=-Math.PI/2;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const ray=box(grandPlaza,i%2?p.gold:cityGlowMat,Math.cos(a)*7.8,i%2?.066:.071,Math.sin(a)*7.8,5.8,.010,.18);ray.rotation.y=-a;
    if(Math.abs(Math.sin(a))>.2||Math.cos(a)<0){
      const px=Math.cos(a)*11.5,pz=Math.sin(a)*11.5;
      cylinder(grandPlaza,p.cream,px,.85,pz,.20,1.7);
      ball(grandPlaza,i%2?tealGlowMat:cityGlowMat,px,1.92,pz,.24,.32,.24);
    }
  }

  // Flanking tiered multi-district stepped temple colonnades north of the Grand Plaza framing the skyline
  for(const side of [-1,1]){
    const terraceDeck=new T.Group();terraceDeck.position.set(side*16.5,-.6,-14.5);terraceDeck.rotation.y=side*-.28;grandPlaza.add(terraceDeck);
    box(terraceDeck,obsidianMat,0,0,0,9.5,1.2,7.2);
    box(terraceDeck,p.gold,0,.64,0,9.1,.08,6.8);
    for(let cx=-3.2;cx<=3.2;cx+=1.6){
      cylinder(terraceDeck,p.cream,cx,2.1,-2.2,.16,2.9);
      ball(terraceDeck,petalGlowMat,cx,3.72,-2.2,.22,.28,.22);
    }
    box(terraceDeck,p.purple,0,3.85,-2.2,8.4,.42,1.6);
    box(terraceDeck,cityGlowMat,0,4.10,-2.2,8.0,.08,1.64);
  }

  const afterFlags:{mesh:T.Mesh;phase:number}[]=[];
  const afterCanopy=new T.Group();afterCanopy.name='Afterlife plaza papel picado';grandPlaza.add(afterCanopy);
  for(const [row,z1,z2] of [[0,-5.5,7.0],[1,-2.5,5.0],[2,3.5,-6.5],[3,-7.2,6.2]] as const){
    const x1=row<2?-8.8:-9.5,x2=row<2?8.8:9.5;
    for(let k=0;k<11;k++){
      const t=(k+.5)/11,px=x1+(x2-x1)*t,pz=z1+(z2-z1)*t,py=6.6-Math.sin(t*Math.PI)*.95;
      const fl=mesh(afterCanopy,planeGeo,paperMats[(k+row)%paperMats.length],px,py,pz);
      fl.rotation.y=-Math.atan2(z2-z1,x2-x1);
      afterFlags.push({mesh:fl,phase:k*.6+row*1.3});
    }
  }
  const plazaPetalCount=120,plazaPetalPos=new Float32Array(plazaPetalCount*3);
  const plazaPetalSeeds=Array.from({length:plazaPetalCount},(_,i)=>({ang:i*2.399,r:1.5+rng()*9.2,y:.4+rng()*6.2,speed:.24+(i%5)*.08}));
  const fillPlazaPetals=(t:number)=>{
    for(let i=0;i<plazaPetalCount;i++){
      const s=plazaPetalSeeds[i],a=s.ang+t*.22;
      plazaPetalPos[i*3]=Math.cos(a)*s.r+Math.sin(t*.7+i)*.4;
      plazaPetalPos[i*3+1]=.4+((s.y+t*s.speed)%6.4);
      plazaPetalPos[i*3+2]=Math.sin(a)*s.r+Math.cos(t*.6+i)*.4;
    }
  };
  fillPlazaPetals(0);
  const plazaPetalGeo=own(new T.BufferGeometry());plazaPetalGeo.setAttribute('position',new T.BufferAttribute(plazaPetalPos,3).setUsage(T.DynamicDrawUsage));
  const plazaPetalMat=own(new T.PointsMaterial({color:'#ffbe4f',size:.34,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const plazaPetals=new T.Points(plazaPetalGeo,plazaPetalMat);plazaPetals.name='Afterlife plaza petals';plazaPetals.frustumCulled=false;grandPlaza.add(plazaPetals);

  // Grand Afterlife Concert Stage at local (0, 0, -7.8 -> world [58, 148, -179.8]).
  const stageGroup=new T.Group();stageGroup.position.set(0,0,-7.8);grandPlaza.add(stageGroup);
  box(stageGroup,obsidianMat,0,.22,0,7.2,.44,3.4);
  box(stageGroup,p.gold,0,.46,0,6.9,.08,3.1);
  arch(stageGroup,p,0,.48,-1.1,6.4,5.2);
  for(let i=0;i<=16;i++){
    const a=i/16*Math.PI;
    ball(stageGroup,i%2?petalGlowMat:pinkGlowMat,Math.cos(a)*3.2,4.15+Math.sin(a)*1.45,-1.0,.18,.18,.18);
  }
  sign(stageGroup,'PLAZA DE LOS ANCESTROS\nGran Gala del Más Allá',0,4.72,-.95,3.8,.62);
  for(const fx of [-2.9,-1.5,1.5,2.9])ball(stageGroup,cityGlowMat,fx,.54,1.35,.12,.16,.12);
  const afterSpotBeam=new T.Mesh(own(new T.ConeGeometry(1.85,4.4,24,1,true)),own(new T.MeshBasicMaterial({color:'#ff7dc4',transparent:true,opacity:.11,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
  afterSpotBeam.name='Afterlife stage spotlight beam';afterSpotBeam.position.set(0,2.6,.4);stageGroup.add(afterSpotBeam);

  // True-proportioned painted calavera actor helper
  function calaveraActor(suitMat:T.Material,accentMat:T.Material,hat=false){
    const g=new T.Group(),torso=new T.Group(),head=new T.Group();g.add(torso);head.position.y=1.55;torso.add(head);
    box(torso,suitMat,0,1.10,0,.38,.52,.22);box(torso,accentMat,0,1.12,.12,.20,.42,.02);
    for(let r=0;r<3;r++)box(torso,p.cream,0,.98+r*.11,.135,.22,.03,.02);
    head.add(createPaintedSkullHead(accentMat===p.gold?pinkGlowMat:accentMat,1));
    if(hat){cylinder(head,p.cream,0,.17,0,.32,.035);cylinder(head,p.gold,0,.22,0,.16,.13);}
    const arms:T.Group[]=[];
    for(const side of [-1,1]){
      const arm=new T.Group();arm.position.set(side*.25,1.30,0);torso.add(arm);
      cylinder(arm,suitMat,0,-.22,0,.055,.44);ball(arm,p.cream,0,-.46,0,.048,.055,.042);
      arms.push(arm);
      cylinder(g,suitMat,side*.10,.42,0,.07,.82);
    }
    return {g,torso,head,arms};
  }
  const afterlifeCrooner=calaveraActor(p.rose,p.gold,true);afterlifeCrooner.g.name='Afterlife plaza singer';afterlifeCrooner.g.position.set(0,.50,.4);stageGroup.add(afterlifeCrooner.g);
  cylinder(afterlifeCrooner.torso,p.rose,0,.52,0,.32,.62);cylinder(afterlifeCrooner.torso,p.gold,0,.30,0,.35,.08);
  for(let f=0;f<5;f++)flower(afterlifeCrooner.head,p,-.18+f*.09,.22,.14,.065,f%2?p.orange:p.pink);
  batchRigid(afterlifeCrooner.head);
  cylinder(stageGroup,p.iron,0,.88,.85,.025,.76);ball(stageGroup,p.gold,0,1.28,.85,.05,.06,.05);
  const afterlifeBand=[
    {x:-1.45,z:.28,rot:.22,col:p.cream,inst:'heroGuitar'},
    {x:1.75,z:-.15,rot:-.25,col:p.teal,inst:'horn'},
    {x:-2.65,z:.05,rot:.38,col:p.ochre,inst:'guitar'},
  ].map(m=>{
    const actor=calaveraActor(m.col,p.gold,true);actor.g.position.set(m.x,.50,m.z);actor.g.rotation.y=m.rot;stageGroup.add(actor.g);
    if(m.inst==='heroGuitar'){
      actor.g.name='Afterlife lead guitarist';
      const gGroup=new T.Group();gGroup.position.set(.04,1.02,.25);gGroup.rotation.z=.38;actor.torso.add(gGroup);
      ball(gGroup,p.cream,-.06,-.02,0,.22,.19,.075);ball(gGroup,p.cream,.11,.03,0,.15,.14,.07);
      box(gGroup,p.gold,.04,0,.072,.08,.08,.012);
      box(gGroup,p.wood,.34,.08,0,.48,.05,.04);
      box(gGroup,p.gold,.59,.10,0,.11,.08,.045);
      cylinder(stageGroup,p.gold,m.x,.49,m.z,.52,.04);
      actor.arms[0].rotation.x=-.95;actor.arms[1].rotation.x=-1.02;
    }else if(m.inst==='guitar'){
      const gu=box(actor.torso,p.woodLight,.05,1.02,.24,.34,.22,.07);gu.rotation.z=.3;
      actor.arms[0].rotation.x=-.85;actor.arms[1].rotation.x=-.95;
    }else{
      cylinder(actor.torso,p.gold,.18,1.34,.36,.04,.38).rotation.x=Math.PI/2;
      ball(actor.torso,p.gold,.18,1.34,.56,.09,.09,.03);actor.arms[1].rotation.x=-1.15;
    }
    return actor;
  });

  // 4c. WEST WING: Salón de los Retratos & El Olvido ([34, UNDERWORLD_Y=148, -172]) with painted portrait canvases!
  const westWing=new T.Group();westWing.name='Salón de los Retratos West Wing';westWing.position.set(-24,0,0);grandPlaza.add(westWing);
  box(grandPlaza,obsidianMat,-14.5,-.42,0,7.2,.84,4.2);box(grandPlaza,p.terra,-14.5,.02,0,7.2,.08,3.8);
  for(const bz of [-1.82,1.82]){
    box(grandPlaza,p.gold,-14.5,.88,bz,7.2,.08,.09);
    for(let k=0;k<5;k++)cylinder(grandPlaza,p.cream,-17.5+k*1.5,.48,bz,.06,.76);
  }
  for(const bx of [-16.6,-14.5,-12.4])for(const bz of [-1.82,1.82]){
    cylinder(grandPlaza,p.cream,bx,1.16,bz,.09,.56);ball(grandPlaza,cityGlowMat,bx,1.52,bz,.13,.16,.13);
  }
  cylinder(westWing,obsidianMat,0,-.45,0,7.4,.9);cylinder(westWing,p.terra,0,.02,0,7.0,.08);
  mesh(westWing,own(new T.RingGeometry(5.6,6.1,40)),cityGlowMat,0,.078,0).rotation.x=-Math.PI/2;
  arch(westWing,p,5.6,0,0,4.2,4.4).rotation.y=Math.PI/2;
  const portraitNames=['Abuela Elena','Maestro Tomás','Tía Sofía','Abuelo Mateo','Prima Valeria','Don Héctor'];
  for(let k=0;k<6;k++){
    const ang=Math.PI*.55+(k/5)*Math.PI*0.92,fx=Math.cos(ang)*5.5,fz=Math.sin(ang)*5.5;
    const frame=new T.Group();frame.position.set(fx,0,fz);frame.rotation.y=-ang-Math.PI/2;westWing.add(frame);
    cylinder(frame,p.wood,0,1.0,0,.09,2.0);
    box(frame,p.gold,0,2.25,0,1.35,1.65,.12);
    const tex=own(createPortraitTexture(k));
    const canvasMat=own(new T.MeshStandardMaterial({map:tex,roughness:.55}));
    mesh(frame,own(new T.PlaneGeometry(1.06,1.34)),canvasMat,0,2.25,.07);
    sign(frame,portraitNames[k],0,1.32,.14,1.2,.24);
    candle(frame,p,-.42,1.12,.38,.18);candle(frame,p,.42,1.12,.38,.18);
  }
  box(westWing,p.wood,0,.44,-1.8,2.4,.88,1.0);box(westWing,p.cloth,0,.90,-1.8,2.52,.05,1.1);
  for(let i=0;i<5;i++)flower(westWing,p,-.9+i*.45,.96,-1.42,.12,i%2?p.orange:p.yellow);
  ball(westWing,p.cream,0,1.24,-1.8,.24,.28,.08);box(westWing,p.gold,0,1.68,-1.8,.08,.48,.05);
  sign(westWing,'SALÓN DE LOS RETRATOS\nRemembered Through Stories',0,3.6,-5.1,3.4,.62);
  const portraitElder=calaveraActor(p.ochre,p.gold,true);portraitElder.g.name='Portrait gallery calavera keeper';portraitElder.g.position.set(-1.9,.08,1.2);portraitElder.g.rotation.y=1.1;westWing.add(portraitElder.g);

  // 4d. EAST WING: Paseo de las Cascadas & Jardín de Alebrijes ([82, UNDERWORLD_Y=148, -172]) with sculpted Alebrijes!
  const eastWing=new T.Group();eastWing.name='Jardín de Alebrijes East Wing';eastWing.position.set(24,0,0);grandPlaza.add(eastWing);
  box(grandPlaza,obsidianMat,14.5,-.42,0,7.2,.84,4.2);box(grandPlaza,p.terra,14.5,.02,0,7.2,.08,3.8);
  for(const bz of [-1.82,1.82]){
    box(grandPlaza,p.gold,14.5,.88,bz,7.2,.08,.09);
    for(let k=0;k<5;k++)cylinder(grandPlaza,p.cream,11.5+k*1.5,.48,bz,.06,.76);
  }
  for(const bx of [12.4,14.5,16.6])for(const bz of [-1.82,1.82]){
    cylinder(grandPlaza,p.cream,bx,1.16,bz,.09,.56);ball(grandPlaza,tealGlowMat,bx,1.52,bz,.13,.16,.13);
  }
  cylinder(eastWing,obsidianMat,0,-.45,0,7.4,.9);cylinder(eastWing,p.terra,0,.02,0,7.0,.08);
  mesh(eastWing,own(new T.RingGeometry(5.6,6.1,40)),tealGlowMat,0,.078,0).rotation.x=-Math.PI/2;
  arch(eastWing,p,-5.6,0,0,4.2,4.4).rotation.y=Math.PI/2;
  cylinder(eastWing,obsidianMat,0,.38,0,1.9,.76);cylinder(eastWing,tealGlowMat,0,.78,0,1.6,.04);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;flower(eastWing,p,Math.cos(a)*1.3,.82,Math.sin(a)*1.3,.14,i%2?p.orange:p.pink);}
  const gardenAlebrijes:{wings:T.Group[];phase:number}[]=[];
  for(const [idx,[ax,az,rot,colA,colB,colC]] of ([
    [3.2,-3.2,-2.2,pinkGlowMat,tealGlowMat,petalGlowMat],
    [4.5,0,-1.57,tealGlowMat,pinkGlowMat,purpleGlowMat],
    [3.2,3.2,-.9,petalGlowMat,purpleGlowMat,tealGlowMat],
  ] as const).entries()){
    const plinth=new T.Group();plinth.position.set(ax,0,az);eastWing.add(plinth);
    box(plinth,obsidianMat,0,.58,0,1.25,1.16,1.25);box(plinth,p.gold,0,1.18,0,1.36,.08,1.36);
    const sc=createSculptedAlebrije(colA,colB,colC,.88);
    sc.group.position.set(0,1.56,0);sc.group.rotation.y=rot;plinth.add(sc.group);
    gardenAlebrijes.push({wings:sc.wings,phase:idx*2.1});
  }
  sign(eastWing,'JARDÍN DE ALEBRIJES\nSpirit Guides & Marigold Falls',0,3.6,-5.1,3.4,.62,0);

  // 4 Dancing Calaveras waltzing across the Grand Afterlife Plaza!
  const plazaCalaveras=[
    {x:-3.2,z:-1.6,col:p.pink,hat:false},{x:3.2,z:-1.6,col:p.teal,hat:true},
    {x:-2.1,z:1.6,col:p.ochre,hat:true},{x:2.1,z:1.6,col:p.rose,hat:false},
  ].map((d,i)=>{
    const c=calaveraActor(d.col,p.gold,d.hat);c.g.position.set(d.x,.08,d.z);
    if(!d.hat)cylinder(c.torso,d.col,0,.52,0,.28,.56);
    grandPlaza.add(c.g);
    return {c,baseX:d.x,baseZ:d.z,phase:i*1.57};
  });

  // 6 Interactive Afterlife Calavera Citizens
  const afterlifeCitizens=[
    {host:terrace,wx:58-4.2,wz:-142+3.5,lx:-4.2,lz:3.5,rot:1.1,col:p.teal,hat:true},
    {host:terrace,wx:58-3.0,wz:-142+3.9,lx:-3.0,lz:3.9,rot:-1.9,col:p.pink,hat:false},
    {host:terrace,wx:58+4.1,wz:-142+2.6,lx:4.1,lz:2.6,rot:-1.3,col:p.ochre,hat:true},
    {host:grandPlaza,wx:58-8.8,wz:-172-2.2,lx:-8.8,lz:-2.2,rot:.9,col:p.purple,hat:false},
    {host:grandPlaza,wx:58+8.6,wz:-172-2.0,lx:8.6,lz:-2.0,rot:-1.1,col:p.rose,hat:true},
    {host:grandPlaza,wx:58+8.8,wz:-172+4.2,lx:8.8,lz:4.2,rot:-2.1,col:p.teal,hat:false},
  ].map((d,i)=>{
    const c=calaveraActor(d.col,p.gold,d.hat);c.g.name='Afterlife welcoming citizen';
    c.g.position.set(d.lx,.08,d.lz);c.g.rotation.y=d.rot;d.host.add(c.g);
    return {c,wx:d.wx,wz:d.wz,baseRot:d.rot,phase:i*1.3,greet:0};
  });

  // Grand Afterlife Calavera Parade circling outer Grand Plaza
  const afterlifeParade:{g:T.Group;offset:number;kind:'float'|'mojiganga'|'marcher';actor?:ReturnType<typeof calaveraActor>;limbs?:T.Group[]}[]=[];
  const aFloat=new T.Group();aFloat.name='Afterlife marigold parade float';grandPlaza.add(aFloat);
  box(aFloat,obsidianMat,0,.42,0,1.45,.24,2.2);box(aFloat,petalGlowMat,0,.58,0,1.52,.10,2.28);
  for(const wx of [-.78,.78])for(const wz of [-.75,.75])cylinder(aFloat,cityGlowMat,wx,.22,wz,.22,.09).rotation.z=Math.PI/2;
  arch(aFloat,p,0,.58,0,1.25,2.1);
  for(let i=0;i<=8;i++){const a=i/8*Math.PI;ball(aFloat,i%2?petalGlowMat:pinkGlowMat,Math.cos(a)*.62,1.9+Math.sin(a)*.62,0,.14,.14,.14);}
  const aFloatCrest=calavera(p,true);aFloatCrest.scale.setScalar(.36);aFloatCrest.position.set(0,1.18,.2);aFloat.add(aFloatCrest);
  batchRigid(aFloat);
  afterlifeParade.push({g:aFloat,offset:0,kind:'float'});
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
    if(m%2===0){
      cylinder(marcher.torso,p.gold,0,.95,.28,.17,.22);cylinder(marcher.torso,cityGlowMat,0,1.07,.28,.16,.03);
    }else{
      cylinder(marcher.arms[0],p.gold,0,-.12,.10,.022,1.6);
      box(marcher.arms[0],m===1?pinkGlowMat:tealGlowMat,.24,.50,.10,.48,.36,.025);
      ball(marcher.arms[0],petalGlowMat,0,.74,.10,.12,.12,.12);
    }
    afterlifeParade.push({g:marcher.g,offset:m*Math.PI*.5+.35,kind:'marcher',actor:marcher});
  }
  const poseAfterlifeParade=(time:number)=>{
    afterlifeParade.forEach((entry,idx)=>{
      const ang=entry.offset+time*.24,px=Math.sin(ang)*7.2,pz=1.4+Math.cos(ang)*5.4;
      entry.g.position.set(px,entry.kind==='marcher'?Math.abs(Math.sin(time*3.2+idx))*.05:.06,pz);
      entry.g.rotation.y=Math.atan2(Math.cos(ang)*7.2,-Math.sin(ang)*5.4);
      if(entry.kind==='mojiganga'&&entry.limbs){
        entry.g.rotation.z=Math.sin(time*2.2+idx)*.07;
        entry.limbs[0].rotation.z=-.38+Math.sin(time*3.0+idx)*.28;entry.limbs[1].rotation.z=.38-Math.sin(time*3.0+idx)*.28;
      }else if(entry.kind==='marcher'&&entry.actor){
        entry.actor.torso.rotation.z=Math.sin(time*3.2+idx)*.05;
        entry.actor.head.rotation.y=Math.sin(time*1.3+idx)*.18;
        entry.actor.arms[0].rotation.x=-.45+Math.sin(time*4.4+idx)*.20;entry.actor.arms[1].rotation.x=-.55-Math.sin(time*4.4+idx)*.22;
      }
    });
  };
  poseAfterlifeParade(0);

  const afterlifePromenaders=[
    {x:56.7,zMin:-161,zMax:-146,speed:.42,phase:0,col:p.teal,hat:true},
    {x:59.3,zMin:-161,zMax:-146,speed:.38,phase:2.8,col:p.pink,hat:false},
    {x:53.4,zMin:-145,zMax:-138,speed:.32,phase:1.1,col:p.ochre,hat:true},
    {x:62.0,zMin:-145,zMax:-138,speed:.35,phase:4.0,col:p.purple,hat:false},
    {x:51.8,zMin:-163.5,zMax:-154.5,speed:.44,phase:.8,col:p.rose,hat:true},
    {x:53.2,zMin:-163.0,zMax:-155.0,speed:.36,phase:2.1,col:p.ochre,hat:false},
    {x:63.2,zMin:-163.5,zMax:-154.5,speed:.41,phase:3.4,col:p.teal,hat:false},
    {x:64.8,zMin:-162.8,zMax:-155.2,speed:.39,phase:1.7,col:p.cream,hat:true},
  ].map(d=>{
    const actor=calaveraActor(d.col,p.gold,d.hat);actor.g.name='Afterlife strolling citizen';
    actor.g.position.set(d.x,UNDERWORLD_Y+.08,(d.zMin+d.zMax)/2);root.add(actor.g);
    return {...d,actor};
  });

  // Illuminated Afterlife Sky-Tram gliding smoothly across the elevated city viaducts
  const skyTram=new T.Group();skyTram.name='Monorriel de las Ánimas Sky-Tram';metropolis.add(skyTram);
  box(skyTram,p.purple,0,0,0,9.5,2.2,2.4);
  box(skyTram,cityGlowMat,0,.15,1.24,7.8,.75,.08);
  box(skyTram,cityGlowMat,0,.15,-1.24,7.8,.75,.08);
  box(skyTram,tealGlowMat,0,1.18,0,9.2,.24,2.5);
  for(const tx of [-3.2,0,3.2])ball(skyTram,petalGlowMat,tx,1.55,0,.22,.22,.22);
  batchRigid(skyTram);

  // 5. ELEVATED WORLD OF THE DEAD METROPOLIS (centered around y=148m)
  const towerMats=[
    own(new T.MeshBasicMaterial({color:'#23173c'})),
    own(new T.MeshBasicMaterial({color:'#69214f'})),
    own(new T.MeshBasicMaterial({color:'#9b4728'})),
    own(new T.MeshBasicMaterial({color:'#195866'})),
    own(new T.MeshBasicMaterial({color:'#2d3478'})),
    own(new T.MeshBasicMaterial({color:'#8b5d20'})),
  ];
  const cliffBuckets:{pos:[number,number,number];scl:[number,number,number]}[][]=[[],[],[],[],[],[]];
  const windowMats=[cityGlowMat,petalGlowMat,pinkGlowMat,tealGlowMat];
  const windowBuckets:{pos:[number,number,number];scl:[number,number,number]}[][]=[[],[],[],[]];
  const domeList:{pos:[number,number,number];scl:[number,number,number];bucket:number}[]=[];

  for(let i=0;i<820;i++){
    const band=i%5,angle=(-0.92+(i*0.027)%1.84)*1.12;
    const radius=band===0?46+rng()*38:band===1?88+rng()*58:band===2?148+rng()*75:band===3?225+rng()*105:320+rng()*115;
    const cx=58+Math.sin(angle)*radius*1.26;
    const cz=-165-Math.cos(angle)*radius;
    const baseY=82+band*13+rng()*12;
    const w=6.8+rng()*10.5,d=6.8+rng()*10.5,h=20+band*15+rng()*42;
    const pBucket=i%towerMats.length;

    if(i%2===0){
      cliffBuckets[0].push({pos:[cx,baseY-6,cz],scl:[w*1.32,14,d*1.32]});
      cliffBuckets[pBucket].push({pos:[cx,baseY+1.5,cz],scl:[w*1.12,4.5,d*1.12]});
    }
    cliffBuckets[pBucket].push({pos:[cx,baseY+h/2,cz],scl:[w,h,d]});

    const rows=3+Math.floor(rng()*5);
    for(let r=0;r<rows;r++){
      const wy=baseY+h*(.16+r*.17),wb=(i+r)%4;
      windowBuckets[wb].push({pos:[cx,wy,cz+d*.515],scl:[w*.78,Math.max(.55,h*.032),.26]});
      for(let c=-1;c<=1;c++)windowBuckets[(wb+1)%4].push({pos:[cx+c*w*.26,wy+h*.06,cz+d*.52],scl:[w*.16,h*.08,.24]});
      if(r%2===0)windowBuckets[1].push({pos:[cx,wy-h*.04,cz+d*.54],scl:[w*.86,.35,.48]});
    }

    if(i%3===0){
      cliffBuckets[(pBucket+2)%towerMats.length].push({pos:[cx,baseY+h+2.8,cz],scl:[w*.74,5.4,d*.74]});
      windowBuckets[0].push({pos:[cx,baseY+h+5.8,cz],scl:[w*.76,.45,d*.76]});
      cliffBuckets[(pBucket+3)%towerMats.length].push({pos:[cx,baseY+h+8.2,cz],scl:[w*.48,4.6,d*.48]});
      windowBuckets[(i+1)%4].push({pos:[cx,baseY+h+11.4,cz],scl:[w*.20,3.4,d*.20]});
    }else if(i%4===1){
      domeList.push({pos:[cx,baseY+h+1.6,cz],scl:[w*.36,h*.14+2.6,d*.36],bucket:i%4});
      windowBuckets[0].push({pos:[cx,baseY+h+4.8,cz],scl:[.45,3.2,.45]});
    }
  }
  cliffBuckets.forEach((list,i)=>{
    const im=own(new T.InstancedMesh(boxGeo,towerMats[i],Math.max(1,list.length)));
    list.forEach((item,idx)=>{pos.set(...item.pos);quat.identity();scl.set(...item.scl);mat.compose(pos,quat,scl);im.setMatrixAt(idx,mat);});
    im.frustumCulled=false;metropolis.add(im);
  });
  for(let b=0;b<4;b++){
    const sub=domeList.filter(d=>d.bucket===b);
    const im=own(new T.InstancedMesh(sphereGeo,windowMats[b],Math.max(1,sub.length)));
    sub.forEach((d,idx)=>{pos.set(...d.pos);quat.identity();scl.set(...d.scl);mat.compose(pos,quat,scl);im.setMatrixAt(idx,mat);});
    im.frustumCulled=false;metropolis.add(im);
  }
  windowBuckets.forEach((list,i)=>{
    const im=own(new T.InstancedMesh(boxGeo,windowMats[i],Math.max(1,list.length)));
    list.forEach((item,idx)=>{pos.set(...item.pos);quat.identity();scl.set(...item.scl);mat.compose(pos,quat,scl);im.setMatrixAt(idx,mat);});
    im.frustumCulled=false;metropolis.add(im);
  });

  // Animated Marigold Waterfalls ("Cascadas de Cempasúchil"): shimmering ribbon streams, pulsing plunge ripples & golden spray!
  const waterfallCount=380,waterfallPos=new Float32Array(waterfallCount*3);
  const wfAnchors=[[10,-198,178,44],[106,-198,178,44],[-18,-235,194,50],[134,-235,194,50],[32,-250,188,46],[84,-250,188,46]];
  const wfRipples:{mesh:T.Mesh;baseScl:number;phase:number}[]=[];
  const wfRibbons:{mesh:T.Mesh;topY:number;height:number;z:number;phase:number}[]=[];
  const wfFlowMat=own(new T.MeshBasicMaterial({color:'#ffaa30',transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  for(const [idx,[wx,wz,wTop,wHeight]] of wfAnchors.entries()){
    box(metropolis,obsidianMat,wx,wTop-wHeight-2,wz+5,14,3.2,10);
    mesh(metropolis,cylGeo,petalGlowMat,wx,wTop-wHeight-.2,wz+5,5.8,.4,4.2);
    mesh(metropolis,cylGeo,tealGlowMat,wx,wTop-wHeight+.1,wz+5,4.2,.25,3.0);
    const ripple=mesh(metropolis,own(new T.TorusGeometry(4.4,.18,6,28)),cityGlowMat,wx,wTop-wHeight+.35,wz+5);
    ripple.rotation.x=Math.PI/2;
    wfRipples.push({mesh:ripple,baseScl:1,phase:idx*1.1});
    for(let k=0;k<4;k++){
      const r=mesh(metropolis,boxGeo,wfFlowMat,wx+(k-1.5)*1.4,wTop-wHeight*.5,wz+2.2,.95,wHeight*.45,.5);
      r.rotation.x=-.12;
      wfRibbons.push({mesh:r,topY:wTop,height:wHeight,z:wz,phase:idx*.7+k*.25});
    }
  }
  const fillWaterfalls=(t:number)=>{
    for(let i=0;i<waterfallCount;i++){
      const wf=wfAnchors[i%wfAnchors.length],phase=((i/waterfallCount)*3+t*.32)%1;
      waterfallPos[i*3]=wf[0]+Math.sin(i*1.9+t*3)*1.8;
      waterfallPos[i*3+1]=wf[2]-phase*wf[3];
      waterfallPos[i*3+2]=wf[1]+phase*6.5;
    }
  };
  fillWaterfalls(0);
  const wfGeo=own(new T.BufferGeometry());wfGeo.setAttribute('position',new T.BufferAttribute(waterfallPos,3).setUsage(T.DynamicDrawUsage));
  const wfMat=own(new T.PointsMaterial({color:'#ffad3b',size:1.65,transparent:true,opacity:.88,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  const waterfalls=new T.Points(wfGeo,wfMat);waterfalls.frustumCulled=false;metropolis.add(waterfalls);

  // Sweeping upper Marigold Sky-Viaducts
  for(const [vy,vz,span] of [[158,-218,175],[188,-285,260],[144,-184,120],[174,-245,220],[212,-340,320]]){
    const count=44,arc=own(new T.InstancedMesh(boxGeo,petalGlowMat,count));
    for(let i=0;i<count;i++){
      const t=i/(count-1)-.5;
      pos.set(58+t*span,vy+Math.cos(t*Math.PI)*9,vz+Math.sin(t*Math.PI)*12);
      eul.set(0,0,-Math.sin(t*Math.PI)*.14);quat.setFromEuler(eul);scl.set(span/count*.95,.9,2.8);mat.compose(pos,quat,scl);
      arc.setMatrixAt(i,mat);
    }
    arc.frustumCulled=false;metropolis.add(arc);
  }

  // Sky cable-car gondolas & giant soaring sculpted Alebrije Guardián!
  const gondolas=Array.from({length:16},(_,i)=>{
    const g=new T.Group();
    box(g,cityGlowMat,0,0,0,3.2,1.4,1.6);box(g,i%2?pinkGlowMat:tealGlowMat,0,.9,0,3.6,.35,1.8);
    box(g,tealGlowMat,0,.25,.85,2.4,.5,.1);
    cylinder(g,p.gold,0,1.45,0,.08,1.1);
    batchRigid(g);
    metropolis.add(g);return {g,baseY:134+(i%5)*14,baseZ:-174-(i%4)*42,speed:.14+(i%3)*.06,phase:i*1.7,slope:(i%2?1:-1)*6};
  });
  const giantSculpt=createSculptedAlebrije(tealGlowMat,pinkGlowMat,petalGlowMat,6.8);
  const giantAlebrije=giantSculpt.group;giantAlebrije.name='Gran Alebrije Guardián';giantAlebrije.position.set(58,168,-165);metropolis.add(giantAlebrije);
  const skyAlebrijes=Array.from({length:6},(_,i)=>{
    const sc=createSculptedAlebrije(i%2?tealGlowMat:pinkGlowMat,i%2?petalGlowMat:cityGlowMat,purpleGlowMat,2.8);
    metropolis.add(sc.group);return {g:sc.group,wings:sc.wings,cx:58+(i-2.5)*24,cy:160+(i%3)*12,cz:-175-i*18,r:16+i*4,phase:i*1.4};
  });

  const skipStatic=new Set<T.Object3D>([
    portalCrest,outerPortalRing,innerPortalRing,portalVeil,portalGlowDisc,
    recipient,burstHalo,afterCanopy,afterSpotBeam,
    afterlifeCrooner.g,...afterlifeBand.map(b=>b.g),portraitElder.g,
    ...plazaCalaveras.map(c=>c.c.g),...afterlifeCitizens.map(c=>c.c.g),
    ...afterlifeParade.map(a=>a.g),...afterlifePromenaders.map(a=>a.actor.g),
    skyTram,giantAlebrije,...gondolas.map(g=>g.g),...skyAlebrijes.map(a=>a.g),
    ...pathRings,...wfRipples.map(r=>r.mesh),...wfRibbons.map(r=>r.mesh),
    ...gardenAlebrijes.flatMap(a=>a.wings),
    overlook,pavilionRoof,westWing,eastWing,terrace,grandPlaza,portalGate,...shopGroups,...pathGates,
  ]);
  root.traverse(o=>{
    if(o instanceof T.Mesh&&o.material===p.flame)skipStatic.add(o);
  });
  const mergeStaticContainer=(container:T.Object3D)=>{
    container.updateMatrixWorld(true);
    const invContainer=new T.Matrix4().copy(container.matrixWorld).invert();
    const batches=new Map<T.Material,{geos:T.BufferGeometry[];meshes:T.Mesh[]}>();
    const visit=(node:T.Object3D)=>{
      for(const ch of [...node.children]){
        if(skipStatic.has(ch))continue;
        if(ch instanceof T.Mesh&&!(ch instanceof T.InstancedMesh)&&!Array.isArray(ch.material)){
          let entry=batches.get(ch.material);
          if(!entry){entry={geos:[],meshes:[]};batches.set(ch.material,entry);}
          const localM=new T.Matrix4().multiplyMatrices(invContainer,ch.matrixWorld);
          const geo=ensureIndexed(ch.geometry.clone().applyMatrix4(localM));
          for(const k of Object.keys(geo.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')geo.deleteAttribute(k);
          entry.geos.push(geo);entry.meshes.push(ch);
        }else if(ch.children.length){
          visit(ch);
        }
      }
    };
    visit(container);
    for(const [material,entry] of batches){
      if(entry.meshes.length<2){entry.geos.forEach(g=>g.dispose());continue;}
      const merged=mergeGeometries(entry.geos,false);
      entry.geos.forEach(g=>g.dispose());
      if(!merged)continue;
      entry.meshes.forEach(m=>m.removeFromParent());
      const m=new T.Mesh(own(merged),material);m.castShadow=false;m.receiveShadow=false;
      container.add(m);
    }
    const prune=(node:T.Object3D)=>{
      for(const ch of [...node.children]){
        if(skipStatic.has(ch))continue;
        if(!(ch instanceof T.Mesh)&&!(ch instanceof T.InstancedMesh)&&!(ch instanceof T.Points)&&!(ch instanceof T.Light)){
          prune(ch);
          if(ch.children.length===0&&!ch.name)ch.removeFromParent();
        }
      }
    };
    prune(container);
  };
  for(const c of [overlook,pavilionRoof,...shopGroups,westWing,eastWing,terrace,grandPlaza,metropolis,portalGate,...pathGates])mergeStaticContainer(c);
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});

  const underworldFlames:{mesh:T.Mesh;baseScl:T.Vector3;baseY:number;phase:number}[]=[];
  root.traverse(o=>{
    if(o instanceof T.Mesh&&o.material===p.flame){
      underworldFlames.push({mesh:o,baseScl:o.scale.clone(),baseY:o.position.y,phase:Math.abs(o.position.x*4.7+o.position.z*8.1)});
    }
  });

  // High afterlife skyline fireworks blossoming behind the vast city towers.
  const afterlifeFireworks=[[-25,208,-240],[15,225,-265],[58,232,-250],[105,220,-260],[152,208,-235],[-65,200,-220],[190,202,-215],[58,215,-310]].map((anchor,idx)=>{
    const dirs=Array.from({length:90},()=>{const az=rng()*Math.PI*2,z=rng()*2-1,s=Math.sqrt(1-z*z);return new T.Vector3(Math.cos(az)*s,z,Math.sin(az)*s);});
    const data=new Float32Array(dirs.length*3),geo=own(new T.BufferGeometry());
    geo.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
    const fMat=own(new T.PointsMaterial({color:['#ffd16e','#ff66ae','#54f0e0','#ffa238'][idx%4],...(sparkMap?{map:sparkMap,alphaTest:.01}:{}),size:2.35,transparent:true,opacity:0,depthWrite:false,fog:false,blending:T.AdditiveBlending,toneMapped:false}));
    const pts=new T.Points(geo,fMat);pts.position.fromArray(anchor);pts.frustumCulled=false;metropolis.add(pts);
    return {dirs,data,geo,mat:fMat,pts};
  });

  const expandedPlaces=[
    {id:'overlook',name:'Mirador · Look Down at Living World',position:[51.8,UNDERWORLD_EYE_Y,-131.6] as [number,number,number],look:[56.0,1.2,-5.0] as [number,number,number]},
    {id:'terrace',name:'Arrival Terrace · Welcome Home',position:[58,UNDERWORLD_EYE_Y,-135.2] as [number,number,number],look:[58,UNDERWORLD_Y+1.6,-142.0] as [number,number,number]},
    {id:'customs',name:'Ofrenda Customs Gateway',position:[58,UNDERWORLD_EYE_Y,-149.8] as [number,number,number],look:[58,UNDERWORLD_Y+1.8,-156.5] as [number,number,number]},
    {id:'concert',name:'Plaza de los Ancestros · Guitarist & Gala',position:[58,UNDERWORLD_EYE_Y,-162.8] as [number,number,number],look:[58,UNDERWORLD_Y+2.5,-179.8] as [number,number,number]},
    {id:'portraits',name:'Salón de los Retratos · West Wing',position:[40.5,UNDERWORLD_EYE_Y,-172.0] as [number,number,number],look:[33.5,UNDERWORLD_Y+2.1,-172.0] as [number,number,number]},
    {id:'falls-terrace',name:'Jardín de Alebrijes · East Wing',position:[75.5,UNDERWORLD_EYE_Y,-172.0] as [number,number,number],look:[85.0,UNDERWORLD_Y+3.4,-178.0] as [number,number,number]},
    {id:'waterfalls',name:'Marigold Falls & Skyline Overlook',position:[51.2,UNDERWORLD_EYE_Y,-171.2] as [number,number,number],look:[38,UNDERWORLD_Y+9,-212] as [number,number,number]},
  ];
  const cityPlaces=[
    ...expandedPlaces.slice(0,3),
    {id:'shops',name:'Calle de los Espíritus · Shops & City',position:[58,UNDERWORLD_EYE_Y,-157.8] as [number,number,number],look:[48.5,UNDERWORLD_Y+1.8,-159.5] as [number,number,number]},
    ...expandedPlaces.slice(3),
  ];

  let activeEscortProgress=0;

  return {
    root,
    terraceBounds:{x:58,z:-142,radius:9.8,floorY:UNDERWORLD_EYE_Y},
    plazaBounds:{x:58,z:-172,radius:11.2,floorY:UNDERWORLD_EYE_Y},
    concertSpawn:{position:[58,UNDERWORLD_EYE_Y,-162.8] as [number,number,number],look:[58,UNDERWORLD_Y+2.5,-179.8] as [number,number,number]},
    places:expandedPlaces.filter(p=>p.id==='terrace'||p.id==='customs'||p.id==='concert'||p.id==='waterfalls'),
    expandedPlaces,
    cityPlaces,
    setLanternName(name:string){drawCarriedName(name);},
    setEscortProgress(value:number){activeEscortProgress=value;},
    recipientWorldPosition():[number,number,number]{
      return [58+recipient.position.x,UNDERWORLD_Y+recipient.position.y,recipient.position.z-142];
    },
    setVisible(visible:boolean){root.visible=visible;},
    update(time:number,motion:boolean,receive:number,worldReveal:number,portalPulse=0,horizonReveal=worldReveal,cameraPos?:T.Vector3,escortProgress=activeEscortProgress){
      if(!root.visible)return;
      metropolis.visible=horizonReveal>.01;
      terraceLight.intensity=26+receive*26+worldReveal*28;
      portalShimmerMat.opacity=.28+portalPulse*.55;
      portalAuraMat.opacity=.18+portalPulse*.45;
      portalVeil.scale.setScalar(1+portalPulse*.14);
      portalGlowDisc.scale.setScalar(1+portalPulse*.22);
      if(escortProgress>0.005){
        const walk=underworldRecipientWalk(escortProgress);
        recipient.position.set(walk.x-58,(walk.y-UNDERWORLD_Y)+(motion&&!walk.arrived?Math.abs(Math.sin(time*5.2))*.035:0),walk.z+142);
        recipient.rotation.y=walk.yaw;
        carriedLantern.visible=true;
        carriedLantern.position.set(0,1.18+(motion?Math.sin(time*3.2)*.03:0),.50);
        for(let side=0;side<2;side++){
          rArms[side].rotation.x=-.92;
          rArms[side].rotation.z=(side===0?-1:1)*.06;
          rElbows[side].rotation.x=-.68;
        }
        head.rotation.x=walk.arrived?-.06+Math.sin(time*2)*.04:0;
        torso.rotation.z=walk.arrived?Math.sin(time*2.2)*.045:Math.sin(time*5.2)*.03;
      }else{
        recipient.position.set(0,.06,.8);
        recipient.rotation.y=0;
        carriedLantern.visible=false;
        const reach=Math.sin(Math.min(1,receive/.65)*Math.PI/2);
        const hug=Math.max(0,(receive-.65)/.35);
        for(let side=0;side<2;side++){
          rArms[side].rotation.x=-.25-reach*1.05+hug*.35;
          rArms[side].rotation.z=(side===0?-1:1)*(.14-.10*hug);
          rElbows[side].rotation.x=-.25-.45*hug;
        }
        head.rotation.x=-.12*(1-receive)+.08*hug;
        torso.rotation.x=.06*hug;
        torso.rotation.z=0;
      }
      const haloPhase=Math.max(0,(receive-.55)/.45);
      burstHalo.visible=haloPhase>.01;
      if(burstHalo.visible){
        burstHalo.scale.setScalar(.3+haloPhase*2.4);
        sparkMat.opacity=(1-haloPhase*.55)*haloPhase*.95;
        for(let i=0;i<sparkCount;i++){
          const s=sparkSeeds[i],rad=s.r*(.2+haloPhase*2.6);
          sparkData[i*3]=Math.cos(s.a+time*.6)*rad;
          sparkData[i*3+1]=s.y*haloPhase+.35;
          sparkData[i*3+2]=Math.sin(s.a+time*.6)*rad;
        }
        sparkGeo.attributes.position.needsUpdate=true;
      }else{
        sparkMat.opacity=0;
      }
      if(!motion)return;
      underworldFlames.forEach(f=>{
        const w=Math.sin(time*7.5+f.phase);
        f.mesh.scale.set(f.baseScl.x*(1+Math.cos(time*6.2+f.phase)*.07),f.baseScl.y*(1+w*.17),f.baseScl.z*(1-Math.cos(time*6.2+f.phase)*.05));
        f.mesh.position.y=f.baseY+(f.mesh.scale.y-f.baseScl.y)*.55;
      });
      fillAscent((time*.11)%1);ascentGeo.attributes.position.needsUpdate=true;
      fillPortalMotes(time);portalMoteGeo.attributes.position.needsUpdate=true;
      fillStream((time*.035)%1);streamGeo.attributes.position.needsUpdate=true;
      outerPortalRing.rotation.z=time*.42;
      innerPortalRing.rotation.z=-time*.65;
      pathRings.forEach((ring,idx)=>{ring.rotation.z=time*(idx%2?.45:-.45)+idx;});
      if(receive<.1){
        torso.rotation.z=Math.sin(time*1.3)*.03;
        rArms[1].rotation.z=.22+Math.sin(time*2.2)*.08;
      }
      if(!metropolis.visible)return;
      fillWaterfalls(time);wfGeo.attributes.position.needsUpdate=true;
      wfRibbons.forEach(r=>{
        const ph=(time*.42+r.phase)%1;
        r.mesh.position.y=r.topY-ph*r.height*.82-4;
        r.mesh.position.z=r.z+2.2+ph*5.2;
      });
      wfRipples.forEach(rp=>{
        const ph=(time*.55+rp.phase)%1;
        rp.mesh.scale.setScalar(.75+ph*.85);
      });
      gardenAlebrijes.forEach(a=>{
        a.wings[0].rotation.z=-.12+Math.sin(time*3.2+a.phase)*.22;
        a.wings[1].rotation.z=.12-Math.sin(time*3.2+a.phase)*.22;
      });
      const pPulse=time*2.5;
      afterlifeCrooner.torso.rotation.z=Math.sin(pPulse*.6)*.06;afterlifeCrooner.torso.rotation.y=Math.sin(pPulse*.45)*.16;
      afterlifeCrooner.head.rotation.x=-.08+Math.sin(pPulse*1.1)*.06;
      afterlifeCrooner.arms[0].rotation.x=-.85+Math.sin(pPulse)*.24;afterlifeCrooner.arms[1].rotation.x=-.55+Math.cos(pPulse*.9)*.28;
      afterlifeBand.forEach((b,bi)=>{
        b.torso.rotation.z=Math.sin(pPulse*.8+bi)*.05;
        b.head.rotation.x=Math.sin(pPulse*1.4+bi)*.06;
        if(bi===0){b.arms[1].rotation.x=-.92+Math.sin(time*8.5)*.26;b.arms[0].rotation.x=-.95+Math.sin(time*3.2)*.07;}
      });
      portraitElder.head.rotation.y=Math.sin(time*.7)*.16;portraitElder.torso.rotation.z=Math.sin(time*.6)*.03;
      plazaCalaveras.forEach(({c,baseX,baseZ,phase})=>{
        const dt=time*2.3+phase;
        c.g.position.set(baseX+Math.sin(dt*.55)*.65,.08+Math.abs(Math.sin(dt))*.06,baseZ+Math.cos(dt*.55)*.65);
        c.g.rotation.y=dt*.55;
        c.torso.rotation.z=Math.sin(dt)*.09;c.head.rotation.y=Math.sin(dt*.7)*.18;
        c.arms[0].rotation.z=-.75+Math.sin(dt*.6)*.45;c.arms[1].rotation.z=.75-Math.sin(dt*.6)*.45;
      });
      poseAfterlifeParade(time);
      afterlifeCitizens.forEach((cit,ci)=>{
        const dt=time+cit.phase;
        const near=!!cameraPos&&Math.hypot(cameraPos.x-cit.wx,cameraPos.z-cit.wz)<5.8;
        cit.greet+=(Number(near)-cit.greet)*.12;
        const aimYaw=near&&cameraPos?Math.atan2(cameraPos.x-cit.wx,cameraPos.z-cit.wz):cit.baseRot+Math.sin(dt*.6)*.22;
        let diff=aimYaw-cit.c.g.rotation.y;while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;
        cit.c.g.rotation.y+=diff*.12;
        cit.c.head.rotation.y=Math.sin(dt*.9)*.18*(1-cit.greet);
        cit.c.torso.rotation.z=Math.sin(dt*.8)*.04;
        cit.c.arms[0].rotation.x=-.28+Math.sin(dt*1.9)*.18;
        cit.c.arms[1].rotation.x=T.MathUtils.lerp(-.25+Math.cos(dt*1.7)*.18,-1.35+Math.sin(time*5+ci)*.24,cit.greet);
      });
      afterlifePromenaders.forEach((pr,pi)=>{
        const span=pr.zMax-pr.zMin,half=span/2,mid=(pr.zMin+pr.zMax)/2;
        const u=time*pr.speed+pr.phase,wave=Math.sin(u),vel=Math.cos(u);
        const pz=mid+wave*half;
        pr.actor.g.position.set(pr.x,UNDERWORLD_Y+.08+Math.abs(Math.sin(time*4+pi))*.025,pz);
        pr.actor.g.rotation.y=vel>=0?0:Math.PI;
        pr.actor.torso.rotation.z=Math.sin(time*4+pi)*.04;
        pr.actor.arms[0].rotation.x=Math.sin(time*4+pi)*.24;
        pr.actor.arms[1].rotation.x=-Math.sin(time*4+pi)*.24;
      });
      afterFlags.forEach(f=>{f.mesh.rotation.z=Math.sin(time*1.5+f.phase)*.13;});
      fillPlazaPetals(time);plazaPetalGeo.attributes.position.needsUpdate=true;
      const ga=time*.28;
      giantAlebrije.position.set(58+Math.sin(ga)*36,UNDERWORLD_Y+24+Math.sin(ga*2)*5.5,-175+Math.sin(ga*2)*14);
      giantAlebrije.rotation.y=Math.atan2(Math.cos(ga)*36,Math.cos(ga*2)*28);
      giantSculpt.wings[0].rotation.z=-.18+Math.sin(time*3.4)*.45;giantSculpt.wings[1].rotation.z=.18-Math.sin(time*3.4)*.45;
      giantSculpt.tail.rotation.y=Math.sin(time*2.6)*.22;
      gondolas.forEach((g,i)=>{
        const wave=Math.sin(time*g.speed+g.phase);
        const x=58+wave*95;
        g.g.position.set(x,g.baseY+wave*g.slope+Math.sin(time*.9+i)*1.2,g.baseZ);
      });
      skyTram.position.set(58+Math.sin(time*.18)*72,163.5+Math.sin(time*.36)*1.2,-216);
      skyTram.rotation.y=Math.cos(time*.18)>=0?0:Math.PI;
      skyAlebrijes.forEach((a,i)=>{
        const ang=time*.22+a.phase;
        a.g.position.set(a.cx+Math.cos(ang)*a.r,a.cy+Math.sin(time*.9+i)*2.8,a.cz+Math.sin(ang)*a.r*.7);
        a.g.rotation.y=-ang;
        a.wings[0].rotation.z=-.2+Math.sin(time*4.8+i)*.42;
        a.wings[1].rotation.z=.2-Math.sin(time*4.8+i)*.42;
      });
      afterlifeFireworks.forEach((f,index)=>{
        const frame=fireworkFrame(time*1.15,index);
        f.pts.visible=frame.opacity>.001;
        f.mat.opacity=frame.opacity*1.2;
        if(!f.pts.visible)return;
        const scale=frame.radius*4.4;
        f.dirs.forEach((d,i)=>{
          f.data[i*3]=d.x*scale;
          f.data[i*3+1]=(frame.y-16)*1.4+d.y*scale;
          f.data[i*3+2]=d.z*scale;
        });
        f.geo.attributes.position.needsUpdate=true;
      });
    },
    dispose(){
      root.removeFromParent();
      disposables.forEach(d=>d.dispose());
    },
  };
}
