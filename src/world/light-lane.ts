import * as T from 'three';
import {softDot} from './glow';

/**
 * LIGHT LANE — the emissive-density layer that keeps every facade warm at dusk.
 *
 * Three coordinated systems (the round-20 light budget is untouched):
 *  1. Instanced emissive meshes — veladora candles on windowsills, paper farolito
 *     lanterns by doorways, luminaria bags along the cemetery paths and plaza rim,
 *     and lit-ofrenda slabs on the graves and altars. Four instanced draw calls.
 *  2. A small pool of real PointLights (max 4) that glide to the nearest glowing
 *     cluster around the camera and fade to zero with distance — the pool is the
 *     cap, so the shader light count stays fixed and adaptive-DPR safe.
 *  3. One additive sprite cloud that fakes glow for every anchor at any distance.
 *
 * The dusk light-up moment replays the town's journey order: on first load each
 * district's lights come on in a wave, then hold steady state forever after.
 * Sparse farolito lanterns rise over the rooftops on an endless gentle loop.
 */

/** Structurally identical to the runtime's WorldCull (kept local to avoid an import cycle). */
type Cull={frustum:T.Frustum;far:number;inRoom?:boolean;detail?:number;near?:number};

const DISTRICTS=[
  {id:'homes',at:.02},
  {id:'north',at:.10},
  {id:'south',at:.17},
  {id:'crossing',at:.23},
  {id:'lantern',at:.29},
  {id:'plaza',at:.36},
  {id:'garden',at:.42},
  {id:'avenue',at:.49},
  {id:'cemetery',at:.57},
  {id:'artisan',at:.65},
  {id:'fabric',at:.73},
] as const;
const districtIndex=(id:string)=>Math.max(0,DISTRICTS.findIndex(d=>d.id===id));
/** District light-up gate shared with the hero lighting layer (0..1). */
export function districtGate(lightUp:number,id:string){
  const at=DISTRICTS.find(d=>d.id===id)?.at??.9;
  return T.MathUtils.smoothstep(lightUp,at,at+.1);
}
/** Same district reasoning as the static batcher, so glow lands in the wave of the place it lights. */
function districtFor(zone:string|undefined,x:number,z:number){
  if(zone==='city-ground'||zone==='city-landscape'||zone==='city-streets'||zone==='city-lamps')return null;
  if(zone&&zone.startsWith('city-'))return 'fabric';
  if(x>48.5&&z<=-37.5)return 'artisan';
  if(x>27&&z>-34)return x>43?'cemetery':'avenue';
  if(x>49)return 'fabric';
  if(x>27)return 'lantern';
  if(x>14)return 'crossing';
  if(x<-13.2&&z>-17)return 'homes';
  if(x<-7.8&&z>-16.7)return 'homes';
  if(x<-8&&z>-33&&z<-23.5)return 'homes';
  if(x<-4&&z<-17&&z>-26)return 'homes';
  if(z<-49)return 'garden';
  if(z<-33)return 'plaza';
  if(z<-17)return 'south';
  return 'north';
}

type Anchor={x:number;y:number;z:number;nx:number;nz:number;district:number;size:number;sx:number;sy:number;sz:number;phase:number};

/** Warm window glass, wherever a builder made it: an orange emissive pane at a modest intensity. */
const isLitGlass=(m:T.Material)=>m instanceof T.MeshStandardMaterial
  &&m.emissiveIntensity>=.4&&m.emissiveIntensity<=1.05
  &&m.emissive.r>.5&&m.emissive.r>m.emissive.b*2.2&&m.emissive.g>=m.emissive.b
  &&m.roughness>=.3&&m.metalness<.4;

export function createLightLane(staticRoot:T.Object3D,flames:{pos:T.Vector3}[]) {
  const rng=(()=>{let s=20261102;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();
  const group=new T.Group();group.name='Light lane glow layer';group.visible=false;
  const world=new T.Vector3(),axisW=new T.Vector3(),parentPos=new T.Vector3(),paneToParent=new T.Vector3();
  const sills:Anchor[]=[],lanterns:Anchor[]=[],votives:Anchor[]=[],ofrendas:Anchor[]=[],clusters:Anchor[]=[];
  const perDistrict=new Map<number,{sills:number;lanterns:number}>();
  const tooClose=(x:number,y:number,z:number,r:number)=>flames.some(f=>(f.pos.x-x)**2+(f.pos.y-y)**2+(f.pos.z-z)**2<r*r);
  const cellKey=(x:number,z:number,c:number)=>`${Math.round(x/c)}:${Math.round(z/c)}`;
  const taken=new Set<string>();
  const CAPS={sills:1100,lanterns:220,votives:190,ofrendas:26,clusters:30,sillPerDistrict:132,lanternPerDistrict:34};

  // --- 1. Windowsills: scan the freshly built (pre-batch) static town for glowing panes ---
  staticRoot.updateMatrixWorld(true);
  const quat=new T.Quaternion();
  staticRoot.traverse(o=>{
    if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o.geometry.type!=='BoxGeometry')return;
    if(Array.isArray(o.material)||!isLitGlass(o.material))return;
    o.getWorldPosition(world);
    const e=o.matrixWorld.elements;
    const dx=Math.hypot(e[0],e[1],e[2]),dy=Math.hypot(e[4],e[5],e[6]),dz=Math.hypot(e[8],e[9],e[10]);
    const dims=[dx,dy,dz],thin=dims.indexOf(Math.min(dx,dy,dz));
    const others=dims.filter((_,i)=>i!==thin),w=Math.max(...others),h=Math.min(...others);
    if(w<.4||w>3.6||h<.42||h>3||dims[thin]>.34||world.y<.4||world.y>12.5)return;
    let zone:string|undefined=o.userData.cityZone;
    for(let n:T.Object3D|null=o.parent;n&&!zone;n=n.parent)zone=n.userData?.cityZone;
    const district=districtFor(zone,world.x,world.z);
    if(!district)return;
    // Outward face: panes are built offset toward the street along their thin axis.
    // Recessed frontage panes (tiny offset) sit behind the wall plane, so +axis is the street.
    o.getWorldQuaternion(quat);
    axisW.set(thin===0?1:0,thin===1?1:0,thin===2?1:0).applyQuaternion(quat).normalize();
    let sign=1;
    if(Math.abs(o.rotation.y)>.02||Math.abs(o.rotation.x)>.02||Math.abs(o.rotation.z)>.02){
      o.parent?.getWorldPosition(parentPos);
      sign=Math.sign(paneToParent.copy(world).sub(parentPos).dot(axisW))||1;
    }else{
      const t=o.position.x*(thin===0?1:0)+o.position.y*(thin===1?1:0)+o.position.z*(thin===2?1:0);
      sign=Math.abs(t)>=.05?Math.sign(t)||1:1;
    }
    const nx=axisW.x*sign,nz=axisW.z*sign;
    if(Math.abs(nx)+Math.abs(nz)<.01)return; // skylight or horizontal pane: leave it alone
    if(tooClose(world.x,world.y,world.z,.55))return;
    const key=cellKey(world.x,world.z,.55);
    if(taken.has(key))return;taken.add(key);
    const dIdx=districtIndex(district),cell=perDistrict.get(dIdx)??{sills:0,lanterns:0};
    if(cell.sills>=CAPS.sillPerDistrict||sills.length>=CAPS.sills)return;
    cell.sills++;
    const sillY=world.y-h*.5+.1;
    sills.push({x:world.x,y:sillY+.062,z:world.z,nx,nz,district:dIdx,size:T.MathUtils.clamp(.85+w*.22,.8,1.5),
      sx:.82+rng()*.3,sy:1,sz:.82+rng()*.3,phase:rng()*6.28});
    // Doorway farolito beside ground-floor windows, clear of the lanterns that already exist.
    if(world.y>.7&&world.y<2.9&&cell.lanterns<CAPS.lanternPerDistrict&&lanterns.length<CAPS.lanterns&&!tooClose(world.x,world.y+1.05,world.z,1.7)){
      const lx=world.x+nx*.55,lz=world.z+nz*.55,lkey=cellKey(lx,lz,2.1);
      if(!taken.has(lkey)){taken.add(lkey);cell.lanterns++;
        lanterns.push({x:lx,y:world.y+1.02,z:lz,nx,nz,district:dIdx,size:1.65,sx:1,sy:1,sz:1,phase:rng()*6.28});}
    }
    perDistrict.set(dIdx,cell);
  });

  // --- 2. Ground light: luminaria bags along the cemetery paths, plaza rim, canal and market lane ---
  const bag=(x:number,z:number,district:string,ground=.02)=>{if(votives.length>=CAPS.votives)return;
    const sy=.92+rng()*.22;
    votives.push({x,y:ground+.13*sy,z,nx:0,nz:0,district:districtIndex(district),size:.8,sx:1,sy,sz:1,phase:rng()*6.28});};
  const CEM=.072,PLAZA=.02,LANE=.02,ARTISAN=.02,GARDEN=.02;
  for(let x=44.6,i=0;x<=62;x+=1.15,i++)bag(x,i%2?-22.12:-19.9,'cemetery',CEM);
  for(let z=-19.3,i=0;z<=-8.8;z+=1.15,i++)bag(i%2?52.9:55.1,z,'cemetery',CEM);
  for(let x=45.9,i=0;x<=52.1;x+=1.15,i++)bag(x,i%2?-11.5:-10.3,'cemetery',CEM);
  for(let k=0;k<5;k++)bag(55.6+k*.75,-14.8+k*.75,'cemetery',CEM);
  for(let k=0;k<22;k++){const a=k/22*Math.PI*2,px=Math.cos(a)*9.6,pz=-41.6+Math.sin(a)*6.4;if(!(pz<-46.2&&Math.abs(px)<5.2))bag(px,pz,'plaza',PLAZA);}
  for(let k=0;k<14;k++){const a=k/14*Math.PI*2,px=Math.cos(a)*7.4,pz=-41.6+Math.sin(a)*5;if(!(pz<-45.6&&Math.abs(px)<5))bag(px,pz,'plaza',PLAZA);}
  for(let z=-36.2;z>=-51.4;z-=1.5){bag(15.35,z,'crossing',LANE);bag(26.15,z,'crossing',LANE);}
  for(let z=-44.4;z>=-56.4;z-=1.3)bag(74.3,z,'artisan',ARTISAN);
  for(let x=74.6;x<=79;x+=1.2)bag(x,-39.6,'artisan',ARTISAN);
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;bag(9+Math.cos(a)*4.5,-54+Math.sin(a)*4.5,'garden',GARDEN);}

  // --- 3. Candle clusters at the big ofrendas: rings of veladoras on every hero altar ---
  const cluster=(x:number,y:number,z:number,district:string)=>{if(clusters.length>=CAPS.clusters)return;
    clusters.push({x,y:y+.062,z,nx:0,nz:0,district:districtIndex(district),size:1.1,sx:.82+rng()*.3,sy:1,sz:.82+rng()*.3,phase:rng()*6.28});};
  // Family ofrenda front tier (top y .67), rows just behind the flower ledge.
  for(const [cx,cz] of [[-11.35,-20.45],[-11.7,-20.5],[-12.05,-20.45],[-11.5,-21.05],[-11.9,-21.05]])cluster(cx,.67,cz,'homes');
  // Cathedral offering table, middle tier (top y 1.53) ring around the portraits.
  for(let k=0;k<5;k++){const a=k/5*Math.PI*2;cluster(-46+Math.cos(a)*.72,1.53,29.82+Math.sin(a)*.58,'north');}
  // Cemetery family altar (54,-31.8) middle tier top y .84, and Tomb 4 side altars (top .86*.86).
  for(let k=0;k<4;k++){const a=k/4*Math.PI*2;cluster(54+Math.cos(a)*.34,.84,-31.72+Math.sin(a)*.28,'cemetery');}
  for(let k=0;k<3;k++){const a=k/3*Math.PI*2;cluster(59.35+Math.cos(a)*.3,.72,-31.36+Math.sin(a)*.24,'cemetery');}
  for(let k=0;k<3;k++){const a=k/3*Math.PI*2;cluster(63.15+Math.cos(a)*.3,.72,-31.36+Math.sin(a)*.24,'cemetery');}
  // Fresh burial vigil mat: a second row of veladoras beside the built candles.
  for(const cx of [49.75,50.2,50.65])cluster(cx,.082,-11.15,'cemetery');

  // --- 4. Lit ofrendas: a glowing petal cloth over each grave bed and the family altars ---
  const slab=(x:number,y:number,z:number,w:number,district:string)=>{if(ofrendas.length>=CAPS.ofrendas)return;
    ofrendas.push({x,y:y-.028,z,nx:0,nz:0,district:districtIndex(district),size:2.2,sx:w,sy:1,sz:w*.68,phase:rng()*6.28});};
  for(const [gx,gz] of [[47.7,-31.5],[52.05,-31.5],[56.5,-31.5],[61.25,-31.5],[47.6,-26.7],[51.9,-26.7],[56.5,-26.7],[61.3,-26.7],
    [47.6,-16.6],[50.4,-16.6],[58.8,-16.4],[62.4,-16.6],[47.6,-7.6],[51.5,-7.6],[62.5,-11.7],[47.6,-12.1],[60.9,-9.85]])slab(gx,.3,gz,.58,'cemetery');
  slab(59.35,1.02,-31.4,.85,'cemetery');slab(63.15,1.02,-31.4,.85,'cemetery');
  slab(85.2,1.14,-42.2,.72,'artisan');slab(54,.86,-31.72,.6,'cemetery');slab(56,.98,-5,.5,'avenue');

  // --- Marigold materials: emissive but never blown out ---
  const candleMat=new T.MeshStandardMaterial({name:'Light lane veladora candle',color:'#5a2a10',emissive:'#ff9a3c',emissiveIntensity:1.5,roughness:.5});
  const lanternMat=new T.MeshStandardMaterial({name:'Light lane paper farolito',color:'#ffd9a0',emissive:'#ff7f27',emissiveIntensity:.9,roughness:.72,side:T.DoubleSide});
  const votiveMat=new T.MeshStandardMaterial({name:'Light lane luminaria bag',color:'#4a2410',emissive:'#ffae54',emissiveIntensity:1.35,roughness:.6});
  const ofrendaMat=new T.MeshStandardMaterial({name:'Light lane lit ofrenda cloth',color:'#e07a26',emissive:'#ff8324',emissiveIntensity:.78,roughness:.8});
  const farolitoMat=new T.MeshBasicMaterial({name:'Light lane rising farolito',color:'#ffbe6e',toneMapped:false});

  const makeBatch=(geo:T.BufferGeometry,mat:T.Material,anchors:Anchor[],name:string,up=0)=>{
    const im=new T.InstancedMesh(geo,mat,anchors.length);im.name=name;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.castShadow=false;im.receiveShadow=false;
    const box=new T.Box3();anchors.forEach(a=>box.expandByPoint(new T.Vector3(a.x,a.y+up,a.z)));
    const sphere=box.isEmpty()?new T.Sphere(new T.Vector3(0,0,0),.1):box.getBoundingSphere(new T.Sphere());
    sphere.radius+=2;im.boundingSphere=sphere;im.frustumCulled=true;
    group.add(im);return im;
  };
  const candleGeo=new T.CylinderGeometry(.05,.062,.11,6),bagGeo=new T.CylinderGeometry(.105,.128,.26,5),
    lanternGeo=new T.CylinderGeometry(.085,.105,.24,6),slabGeo=new T.BoxGeometry(.5,.055,.38),
    farolitoGeo=new T.BoxGeometry(.15,.2,.15);
  const candleIM=makeBatch(candleGeo,candleMat,sills,'Light lane windowsill veladoras');
  const lanternIM=makeBatch(lanternGeo,lanternMat,lanterns,'Light lane doorway farolitos',.35);
  const votiveIM=makeBatch(bagGeo,votiveMat,votives,'Light lane path luminarias',.13);
  const ofrendaIM=makeBatch(slabGeo,ofrendaMat,ofrendas,'Light lane lit ofrendas',.15);
  const clusterIM=makeBatch(candleGeo,candleMat,clusters,'Light lane ofrenda candle clusters');

  // --- Fake glow for every anchor: one additive sprite cloud ---
  const all=[...sills.map(a=>({a,y:.32})),...lanterns.map(a=>({a,y:.15})),...votives.map(a=>({a,y:.3})),...ofrendas.map(a=>({a,y:.45})),...clusters.map(a=>({a,y:.28}))];
  const spritePos=new Float32Array(all.length*3),spriteSeed=new Float32Array(all.length),spriteSize=new Float32Array(all.length),spriteGate=new Float32Array(all.length);
  all.forEach(({a,y},i)=>{spritePos.set([a.x,a.y+y,a.z],i*3);spriteSeed[i]=a.phase;spriteSize[i]=a.size;});
  const spriteGeo=new T.BufferGeometry();
  spriteGeo.setAttribute('position',new T.BufferAttribute(spritePos,3));
  spriteGeo.setAttribute('seed',new T.BufferAttribute(spriteSeed,1));
  spriteGeo.setAttribute('size',new T.BufferAttribute(spriteSize,1));
  spriteGeo.setAttribute('gate',new T.BufferAttribute(spriteGate,1).setUsage(T.DynamicDrawUsage));
  const spriteMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:{value:0},scale:{value:600},strength:{value:1}},
    vertexShader:'attribute float seed;attribute float size;attribute float gate;uniform float time;uniform float scale;varying float flick;varying float near;varying float vGate;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;float d=max(.6,-mv.z);gl_PointSize=clamp(size*1.45*scale/d,3.0,170.0);flick=.86+.10*sin(time*6.3+seed*5.0)+.05*sin(time*11.7+seed*9.0);near=smoothstep(.5,2.2,d)*mix(1.0,.42,smoothstep(38.0,150.0,d));vGate=gate;}',
    fragmentShader:'uniform float strength;varying float flick;varying float near;varying float vGate;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p)*4.0;float core=exp(-r*36.0);float halo=exp(-r*4.4)*.5+exp(-r*1.7)*.10;float a=(core+halo)*flick*near*vGate*strength;if(a<.004)discard;gl_FragColor=vec4(mix(vec3(1.0,.52,.14),vec3(1.0,.84,.55),core)*a,a);}'});
  const sprites=new T.Points(spriteGeo,spriteMat);sprites.name='Light lane glow sprites';sprites.frustumCulled=false;sprites.renderOrder=6;group.add(sprites);

  // --- Real-light pool: at most four, gliding to the nearest clusters, fading with distance ---
  const POOL=[['#ffb054',11],['#ff9a3c',9],['#ffc876',8],['#ff8124',7]] as const;
  const lights=POOL.map(([color,intensity],i)=>{const l=new T.PointLight(color,intensity,13,2);l.name=`Light lane practical glow ${i+1}`;return l;});
  const poolGrid=new Map<string,number[]>();
  const poolAnchors=[...sills.map(a=>({a,y:1.1})),...votives.map(a=>({a,y:.8})),...ofrendas.map(a=>({a,y:1.2})),...clusters.map(a=>({a,y:.7}))];
  const poolPos=poolAnchors.map(({a,y})=>new T.Vector3(a.x,y,a.z));
  poolAnchors.forEach((_,i)=>{const key=cellKey(poolPos[i].x,poolPos[i].z,14);const list=poolGrid.get(key)??[];list.push(i);poolGrid.set(key,list);});
  let poolSize=4,frame=0;
  const targets:(number|null)[]=[null,null,null,null];
  const chooseTargets=(camera:T.Vector3)=>{
    const cx=Math.floor(camera.x/14),cz=Math.floor(camera.z/14),cands:number[]=[];
    for(let gx=cx-2;gx<=cx+2;gx++)for(let gz=cz-2;gz<=cz+2;gz++){const list=poolGrid.get(`${gx}:${gz}`);if(list)cands.push(...list);}
    cands.sort((i,j)=>camera.distanceToSquared(poolPos[i])-camera.distanceToSquared(poolPos[j]));
    for(let i=0;i<4;i++)targets[i]=null;
    for(const i of cands){
      const pos=poolPos[i];
      if(targets.every(t=>t===null||poolPos[t].distanceTo(pos)>=9)){
        for(let k=0;k<4;k++)if(targets[k]===null){targets[k]=i;break;}
      }
      if(targets.every(t=>t!==null))break;
    }
  };

  // --- Rising farolitos over the rooftops, sparse and endless ---
  const FAR=44,basePos=new Float32Array(FAR*3),farSeed=new Float32Array(FAR),farSpeed=new Float32Array(FAR),farCycle=new Float32Array(FAR);
  for(let i=0;i<FAR;i++){const a=rng()*Math.PI*2,r=16+rng()*78;
    basePos.set([8+Math.cos(a)*r,.6+rng()*3,-41+Math.sin(a)*r],i*3);farSeed[i]=rng()*100;farSpeed[i]=.5+rng()*.45;farCycle[i]=46+rng()*26;}
  const farIM=new T.InstancedMesh(farolitoGeo,farolitoMat,FAR);farIM.name='Light lane rising farolitos';
  farIM.instanceMatrix.setUsage(T.DynamicDrawUsage);farIM.castShadow=false;farIM.frustumCulled=false;group.add(farIM);
  const farHaloPos=new Float32Array(FAR*3),farHaloFade=new Float32Array(FAR),farHaloGeo=new T.BufferGeometry();
  farHaloGeo.setAttribute('position',new T.BufferAttribute(farHaloPos,3).setUsage(T.DynamicDrawUsage));
  farHaloGeo.setAttribute('fade',new T.BufferAttribute(farHaloFade,1).setUsage(T.DynamicDrawUsage));
  const farHaloMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale:{value:600}},
    vertexShader:'attribute float fade;uniform float scale;varying float vFade;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;float d=max(.6,-mv.z);gl_PointSize=clamp(3.4*scale/d,3.0,120.0);vFade=fade;}',
    fragmentShader:'varying float vFade;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p)*4.0;float a=(exp(-r*30.0)+exp(-r*4.0)*.4)*vFade;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.72,.32)*a,a);}'});
  const farHalos=new T.Points(farHaloGeo,farHaloMat);farHalos.name='Light lane farolito halos';farHalos.frustumCulled=false;farHalos.renderOrder=6;group.add(farHalos);

  // --- Dusk light-up clock: starts on the first live frame, waves through the districts ---
  let started=false,lastTime=0,animTime=0,lightUp=0,staticBaked=false,lastPoseTime=-1,disposed=false;
  const gates=new Float32Array(DISTRICTS.length);
  const wave=(d:number)=>{const at=DISTRICTS[d]?.at??.9;return T.MathUtils.smoothstep(lightUp,at,at+.1);};
  const dummy=new T.Object3D(),m4=new T.Matrix4();
  const collapse=(im:T.InstancedMesh,anchors:Anchor[])=>{
    for(let i=0;i<anchors.length;i++){const a=anchors[i];m4.makeScale(.0001,.0001,.0001);m4.setPosition(a.x,a.y,a.z);im.setMatrixAt(i,m4);}
    im.instanceMatrix.needsUpdate=true;
  };
  /** Gentle per-instance flicker through the instance matrices; motion=false freezes in place. */
  const poseFlicker=(im:T.InstancedMesh,anchors:Anchor[],amp:number)=>{
    for(let i=0;i<anchors.length;i++){
      const a=anchors[i],g=wave(a.district);
      if(g<=0)continue;
      const f1=Math.sin(animTime*7.2+a.phase),f2=Math.cos(animTime*5.4+a.phase*1.7);
      dummy.position.set(a.x,a.y,a.z);dummy.rotation.set(0,0,0);
      dummy.scale.set(a.sx*(1+f1*amp)*g,a.sy*(1+f2*amp)*g,a.sz*(1+f1*amp*.6)*g);
      dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
    }
    im.instanceMatrix.needsUpdate=true;
  };
  /** Lanterns and ofrendas hold still; only their district gate (wave) scales them. */
  const poseStatic=()=>{
    for(const [im,anchors] of [[lanternIM,lanterns],[ofrendaIM,ofrendas]] as const){
      for(let i=0;i<anchors.length;i++){
        const a=anchors[i],g=wave(a.district);
        if(g<=0){m4.makeScale(.0001,.0001,.0001);m4.setPosition(a.x,a.y,a.z);}
        else{dummy.position.set(a.x,a.y,a.z);dummy.rotation.set(0,0,0);dummy.scale.set(a.sx*g,a.sy*g,a.sz*g);dummy.updateMatrix();m4.copy(dummy.matrix);}
        im.setMatrixAt(i,m4);
      }
      im.instanceMatrix.needsUpdate=true;
    }
  };
  const applyGates=()=>{
    for(let d=0;d<DISTRICTS.length;d++)gates[d]=wave(d);
    for(let i=0;i<all.length;i++)spriteGate[i]=gates[all[i].a.district];
    (spriteGeo.attributes.gate as T.BufferAttribute).needsUpdate=true;
  };
  applyGates();
  const sphere=new T.Sphere(new T.Vector3(10,6,-40),150);
  return {
    group,lights,
    get counts(){return{sills:sills.length,lanterns:lanterns.length,votives:votives.length,ofrendas:ofrendas.length,clusters:clusters.length,farolitos:FAR,districts:DISTRICTS.length};},
    get lightUp(){return lightUp;},
    /** Ground-near glow anchors for the hero layer's wet-cobble reflections and sparkles. */
    get reflectAnchors(){return[...votives,...clusters,...lanterns.filter(a=>a.y<3.4),...sills.filter(a=>a.y<3.4)].map(a=>({x:a.x,y:a.y,z:a.z,district:a.district}));},
    /** Adaptive DPR hook: the pool shrinks and flicker strides ease on lower detail tiers. */
    setQuality(detail:number){poolSize=detail>=.88?4:detail>=.72?3:2;},
    prewarm(){lightUp=1;applyGates();poseStatic();staticBaked=true;
      // Flicker batches start as identity matrices; pose them once so prewarmed
      // screenshots and audits never see candles piled at the world origin.
      lastPoseTime=animTime;
      collapse(candleIM,sills);collapse(votiveIM,votives);collapse(clusterIM,clusters);
      poseFlicker(candleIM,sills,.085);poseFlicker(votiveIM,votives,.05);poseFlicker(clusterIM,clusters,.09);
      group.visible=true;},
    update(time:number,motion:boolean,camera:T.Vector3,cull:Cull|undefined,progress:number,breath=1){
      if(disposed)return;
      if(!started){started=true;lastTime=time;}
      const dt=Math.max(0,Math.min(.1,time-lastTime));lastTime=time;
      if(motion){
        animTime+=dt;
        if(lightUp<1)lightUp=Math.min(1,lightUp+dt/8.5);
      }
      // Whole layer culls with the living world; the light-up keeps it dark until the first wave.
      const citySeen=!cull||(sphere.center.distanceToSquared(camera)<(cull.far+sphere.radius)**2&&cull.frustum.intersectsSphere(sphere));
      group.visible=lightUp>0&&citySeen;
      if(!group.visible)return;
      const steady=lightUp>=1;
      if(!steady)applyGates();
      if(!steady||!staticBaked){poseStatic();if(steady)staticBaked=true;}
      if(animTime!==lastPoseTime){
        lastPoseTime=animTime;
        collapse(candleIM,sills);collapse(votiveIM,votives);collapse(clusterIM,clusters); // start from the hidden state each pass
        poseFlicker(candleIM,sills,.085);
        poseFlicker(votiveIM,votives,.05);
        poseFlicker(clusterIM,clusters,.09);
      }
      spriteMat.uniforms.time.value=animTime;
      spriteMat.uniforms.strength.value=breath;
      spriteMat.uniforms.scale.value=(typeof innerHeight==='number'?innerHeight:720)*.82;
      // Practical light pool glides along the nearest glow clusters, distance-faded to zero.
      frame++;
      if(frame%5===0)chooseTargets(camera);
      for(let i=0;i<lights.length;i++){
        const l=lights[i],t=targets[i];
        if(i>=poolSize||t===null){l.intensity*=.86;continue;}
        const pos=poolPos[t],a=poolAnchors[t].a,g=wave(a.district);
        l.position.lerp(new T.Vector3(pos.x,poolAnchors[t].y,pos.z),.1);
        const near=1-T.MathUtils.smoothstep(camera.distanceTo(l.position),22,34);
        l.intensity=POOL[i][1]*(.94+.06*Math.sin(animTime*7.3+a.phase))*g*near*breath;
      }
      // Farolitos: sparse paper lanterns rising gently over the rooftops, forever.
      const farGate=T.MathUtils.smoothstep(lightUp,.55,.85)*(progress>=.15?1:0)*(cull&&(cull.inRoom||camera.y>38)?0:1);
      farIM.visible=farHalos.visible=farGate>0;
      if(farGate>0){
        for(let i=0;i<FAR;i++){
          const sd=farSeed[i],yRel=(animTime*farSpeed[i]+sd*7.9)%farCycle[i],fade=T.MathUtils.smoothstep(yRel,0,4.5)*(1-T.MathUtils.smoothstep(yRel,farCycle[i]-9,farCycle[i]));
          const x=basePos[i*3]+Math.sin(animTime*.12+sd)*2.1,y=basePos[i*3+1]+yRel,z=basePos[i*3+2]+Math.cos(animTime*.1+sd*1.3)*2.1;
          dummy.position.set(x,y,z);dummy.rotation.set(Math.sin(animTime*.3+sd)*.12,sd+animTime*.05,Math.cos(animTime*.26+sd)*.12);
          dummy.scale.setScalar((.8+(sd*3.1%1)*.5)*Math.max(.001,fade*farGate));dummy.updateMatrix();
          farIM.setMatrixAt(i,dummy.matrix);
          farHaloPos[i*3]=x;farHaloPos[i*3+1]=y;farHaloPos[i*3+2]=z;farHaloFade[i]=fade*farGate*(.85+.15*Math.sin(animTime*3+sd*7));
        }
        farIM.instanceMatrix.needsUpdate=true;
        (farHaloGeo.attributes.position as T.BufferAttribute).needsUpdate=true;
        (farHaloGeo.attributes.fade as T.BufferAttribute).needsUpdate=true;
        farHaloMat.uniforms.scale.value=(typeof innerHeight==='number'?innerHeight:720)*.9;
      }
    },
    dispose(){disposed=true;group.removeFromParent();
      [candleGeo,bagGeo,lanternGeo,slabGeo,farolitoGeo,spriteGeo,spriteMat,farHaloGeo,farHaloMat,candleMat,lanternMat,votiveMat,ofrendaMat,farolitoMat].forEach(r=>r.dispose());},
  };
}
