import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * WAVE 3 street festoons — overhead papel picado garlands and marigold petal trails.
 *
 * Complements the centre-street picado that already exists: garlands now string the
 * canal market lane, the family avenue, the plaza edges, the artisan lane, the
 * cemetery path and the cathedral approach. Every flag sways in the breeze through
 * instance matrices (frozen exactly when motion is off), every span culls as a unit,
 * and the whole layer rides the living-realm frustum. Strings and poles merge into
 * one static mesh; flags draw as one InstancedMesh per paper colour.
 *
 * Petal trails lay flattened marigold petals along the kerbs of the main streets the
 * centre carpet does not reach — two instanced draws, set once, frustum culled.
 */

type Cull={frustum:T.Frustum;far:number;inRoom?:boolean;detail?:number;near?:number};

type Span={ax:number;az:number;bx:number;bz:number;y:number;ground:number;flags:number};
const SPANS:Span[]=[
  // Canal market lane: across both towpath streets between the waterside houses.
  {ax:12.9,az:-38.2,bx:18.1,bz:-38.2,y:4.55,ground:0,flags:7},
  {ax:12.9,az:-43.4,bx:18.1,bz:-43.4,y:4.55,ground:0,flags:7},
  {ax:12.9,az:-48.6,bx:18.1,bz:-48.6,y:4.55,ground:0,flags:7},
  {ax:23.6,az:-38.2,bx:28.8,bz:-38.2,y:4.55,ground:0,flags:7},
  {ax:23.6,az:-43.4,bx:28.8,bz:-43.4,y:4.55,ground:0,flags:7},
  {ax:23.6,az:-48.6,bx:28.8,bz:-48.6,y:4.55,ground:0,flags:7},
  // Family avenue: four spans between the avenue houses.
  {ax:30.6,az:-10.5,bx:39.4,bz:-10.5,y:4.85,ground:0,flags:11},
  {ax:30.6,az:-4.2,bx:39.4,bz:-4.2,y:4.85,ground:0,flags:11},
  {ax:30.6,az:2.4,bx:39.4,bz:2.4,y:4.85,ground:0,flags:11},
  {ax:30.6,az:8.6,bx:39.4,bz:8.6,y:4.85,ground:0,flags:11},
  // Plaza de Santa Cecilia: north edge and the rear behind the stage backdrop.
  {ax:-6.9,az:-35.7,bx:6.9,bz:-35.7,y:4.9,ground:0,flags:11},
  {ax:-5.6,az:-52.7,bx:5.6,bz:-52.7,y:4.7,ground:0,flags:9},
  // Barrio de los Artesanos lane.
  {ax:72.9,az:-46,bx:78.3,bz:-46,y:4.5,ground:0,flags:7},
  {ax:72.9,az:-50.2,bx:78.3,bz:-50.2,y:4.5,ground:0,flags:7},
  {ax:72.9,az:-54.4,bx:78.3,bz:-54.4,y:4.5,ground:0,flags:7},
  // Cemetery of light: short spans over the main gravel path, on iron poles.
  {ax:47.4,az:-19.55,bx:47.4,bz:-22.45,y:2.95,ground:.07,flags:4},
  {ax:52.6,az:-19.55,bx:52.6,bz:-22.45,y:2.95,ground:.07,flags:4},
  {ax:58,az:-19.55,bx:58,bz:-22.45,y:2.95,ground:.07,flags:4},
  // Cathedral of the Lanterns approach.
  {ax:-48.8,az:8,bx:-43.2,bz:8,y:4.25,ground:0,flags:7},
  {ax:-48.8,az:12.4,bx:-43.2,bz:12.4,y:4.25,ground:0,flags:7},
];

type PetalRun={x0:number;z0:number;x1:number;z1:number;count:number;ground:number;jitter?:number};
const PETAL_RUNS:PetalRun[]=[
  // Canal towpaths, both sides of the water.
  {x0:14.7,z0:-36.6,x1:14.7,z1:-51.2,count:95,ground:.0,jitter:.55},
  {x0:26.8,z0:-36.6,x1:26.8,z1:-51.2,count:95,ground:.0,jitter:.55},
  // Family avenue kerbs.
  {x0:30.7,z0:-14.2,x1:30.7,z1:14.8,count:120,ground:.0,jitter:.5},
  {x0:39.3,z0:-14.2,x1:39.3,z1:14.8,count:120,ground:.0,jitter:.5},
  // Cemetery paths: main lane and the north branch.
  {x0:44.6,z0:-20.05,x1:62.2,z1:-20.05,count:80,ground:.072,jitter:.22},
  {x0:44.6,z0:-21.95,x1:62.2,z1:-21.95,count:80,ground:.072,jitter:.22},
  {x0:52.75,z0:-19.2,x1:52.75,z1:-8.9,count:55,ground:.072,jitter:.25},
  {x0:55.25,z0:-19.2,x1:55.25,z1:-8.9,count:55,ground:.072,jitter:.25},
  // Cathedral approach kerbs.
  {x0:-48.3,z0:5,x1:-48.3,z1:18.4,count:60,ground:.02,jitter:.3},
  {x0:-43.7,z0:5,x1:-43.7,z1:18.4,count:60,ground:.02,jitter:.3},
];

export function createStreetFestoons(p:{orange:T.Material;yellow:T.Material},paperColors:string[]) {
  const rng=(()=>{let s=9032026;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();
  const group=new T.Group();group.name='Street festoons layer';group.visible=false;

  // --- Strings and support poles: one merged static mesh ---
  const stringGeos:T.BufferGeometry[]=[];
  for(const span of SPANS){
    const midX=(span.ax+span.bx)/2,midZ=(span.az+span.bz)/2;
    const sag=.42*Math.min(1,(span.y-2.6)/2.2);
    const curve=new T.QuadraticBezierCurve3(
      new T.Vector3(span.ax,span.y,span.az),
      new T.Vector3(midX,span.y-sag*1.35,midZ),
      new T.Vector3(span.bx,span.y,span.bz),
    );
    stringGeos.push(new T.TubeGeometry(curve,10,.016,4,false));
    for(const [px,pz] of [[span.ax,span.az],[span.bx,span.bz]] as const){
      const pole=new T.CylinderGeometry(.03,.04,span.y+.28,5);
      pole.translate(px,span.ground+(span.y+.28)/2,pz);
      stringGeos.push(pole);
      const hook=new T.SphereGeometry(.05,6,4);hook.translate(px,span.y,pz);stringGeos.push(hook);
    }
  }
  const stringMat=new T.MeshStandardMaterial({name:'Festoon strings and poles',color:'#3a3128',roughness:.8,metalness:.15});
  const strings=new T.Mesh(mergeGeometries(stringGeos,false)??new T.BufferGeometry(),stringMat);
  strings.name='Festoon strings and poles';strings.castShadow=false;strings.receiveShadow=false;
  strings.geometry.computeBoundingSphere();strings.frustumCulled=true;
  stringGeos.forEach(g=>g.dispose());
  group.add(strings);

  // --- Flags: one InstancedMesh per paper colour, swaying per frame ---
  const flagGeo=new T.PlaneGeometry(1,1,2,3);
  type Flag={x:number;y:number;z:number;w:number;h:number;phase:number;axis:'x'|'z';span:number};
  const flagsByMat:Flag[][]=paperColors.map(()=>[]);
  const spanSpheres:T.Sphere[]=[];
  SPANS.forEach((span,si)=>{
    const midX=(span.ax+span.bx)/2,midZ=(span.az+span.bz)/2;
    const len=Math.hypot(span.bx-span.ax,span.bz-span.az);
    spanSpheres.push(new T.Sphere(new T.Vector3(midX,span.y-.4,midZ),len/2+1.6));
    const axis:'x'|'z'=Math.abs(span.bx-span.ax)>=Math.abs(span.bz-span.az)?'x':'z';
    for(let i=0;i<span.flags;i++){
      const t=(i+.5)/span.flags;
      const x=span.ax+(span.bx-span.ax)*t,z=span.az+(span.bz-span.az)*t;
      const sag=.42*Math.min(1,(span.y-2.6)/2.2)*Math.sin(Math.PI*t);
      const colorIndex=(i+si)%paperColors.length;
      flagsByMat[colorIndex].push({x,y:span.y-sag-.21,z,w:.56,h:.62,phase:i*1.7+si*2.3,axis,span:si});
    }
  });
  const flagIMs=paperColors.map((color,mi)=>{
    const mat=new T.MeshStandardMaterial({name:`Festoon picado ${color}`,color,side:T.DoubleSide,roughness:.88});
    const im=new T.InstancedMesh(flagGeo,mat,Math.max(1,flagsByMat[mi].length));
    im.name=`Festoon picado flags ${color}`;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.castShadow=false;im.receiveShadow=false;im.frustumCulled=true;
    im.count=flagsByMat[mi].length;
    group.add(im);
    return im;
  });
  const flagTotal=flagsByMat.reduce((n,f)=>n+f.length,0);

  // --- Petal trails: two instanced draws, set once ---
  // Plaza ring petals are generated on an arc, not a line.
  const ringPetals:[number,number,number][]=[];
  for(let k=0;k<64;k++){
    const a=k/64*Math.PI*2,px=Math.cos(a)*10,pz=-41.8+Math.sin(a)*6.6;
    if(!(pz<-45.4&&Math.abs(px)<5.4))ringPetals.push([px+(rng()-.5)*.5,.02,pz+(rng()-.5)*.5]);
  }
  const petalGeo=new T.SphereGeometry(1,5,3);
  const petalPos:{x:number;y:number;z:number;s:number;r:number}[]=[];
  for(const run of PETAL_RUNS)for(let i=0;i<run.count;i++){
    const t=i/Math.max(1,run.count-1),j=run.jitter??0;
    petalPos.push({
      x:run.x0+(run.x1-run.x0)*t+(rng()-.5)*j*2,
      y:run.ground+.035+rng()*.02,
      z:run.z0+(run.z1-run.z0)*t+(rng()-.5)*j*2,
      s:.05+rng()*.045,r:rng()*Math.PI*2});
  }
  for(const [x,y,z] of ringPetals)petalPos.push({x,y:y+.02+rng()*.015,z,s:.05+rng()*.045,r:rng()*Math.PI*2});
  const orangeCount=Math.round(petalPos.length*.72);
  const petalIMs=[p.orange,p.yellow].map((mat,mi)=>{
    const im=new T.InstancedMesh(petalGeo,mat as T.Material,Math.max(1,mi===0?orangeCount:petalPos.length-orangeCount));
    im.name=mi===0?'Marigold petal trail orange':'Marigold petal trail yellow';
    im.castShadow=false;im.receiveShadow=false;im.frustumCulled=true;
    group.add(im);
    return im;
  });
  const dummy=new T.Object3D();
  petalPos.forEach((pt,i)=>{
    const im=petalIMs[i<orangeCount?0:1],k=i<orangeCount?i:i-orangeCount;
    dummy.position.set(pt.x,pt.y,pt.z);dummy.rotation.set((rng()-.5)*.5,pt.r,(rng()-.5)*.4);
    dummy.scale.set(pt.s,pt.s*.42,pt.s*.68);dummy.updateMatrix();
    im.setMatrixAt(k,dummy.matrix);
  });
  petalIMs.forEach(im=>{im.instanceMatrix.needsUpdate=true;if(im.count>0)im.computeBoundingSphere();im.frustumCulled=im.count>0;});

  // --- Per-frame sway with per-span culling; exact freeze when motion is off ---
  let lastPose=1,disposed=false;
  const canSeeSpan=(sphere:T.Sphere,camera:T.Vector3,cull:Cull|undefined)=>{
    if(!cull)return true;
    const r=Math.min(74,cull.far)+sphere.radius;
    return sphere.center.distanceToSquared(camera)<=r*r&&cull.frustum.intersectsSphere(sphere);
  };
  const pose=(time:number,camera:T.Vector3,cull:Cull|undefined,force=false)=>{
    const frozen=Math.abs(time-lastPose)<1e-6;
    if(frozen&&!force)return;
    lastPose=time;
    const visible=SPANS.map((_,si)=>canSeeSpan(spanSpheres[si],camera,cull));
    flagIMs.forEach((im,mi)=>{
      const list=flagsByMat[mi];
      for(let i=0;i<list.length;i++){
        const f=list[i];
        if(!visible[f.span]){dummy.position.set(f.x,f.y,f.z);dummy.rotation.set(0,0,0);dummy.scale.set(.0001,.0001,.0001);}
        else{
          const swing=Math.sin(time*1.4+f.phase)*.13+Math.sin(time*3.2+f.phase*1.9)*.045;
          const twist=Math.sin(time*.8+f.phase)*.07;
          dummy.position.set(f.x,f.y,f.z);
          if(f.axis==='x')dummy.rotation.set(swing,twist,0);
          else dummy.rotation.set(twist,0,-swing);
          dummy.scale.set(f.w,f.h,1);
        }
        dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
      }
      im.instanceMatrix.needsUpdate=true;
    });
  };
  pose(0,new T.Vector3(0,2,-42),undefined,true);
  return {
    group,
    get counts(){return{spans:SPANS.length,flags:flagTotal,petals:petalPos.length};},
    prewarm(){group.visible=true;},
    update(time:number,motion:boolean,camera:T.Vector3,cull:Cull|undefined){
      if(disposed)return;
      group.visible=!cull||!cull.inRoom;
      if(!group.visible)return;
      if(motion)pose(time,camera,cull);
      else{lastPose=1;pose(0,camera,cull,true);}
    },
    dispose(){disposed=true;group.removeFromParent();
      [flagGeo,petalGeo,stringMat,...flagIMs.map(im=>im.material as T.Material)].forEach(r=>r.dispose());
      petalIMs.forEach(im=>im.dispose());strings.geometry.dispose();},
  };
}
