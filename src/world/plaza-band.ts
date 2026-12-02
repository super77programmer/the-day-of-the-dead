// Procession Plaza mariachi band: six skinned musicians on the west side of the bandstand, two dancing
// couples on the south apron and four clapping spectators. Figures are real SkinnedMesh bodies while
// the camera is near. Beyond that they swap to a static proxy, and their poses and the band audio stop.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {siteMusicClock} from '../site-music-clock.ts';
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

type Part={b:number;c:[number,number,number];s:[number,number,number];col:number};
type Role='trumpet'|'violin'|'guitarron'|'vihuela'|'clapper'|'dancerMan'|'dancerWoman';
type Figure={role:Role;group:T.Group;skinned:T.SkinnedMesh;proxy:T.Mesh;bones:T.Bone[];geometries:T.BufferGeometry[]};

function bodyParts(shirt:number,pants:number,skin:number,hat:boolean):Part[]{
  const parts:Part[]=[
    {b:BONE.spine,c:[0,.27,0],s:[.44,.52,.24],col:shirt},
    {b:BONE.root,c:[0,-.04,0],s:[.42,.14,.22],col:pants},
    {b:BONE.head,c:[0,.12,0],s:[.2,.24,.2],col:skin},
    {b:BONE.armL,c:[0,-.22,0],s:[.12,.44,.13],col:shirt},
    {b:BONE.foreL,c:[0,-.2,0],s:[.11,.4,.12],col:shirt},
    {b:BONE.armR,c:[0,-.22,0],s:[.12,.44,.13],col:shirt},
    {b:BONE.foreR,c:[0,-.2,0],s:[.11,.4,.12],col:shirt},
    {b:BONE.legL,c:[0,-.42,0],s:[.15,.84,.17],col:pants},
    {b:BONE.legR,c:[0,-.42,0],s:[.15,.84,.17],col:pants},
    {b:BONE.legL,c:[0,-.86,.04],s:[.16,.08,.26],col:DARK},
    {b:BONE.legR,c:[0,-.86,.04],s:[.16,.08,.26],col:DARK},
  ];
  if(hat){
    parts.push({b:BONE.head,c:[0,.27,0],s:[.36,.03,.36],col:HAT},{b:BONE.head,c:[0,.34,0],s:[.16,.12,.16],col:HAT});
  }
  return parts;
}

function roleParts(role:Role,shirt:number):Part[]{
  switch(role){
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
    case 'dancerWoman':return [{b:BONE.root,c:[0,-.28,0],s:[.46,.26,.36],col:shirt}];
    default:return [];
  }
}

function partGeometry(parts:Part[],skinned:boolean):T.BufferGeometry{
  const geos:T.BufferGeometry[]=[];
  for(const part of parts){
    const g=new T.BoxGeometry(...part.s);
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

function buildFigure(role:Role,name:string,material:T.Material,shirt:number,pants:number,skin:number,hat:boolean):Figure{
  const parts=[...bodyParts(shirt,pants,skin,hat),...roleParts(role,shirt)];
  const group=new T.Group();group.name=name;
  const bones=JOINT.map((j,i)=>{const bone=new T.Bone();bone.name=`${name} bone ${i}`;const p=PARENT[i];const parent=p>=0?JOINT[p]:[0,0,0];bone.position.set(j[0]-parent[0],j[1]-parent[1],j[2]-parent[2]);return bone;});
  bones.forEach((bone,i)=>{if(PARENT[i]>=0)bones[PARENT[i]].add(bone);});
  const geometry=partGeometry(parts,true);
  const skinned=new T.SkinnedMesh(geometry,material);
  skinned.name=`${name} skinned body`;
  skinned.frustumCulled=false;
  skinned.add(bones[0]);
  group.add(skinned);
  group.updateMatrixWorld(true);
  skinned.bind(new T.Skeleton(bones));
  // Far proxy: the same parts merged into one static mesh in bind pose, so distant figures cost a single draw call.
  const proxyGeometry=partGeometry(parts,false);
  const proxy=new T.Mesh(proxyGeometry,material);
  proxy.name=`${name} far proxy`;proxy.visible=false;proxy.frustumCulled=false;
  group.add(proxy);
  return {role,group,skinned,proxy,bones,geometries:[geometry,proxyGeometry]};
}

const set=(bones:T.Bone[],i:number,x=0,y=0,z=0)=>{bones[i].rotation.set(x,y,z);};

/** Looped poses. `a` is one cycle per beat, `d` one cycle per two beats. Every pose is a pure function of the musical beat. */
const POSES:Record<Role,(b:T.Bone[],beats:number)=>void>={
  trumpet(b,beats){
    const a=beats*TAU;
    b[BONE.root].position.y=JOINT[0][1]+Math.abs(Math.sin(a))*.012;
    set(b,BONE.spine,0,Math.sin(a*.5)*.12,0);
    set(b,BONE.head,-.08+Math.sin(a)*.03,Math.sin(a*.5)*.1,0);
    set(b,BONE.armR,-1.42+Math.sin(a*.5)*.05,0,-.1);set(b,BONE.foreR,-.5,0,0);
    set(b,BONE.armL,-.7,0,.2);set(b,BONE.foreL,-.9,0,0);
    set(b,BONE.legL,Math.sin(a*.5)*.03);set(b,BONE.legR,-Math.sin(a*.5)*.03);
  },
  violin(b,beats){
    const a=beats*TAU;
    b[BONE.root].position.y=JOINT[0][1]+Math.abs(Math.sin(a))*.01;
    set(b,BONE.spine,0,Math.sin(a*.5)*.06,Math.sin(a*.5)*.04);
    set(b,BONE.head,-.1,0,-.25);
    set(b,BONE.armR,-.95+Math.sin(a)*.22,0,-.1);set(b,BONE.foreR,-.55+Math.sin(a)*.18,0,0);
    set(b,BONE.armL,-.85,0,.15);set(b,BONE.foreL,-1.25,0,0);
    set(b,BONE.legL,Math.sin(a*.5)*.03);set(b,BONE.legR,-Math.sin(a*.5)*.03);
  },
  guitarron(b,beats){
    const a=beats*TAU;
    b[BONE.root].position.y=JOINT[0][1]+Math.abs(Math.sin(a))*.01;
    set(b,BONE.spine,0,Math.sin(a*.5)*.06,0);
    set(b,BONE.head,-.04,Math.sin(a*.5)*.05,0);
    set(b,BONE.armL,-.85,0,.1);set(b,BONE.foreL,-.55+Math.sin(a)*.08,0,0);
    set(b,BONE.armR,-.75+Math.sin(a*.5)*.1,0,-.05);set(b,BONE.foreR,-.6+Math.sin(a*2)*.12,0,0);
    set(b,BONE.legL,Math.sin(a*.5)*.03);set(b,BONE.legR,-Math.sin(a*.5)*.03);
  },
  vihuela(b,beats){
    const a=beats*TAU;
    b[BONE.root].position.y=JOINT[0][1]+Math.abs(Math.sin(a))*.012;
    set(b,BONE.spine,0,0,Math.sin(a)*.04);
    set(b,BONE.head,-.05,Math.sin(a)*.04,0);
    set(b,BONE.armR,-1.0+Math.sin(a*2)*.2,0,-.1);set(b,BONE.foreR,-.4,0,0);
    set(b,BONE.armL,-.8,0,.1);set(b,BONE.foreL,-1.0+Math.sin(a*2)*.08,0,0);
    set(b,BONE.legL,Math.sin(a*.5)*.03);set(b,BONE.legR,-Math.sin(a*.5)*.03);
  },
  clapper(b,beats){
    const a=beats*TAU,clap=Math.pow(Math.max(0,Math.sin(a)),4);
    b[BONE.root].position.y=JOINT[0][1]+Math.abs(Math.sin(a))*.02;
    set(b,BONE.spine,0,0,Math.sin(a*.5)*.03);
    set(b,BONE.head,-.04+Math.sin(a*.5)*.05,0,0);
    set(b,BONE.armL,-1.35,0,.15);set(b,BONE.foreL,-1.45,0,.15+clap*.5);
    set(b,BONE.armR,-1.35,0,-.15);set(b,BONE.foreR,-1.45,0,-.15-clap*.5);
  },
  dancerMan(b,beats){
    const d=beats*TAU/2;
    b[BONE.root].position.y=JOINT[0][1]+Math.abs(Math.sin(d))*.03;
    set(b,BONE.spine,0,Math.sin(d)*.25,0);
    set(b,BONE.head,-.05,Math.sin(d)*.12,0);
    set(b,BONE.armL,-1.7+Math.sin(d)*.18,0,.3);set(b,BONE.foreL,-.8,0,0);
    set(b,BONE.armR,-.5+Math.sin(d+1)*.18,0,-.3);set(b,BONE.foreR,-.9,0,0);
    set(b,BONE.legL,Math.sin(d)*.35);set(b,BONE.legR,-Math.sin(d)*.35);
  },
  dancerWoman(b,beats){
    const d=beats*TAU/2;
    b[BONE.root].position.y=JOINT[0][1]+Math.abs(Math.sin(d))*.03;
    set(b,BONE.spine,0,-Math.sin(d)*.25,0);
    set(b,BONE.head,-.05,-Math.sin(d)*.12,0);
    set(b,BONE.armR,-1.6+Math.sin(d)*.12,0,-.5);set(b,BONE.foreR,-.5,0,0);
    set(b,BONE.armL,-1.1-Math.sin(d)*.1,0,.6);set(b,BONE.foreL,-.6,0,.4);
    set(b,BONE.legL,-Math.sin(d)*.35);set(b,BONE.legR,Math.sin(d)*.35);
  },
};

export type PlazaBand={
  group:T.Group;
  figureCount:number;
  update(time:number,camera:T.Vector3,motion:boolean):void;
  dispose():void;
};

export function buildPlazaBand(parent:T.Group):PlazaBand{
  const group=new T.Group();group.name='Plaza mariachi band';
  parent.add(group);
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:0});
  const figures:Figure[]=[];
  const place=(f:Figure,x:number,z:number,yaw:number)=>{f.group.position.set(x,0,z);f.group.rotation.y=yaw;group.add(f.group);figures.push(f);};

  // West pocket beside the bandstand. Musicians face the stage (+x).
  const musicians:[Role,number,number,number][]=[
    ['trumpet',-8.2,-41.5,CREAM],
    ['violin',-7,-41.5,0x7a2c1f],
    ['trumpet',-5.9,-41.5,0x23405a],
    ['guitarron',-8.2,-45.4,0x7a2c1f],
    ['vihuela',-7,-45.4,0x23405a],
    ['violin',-5.9,-45.4,CREAM],
  ];
  musicians.forEach(([role,x,z,shirt],i)=>{
    const f=buildFigure(role,`Plaza band ${role} ${i+1}`,material,shirt,0x1f2a36,SKINS[i%SKINS.length],true);
    place(f,x,z,Math.PI/2);
  });

  // Dancing couples on the south apron, behind the stage.
  const couples:T.Group[]=[];
  for(const [cx,cz,k] of [[-7.2,-50.9,0],[-2,-50.9,1]] as const){
    const couple=new T.Group();couple.name=`Plaza couple ${k+1}`;couple.position.set(cx,0,cz);group.add(couple);
    const man=buildFigure('dancerMan',`Plaza couple ${k+1} dancer`,material,0x23405a,0x1f2a36,SKINS[(k+1)%SKINS.length],false);
    const woman=buildFigure('dancerWoman',`Plaza couple ${k+1} partner`,material,0xb4506a,0x3b2f2a,SKINS[(k+2)%SKINS.length],false);
    man.group.position.set(-.45,0,0);man.group.rotation.y=Math.PI/2;
    woman.group.position.set(.45,0,0);woman.group.rotation.y=-Math.PI/2;
    couple.add(man.group,woman.group);
    figures.push(man,woman);
    couples.push(couple);
  }

  // Clapping spectators along the north edge of the pocket, facing the band.
  [-8.8,-7.5,-6.2,-4.9].forEach((x,i)=>{
    const f=buildFigure('clapper',`Plaza clapping spectator ${i+1}`,material,[0x7a2c1f,0x23405a,0xe9dcc0,0x5a6b2f][i],0x2a2a33,SKINS[(i+3)%SKINS.length],i%2===0);
    place(f,x,-38.4,Math.PI);
  });

  const audio=createPlazaBandAudio();
  let nearLod=true;
  setLod(true);
  for(const f of figures)POSES[f.role](f.bones,0);

  function setLod(near:boolean){
    for(const f of figures){f.skinned.visible=near;f.proxy.visible=!near;}
  }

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
    for(const f of figures)POSES[f.role](f.bones,beats);
    for(const couple of couples){couple.rotation.y=Math.sin(beats*Math.PI/2)*.3;}
  }

  return {
    group,
    figureCount:figures.length,
    update,
    dispose(){
      audio.dispose();
      for(const f of figures)f.geometries.forEach(g=>g.dispose());
      material.dispose();
    },
  };
}
