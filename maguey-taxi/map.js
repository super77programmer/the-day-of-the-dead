import { LANDMARKS, FUEL_STOPS, CITY_BOUNDS, DISTRICTS, roads, CAMERAS, highwayToll, highwayCamera, HIGH_CHUNK, HIGH_LANES, closedEdge, clamp } from './data.js';

function icon(ctx, x, y, kind, size, tint) {
  ctx.save();ctx.translate(x,y);ctx.fillStyle=tint;ctx.strokeStyle='#151023';ctx.lineWidth=1.5;
  ctx.beginPath();
  if(kind==='pickup') {ctx.moveTo(0,-size);ctx.lineTo(size,0);ctx.lineTo(0,size);ctx.lineTo(-size,0);}
  else if(kind==='drop')ctx.rect(-size*.66,-size*.66,size*1.32,size*1.32);
  else ctx.arc(0,0,size*.65,0,Math.PI*2);
  ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function vehicle(ctx,x,y,yaw) {
  ctx.save();ctx.translate(x,y);ctx.rotate(yaw);
  ctx.fillStyle='#fff3d5';ctx.strokeStyle='#19142a';ctx.lineWidth=1.7;
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3.8);ctx.lineTo(-5,6);ctx.closePath();
  ctx.fill();ctx.stroke();ctx.restore();
}
function path(ctx,points,project,width,color,dash) {
  if(points.length<2)return;
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin=ctx.lineCap='round';
  ctx.setLineDash(dash??[]);ctx.beginPath();
  points.forEach((point,i)=>{const [x,y]=project(point);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});
  ctx.stroke();ctx.setLineDash([]);
}
export function drawMap(canvas,shift,large=false) {
  if(!canvas||!shift)return;
  const ctx=canvas.getContext('2d');
  const { width:w,height:h }=canvas;
  const p=shift.player;
  const city=shift.modeCity;
  const {minX,maxX,minZ,maxZ}=CITY_BOUNDS;
  const scale=city?(large?Math.min((w-22)/(maxX-minX),(h-24)/(maxZ-minZ)):1.43):(large?Math.min(6,w/68):4.5);
  const center=large&&city?{x:(minX+maxX)/2,z:(minZ+maxZ)/2}:p;
  const offset=city?0:large?h*.21:h*.21;
  const project=point=>[w/2+(point.x-center.x)*scale,h/2+(point.z-center.z)*scale+offset];
  ctx.fillStyle='#110f22';ctx.fillRect(0,0,w,h);
  const grid=city?18:16;
  ctx.strokeStyle='#26223a';ctx.lineWidth=1;ctx.beginPath();
  for(let x=(w/2-center.x*scale)%grid;x<w;x+=grid){ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let y=(h/2-center.z*scale+offset)%grid;y<h;y+=grid){ctx.moveTo(0,y);ctx.lineTo(w,y);}
  ctx.stroke();
  if(city) {
    if(large) {
      const [shore]=project({x:269,z:0});
      ctx.fillStyle='#234354';ctx.fillRect(shore,0,w-shore,h);
      for(const d of DISTRICTS) {
        const [x,y]=project(d.focus);
        ctx.fillStyle=d.tint;ctx.font='800 10px sans-serif';ctx.textAlign='center';
        ctx.fillText(d.short.toUpperCase(),x,y+17);
      }
      ctx.textAlign='left';
    }
    for(const road of roads) {
      if(!large&&(Math.max(road.a.x,road.b.x)<p.x-75||Math.min(road.a.x,road.b.x)>p.x+75||
        Math.max(road.a.z,road.b.z)<p.z-75||Math.min(road.a.z,road.b.z)>p.z+75))continue;
      const cut=shift.closed&&road.id===closedEdge;
      const wide=road.width*scale*.80;
      path(ctx,[road.a,road.b],project,wide+1.8,'#151023');
      path(ctx,[road.a,road.b],project,wide,cut?'#573149':road.limit===50?'#59506c':'#403950');
      if(cut)path(ctx,[road.a,road.b],project,2,'#ec718a',[3,7]);
    }
    if(large&&shift.trial) {
      path(ctx,shift.trial.gates,project,2,'#8a739d',[2,5]);
      for(const gate of shift.trial.gates)icon(ctx,...project(gate),'drop',4,'#b893ce');
    }
    if(shift.route.length) {
      path(ctx,shift.route,project,large?6:5,'#2e1b29');
      path(ctx,shift.route,project,large?3.1:2.7,'#ffbf54');
    }
    for(const place of LANDMARKS) {
      const [x,y]=project(place);
      icon(ctx,x,y,'place',large?4:3,place.color??'#90d9ad');
      if(large&&(w>420||place.short||FUEL_STOPS.includes(place))) {
        const label=FUEL_STOPS.includes(place)?'Fuel':place.short??place.name;
        ctx.font='600 9px sans-serif';ctx.textBaseline='bottom';
        const width=ctx.measureText(label).width;
        const sx=clamp(x-width/2,4,w-width-4);
        ctx.fillStyle='#1a1328df';ctx.fillRect(sx-3,y-18,width+6,14);
        ctx.fillStyle='#f3deda';ctx.fillText(label,sx,y-4);
      }
    }
    if(large) for(const c of CAMERAS)icon(ctx,...project(c),'drop',3.5,'#ed8395');
    if(shift.target)icon(ctx,...project(shift.target),shift.carrying?'drop':'pickup',large?8:6.5,shift.carrying?'#91e4ce':'#ffbd52');
  } else {
    const [x]=project({x:0,z:p.z});
    ctx.fillStyle='#3b344f';ctx.fillRect(x-12*scale,0,24*scale,h);
    for(const edge of [-11.4,11.4,-3.4,3.4]) {
      const [sx]=project({x:edge,z:p.z});
      ctx.strokeStyle='#a5899e';ctx.lineWidth=1.1;ctx.setLineDash(Math.abs(edge)<5?[5,7]:[]);
      ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx,h);ctx.stroke();ctx.setLineDash([]);
    }
    const index=Math.floor(-p.z/HIGH_CHUNK);
    for(let i=index-1;i<=index+4;i++) {
      if(highwayToll(i))path(ctx,[{x:-12,z:-i*HIGH_CHUNK-55},{x:12,z:-i*HIGH_CHUNK-55}],project,4,'#ffab62');
      if(highwayCamera(i))icon(ctx,...project({x:10,z:-i*HIGH_CHUNK-72}),'drop',5,'#f489a5');
    }
    for(const car of shift.cars) {
      const [tx,ty]=project(car);if(ty<0||ty>h)continue;
      ctx.fillStyle=car.truck?'#ed9ab4':'#aa91c7';
      ctx.fillRect(tx-2,ty-4,4,car.truck?9:6);
    }
  }
  vehicle(ctx,...project(p),p.yaw);
  if(large) {
    ctx.font='800 11px monospace';ctx.fillStyle='#e4c6a7';ctx.textAlign='right';ctx.fillText('N ↑',w-12,20);ctx.textAlign='left';
  }
}
