import * as T from 'three';
import {districtGate} from './light-lane';
import {musicBeatClock} from '../city-audio';

/**
 * HERO LIGHTING MOMENTS — the staged layer on top of the Light Lane glow.
 *
 * Warm light pools and god-rays on the three hero stages (the Cathedral of the
 * Lanterns, the Santa Cecilia plaza stage and the big family ofrendas), fake
 * planar-reflection candle smears and sparkle glints on the wet cobbles, and a
 * gentle glow breathing synced to the music beat (both the composed town score
 * via the shared beat clock and concert audio via the energy envelope).
 *
 * No new PointLights, no shadows: pools are one instanced additive draw, all
 * god-rays are a single shader mesh, sparkle glints one Points cloud and the
 * reflected candle smears one more instanced draw.
 */

type Cull={frustum:T.Frustum;far:number;inRoom?:boolean;detail?:number;near?:number};
type Anchor={x:number;y:number;z:number;district:number};

const DISTRICT_IDS=['homes','north','south','crossing','lantern','plaza','garden','avenue','cemetery','artisan','fabric'];
const districtIndex=(id:string)=>Math.max(0,DISTRICT_IDS.indexOf(id));

/** Read-only ground patches where candle light pools and reflects on the paving. */
const COBBLES=[
  {x0:-12.5,x1:12.5,z0:-16.6,z1:14,gy:.03,id:'north'},
  {x0:-12.5,x1:12.5,z0:-32.8,z1:-17.4,gy:.03,id:'south'},
  {x0:-9,x1:9,z0:-53.4,z1:-33.2,gy:.045,id:'plaza'},
  {x0:14.4,x1:17.2,z0:-51.6,z1:-36.4,gy:.05,id:'crossing'},
  {x0:24.2,x1:26.8,z0:-51.6,z1:-36.4,gy:.05,id:'crossing'},
  {x0:-48.6,x1:-43.4,z0:5,z1:18.6,gy:.02,id:'north'},
  {x0:44.3,x1:62.3,z0:-22.5,z1:-19.3,gy:.09,id:'cemetery'},
  {x0:52.6,x1:55.4,z0:-19.3,z1:-8.5,gy:.09,id:'cemetery'},
  {x0:45.2,x1:52.9,z0:-11.7,z1:-10,gy:.09,id:'cemetery'},
  {x0:73.4,x1:80.2,z0:-37.4,z1:-57.8,gy:.05,id:'artisan'},
] as const;
const cobbleAt=(x:number,z:number)=>COBBLES.find(c=>x>=c.x0-.9&&x<=c.x1+.9&&z>=c.z0-.9&&z<=c.z1+.9);

/**
 * Gentle glow breathing synced to the music beat. Two sources combine:
 *  - the shared beat clock (city-audio's composed score: bpm-locked pulse),
 *  - onset pulses from the concert energy envelope (world.setMusicEnergy).
 * With no music both decay away and the value settles back to exactly 1.
 */
export function createMusicBreath(){
  let prev=0,avg=.02,pulse=0,lastT=-1,value=1;
  const beatPulse=()=>{
    if(!musicBeatClock.playing)return 0;
    const beat=60/(musicBeatClock.bpm||92);
    const t=(musicBeatClock.audioNow()-musicBeatClock.origin)/beat;
    if(!Number.isFinite(t)||t<=0)return 0;
    const beatHit=Math.pow(1-(t-Math.floor(t)),2.6);
    const bar=Math.pow(1-((t/3)%1),3);
    return Math.min(1,beatHit*.72+bar*.34);
  };
  return {
    update(time:number,energy:number){
      const dt=lastT<0?.016:Math.max(0,Math.min(.1,time-lastT));lastT=time;
      const onset=Math.max(0,energy-prev);prev=energy;
      avg+=(Math.abs(energy-avg))*.05;
      const strength=Math.min(1,onset/(avg*2.5+.012));
      pulse=Math.max(pulse*Math.exp(-dt*3.2),strength);
      const live=Math.min(1,energy*3.2);
      const drive=Math.max(pulse*live,beatPulse()*.8);
      value=1+.075*drive+.03*live*(.5+.5*Math.sin(time*1.75));
      return value;
    },
    get value(){return value;},
  };
}

export function createHeroLighting(anchors:Anchor[]) {
  const rng=(()=>{let s=47112026;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();
  const group=new T.Group();group.name='Hero lighting layer';group.visible=false;
  const dummy=new T.Object3D(),tmpColor=new T.Color();

  // --- 1. Warm light pools: one instanced additive disc/wash per hero spot ---
  const pools:{x:number;y:number;z:number;sx:number;sz:number;district:string;base:number;vertical?:boolean}[]=[
    {x:-46,y:.03,z:17,sx:3.2,sz:2.4,district:'north',base:.5},        // cathedral doorway spill
    {x:-46,y:.05,z:28.8,sx:2.8,sz:2.2,district:'north',base:.55},     // cathedral offering table
    {x:-46,y:3.1,z:18.7,sx:5.6,sz:3.4,district:'north',base:.4,vertical:true}, // facade wash
    {x:-11.1,y:.055,z:-19.7,sx:2.6,sz:2.2,district:'homes',base:.5},  // family altar room
    {x:0,y:.44,z:-47,sx:7,sz:2.6,district:'plaza',base:.55},          // stage deck pool
    {x:0,y:.055,z:-41.4,sx:9.5,sz:5,district:'plaza',base:.42},       // stage wash on the audience
    {x:54,y:.1,z:-30.7,sx:2.6,sz:2.2,district:'cemetery',base:.5},    // cemetery family altar
    {x:61.25,y:.1,z:-30.3,sx:2.8,sz:2.4,district:'cemetery',base:.5}, // Tomb 4 altars
    {x:85.2,y:.06,z:-41.2,sx:2.6,sz:2.2,district:'artisan',base:.5},  // market altar bay
    {x:56,y:.055,z:-4.6,sx:2,sz:1.7,district:'avenue',base:.42},      // remembrance table
  ];
  const poolCanvas=document.createElement('canvas');poolCanvas.width=poolCanvas.height=128;
  const pc=poolCanvas.getContext('2d');
  if(pc&&typeof pc.createRadialGradient==='function'){
    const g=pc.createRadialGradient(64,64,4,64,64,62);
    if(g){g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.45,'rgba(255,255,255,.38)');g.addColorStop(1,'rgba(255,255,255,0)');
      pc.fillStyle=g;pc.fillRect(0,0,128,128);}
  }
  const poolTex=new T.CanvasTexture(poolCanvas);poolTex.colorSpace=T.SRGBColorSpace;
  const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,color:'#ffb469'});
  const poolIM=new T.InstancedMesh(new T.PlaneGeometry(1,1),poolMat,pools.length);
  poolIM.name='Hero glow pools';poolIM.castShadow=false;poolIM.receiveShadow=false;poolIM.renderOrder=4;
  pools.forEach((pool,i)=>{
    dummy.position.set(pool.x,pool.y,pool.z);
    if(pool.vertical)dummy.rotation.set(0,Math.PI,0);
    else dummy.rotation.set(-Math.PI/2,0,0);
    dummy.scale.set(pool.sx,pool.sz,1);dummy.updateMatrix();
    poolIM.setMatrixAt(i,dummy.matrix);
    poolIM.setColorAt(i,tmpColor.setScalar(0));
  });
  poolIM.instanceMatrix.needsUpdate=true;
  poolIM.computeBoundingSphere();group.add(poolIM);
  const poolDistricts=pools.map(pl=>districtIndex(pl.district));
  const poolBase=new Float32Array(pools.map(pl=>pl.base));

  // --- 2. God-rays: every shaft is a quad or a crossed pair in ONE shader mesh ---
  type Shaft={top:T.Vector3;bottom:T.Vector3;wTop:number;wBottom:number;district:string;seed:number;cross:boolean;base:number};
  const shafts:Shaft[]=[
    // Cathedral leaded windows throw warm shafts across the nave.
    ...([21.5,25,28.5] as const).flatMap(z=>[
      {top:new T.Vector3(-41.32,4.35,z),bottom:new T.Vector3(-44.9,.12,z+1.15),wTop:1.25,wBottom:1.9,district:'north',seed:z,cross:false,base:.85},
      {top:new T.Vector3(-50.68,4.35,z),bottom:new T.Vector3(-47.1,.12,z+1.15),wTop:1.25,wBottom:1.9,district:'north',seed:z+2,cross:false,base:.85},
    ]),
    // The open lantern doorway pours a wide shaft onto the approach paving.
    {top:new T.Vector3(-46,4.7,18.75),bottom:new T.Vector3(-46,.14,15.6),wTop:2.5,wBottom:3.3,district:'north',seed:9,cross:true,base:.95},
    // Three stage lamps cone down onto the Santa Cecilia bandstand.
    ...([-2.55,0,2.55] as const).map(x=>({
      top:new T.Vector3(x,4.3,-47.5),bottom:new T.Vector3(x*.72,.46,-46.9),wTop:1,wBottom:2,district:'plaza',seed:10+x,cross:true,base:.9})),
    // The big ofrendas breathe light upward from their candle tiers.
    {top:new T.Vector3(-46,1.5,29.6),bottom:new T.Vector3(-46,3.9,29.6),wTop:.95,wBottom:.55,district:'north',seed:20,cross:true,base:.8},
    {top:new T.Vector3(-11.15,2.3,-21),bottom:new T.Vector3(-11.15,4.6,-21),wTop:1,wBottom:.6,district:'homes',seed:21,cross:true,base:.8},
    {top:new T.Vector3(54,1.5,-31.8),bottom:new T.Vector3(54,3.8,-31.8),wTop:.95,wBottom:.55,district:'cemetery',seed:22,cross:true,base:.8},
    {top:new T.Vector3(61.25,1.45,-31.4),bottom:new T.Vector3(61.25,3.75,-31.4),wTop:1,wBottom:.6,district:'cemetery',seed:23,cross:true,base:.8},
    {top:new T.Vector3(85.2,1.2,-41.6),bottom:new T.Vector3(85.2,3.6,-41.6),wTop:.9,wBottom:.5,district:'artisan',seed:24,cross:true,base:.75},
  ];
  const shaftPos:number[]=[],shaftAlong:number[]=[],shaftAcross:number[]=[],shaftSeed:number[]=[];
  const quadBase:number[]=[],quadDistrict:number[]=[];
  const axis=new T.Vector3(),p1=new T.Vector3(),p2=new T.Vector3();
  for(const s of shafts){
    axis.copy(s.bottom).sub(s.top).normalize();
    p1.set(0,1,0).cross(axis);
    if(p1.lengthSq()<.01)p1.set(1,0,0);
    p1.normalize();
    p2.copy(axis).cross(p1).normalize();
    const n=s.cross?2:1;
    for(let q=0;q<n;q++){
      const perp=q===0?p1:p2;
      const corners:[T.Vector3,number,number][]=[
        [s.top.clone().addScaledVector(perp,-s.wTop/2),0,-1],
        [s.top.clone().addScaledVector(perp,s.wTop/2),0,1],
        [s.bottom.clone().addScaledVector(perp,s.wBottom/2),1,1],
        [s.bottom.clone().addScaledVector(perp,-s.wBottom/2),1,-1],
      ];
      for(const [p,along,across] of corners){shaftPos.push(p.x,p.y,p.z);shaftAlong.push(along);shaftAcross.push(across);shaftSeed.push(s.seed);}
      quadBase.push(s.base);quadDistrict.push(districtIndex(s.district));
    }
  }
  const quadCount=quadBase.length;
  const shaftIndices:number[]=[];
  for(let q=0;q<quadCount;q++){const b=q*4;shaftIndices.push(b,b+1,b+2,b,b+2,b+3);}
  const shaftGeo=new T.BufferGeometry();
  shaftGeo.setAttribute('position',new T.Float32BufferAttribute(shaftPos,3));
  shaftGeo.setAttribute('along',new T.Float32BufferAttribute(shaftAlong,1));
  shaftGeo.setAttribute('across',new T.Float32BufferAttribute(shaftAcross,1));
  shaftGeo.setAttribute('seed',new T.Float32BufferAttribute(shaftSeed,1));
  shaftGeo.setAttribute('gate',new T.BufferAttribute(new Float32Array(quadCount*4),1).setUsage(T.DynamicDrawUsage));
  shaftGeo.setIndex(shaftIndices);shaftGeo.computeBoundingSphere();
  const shaftMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{time:{value:0},strength:{value:.2}},
    vertexShader:'attribute float along;attribute float across;attribute float seed;attribute float gate;varying float vAlong;varying float vAcross;varying float vSeed;varying float vGate;void main(){vAlong=along;vAcross=across;vSeed=seed;vGate=gate;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float time;uniform float strength;varying float vAlong;varying float vAcross;varying float vSeed;varying float vGate;void main(){float body=mix(1.0,.22,vAlong);float edge=1.0-vAcross*vAcross;edge*=edge;float flick=.8+.14*sin(time*2.9+vSeed*9.0)+.06*sin(time*7.1+vSeed*5.0);float a=body*edge*flick*vGate*strength;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.72,.38)*a,a);}'});
  const shaftMesh=new T.Mesh(shaftGeo,shaftMat);shaftMesh.name='Hero god-ray shafts';shaftMesh.castShadow=false;shaftMesh.renderOrder=6;group.add(shaftMesh);

  // --- 3. Wet cobbles: fake planar-reflection smears under nearby candles ---
  // The ground plane is treated as a mirror: each glow anchor close to the paving
  // gets a squashed additive smear laid flat on the stone, brightest at its base.
  const streakCanvas=document.createElement('canvas');streakCanvas.width=64;streakCanvas.height=128;
  const sc=streakCanvas.getContext('2d');
  if(sc&&typeof sc.createLinearGradient==='function'){
    const g=sc.createLinearGradient(0,0,0,128);
    if(g&&typeof g.addColorStop==='function'){
      g.addColorStop(0,'rgba(255,219,158,.92)');g.addColorStop(.45,'rgba(255,219,158,.36)');g.addColorStop(1,'rgba(255,219,158,0)');
      sc.fillStyle=g;sc.fillRect(0,0,64,128);
      const gx=sc.createLinearGradient(0,0,64,0);
      if(gx&&typeof gx.addColorStop==='function'){
        gx.addColorStop(0,'rgba(0,0,0,0)');gx.addColorStop(.5,'rgba(0,0,0,1)');gx.addColorStop(1,'rgba(0,0,0,0)');
        sc.globalCompositeOperation='destination-in';sc.fillStyle=gx;sc.fillRect(0,0,64,128);sc.globalCompositeOperation='source-over';
      }
    }
  }
  const streakTex=new T.CanvasTexture(streakCanvas);streakTex.colorSpace=T.SRGBColorSpace;
  const streakMat=new T.MeshBasicMaterial({map:streakTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  const streakData:{a:Anchor;gy:number;base:number}[]=[];
  const taken=new Set<string>();
  const caps:[number,number,number][]=[[0,.8,1],[.8,2.4,.72],[2.4,3.4,.5]];
  for(const [lo,hi,base] of caps)for(const a of anchors){
    if(a.y<lo||a.y>=hi)continue;
    const zone=cobbleAt(a.x,a.z);if(!zone)continue;
    const key=`${Math.round(a.x/.7)}:${Math.round(a.z/.7)}`;
    if(taken.has(key))continue;taken.add(key);
    streakData.push({a,gy:zone.gy,base:base*(a.y<.8?1:.85)});
    if(streakData.length>=240)break;
  }
  const streakIM=new T.InstancedMesh(new T.PlaneGeometry(1,1),streakMat,Math.max(1,streakData.length));
  streakIM.name='Candle reflection streaks';streakIM.castShadow=false;streakIM.receiveShadow=false;streakIM.renderOrder=5;
  streakData.forEach(({a,gy},i)=>{
    dummy.position.set(a.x,gy+.02,a.z);
    dummy.rotation.set(-Math.PI/2,0,0);
    dummy.scale.set(.44+(2.6-Math.min(2.6,a.y))*.16,1.25+(2.6-Math.min(2.6,a.y))*.22,1);
    dummy.updateMatrix();streakIM.setMatrixAt(i,dummy.matrix);
    streakIM.setColorAt(i,tmpColor.setScalar(0));
  });
  streakIM.instanceMatrix.needsUpdate=true;
  streakIM.count=streakData.length;
  if(streakData.length)streakIM.computeBoundingSphere();
  streakIM.frustumCulled=streakData.length>0;
  group.add(streakIM);
  const streakBase=new Float32Array(streakData.map(({base})=>base));

  // --- 4. Sparkle glints on the same wet stones, brightest near candles ---
  const sparklePos:number[]=[],sparkleSeed:number[]=[],sparkleNear:number[]=[],sparkleDistrict:number[]=[];
  const totalArea=COBBLES.reduce((s,c)=>s+(c.x1-c.x0)*(c.z1-c.z0),0);
  for(const zone of COBBLES){
    const area=(zone.x1-zone.x0)*(zone.z1-zone.z0);
    const n=Math.round(area/totalArea*340); // school-PC particle cap on the glint field
    for(let i=0;i<n;i++){
      const x=zone.x0+rng()*(zone.x1-zone.x0),z=zone.z0+rng()*(zone.z1-zone.z0);
      let nearest=99;
      for(const a of anchors){const d=Math.hypot(a.x-x,a.z-z);if(d<nearest)nearest=d;}
      const near=T.MathUtils.clamp(1-nearest/6,0,1);
      if(near<=.02)continue;
      sparklePos.push(x,zone.gy+.028,z);sparkleSeed.push(rng()*100);sparkleNear.push(near);sparkleDistrict.push(districtIndex(zone.id));
    }
  }
  const sparkleCount=sparklePos.length/3;
  const sparkleGeo=new T.BufferGeometry();
  sparkleGeo.setAttribute('position',new T.Float32BufferAttribute(sparklePos,3));
  sparkleGeo.setAttribute('seed',new T.Float32BufferAttribute(sparkleSeed,1));
  sparkleGeo.setAttribute('near',new T.Float32BufferAttribute(sparkleNear,1));
  sparkleGeo.setAttribute('gate',new T.BufferAttribute(new Float32Array(sparkleCount),1).setUsage(T.DynamicDrawUsage));
  const sparkleMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},scale:{value:600},strength:{value:.55}},
    vertexShader:'attribute float seed;attribute float near;attribute float gate;uniform float time;uniform float scale;varying float vTw;varying float vNear;varying float vGate;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;float d=max(.8,-mv.z);float tw=pow(max(0.0,sin(time*(1.9+fract(seed*.37)*1.4)+seed*11.0)),14.0)*(.6+.4*sin(time*.9+seed*3.0));vTw=tw;vNear=near;vGate=gate;gl_PointSize=clamp((2.2+tw*4.5)*scale/d,1.0,14.0);}',
    fragmentShader:'uniform float strength;varying float vTw;varying float vNear;varying float vGate;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p)*4.0;float a=(exp(-r*22.0)+.22*exp(-r*5.0))*vTw*vNear*vGate*strength;if(a<.006)discard;gl_FragColor=vec4(vec3(1.0,.88,.62)*a,a);}'});
  const sparkles=new T.Points(sparkleGeo,sparkleMat);sparkles.name='Wet cobble sparkle glints';sparkles.castShadow=false;sparkles.frustumCulled=false;sparkles.renderOrder=7;group.add(sparkles);
  const sparkleGates=sparkleGeo.attributes.gate as T.BufferAttribute;
  const shaftGates=shaftGeo.attributes.gate as T.BufferAttribute;

  // --- 5. District waves + music breathing drive everything each frame ---
  let animTime=0,lastTime=0,disposed=false,prewarmed=false;
  const sphere=new T.Sphere(new T.Vector3(10,6,-40),150);
  const applyGates=(lightUp:number,breath:number,camera:T.Vector3)=>{
    const reflVis=1-T.MathUtils.smoothstep(camera.y,2.4,6);
    for(let i=0;i<pools.length;i++){
      tmpColor.setScalar(poolBase[i]*districtGate(lightUp,DISTRICT_IDS[poolDistricts[i]]??'fabric')*breath);
      poolIM.setColorAt(i,tmpColor);
    }
    if(poolIM.instanceColor)poolIM.instanceColor.needsUpdate=true;
    const arr=shaftGates.array as Float32Array;
    for(let q=0;q<quadCount;q++){
      const g=quadBase[q]*districtGate(lightUp,DISTRICT_IDS[quadDistrict[q]]??'fabric')*breath;
      arr[q*4]=arr[q*4+1]=arr[q*4+2]=arr[q*4+3]=Math.min(1.2,g);
    }
    shaftGates.needsUpdate=true;
    const sArr=sparkleGates.array as Float32Array;
    for(let i=0;i<sparkleCount;i++)sArr[i]=districtGate(lightUp,DISTRICT_IDS[sparkleDistrict[i]??10]??'fabric');
    sparkleGates.needsUpdate=true;
    for(let i=0;i<streakData.length;i++){
      tmpColor.setScalar(streakBase[i]*districtGate(lightUp,DISTRICT_IDS[streakData[i].a.district]??'fabric')*breath*reflVis);
      streakIM.setColorAt(i,tmpColor);
    }
    if(streakIM.instanceColor)streakIM.instanceColor.needsUpdate=true;
  };
  return {
    group,
    get counts(){return{pools:pools.length,shafts:quadCount,sparkles:sparkleCount,streaks:streakData.length};},
    prewarm(){prewarmed=true;group.visible=true;applyGates(1,1,new T.Vector3(0,2,-42));},
    update(time:number,motion:boolean,camera:T.Vector3,cull:Cull|undefined,lightUp:number,breath:number){
      if(disposed)return;
      const citySeen=!cull||(sphere.center.distanceToSquared(camera)<(cull.far+sphere.radius)**2&&cull.frustum.intersectsSphere(sphere));
      group.visible=(lightUp>0||prewarmed)&&citySeen;
      if(!group.visible)return;
      if(motion)animTime+=Math.max(0,Math.min(.1,time-(lastTime||time)));
      lastTime=time;
      const detail=cull?.detail??1;
      sparkleGeo.setDrawRange(0,Math.round(sparkleCount*(detail>=.88?1:detail>=.72?.66:.4)));
      applyGates(lightUp,breath,camera);
      shaftMat.uniforms.time.value=animTime;
      shaftMat.uniforms.strength.value=.2*breath;
      sparkleMat.uniforms.time.value=animTime;
      sparkleMat.uniforms.strength.value=.55*breath;
      sparkleMat.uniforms.scale.value=(typeof innerHeight==='number'?innerHeight:720)*.8;
    },
    dispose(){disposed=true;group.removeFromParent();
      [poolIM.geometry,shaftGeo,sparkleGeo,streakIM.geometry,poolMat,shaftMat,sparkleMat,streakMat,poolTex,streakTex].forEach(r=>r.dispose());},
  };
}
