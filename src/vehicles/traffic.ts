import * as T from 'three';
import {VEHICLE_KINDS,vehicleGeometry,wheelGeometry,type VehicleGeometry,type VehicleKind} from './vehicle-geometry';
import {trafficHorn} from './traffic-audio';

/**
 * Everyday-street traffic: parked cars along the kerb and a slow one-way loop
 * around the block (east on Calle de las Flores' side street, north, west past
 * the plazuela edge, south back down). Cars pause at the cross streets, blink
 * their turn signals before corners, flash hazards while stopped, and honk
 * when a stopped car is near the visitor.
 *
 * Perf: one InstancedMesh per part per vehicle kind plus one shared wheel
 * mesh (26 draw calls, gated by the neighborhood's visibility sphere). No
 * per-frame allocation, no per-car meshes, no lights. Far cars are hidden by
 * scaling their instances to zero, exactly like the ambient-life lane.
 */

const ACTIVE_RADIUS=58;
const CORNER_LEAD=4.5;
const SIGNAL_ON=new T.Color('#ffb020');
const SIGNAL_OFF=new T.Color('#4a2f0a');
const WHEEL_UNIT=.405; // outer radius of the shared wheel geometry
const TAU=Math.PI*2;

const vec=new T.Vector3(),quat=new T.Quaternion(),spinQ=new T.Quaternion(),wheelQ=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
const up=new T.Vector3(0,1,0),xAxis=new T.Vector3(1,0,0);
const zero=new T.Matrix4().makeScale(0,0,0);

/* ------------------------------------------------------------ loop geometry */

type LoopPoint={x:number;z:number;d:number};
const LOOP={x0:-46,x1:-30,z0:-45,z1:-40,r:2};

function buildLoop(){
  const {x0,x1,z0,z1,r}=LOOP;
  const raw:{x:number;z:number}[]=[];
  const push=(x:number,z:number)=>raw.push({x,z});
  const arc=(cx:number,cz:number,a0:number,a1:number)=>{
    const steps=8;
    for(let i=1;i<=steps;i++){const a=a0+(a1-a0)*(i/steps);push(cx+Math.cos(a)*r,cz+Math.sin(a)*r);}
  };
  push(x0+r,z0);push(x1-r,z0);            // south edge, eastbound
  arc(x1-r,z0+r,-Math.PI/2,0);            // SE corner
  push(x1,z1-r);                          // east edge, northbound
  arc(x1-r,z1-r,0,Math.PI/2);             // NE corner
  push(x0+r,z1);                          // north edge, westbound
  arc(x0+r,z1-r,Math.PI/2,Math.PI);       // NW corner
  push(x0,z0+r);                          // west edge, southbound
  arc(x0+r,z0+r,Math.PI,Math.PI*1.5);     // SW corner
  const pts:LoopPoint[]=[];
  let d=0;
  for(let i=0;i<raw.length;i++){
    const a=raw[i],b=raw[(i+1)%raw.length];
    if(i>0)d+=Math.hypot(a.x-raw[i-1].x,a.z-raw[i-1].z);
    pts.push({x:a.x,z:a.z,d});
  }
  const length=d+Math.hypot(raw[0].x-raw[raw.length-1].x,raw[0].z-raw[raw.length-1].z);
  return {pts,length};
}

const loop=buildLoop();
const LOOP_LENGTH=loop.length;
/** Cumulative distances where the loop starts turning (for turn signals). */
const CORNER_DISTANCES:number[]=[];
{
  const {x0,x1,z0,z1,r}=LOOP;
  const straightX=(x1-x0)-2*r;   // south / north edge length
  const straightZ=(z1-z0)-2*r;   // east / west edge length
  const arcLen=Math.PI/2*r;
  let d=straightX;               // SE arc start
  CORNER_DISTANCES.push(d);
  d+=arcLen+straightZ;           // NE arc start
  CORNER_DISTANCES.push(d);
  d+=arcLen+straightX;           // NW arc start
  CORNER_DISTANCES.push(d);
  d+=arcLen+straightZ;           // SW arc start
  CORNER_DISTANCES.push(d);
}
/** Mid-block pause points (the cross streets). */
const STOP_POINTS=[9,21,33];

function poseAt(dist:number){
  const d=((dist%LOOP_LENGTH)+LOOP_LENGTH)%LOOP_LENGTH;
  const pts=loop.pts;
  let i=0;
  while(i<pts.length-1&&pts[i+1].d<d)i++;
  const a=pts[i],b=pts[(i+1)%pts.length];
  const segLen=Math.hypot(b.x-a.x,b.z-a.z)||1;
  const t=Math.min(1,Math.max(0,(d-a.d)/segLen));
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  return {x,z,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}

function gapTo(from:number,to:number){
  return ((to-from)%LOOP_LENGTH+LOOP_LENGTH)%LOOP_LENGTH;
}

/* ------------------------------------------------------------------- cars */

export type TrafficCar={
  kind:VehicleKind;geo:VehicleGeometry;paint:T.Color;parked:boolean;
  dist:number;speed:number;cruise:number;stopAt:number;waitUntil:number;waitTime:number;
  spin:number;x:number;z:number;yaw:number;active:boolean;honked:boolean;
  index:number;wheelIndex:number;
};

/** Parked cars along the south kerb (z=-46.8), clear of the eastbound lane. */
const PARKED:{kind:VehicleKind;x:number;z:number;yaw:number;paint:number}[]=[
  {kind:'taxi',x:-45,z:-46.8,yaw:Math.PI/2,paint:0},
  {kind:'beetle',x:-41,z:-46.8,yaw:Math.PI/2,paint:0},
  {kind:'pickup',x:-32,z:-46.8,yaw:-Math.PI/2,paint:1},
];
/** Moving fleet, spread around the loop. */
const MOVING:{kind:VehicleKind;cruise:number}[]=[
  {kind:'bus',cruise:1.9},
  {kind:'delivery',cruise:2.4},
  {kind:'beetle',cruise:3.0},
  {kind:'pickup',cruise:2.8},
  {kind:'taxi',cruise:3.2},
];

export type Traffic={
  root:T.Group;cars:TrafficCar[];moving:TrafficCar[];loopLength:number;
  update(time:number,motion:boolean,camera?:T.Vector3,frustum?:T.Frustum):void;
  dispose():void;
};

export function createTraffic(parent:T.Object3D):Traffic{
  const root=new T.Group();
  root.name='Everyday street traffic';
  parent.add(root);

  const bodyMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.32,metalness:.18});
  const glassMat=new T.MeshStandardMaterial({color:'#22383c',roughness:.14,metalness:.35});
  const detailMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.30});
  const lightMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const signalMat=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
  const wheelMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.28});
  const materials=[bodyMat,glassMat,detailMat,lightMat,signalMat,wheelMat];

  const cars:TrafficCar[]=[];
  const moving:TrafficCar[]=[];
  const byKind=new Map<VehicleKind,TrafficCar[]>();
  const addCar=(kind:VehicleKind,paintIndex:number):TrafficCar=>{
    const geo=vehicleGeometry(kind);
    const car:TrafficCar={
      kind,geo,paint:new T.Color(geo.paints[paintIndex%geo.paints.length]),parked:false,
      dist:0,speed:0,cruise:2.5,stopAt:STOP_POINTS[0],waitUntil:0,waitTime:2.5,
      spin:0,x:0,z:0,yaw:0,active:true,honked:false,index:0,wheelIndex:0,
    };
    cars.push(car);
    const list=byKind.get(kind)??[];
    list.push(car);
    byKind.set(kind,list);
    return car;
  };

  for(const spot of PARKED){
    const car=addCar(spot.kind,spot.paint);
    car.parked=true;
    car.x=spot.x;car.z=spot.z;car.yaw=spot.yaw;
  }
  MOVING.forEach((spec,i)=>{
    const car=addCar(spec.kind,i);
    car.cruise=spec.cruise;
    car.dist=(i/MOVING.length)*LOOP_LENGTH+3;
    car.stopAt=STOP_POINTS.find(s=>s>car.dist)??STOP_POINTS[0];
    car.waitTime=2.2+(i%3)*.9;
    const pose=poseAt(car.dist);
    car.x=pose.x;car.z=pose.z;car.yaw=pose.yaw;
    moving.push(car);
  });

  // One InstancedMesh per part per kind; instance index is per-kind.
  const partMeshes=new Map<VehicleKind,{body:T.InstancedMesh;glass:T.InstancedMesh;detail:T.InstancedMesh;light:T.InstancedMesh;signal:T.InstancedMesh}>();
  const allMeshes:T.InstancedMesh[]=[];
  const makeMesh=(geometry:T.BufferGeometry,material:T.Material,count:number,name:string)=>{
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.name=name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.castShadow=false;
    mesh.receiveShadow=true;
    root.add(mesh);
    allMeshes.push(mesh);
    return mesh;
  };
  for(const kind of VEHICLE_KINDS){
    const list=byKind.get(kind);
    if(!list||!list.length)continue;
    const geo=vehicleGeometry(kind);
    const label=kind[0].toUpperCase()+kind.slice(1);
    const set=partMeshes.get(kind)??{
      body:makeMesh(geo.body,bodyMat,list.length,`Traffic ${label} bodies`),
      glass:makeMesh(geo.glass,glassMat,list.length,`Traffic ${label} glass`),
      detail:makeMesh(geo.detail,detailMat,list.length,`Traffic ${label} trim and decals`),
      light:makeMesh(geo.light,lightMat,list.length,`Traffic ${label} lamps`),
      signal:makeMesh(geo.signal,signalMat,list.length*4,`Traffic ${label} turn signals`),
    };
    partMeshes.set(kind,set);
    list.forEach((car,i)=>{
      car.index=i;
      car.wheelIndex=cars.indexOf(car)*4;
      set.body.setColorAt(i,car.paint);
      for(let s=0;s<4;s++)set.signal.setColorAt(i*4+s,SIGNAL_OFF);
    });
    for(const mesh of Object.values(set)){
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  const wheelMesh=makeMesh(wheelGeometry(),wheelMat,cars.length*4,'Traffic wheels');

  /* -------------------------------------------------------------- posing */

  function poseCar(car:TrafficCar,camera?:T.Vector3){
    const dx=camera?camera.x-car.x:0,dz=camera?camera.z-car.z:0;
    const visible=!camera||dx*dx+dz*dz<ACTIVE_RADIUS*ACTIVE_RADIUS;
    car.active=visible;
    const set=partMeshes.get(car.kind);
    if(!set)return;
    if(!visible){
      set.body.setMatrixAt(car.index,zero);
      set.glass.setMatrixAt(car.index,zero);
      set.detail.setMatrixAt(car.index,zero);
      set.light.setMatrixAt(car.index,zero);
      for(let s=0;s<4;s++)set.signal.setMatrixAt(car.index*4+s,zero);
      for(let w=0;w<4;w++)wheelMesh.setMatrixAt(car.wheelIndex+w,zero);
      return;
    }
    quat.setFromAxisAngle(up,car.yaw);
    vec.set(car.x,0,car.z);
    scale.set(1,1,1);
    matrix.compose(vec,quat,scale);
    set.body.setMatrixAt(car.index,matrix);
    set.glass.setMatrixAt(car.index,matrix);
    set.detail.setMatrixAt(car.index,matrix);
    set.light.setMatrixAt(car.index,matrix);
    for(let s=0;s<4;s++)set.signal.setMatrixAt(car.index*4+s,matrix);
    // Wheels: car pose, then spin about the axle.
    const half=car.geo.wheelBase/2,track=car.geo.track/2;
    const sin=Math.sin(car.yaw),cos=Math.cos(car.yaw);
    const offsets:[number,number][]=[[-track,-half],[track,-half],[-track,half],[track,half]];
    const wheelScale=car.geo.wheelRadius/WHEEL_UNIT;
    quat.setFromAxisAngle(up,car.yaw);
    spinQ.setFromAxisAngle(xAxis,car.spin);
    wheelQ.copy(quat).multiply(spinQ);
    scale.set(wheelScale,wheelScale,wheelScale);
    for(let w=0;w<4;w++){
      const [ox,oz]=offsets[w];
      vec.set(car.x+ox*cos+oz*sin,car.geo.wheelRadius,car.z-ox*sin+oz*cos);
      matrix.compose(vec,wheelQ,scale);
      wheelMesh.setMatrixAt(car.wheelIndex+w,matrix);
    }
  }

  /* ----------------------------------------------------------- simulation */

  function carAhead(car:TrafficCar):TrafficCar|undefined{
    let best:TrafficCar|undefined,bestGap=Infinity;
    for(const other of moving){
      if(other===car)continue;
      const gap=gapTo(car.dist,other.dist);
      if(gap>0&&gap<bestGap){bestGap=gap;best=other;}
    }
    return best;
  }

  function nextStop(after:number):number{
    for(const s of STOP_POINTS)if(s>after)return s;
    return STOP_POINTS[0];
  }

  function advanceCar(car:TrafficCar,dt:number,time:number){
    if(time<car.waitUntil){car.speed=0;return;}
    // Missed a stop point (crept past it behind a queue): aim for the next one.
    if(gapTo(car.dist,car.stopAt)>LOOP_LENGTH/2)car.stopAt=nextStop(car.stopAt);
    let target=car.cruise;
    const stopGap=gapTo(car.dist,car.stopAt);
    if(stopGap<3.5)target=Math.min(target,Math.max(0,stopGap*1.4));
    if(stopGap<.18){
      car.waitUntil=time+car.waitTime;
      car.stopAt=nextStop(car.stopAt);
      car.speed=0;
      car.honked=false;
      return;
    }
    const ahead=carAhead(car);
    if(ahead){
      const gap=gapTo(car.dist,ahead.dist)-(car.geo.length+ahead.geo.length)/2;
      if(gap<1.4+car.speed*.7)target=Math.min(target,Math.max(0,(gap-1.4)*1.6));
    }
    const accel=target>car.speed?1.5:4.5;
    car.speed+=Math.max(-accel*dt,Math.min(accel*dt,target-car.speed));
    car.dist=(car.dist+car.speed*dt)%LOOP_LENGTH;
    car.spin+=(car.speed/car.geo.wheelRadius)*dt;
    const pose=poseAt(car.dist);
    car.x=pose.x;car.z=pose.z;car.yaw=pose.yaw;
  }

  function updateSignals(time:number){
    const blink=Math.floor(time*2)%2===0;
    for(const car of moving){
      const set=partMeshes.get(car.kind);
      if(!set)continue;
      let left=false,right=false;
      if(car.speed<.05&&time<car.waitUntil){
        left=right=blink; // hazards while stopped
      }else{
        for(const cd of CORNER_DISTANCES){
          const gap=gapTo(car.dist,cd);
          if(gap<CORNER_LEAD&&gap>-.5){left=blink;break;}
        }
      }
      set.signal.setColorAt(car.index*4+0,left?SIGNAL_ON:SIGNAL_OFF);
      set.signal.setColorAt(car.index*4+1,left?SIGNAL_ON:SIGNAL_OFF);
      set.signal.setColorAt(car.index*4+2,right?SIGNAL_ON:SIGNAL_OFF);
      set.signal.setColorAt(car.index*4+3,right?SIGNAL_ON:SIGNAL_OFF);
    }
    for(const set of partMeshes.values())if(set.signal.instanceColor)set.signal.instanceColor.needsUpdate=true;
  }

  function maybeHorn(car:TrafficCar,time:number,camera?:T.Vector3){
    if(car.honked||car.speed>.05||!camera)return;
    const dx=camera.x-car.x,dz=camera.z-car.z;
    const dist=Math.hypot(dx,dz);
    if(dist>20)return;
    car.honked=true;
    trafficHorn(time,Math.max(0,1-dist/22));
  }

  let lastTime=0,disposed=false;
  function update(time:number,motion:boolean,camera?:T.Vector3,frustum?:T.Frustum){
    if(disposed)return;
    void frustum;
    const dt=Number.isFinite(time)?Math.max(0,Math.min(.08,time-lastTime)):0;
    if(Number.isFinite(time))lastTime=time;
    if(motion&&dt>0){
      for(const car of moving)advanceCar(car,dt,time);
      for(const car of moving)maybeHorn(car,time,camera);
    }
    for(const car of cars)poseCar(car,camera);
    for(const mesh of allMeshes)mesh.instanceMatrix.needsUpdate=true;
    updateSignals(time);
  }

  update(0,false);
  return {
    root,cars,moving,loopLength:LOOP_LENGTH,update,
    dispose(){
      if(disposed)return;
      disposed=true;
      root.removeFromParent();
      for(const mesh of allMeshes)mesh.dispose();
      for(const material of materials)material.dispose();
    },
  };
}
