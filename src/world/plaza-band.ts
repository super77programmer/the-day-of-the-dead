// Procession Plaza mariachi band: six skinned musicians on the west side of the bandstand, two dancing
// couples on the south apron (each with its own choreography) and four clapping spectators. Figures
// are real SkinnedMesh bodies while the camera is near. Beyond that they swap to a static proxy, and
// their poses and the band audio stop.
//
// Every motion is a function of the musical beat (`beats`). With the site music running, `beats`
// comes from the AudioContext clock the score is scheduled on, so the instruments land on the audible beat.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {siteMusicClock} from '../site-music-clock.ts';
import {colouredPiece, rigidFace} from '../characters/human';
import {handGeo} from './anatomy';
import {createPlazaBandAudio} from './plaza-band-audio';

const TAU=Math.PI*2;
/** Camera distance (m) at which bodies drop from skinned meshes to proxies, with hysteresis. */
const NEAR_DISTANCE=22,NEAR_HYSTERESIS=3;
/** Beyond this distance the band is silent as well as frozen in its last pose. */
const AUDIO_DISTANCE=40;
/** Band tempo used for the animation clock when the site music is not running. */
const FALLBACK_BPM=108;
const ANCHOR=new T.Vector3(-6.9,1,-43.2);

const BONE={root:0,spine:1,head:2,armL:3,foreL:4,armR:5,foreR:6,legL:7,legR:8} as const;
/** Bind-pose joint positions in figure space (metres). Figures face +z. */
const JOINT:[number,number,number][]=[
  [0,.92,0],[0,.92,0],[0,1.44,0],
  [-.27,1.38,0],[-.27,.94,0],
  [.27,1.38,0],[.27,.94,0],
  [-.11,.92,0],[.11,.92,0],
];
const PARENT=[-1,0,1,1,3,1,5,0,0];

const BRASS=0xc9a23a,WOOD=0x8a5a33,DARK=0x2a1f1a,HAT=0x2b2b2b,CREAM=0xe9dcc0;
const SKINS=[0xb77954,0xd3a079,0x955e45,0xc08b63];

type Part={b:number;c:[number,number,number];s:[number,number,number];col:number;round?:boolean};
type Pose=(b:T.Bone[],beats:number)=>void;
type Prop='trumpet'|'violin'|'guitarron'|'vihuela'|'skirt'|null;
type Figure={group:T.Group;skinned:T.SkinnedMesh;proxy:T.Mesh;bones:T.Bone[];faceAudit:{role:'skin'|'hair'|'detail';geometry:T.BufferGeometry}[];geometries:T.BufferGeometry[];pose:Pose};
const contactGeometry=new T.CircleGeometry(.22,12).rotateX(-Math.PI/2);
const contactMaterial=new T.MeshBasicMaterial({color:'#140a06',transparent:true,opacity:.3,depthWrite:false});
const HAND_SKIN=0xc08b63;
const hexString=(n:number)=>'#'+n.toString(16).padStart(6,'0');

function bodyParts(shirt:number,pants:number,skin:number,hat:boolean):Part[]{
  const parts:Part[]=[
    // Torso, sleeves and trousers are rounded; the face is a modelled head on the head bone (see buildFigure).
    {b:BONE.spine,c:[0,.27,0],s:[.44,.52,.24],col:shirt,round:true},
    {b:BONE.root,c:[0,-.04,0],s:[.42,.14,.22],col:pants,round:true},
    {b:BONE.armL,c:[0,-.22,0],s:[.12,.44,.13],col:shirt,round:true},
    {b:BONE.foreL,c:[0,-.2,0],s:[.11,.4,.12],col:shirt,round:true},
    {b:BONE.armR,c:[0,-.22,0],s:[.12,.44,.13],col:shirt,round:true},
    {b:BONE.foreR,c:[0,-.2,0],s:[.11,.4,.12],col:shirt,round:true},
    {b:BONE.legL,c:[0,-.42,0],s:[.15,.84,.17],col:pants,round:true},
    {b:BONE.legR,c:[0,-.42,0],s:[.15,.84,.17],col:pants,round:true},
    {b:BONE.legL,c:[0,-.86,.04],s:[.16,.08,.26],col:DARK},
    {b:BONE.legR,c:[0,-.86,.04],s:[.16,.08,.26],col:DARK},
  ];
  if(hat){
    parts.push({b:BONE.head,c:[0,.27,0],s:[.36,.03,.36],col:HAT},{b:BONE.head,c:[0,.34,0],s:[.16,.12,.16],col:HAT});
  }
  return parts;
}

function propParts(prop:Prop,shirt:number):Part[]{
  switch(prop){
    case 'trumpet':return [
      {b:BONE.foreR,c:[0,-.3,.22],s:[.05,.05,.4],col:BRASS},
      {b:BONE.foreR,c:[0,-.3,.44],s:[.11,.11,.05],col:BRASS},
    ];
    case 'violin':return [
      {b:BONE.head,c:[.1,-.2,.14],s:[.16,.22,.05],col:WOOD},
      {b:BONE.foreR,c:[0,-.35,.2],s:[.02,.02,.5],col:DARK},
    ];
    case 'guitarron':return [
      {b:BONE.spine,c:[0,.22,.19],s:[.32,.5,.1],col:WOOD},
      {b:BONE.spine,c:[0,.62,.21],s:[.05,.46,.05],col:DARK},
    ];
    case 'vihuela':return [
      {b:BONE.spine,c:[0,.3,.17],s:[.22,.3,.07],col:WOOD},
      {b:BONE.spine,c:[0,.66,.18],s:[.04,.3,.04],col:DARK},
    ];
    case 'skirt':return [{b:BONE.root,c:[0,-.28,0],s:[.46,.26,.36],col:shirt}];
    default:return [];
  }
}

function partGeometry(parts:Part[],skinned:boolean):T.BufferGeometry{
  const geos:T.BufferGeometry[]=[];
  for(const part of parts){
    // Rounded parts are a unit capsule scaled to the part's size; the rest stay boxes (hats, shoes, instruments).
    const g=part.round?new T.CapsuleGeometry(0.5,1,4,8).scale(part.s[0],part.s[1]/2,part.s[2]):new T.BoxGeometry(...part.s);
    const j=JOINT[part.b];
    g.translate(j[0]+part.c[0],j[1]+part.c[1],j[2]+part.c[2]);
    const count=g.attributes.position.count,colors=new Float32Array(count*3),color=new T.Color(part.col);
    for(let i=0;i<count;i++)colors.set([color.r,color.g,color.b],i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    if(skinned){
      const index=new Uint16Array(count*4),weight=new Float32Array(count*4);
      for(let i=0;i<count;i++){index[i*4]=part.b;weight[i*4]=1;}
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4));
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
    }
    geos.push(g);
  }
  const merged=mergeGeometries(geos,false)!;
  geos.forEach(g=>g.dispose());
  return merged;
}

function buildFigure(o:{name:string;material:T.Material;shirt:number;pants:number;skin:number;hat:boolean;prop:Prop;pose:Pose}):Figure{
  const parts=[...bodyParts(o.shirt,o.pants,o.skin,o.hat),...propParts(o.prop,o.shirt)];
  const group=new T.Group();group.name=o.name;
  const bones=JOINT.map((j,i)=>{const bone=new T.Bone();bone.name=`${o.name} bone ${i}`;const p=PARENT[i];const parent=p>=0?JOINT[p]:[0,0,0];bone.position.set(j[0]-parent[0],j[1]-parent[1],j[2]-parent[2]);return bone;});
  bones.forEach((bone,i)=>{if(PARENT[i]>=0)bones[PARENT[i]].add(bone);});
  const skinGeometry=partGeometry(parts,true);
  const skinned=new T.SkinnedMesh(skinGeometry,o.material);
  skinned.name=`${o.name} skinned body`;
  skinned.frustumCulled=false;
  skinned.add(bones[0]);
  group.add(skinned);
  group.updateMatrixWorld(true);
  skinned.bind(new T.Skeleton(bones));
  // Far proxy: the same parts merged into one static mesh in bind pose, so distant figures cost a single draw call.
  const proxyGeometry=partGeometry(parts,false);
  const proxy=new T.Mesh(proxyGeometry,o.material);
  proxy.name=`${o.name} far proxy`;proxy.visible=false;proxy.frustumCulled=false;
  group.add(proxy);
  // A modelled head with eyes, brows, nose, mouth and ears, rigidly on the head bone (its centre is .12 above the joint).
  const face=rigidFace({variant:o.skin%7,skin:hexString(o.skin),hair:hexString(o.hat?0x2b2b2b:0x1d1614),style:'crop'});
  const faceGeometry=face.geometry.translate(0,.12,0);
  const faceMesh=new T.Mesh(faceGeometry,o.material);faceMesh.name=`${o.name} face`;faceMesh.frustumCulled=false;
  const faceAudit=face.audit;
  bones[BONE.head].add(faceMesh);
  // Modelled hands at the wrists, rigidly on the forearm bones (the wrist is .4 below the elbow joint).
  const handMaterialGeometries=[colouredPiece(handGeo.left,hexString(HAND_SKIN)),colouredPiece(handGeo.right,hexString(HAND_SKIN))];
  [BONE.foreL,BONE.foreR].forEach((b,k)=>{const hand=new T.Mesh(handMaterialGeometries[k],o.material);hand.name=`${o.name} hand ${k?'right':'left'}`;hand.position.set(0,-.4,0);hand.frustumCulled=false;bones[b].add(hand);});
  // A contact shadow under the feet: a flat, transparent disc that never occludes the figure.
  const contact=new T.Mesh(contactGeometry,contactMaterial);contact.name=`${o.name} contact shadow`;contact.renderOrder=-1;contact.position.y=.004;group.add(contact);
  return {group,skinned,proxy,bones,faceAudit,geometries:[skinGeometry,proxyGeometry,faceGeometry,...handMaterialGeometries],pose:o.pose};
}

const set=(bones:T.Bone[],i:number,x=0,y=0,z=0)=>{bones[i].rotation.set(x,y,z);};
// Beat fraction. The 1e-6 tolerance keeps an exact downbeat from landing a float error short of it (1.9999999 is still beat 2).
const frac=(x:number)=>x-Math.floor(x+1e-6);
/** A hit that is strongest on each beat and dies away before the next: the articulation of a stroke. */
const hit=(beats:number,k:number)=>Math.exp(-k*frac(beats));
const bounce=(b:T.Bone[],beats:number,amount:number)=>{b[BONE.root].position.y=JOINT[0][1]+hit(beats,6)*amount;};
const legsStep=(b:T.Bone[],s:number,amount:number)=>{set(b,BONE.legL,s*amount);set(b,BONE.legR,-s*amount);};

// ---- Musicians. Every instrument articulates on the beat it plays; period is one beat or two. ----

const MUSICIAN_POSES:Record<'trumpet'|'violin'|'guitarron'|'vihuela'|'clapper',Pose>={
  // Horn pumps up on every beat (valve attack), head nods with it.
  trumpet(b,beats){
    const puff=hit(beats,5),sway=Math.sin(beats*Math.PI)*.08;
    bounce(b,beats,.015);
    set(b,BONE.spine,0,sway,0);
    set(b,BONE.head,-.08-puff*.05,sway,0);
    set(b,BONE.armR,-1.42-puff*.22,0,-.1);set(b,BONE.foreR,-.5-puff*.15,0,0);
    set(b,BONE.armL,-.7,0,.2);set(b,BONE.foreL,-.9,0,0);
    legsStep(b,Math.sin(beats*Math.PI),.03);
  },
  // Bow reverses direction on every beat: out and back within a beat, flipping with each downbeat.
  violin(b,beats){
    const dir=((Math.floor(beats)%2)+2)%2===0?1:-1,stroke=Math.sin(frac(beats)*Math.PI)*dir;
    bounce(b,beats,.008);
    set(b,BONE.spine,0,0,Math.sin(beats*Math.PI)*.04);
    set(b,BONE.head,-.1,0,-.25);
    set(b,BONE.armR,-.95+stroke*.3,0,-.1);set(b,BONE.foreR,-.55+stroke*.12,0,0);
    set(b,BONE.armL,-.85,0,.15);set(b,BONE.foreL,-1.25,0,0);
    legsStep(b,Math.sin(beats*Math.PI),.03);
  },
  // Strum on every downbeat, the right hand sweeping back up through the beat.
  guitarron(b,beats){
    const strum=hit(beats,4),a=beats*TAU;
    bounce(b,beats,.01);
    set(b,BONE.spine,0,Math.sin(a)*.05,0);
    set(b,BONE.head,-.04,Math.sin(a)*.04,0);
    set(b,BONE.armL,-.85,0,.1);set(b,BONE.foreL,-.55+Math.sin(a)*.05,0,0);
    set(b,BONE.armR,-.75,0,-.05);set(b,BONE.foreR,-.6-strum*.4,0,0);
    legsStep(b,Math.sin(a*.5),.03);
  },
  // Eighth-note strumming: two strokes per beat, the hand flipping direction on each.
  vihuela(b,beats){
    const eighth=beats*2*TAU,a=beats*TAU;
    bounce(b,beats,.012);
    set(b,BONE.spine,0,0,Math.sin(a)*.04);
    set(b,BONE.head,-.05,Math.sin(a)*.04,0);
    set(b,BONE.armR,-1.0+.22*Math.sin(eighth),0,-.1);set(b,BONE.foreR,-.4,0,0);
    set(b,BONE.armL,-.8,0,.1);set(b,BONE.foreL,-1.0+.08*Math.sin(eighth),0,0);
    legsStep(b,Math.sin(a*.5),.03);
  },
  // Hands meet on every beat: the spectators clap in time with the band.
  clapper(b,beats){
    const clap=hit(beats,7);
    bounce(b,beats,.02);
    set(b,BONE.spine,0,0,Math.sin(beats*Math.PI)*.03);
    set(b,BONE.head,-.04+clap*.04,0,0);
    set(b,BONE.armL,-1.35,0,.15);set(b,BONE.foreL,-1.45,0,.15+clap*.5);
    set(b,BONE.armR,-1.35,0,-.15);set(b,BONE.foreR,-1.45,0,-.15-clap*.5);
  },
};

// ---- Couples. Each couple group has its own choreography loop and its own spin. ----

/** Jarabe-style step: a two-beat loop of alternating feet and a flourishing arm. Couple 1. */
const JARABE:{man:Pose;woman:Pose;sway:(beats:number)=>number}={
  man(b,beats){
    const d=beats*Math.PI;
    bounce(b,beats,.03);
    set(b,BONE.spine,0,Math.sin(d)*.25,0);
    set(b,BONE.head,-.05,Math.sin(d)*.12,0);
    set(b,BONE.armL,-1.7+Math.sin(d)*.18,0,.3);set(b,BONE.foreL,-.8,0,0);
    set(b,BONE.armR,-.5+Math.sin(d+1)*.18,0,-.3);set(b,BONE.foreR,-.9,0,0);
    legsStep(b,Math.sin(d),.35);
  },
  woman(b,beats){
    const d=beats*Math.PI;
    bounce(b,beats,.03);
    set(b,BONE.spine,0,-Math.sin(d)*.25,0);
    set(b,BONE.head,-.05,-Math.sin(d)*.12,0);
    set(b,BONE.armR,-1.6+Math.sin(d)*.12,0,-.5);set(b,BONE.foreR,-.5,0,0);
    set(b,BONE.armL,-1.1-Math.sin(d)*.1,0,.6);set(b,BONE.foreL,-.6,0,.4);
    legsStep(b,-Math.sin(d),.35);
  },
  sway:beats=>Math.sin(beats*Math.PI)*.2,
};

/** Waltz box step turning once per bar (three beats). Couple 2. */
const WALTZ:{man:Pose;woman:Pose;sway:(beats:number)=>number}={
  man(b,beats){
    const w=frac(beats/3)*TAU;
    bounce(b,beats,.02);
    set(b,BONE.spine,0,0,Math.sin(w)*.06);
    set(b,BONE.head,-.04,0,0);
    set(b,BONE.armL,-1.2,0,.5);set(b,BONE.foreL,-.9+Math.sin(w)*.1,0,0);
    set(b,BONE.armR,-1.0,0,-.4);set(b,BONE.foreR,-.9,0,0);
    legsStep(b,-Math.sin(w),.45);
  },
  woman(b,beats){
    const w=frac(beats/3)*TAU;
    bounce(b,beats,.02);
    set(b,BONE.spine,0,0,-Math.sin(w)*.06);
    set(b,BONE.head,-.04,0,0);
    set(b,BONE.armR,-1.2,0,-.5);set(b,BONE.foreR,-.9+Math.sin(w)*.1,0,0);
    set(b,BONE.armL,-1.0,0,.4);set(b,BONE.foreL,-.9,0,0);
    legsStep(b,Math.sin(w),.45);
  },
  sway:beats=>frac(beats/3)*TAU,
};

export type PlazaBand={
  group:T.Group;
  figureCount:number;
  /** The modelled head every musician carries (for the character audit). */
  faces:{role:'skin'|'hair'|'detail';geometry:T.BufferGeometry}[];
  coupleChoreographies:string[];
  update(time:number,camera:T.Vector3,motion:boolean):void;
  dispose():void;
};

export function buildPlazaBand(parent:T.Group):PlazaBand{
  const group=new T.Group();group.name='Plaza mariachi band';
  parent.add(group);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:0});
  const figures:Figure[]=[];
  const couples:{group:T.Group;sway:(beats:number)=>number}[]=[];
  const place=(f:Figure,x:number,z:number,yaw:number)=>{f.group.position.set(x,0,z);f.group.rotation.y=yaw;group.add(f.group);figures.push(f);};

  // West pocket beside the bandstand. Musicians face the stage (+x).
  const musicians:[Exclude<Prop,'skirt'|null>,'trumpet'|'violin'|'guitarron'|'vihuela',number,number,number][]=[
    ['trumpet','trumpet',-8.2,-41.5,CREAM],
    ['violin','violin',-7,-41.5,0x7a2c1f],
    ['trumpet','trumpet',-5.9,-41.5,0x23405a],
    ['guitarron','guitarron',-8.2,-45.4,0x7a2c1f],
    ['vihuela','vihuela',-7,-45.4,0x23405a],
    ['violin','violin',-5.9,-45.4,CREAM],
  ];
  musicians.forEach(([kind,prop,x,z,shirt],i)=>{
    const f=buildFigure({name:`Plaza band ${kind} ${i+1}`,material,shirt,pants:0x1f2a36,skin:SKINS[i%SKINS.length],hat:true,prop,pose:MUSICIAN_POSES[prop]});
    place(f,x,z,Math.PI/2);
  });

  // Two dancing couples on the south apron, behind the stage, each with its own choreography.
  const COUPLE_SETS=[
    {id:1,cx:-7.2,cz:-50.9,choreo:JARABE,shirt:0x23405a,partner:0xb4506a},
    {id:2,cx:-2,cz:-50.9,choreo:WALTZ,shirt:0x7a2c1f,partner:0x2e6f73},
  ];
  for(const cs of COUPLE_SETS){
    const couple=new T.Group();couple.name=`Plaza couple ${cs.id}`;couple.position.set(cs.cx,0,cs.cz);group.add(couple);
    const man=buildFigure({name:`Plaza couple ${cs.id} dancer`,material,shirt:cs.shirt,pants:0x1f2a36,skin:SKINS[cs.id%SKINS.length],hat:false,prop:null,pose:cs.choreo.man});
    const woman=buildFigure({name:`Plaza couple ${cs.id} partner`,material,shirt:cs.partner,pants:0x3b2f2a,skin:SKINS[(cs.id+2)%SKINS.length],hat:false,prop:'skirt',pose:cs.choreo.woman});
    man.group.position.set(-.45,0,0);man.group.rotation.y=Math.PI/2;
    woman.group.position.set(.45,0,0);woman.group.rotation.y=-Math.PI/2;
    couple.add(man.group,woman.group);
    figures.push(man,woman);
    couples.push({group:couple,sway:cs.choreo.sway});
  }

  // Clapping spectators along the north edge of the pocket, facing the band.
  [-8.8,-7.5,-6.2,-4.9].forEach((x,i)=>{
    const f=buildFigure({name:`Plaza clapping spectator ${i+1}`,material,shirt:[0x7a2c1f,0x23405a,0xe9dcc0,0x5a6b2f][i],pants:0x2a2a33,skin:SKINS[(i+3)%SKINS.length],hat:i%2===0,prop:null,pose:MUSICIAN_POSES.clapper});
    place(f,x,-38.4,Math.PI);
  });

  const audio=createPlazaBandAudio();
  let nearLod=true;

  function setLod(near:boolean){
    for(const f of figures){f.skinned.visible=near;f.proxy.visible=!near;}
  }
  setLod(true);
  for(const f of figures)f.pose(f.bones,0);
  for(const c of couples)c.group.rotation.y=c.sway(0);

  function update(time:number,camera:T.Vector3,motion:boolean){
    const hidden=typeof document!=='undefined'&&document.hidden===true;
    if(hidden){audio.update(false);return;}
    const distance=camera.distanceTo(ANCHOR);
    const near=nearLod?distance<NEAR_DISTANCE+NEAR_HYSTERESIS:distance<NEAR_DISTANCE;
    if(near!==nearLod){nearLod=near;setLod(near);}
    audio.update(motion&&distance<AUDIO_DISTANCE);
    if(!motion||!near)return;
    const clock=siteMusicClock();
    // Visual beats follow the site music's own clock when it is running, so the band moves on the audible beat.
    const beats=clock.playing&&clock.clockTime?(clock.clockTime()-clock.origin)*clock.bpm/60:time*FALLBACK_BPM/60;
    for(const f of figures)f.pose(f.bones,beats);
    for(const c of couples)c.group.rotation.y=c.sway(beats);
  }

  return {
    group,
    figureCount:figures.length,
    faces:figures[0]?.faceAudit??[],
    coupleChoreographies:['jarabe (2 beats)','waltz (3 beats)'],
    update,
    dispose(){
      audio.dispose();
      for(const f of figures)f.geometries.forEach(g=>g.dispose());
      material.dispose();
    },
  };
}
