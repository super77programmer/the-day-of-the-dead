import { VEHICLES, CITY_SPEED_FACTOR, CITY_ACCEL_FACTOR } from './fleet.js';
import {
  SPAWN, HIGHWAY_SPAWN, HIGH_CHUNK, HIGH_LANES, HIGH_BOUND, HIGH_FUEL, LIMIT_HIGH, highwayToll, highwayCamera,
  nodes, FARES, CAMERAS, SPEED_BUMPS, FUEL_STOPS, DISTRICTS, COURSES, CITY_BOUNDS, terrainY, closedEdge, crosswalks, projectRoad, routeBetween, routeLength,
  clamp, dist, random, mix, hasSignal, trafficLight, nodeKey, wrapAngle,
} from './data.js';

const FRAME = 1 / 60;
const SEAM = 2 * Math.PI;
const CITY_COLORS = [0x627d98, 0x965d80, 0x88a6a0, 0x857493, 0xbb8467, 0xa599bc, 0x695a87, 0xbd7583];
const CLOTH = [0x7d6aad, 0xb66b88, 0xd39972, 0x557e89, 0x689695, 0xe0937a];
const QUIZ_PHASE = { pickup: 0, midway: 1, dropoff: 2 };
export const CITY_START = SPAWN;

function laneLoop(points) {
  const points2 = points.map(([x, z]) => nodes.get(nodeKey(x, z)));
  const path = [], events = [];
  const lane = 2.85;
  const dir = (a, b) => ({ x: Math.sign(b.x - a.x), z: Math.sign(b.z - a.z) });
  const near = (p, d, along) => ({ x: p.x + d.x * along - d.z * lane, z: p.z + d.z * along + d.x * lane });
  for (let i=0; i<points2.length; i++) {
    const prev=points2[(i-1+points2.length)%points2.length], now=points2[i], next=points2[(i+1)%points2.length];
    const incoming=dir(prev,now), outgoing=dir(now,next);
    const a=near(now,incoming,-9.0), b=near(now,outgoing,9.0);
    const bend={ x: b.x, z: a.z };
    if (incoming.z) { bend.x=a.x; bend.z=b.z; }
    if (incoming.x===outgoing.x && incoming.z===outgoing.z) { bend.x=(a.x+b.x)/2; bend.z=(a.z+b.z)/2; }
    path.push(a);
    events.push({ index:path.length-1, node:now, axis:incoming.z?'z':'x', prev });
    for(let j=1;j<7;j++) {
      const t=j/7,u=1-t;
      path.push({ x:u*u*a.x+2*u*t*bend.x+t*t*b.x, z:u*u*a.z+2*u*t*bend.z+t*t*b.z });
    }
    path.push(b);
  }
  let length=0;
  path.forEach((p,i) => { p.s=length; length+=dist(p,path[(i+1)%path.length]); });
  for(const e of events) e.s=path[e.index].s;
  return { path,events,length };
}
const circuits = [
  [[0,124],[0,62],[0,0],[-66,0],[-66,62],[-66,124]],
  [[0,62],[66,62],[66,0],[66,-62],[0,-62],[0,0]],
  [[0,0],[0,-62],[-66,-62],[-66,-124],[0,-124],[66,-124],[66,-62],[66,0]],
  [[0,-124],[0,-186],[66,-186],[132,-186],[132,-124],[66,-124]],
  [[-132,62],[-132,0],[-132,-62],[-66,-62],[-66,0],[-66,62]],
  [[66,62],[132,62],[132,0],[132,-62],[66,-62],[66,0]],
  [[-132,-62],[-132,-124],[-66,-124],[-66,-62]],
  [[198,62],[264,62],[264,124],[264,186],[198,186],[198,124]],
  [[132,124],[198,124],[198,186],[198,248],[132,248],[132,186]],
  [[198,-62],[264,-62],[264,0],[264,62],[198,62],[198,0]],
  [[-198,62],[-198,0],[-264,0],[-264,62],[-264,124],[-198,124]],
  [[-198,124],[-198,186],[-198,248],[-264,248],[-264,186],[-264,124]],
  [[0,-248],[0,-310],[66,-310],[132,-310],[132,-248],[66,-248]],
  [[-132,-186],[-132,-248],[-66,-248],[-66,-310],[0,-310],[0,-248],[0,-186],[-66,-186]],
].map(laneLoop);

function locate(car) {
  const { path,length }=car.route;
  let i=0;
  while(i+1<path.length&&path[i+1].s<car.s)i++;
  const a=path[i],b=path[(i+1)%path.length];
  const t=clamp((car.s-a.s)/((b.s||length)-a.s),0,1);
  car.x=mix(a.x,b.x,t);car.z=mix(a.z,b.z,t);
  car.yaw=Math.atan2(b.x-a.x,a.z-b.z);
}

function cityCars(spawn) {
  const cars=[];
  for(let i=0;i<circuits.length;i++) {
    const route=circuits[i];
    for(let j=0;j<(i<3?3:2);j++) {
      const car={route,s:route.length*(.105+j*.30+(i%3)*.066),yaw:0,x:0,z:0,speed:6,cap:8.3+(i+j)%4,color:CITY_COLORS[(i+j*2)%CITY_COLORS.length]};
      locate(car);
      if(dist(car,spawn)>15)cars.push(car);
    }
  }
  return cars;
}

function sidewalkPeople() {
  const people=[];
  const rand=random(2654);
  for(let i=0;i<18;i++) {
    const along = i<10;
    const zone = [0,66,-66][Math.floor(i/4)%3];
    const start= i<6 ? 12 : i<12 ? -49 : -114;
    const lane = along ? zone+(i%2?1:-1)*(zone===0?9.3:7.6) : (i%2?7.4:-7.6)+(i<15?0:-62);
    const progress=rand()*38;
    people.push({
      x:along?lane:start+progress,z:along?start+progress:lane,along,lane,start,progress,dir:rand()>.5?1:-1,
      yaw:0,speed:1.0+rand()*.42,step:rand()*5,walking:true,appearance:[CLOTH[i%CLOTH.length],i%2?0x9f644e:0xbd8664,0x57415d],
    });
  }
  for(const [lane,start] of [[256.35,132],[190.35,26],[-205.65,129],[-190.35,14],[-7.4,-299],[73.6,-290]]) {
    const progress=rand()*33;
    people.push({x:lane,z:start+progress,along:true,lane,start,progress,dir:1,yaw:Math.PI,
      speed:1.2,step:rand()*5,walking:true,appearance:[CLOTH[people.length%CLOTH.length],0xae7356,0x4d405a]});
  }
  crosswalks.forEach((walk,i) => {
    people.push({
      ...walk,walk,x:walk.x-(walk.along==='x'?walk.width:0),z:walk.z-(walk.along==='z'?walk.width:0),u:-walk.width,
      dir:1,speed:1.42,step:0,yaw:0,walking:false,waiting:i*3,appearance:[CLOTH[(i+2)%CLOTH.length],0xae7356,0x4d405a],
    });
  });
  return people;
}

function highwayCars(seed) {
  const rand=random(seed);
  return Array.from({length:23},(_,i)=>{
    const lane=i%3, z=-39-Math.floor(i/3)*42-rand()*24;
    return { x:HIGH_LANES[lane],z,yaw:0,lane,cap:12+rand()*20,speed:11+rand()*10,truck:i%4===1,color:CITY_COLORS[i%CITY_COLORS.length] };
  });
}

export class Shift {
  constructor(mode, events, world, { district=DISTRICTS[0], vehicle=VEHICLES[0], activity='taxi' } = {}) {
    this.mode=mode; this.events=events; this.world=world;
    this.district=district;this.vehicle=vehicle;this.activity=activity;
    this.time=0; this.duration=0;
    const spawn=mode==='city'?district.spawn:HIGHWAY_SPAWN;
    this.player={...spawn,vx:0,vz:0,speed:0,steer:0,wheel:0,reverseHold:0,fuel:mode==='city'&&activity==='taxi'?86:100,boost:100,boosting:false,braking:false,condition:100};
    this.previous={...this.player};
    this.cars=mode==='city'?(activity==='trial'?[]:cityCars(spawn)):highwayCars(9983);
    this.people=mode==='city'&&activity!=='trial'?sidewalkPeople():[];
    this.passenger=null; this.ghost=0;
    this.current=0; this.jobs=(mode==='city'&&activity==='taxi'?FARES[district.id]:[]).map((data,index)=>({data,index,state:'available',comfort:100,bonus:0,paid:false,meters:0,mid:false}));
    this.closed=false; this.ended=false;
    this.payouts=[]; this.fines=0; this.fineCost=0;this.fuelCost=0;this.bestDistance=0;
    this.earn=0; this.camCooldown=new Map();
    this.route=[];this.lastRoute=-5;this.target=null;this.quiz=null;
    this.lastCrash=-10; this.lastBrake=-10; this.lastSkid=-10; this.lastFuel=-10;
    this.rough=false;
    this.rand=random(4795); this.pit=false; this.roadLimit=mode==='city'?50:110;
    if(this.jobs.length)this.routeTo(this.jobs[0].data.pickup);
    if(mode==='city'&&activity==='trial') {
      const course=COURSES[district.id];
      this.trial={...course,gates:course.gates.map(([x,z],i)=>({x,z,name:'Checkpoint '+(i+1)})),index:0,start:null,penalty:0,finished:false};
      this.routeTo(this.trial.gates[0]);
    }
  }
  get job() { return this.jobs[this.current]; }
  get net() { return this.earn-this.fineCost-this.fuelCost; }
  get stage() { return this.job?.state; }
  get meter() { return this.job?.budget ? Math.floor(20+Math.min(this.job.meters,this.job.budget)*.08):0; }
  get carrying() { return this.stage==='inTransit'||this.stage==='dropoffReady'; }
  get remaining() { return routeLength(this.route); }
  get modeCity() { return this.mode==='city'; }
  get trialTime() {
    const trial=this.trial;
    return trial&&trial.start!==null?(trial.elapsed??this.time-trial.start+trial.penalty):0;
  }
  updateTrial(commands) {
    const t=this.trial;
    if(t.start===null&&(commands.gas||commands.brake))t.start=this.time;
    if(t.start===null)return;
    if(dist(this.player,t.gates[t.index])<=7.3) {
      t.index++;
      this.events.effect('reward',.28);
      if(t.index===t.gates.length) {
        t.finished=true;t.elapsed=this.time-t.start+t.penalty;
        this.routeTo(null);
        this.end(t.elapsed<=t.par?'Target time beaten':'Course complete');
        return;
      }
      this.routeTo(t.gates[t.index]);
      this.announce('Checkpoint '+t.index+' / '+t.gates.length);
    }
    if(this.time-this.lastRoute>.6)this.routeTo(t.gates[t.index]);
  }

  routeTo(target) {
    this.target=target;
    this.route=target?routeBetween(this.player,target,this.closed?closedEdge:''):[];
    this.lastRoute=this.time;
  }
  announce(text, seconds=2.4) { this.events.toast(text,seconds); }
  dialogue(phase) {
    this.events.dialogue(this.job.data.person,this.job.data[phase],{job:this.job.data,phase,index:this.job.index});
  }

  near(point) {
    const p=this.player;
    if(!point||dist(p,point)>4.5)return false;
    const e=projectRoad(point).edge;
    const axis=e.axis==='z'?'x':'z';
    return (point[axis]-e.a[axis])*(p[axis]-e.a[axis]) > 0 && Math.abs(p[axis]-point[axis])<3.2;
  }
  canFuel() {
    if(this.player.fuel>99||Math.abs(this.player.speed)>3/3.6)return false;
    if(this.modeCity)return FUEL_STOPS.some(stop=>this.near(stop));
    const index=Math.floor(-this.player.z/HIGH_CHUNK);
    return highwayToll(index)&&Math.abs(this.player.z-(-index*HIGH_CHUNK-71))<8&&Math.abs(this.player.x-HIGH_FUEL)<2.5;
  }
  get prompt() {
    const stopped = Math.abs(this.player.speed)<3/3.6;
    if(this.stage==='available'&&this.target&&this.near(this.target))return stopped?'Board '+this.job.data.person:'Stop below 3 km/h';
    if(this.carrying&&this.target&&this.near(this.target))return stopped?'Drop off '+this.job.data.person:'Stop below 3 km/h';
    if(this.canFuel())return this.modeCity?'Refuel · 18 MXN':'Refuel at the toll stop';
    return '';
  }
  interact() {
    if(this.ended)return;
    const job=this.job;
    if(this.modeCity && this.target && this.near(this.target)) {
      if(Math.abs(this.player.speed)>=3/3.6) { this.announce('Stop below 3 km/h at the curb'); return; }
      if(job.state==='available') {
        job.state='boarding';job.boardedAt=this.time;
        this.dialogue('board');
        this.question(QUIZ_PHASE.pickup);
        return;
      }
      if(job.state==='dropoffReady'||job.state==='inTransit') {
        if(job.state==='inTransit') { this.readyToDrop(); return; }
        if(this.quiz?.phase===QUIZ_PHASE.dropoff) {
          this.announce('Answer 1–3 for a bonus, or press E again to skip');
          if(!job.skipDrop) { job.skipDrop=true;return; }
        }
        this.settle();
        return;
      }
      return;
    }
    if(this.canFuel()) {
      if(this.time-this.lastFuel<2)return;
      this.lastFuel=this.time;
      this.player.fuel=100;
      if(this.modeCity)this.fuelCost+=18;
      this.announce(this.modeCity?'Tank filled · −18 MXN':'Tank filled at the toll stop');
      this.events.effect('reward',.3);
      return;
    }
    this.announce(this.modeCity?'Pull into the marked curb bay to interact':'Refuel in the right lane after a toll gate');
  }
  question(phase) {
    const q=this.job.data.questions[phase];
    this.quiz={...q,phase,expires:this.time+(phase===1?19:15)};
    this.events.quiz(this.quiz);
  }
  answer(index) {
    if(!this.quiz||this.ended)return;
    const correct=index===this.quiz.correct, phase=this.quiz.phase;
    this.quiz=null;this.events.quiz(null);
    if(correct) {
      this.job.bonus+=4;
      this.announce('Correct · +4 MXN tip bonus');
      this.events.effect('reward',.26);
    } else this.announce('The answer was '+this.job.data.questions[phase].options[this.job.data.questions[phase].correct]);
  }
  readyToDrop() {
    const job=this.job;
    job.state='dropoffReady';
    if(!job.askedDrop) { job.askedDrop=true; this.question(QUIZ_PHASE.dropoff); }
  }
  settle() {
    const job=this.job;
    if(job.paid)return;
    const fare=this.meter, tip=Math.round(job.comfort*.15), bonus=job.bonus;
    job.paid=true;job.state='settled';job.settledAt=this.time;
    const payout={ name:job.data.name,fare,tip,bonus,comfort:Math.round(job.comfort),meters:Math.round(job.meters) };
    this.earn+=fare+tip+bonus;
    this.payouts.push(payout);
    this.quiz=null;this.events.quiz(null);
    this.dialogue('goodbye');
    this.announce('+'+(fare+tip+bonus)+' MXN · '+tip+' comfort + '+bonus+' quiz tip',3.3);
    this.events.effect('reward',.52);
    this.routeTo(null);
    this.events.save(this);
  }
  conversations(meters) {
    const job=this.job;
    if(!job)return;
    if(this.quiz&&this.time>=this.quiz.expires) { this.quiz=null;this.events.quiz(null); }
    const p=this.player;
    if(job.state==='boarding'&&this.time-job.boardedAt>1.1) {
      job.state='inTransit';
      if(job.index===2&&this.district.id==='centro') { this.closed=true;this.announce('Procession detour · follow the updated route',4.5); }
      this.routeTo(job.data.drop);
      job.budget=Math.max(75,this.remaining*1.23);
      job.midpoint=Math.max(24,this.remaining*.40);
    }
    if(this.carrying) {
      job.meters+=meters;
      if(!job.mid&&job.meters>=job.midpoint) {
        job.mid=true;
        this.dialogue('midway');
        this.question(QUIZ_PHASE.midway);
      }
      const curb=this.near(job.data.drop)&&Math.abs(p.speed)<3/3.6;
      if(curb&&job.state==='inTransit') this.readyToDrop();
      else if(!curb&&job.state==='dropoffReady') {
        job.state='inTransit';
        job.skipDrop=false;
      }
    }
    if(job.state==='settled'&&this.time-job.settledAt>3.25) {
      this.current++;
      if(!this.job) {
        this.end();
        return;
      }
      this.routeTo(this.job.data.pickup);
      this.announce('New fare · '+this.job.data.name,3.5);
    }
    if(this.target&&this.time-this.lastRoute>.6) this.routeTo(this.target);
    if(this.stage==='available'||this.stage==='boarding') {
      const point=this.job.data.pickup, road=projectRoad(point).edge;
      const side=road.axis==='z'?'x':'z';
      const delta=Math.sign(point[side]-road.a[side])*(road.width+1.12-Math.abs(point[side]-road.a[side]));
      const px=point.x+(side==='x'?delta:0), pz=point.z+(side==='z'?delta:0);
      const progress=this.stage==='boarding'?Math.min(1,(this.time-this.job.boardedAt)/1.1):0;
      this.passenger={
        x:mix(px,p.x,progress*.72),z:mix(pz,p.z,progress*.72),
        yaw:Math.atan2(p.x-px,pz-p.z),appearance:this.job.data.appearance,passenger:true,
        walking:progress>0,step:progress*11,
      };
    } else this.passenger=null;
  }
  fine(limit) {
    this.fines++;
    this.fineCost+=35;
    this.events.flash();
    this.events.effect('camera',.4);
    this.announce('Speed camera · '+limit+' km/h limit · −35 MXN');
  }
  speedCameras() {
    const p=this.player, prev=this.previous, speed=Math.abs(p.speed)*3.6;
    if(this.modeCity) {
      for(const [i,cam] of (this.trial?[]:CAMERAS).entries()) {
        const a=cam.axis,b=a==='x'?'z':'x';
        if(Math.abs(p[b]-cam[b])>8.5||speed<=cam.limit+.5||(this.camCooldown.get(i)??-20)>this.time-8)continue;
        if((prev[a]-cam[a])*cam.dir<0&&(p[a]-cam[a])*cam.dir>=0) {
          this.camCooldown.set(i,this.time);this.fine(cam.limit);
        }
      }
      const road=projectRoad(p);
      this.rough=road.d>road.edge.width+.5;
      this.roadLimit=road.edge.limit;
    } else {
      const index=Math.floor(-p.z/HIGH_CHUNK);
      const cameraZ=-index*HIGH_CHUNK-72, tollZ=-index*HIGH_CHUNK-55;
      const toll=highwayToll(index);
      const threshold=toll?tollZ:cameraZ, limit=toll?45:LIMIT_HIGH;
      if((toll||highwayCamera(index))&&prev.z>threshold&&p.z<=threshold&&speed>limit+.5&&this.camCooldown.get(index)===undefined) {
        this.camCooldown.set(index,this.time);this.fine(limit);
      }
      this.rough=Math.abs(p.x)>10;
      this.roadLimit=this.world.highway.speedLimit(p.z);
    }
  }
  bumps() {
    const p=this.player;
    if(Math.abs(p.speed)<8)return;
    for(const bump of SPEED_BUMPS) {
      if(Math.abs(p.x-bump.x)>bump.width||(p.z-bump.z)*(this.previous.z-bump.z)>0) continue;
      const carry=.45+.47*this.vehicle.rough;
      p.vx*=carry;p.vz*=carry;p.speed*=carry;
      if(this.carrying)this.job.comfort=Math.max(0,this.job.comfort-(1-carry)*35);
      this.events.bump();
    }
  }
  accelerate(commands, dt) {
    const p=this.player;
    const oldSpeed=Math.abs(p.speed), f=Math.sin(p.yaw), z=-Math.cos(p.yaw);
    let long=p.vx*f+p.vz*z;
    let side=p.vx*(-z)+p.vz*f;
    const powered=p.fuel>0;
    const spec=this.vehicle;
    const surface=this.rough?spec.rough:1;
    const forwardCap=spec.speed*(this.modeCity?CITY_SPEED_FACTOR:1.73)*surface;
    const braking=Boolean(commands.brake&&long>.45 || commands.gas&&long<-.65 || commands.handbrake);
    const wantsBoost=Boolean(powered&&commands.boost&&commands.gas&&p.boost>1.2&&long>2.5);
    const max=powered?(wantsBoost?forwardCap+15:forwardCap):this.modeCity?4.5:0;
    p.boosting=wantsBoost;
    p.braking=braking;
    if(commands.gas && long<-.65) long=Math.min(0,long+13.5*dt);
    else if(commands.gas && !commands.brake) {
      const effort=clamp(1-long/(forwardCap+5),.29,1);
      const accel=powered?spec.accel*(this.modeCity?CITY_ACCEL_FACTOR:1.69)*effort:2.6;
      long=long>max?Math.max(max,long-3.8*dt):Math.min(max,long+(accel*surface+(wantsBoost?13.4:0))*dt);
    }
    if(commands.brake) {
      if(long>.42) {
        p.reverseHold=0;
        long=Math.max(0,long-dt*(long>12?spec.brake*1.13:spec.brake));
      } else {
        p.reverseHold+=dt;
        long=p.reverseHold>.23?Math.max(powered?-7.4:-3.1,long-3.8*dt):Math.max(0,long-10.8*dt);
      }
    } else p.reverseHold=0;
    if(commands.handbrake)long*=Math.max(0,1-dt*(oldSpeed>5?1.35:3.17));
    if(!commands.gas&&!commands.brake)long*=Math.max(0,1-dt*(.50+Math.abs(long)*.017));
    if(Math.abs(long)<.076&&!commands.gas&&!commands.brake)long=0;
    if(this.modeCity&&!braking&&Math.abs(long)>.22) {
      const gradient=(terrainY(p.z+z*.6)-terrainY(p.z-z*.6))/1.2;
      long-=gradient*5.4*dt;
    }
    const axis=Number(Boolean(commands.right))-Number(Boolean(commands.left));
    p.steer=mix(p.steer,axis,1-Math.exp(-dt*(axis?8.7:12.8)));
    const steering=(.63+.78*clamp(Math.abs(long)/4,0,1))/(1+Math.max(0,Math.abs(long)-7)*.056);
    const delta=p.steer*steering*spec.steer*clamp(long/2.5,-1,1)*(commands.handbrake?1.53:1)*dt;
    p.yaw=wrapAngle(p.yaw+delta);
    side-=long*delta;
    const grip=spec.grip*surface*(commands.handbrake?.235:1);
    side*=Math.exp(-grip*dt);
    const nx=Math.sin(p.yaw), nz=-Math.cos(p.yaw);
    p.vx=nx*long-nz*side;
    p.vz=nz*long+nx*side;
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    p.speed=long;
    p.wheel= (p.wheel+long*dt/.332)%SEAM;
    if(powered)p.fuel=Math.max(0,p.fuel-(Math.abs(long)*dt*(this.modeCity?.045:.025)+dt*(.019+(wantsBoost?.19:0)))*spec.fuel*100/spec.tank);
    if(wantsBoost)p.boost=Math.max(0,p.boost-32*dt);
    else p.boost=Math.min(100,p.boost+11.7*dt);
    const sliding=commands.handbrake&&oldSpeed>6.3&&(Math.abs(axis)>.1||Math.abs(side)>1.7);
    if(sliding&&this.time-this.lastSkid>.049) {
      this.events.slide(p);this.lastSkid=this.time;
    }
    if(braking&&oldSpeed>8&&this.time-this.lastBrake>.85) {
      this.lastBrake=this.time;
      if(this.carrying)this.job.comfort=Math.max(0,this.job.comfort-(commands.handbrake?5.5:4));
      this.events.effect('brake',Math.min(1,oldSpeed/32));
    }
    return sliding;
  }

  wallHit(nx,nz,x,z) {
    const p=this.player;
    const v=p.vx*nx+p.vz*nz;
    if(v>=0)return;
    p.vx-=v*nx*1.12;p.vz-=v*nz*1.12;
    p.vx*=.84;p.vz*=.84;
    p.speed=p.vx*Math.sin(p.yaw)-p.vz*Math.cos(p.yaw);
    if(-v<2.3||this.time-this.lastCrash<.24)return;
    this.lastCrash=this.time;
    const severity=clamp(-v/20,.14,1);
    this.events.crash(x,z,severity);
    this.events.effect('crash',severity);
    if(this.carrying)this.job.comfort=Math.max(0,this.job.comfort-6-24*severity);
    if(!this.modeCity)p.condition=Math.max(0,p.condition-3-severity*21);
  }
  collisions() {
    const p=this.player;
    const half=1.62*this.vehicle.scale[2];
    const r=.92*this.vehicle.scale[0];
    const sin=Math.sin(p.yaw), cos=Math.cos(p.yaw);
    const {minX,maxX,minZ,maxZ}=this.modeCity?CITY_BOUNDS:{minX:-HIGH_BOUND,maxX:HIGH_BOUND,minZ:-100000000,maxZ:15};
    const barriers=this.modeCity?(this.world.city.nearby?.(p,5)??this.world.city.colliders):this.world.highway.colliders;
    for(const longitudinal of [-half,0,half]) {
      let x=p.x+sin*longitudinal,z=p.z-cos*longitudinal;
      if(x-r<minX) {p.x+=minX-(x-r);this.wallHit(1,0,x,z);x=p.x+sin*longitudinal;}
      if(x+r>maxX) {p.x-=x+r-maxX;this.wallHit(-1,0,x,z);x=p.x+sin*longitudinal;}
      if(z-r<minZ) {p.z+=minZ-(z-r);this.wallHit(0,1,x,z);z=p.z-cos*longitudinal;}
      if(z+r>maxZ) {p.z-=z+r-maxZ;this.wallHit(0,-1,x,z);z=p.z-cos*longitudinal;}
      for(const b of barriers) {
        if(Math.abs(x-b.x)>b.hx+r||Math.abs(z-b.z)>b.hz+r)continue;
        let nx=x-clamp(x,b.x-b.hx,b.x+b.hx), nz=z-clamp(z,b.z-b.hz,b.z+b.hz);
        let depth=r-Math.hypot(nx,nz);
        if(depth<=0)continue;
        const len=Math.hypot(nx,nz);
        if(len>.001) {nx/=len;nz/=len;}
        else if(b.hx-Math.abs(x-b.x)<b.hz-Math.abs(z-b.z)) {nx=x>=b.x?1:-1;nz=0;depth+=b.hx-Math.abs(x-b.x);}
        else {nz=z>=b.z?1:-1;nx=0;depth+=b.hz-Math.abs(z-b.z);}
        p.x+=nx*depth;p.z+=nz*depth;this.wallHit(nx,nz,x-nx*r,z-nz*r);
        x=p.x+sin*longitudinal;z=p.z-cos*longitudinal;
      }
      if(this.closed&&Math.abs(x)<9) {
        for(const gate of [-68,-117]) if(Math.abs(z-gate)<r+.30) {
          const n=z>=gate?1:-1;p.z+=n*(r+.30-Math.abs(z-gate));this.wallHit(0,n,x,z);
        }
      }
      if(this.ghost>0)continue;
      for(const car of this.cars) {
        if(Math.abs(x-car.x)>4.5||Math.abs(z-car.z)>4.5)continue;
        const f=Math.sin(car.yaw), h=-Math.cos(car.yaw);
        const center=clamp((x-car.x)*f+(z-car.z)*h,car.truck?-2.075:-1.32,car.truck?2.15:1.35);
        const dx=x-car.x-center*f,dz=z-car.z-center*h,sum=r+(car.truck?1.27:.91);
        const len=Math.hypot(dx,dz);
        if(len>=sum)continue;
        const nx=len>.001?dx/len:-h,nz=len>.001?dz/len:f;
        p.x+=nx*(sum-len);p.z+=nz*(sum-len);
        this.wallHit(nx,nz,x-nx*r,z-nz*r);
        car.speed*=.76;
        x=p.x+sin*longitudinal;z=p.z-cos*longitudinal;
      }
      if(Math.abs(p.speed)>1.4)for(const person of this.people) {
        if(!person.walk||person.waiting>0)continue;
        const dx=x-person.x,dz=z-person.z,len=Math.hypot(dx,dz);
        if(len>1.21||len<.001)continue;
        p.x+=dx/len*(1.23-len);p.z+=dz/len*(1.23-len);
        p.vx*=.25;p.vz*=.25;p.speed*=.25;
        if(this.time-this.lastCrash>1) {
          this.lastCrash=this.time;
          this.announce('Yield to pedestrians at the crosswalk');
          if(this.carrying)this.job.comfort=Math.max(0,this.job.comfort-10);
        }
      }
    }
  }

  cityAI(dt) {
    for(const car of this.cars) {
      let cap=car.cap;
      const f=Math.sin(car.yaw), h=-Math.cos(car.yaw);
      for(const e of car.route.events) {
        if(!hasSignal(e.node))continue;
        const ahead=(e.s-car.s+car.route.length)%car.route.length;
        if(ahead<15&&!trafficLight(e.node,this.time,e.axis))cap=Math.min(cap,Math.sqrt(Math.max(0,ahead-.45)*4.2));
      }
      for(const other of [...this.cars,this.player]) {
        if(other===car)continue;
        const dx=other.x-car.x,dz=other.z-car.z,forward=dx*f+dz*h;
        if(forward>0&&forward<18&&Math.abs(dx*h-dz*f)<1.8) {
          const headway=4.8+car.speed*.39;
          cap=Math.min(cap,Math.sqrt(Math.max(0,forward-headway)*5.5));
        }
      }
      for(const ped of this.people) {
        if(!ped.walk||ped.waiting>0)continue;
        const dx=ped.x-car.x,dz=ped.z-car.z,forward=dx*f+dz*h;
        if(forward>0&&forward<14&&Math.abs(dx*h-dz*f)<3.05)cap=Math.min(cap,Math.sqrt(Math.max(0,forward-4.9)*3.6));
      }
      car.speed=clamp(cap,Math.max(0,car.speed-6.7*dt),car.speed+2.8*dt);
      car.s=(car.s+car.speed*dt)%car.route.length;
      locate(car);
    }
    for(const ped of this.people) {
      if(ped.walk) {
        if(ped.waiting>0) {
          ped.waiting-=dt;ped.walking=false;
          continue;
        }
        if(Math.abs(ped.u)>=ped.walk.width-.04&&Math.sign(ped.u)!==ped.dir) {
          const axis=ped.walk.along==='x'?'z':'x';
          if(trafficLight(ped.node,this.time,axis)) {ped.walking=false;continue;}
          const approaching=[...this.cars,this.player].some(car=>
            ped.walk.along==='x' ? Math.abs(car.x-ped.walk.x)<8.8&&Math.abs(car.z-ped.walk.z)<9
              : Math.abs(car.z-ped.walk.z)<7.6&&Math.abs(car.x-ped.walk.x)<9
          );
          if(approaching){ped.walking=false;continue;}
        }
        ped.u+=ped.dir*ped.speed*dt;
        ped.x=ped.walk.x+(ped.walk.along==='x'?ped.u:0);
        ped.z=ped.walk.z+(ped.walk.along==='z'?ped.u:0);
        ped.yaw=ped.walk.along==='x'?ped.dir*Math.PI/2:(ped.dir>0?Math.PI:0);
        ped.walking=true;
        if(Math.abs(ped.u)>ped.walk.width) {
          ped.u=ped.walk.width*ped.dir;ped.dir*=-1;ped.waiting=3+this.rand()*9;
        }
      } else {
        ped.progress+=ped.dir*ped.speed*dt;
        if(ped.progress<0||ped.progress>37)ped.dir*=-1;
        ped.x=ped.along?ped.lane:ped.start+ped.progress;
        ped.z=ped.along?ped.start+ped.progress:ped.lane;
        ped.yaw=ped.along?(ped.dir<0?0:Math.PI):ped.dir*Math.PI/2;
      }
      if(ped.walking)ped.step+=ped.speed*dt*7.8;
    }
  }
  highwayAI(dt) {
    const p=this.player;
    for(const car of this.cars) {
      if(car.z>p.z+96||car.z<p.z-515) {
        const ahead= this.cars.filter(other=> other!==car && other.lane===car.lane && other.z>=p.z-500).reduce((min,other)=>Math.min(min,other.z),p.z-185);
        const candidate=Math.max(p.z-485,ahead-31-this.rand()*26);
        car.z=candidate;
        if(this.cars.some(other=>other!==car&&other.lane===car.lane&&Math.abs(other.z-car.z)<14)) {
          const back=this.cars.filter(other=>other!==car&&other.lane===car.lane).reduce((max,other)=>Math.max(max,other.z),p.z+85);
          car.z= Math.min(p.z+115,back+19);
        }
        car.speed=car.cap*.82;
      }
      let cap=car.cap;
      for(const other of [...this.cars,p]) {
        if(other===car||Math.abs(car.x-other.x)>2.85)continue;
        const gap=car.z-other.z;
        if(gap>0&&gap<40) cap=Math.min(cap,Math.sqrt(Math.max(0,gap-(car.truck?8:6)-car.speed*.28)*9));
      }
      const i=Math.floor(-car.z/HIGH_CHUNK);const distance=car.z-(-i*HIGH_CHUNK-55);
      if(highwayToll(i)&&distance<33&&distance>-5)cap=Math.min(cap,11.8+Math.max(0,distance-10)*.41);
      car.speed=clamp(cap,Math.max(0,car.speed-7.6*dt),car.speed+3.1*dt);
      car.z-=car.speed*dt;
    }
  }
  recover() {
    if(this.ended)return;
    const p=this.player;
    if(this.modeCity) {
      const q=projectRoad(p,this.closed?closedEdge:'');
      if(q.edge.axis==='z') {
        p.x=q.x+(p.x>=q.x?1:-1)*(q.edge.width-1.47);
        p.z=clamp(q.z,q.edge.a.z+12,q.edge.b.z-12);
        p.yaw=p.x>q.x?0:Math.PI;
      } else {
        p.x=clamp(q.x,q.edge.a.x+12,q.edge.b.x-12);
        p.z=q.z+(p.z>=q.z?1:-1)*(q.edge.width-1.47);
        p.yaw=p.z>q.z?Math.PI/2:-Math.PI/2;
      }
      this.routeTo(this.target);
    } else {p.x=0;p.yaw=0;}
    p.vx=p.vz=p.speed=p.steer=0;
    Object.assign(this.previous,p);
    if(this.trial?.start!=null)this.trial.penalty+=5;
    this.ghost=1.4;
    this.announce('Taxi reset to the road');
  }
  update(commands, dt=FRAME) {
    if(this.ended)return;
    this.time+=dt;this.duration+=dt;
    this.ghost=Math.max(0,this.ghost-dt);
    Object.assign(this.previous,this.player);
    const slide=this.accelerate(commands,dt);
    if(this.modeCity)this.cityAI(dt);
    else this.highwayAI(dt);
    this.collisions();
    const distance=Math.min(dist(this.player,this.previous),Math.abs(this.player.speed)*dt+.16);
    this.speedCameras();
    if(this.modeCity) {
      this.bumps();
      if(this.trial)this.updateTrial(commands);
      else this.conversations(distance);
    } else {
      this.bestDistance=Math.max(this.bestDistance,-this.player.z);
      const i=Math.floor(-this.player.z/HIGH_CHUNK);
      const pit=highwayToll(i)&&Math.abs(this.player.z-(-i*HIGH_CHUNK-66))<47;
      if(pit&&!this.pit)this.announce('Toll ahead · 45 km/h · fuel in the right lane after the gate',3.7);
      this.pit=pit;
      if(this.player.condition<=0)this.end('Taxi out of service');
      else if(this.player.fuel<=0)this.end('Fuel tank empty');
    }
    this.events.engine(this.player,slide);
  }
  end(reason) {
    if(this.ended)return;
    this.ended=true;
    this.events.save(this);
    this.events.end(reason);
  }
}
