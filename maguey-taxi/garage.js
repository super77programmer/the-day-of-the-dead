import { VEHICLES, DRIVERS, CITY_SPEED_FACTOR, CITY_ACCEL_FACTOR } from './fleet.js';

const images=new Map();
const hex=color=>'#'+color.toString(16).padStart(6,'0');
const oval=(ctx,x,y,rx,ry,color)=>{
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fill();
};
const silhouette=(ctx,coords,color)=>{
  ctx.beginPath();
  coords.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle=color;
  ctx.fill();
};
function portrait(ctx,person) {
  const {skin,hair,shirt,style}=person;
  const skinTone=hex(skin), hairTone=hex(hair);
  ctx.fillStyle='#27223c';ctx.fillRect(0,0,144,94);
  oval(ctx,72,45,36,36,'#403051');
  ctx.beginPath();ctx.arc(72,44,38,0,Math.PI*2);ctx.strokeStyle='#795773';ctx.stroke();
  oval(ctx,72,96,35,19,hex(shirt));
  ctx.fillStyle=skinTone;ctx.fillRect(65,65,14,18);
  oval(ctx,72,46,22,24,hairTone);
  oval(ctx,72,54,17,20,skinTone);
  for(const side of [-1,1]) {
    const x=72+side*7;
    oval(ctx,72+side*17,55,3.8,5.5,skinTone);
    oval(ctx,x,53,1.8,1.5,'#302330');
    ctx.fillStyle=hairTone;ctx.fillRect(x-3,48,6,1.2);
  }
  ctx.fillStyle='#784f55';ctx.fillRect(68,65,8,1.7);
  if(style==='braid')oval(ctx,91,61,5,17,hairTone);
  if(style==='bun')oval(ctx,77,20,11,8,hairTone);
  if(style==='swept')oval(ctx,64,36,14,7,hairTone);
  if(style==='curls')for(let i=0;i<6;i++)oval(ctx,53+i*7.4,36+(i%3===0?2:-2),6.6,7,hairTone);
  if(style==='band') { ctx.fillStyle='#e29873';ctx.fillRect(51,42,42,5); }
  if(style==='cap'||style==='hat') {
    oval(ctx,72,34,21,11,hex(shirt));
    oval(ctx,style==='hat'?72:80,40,style==='hat'?31:21,3,style==='hat'?'#c79165':hex(shirt));
  }
}
function car(ctx,vehicle) {
  const {shape,color,trim}=vehicle;
  const paint=hex(color);
  const roof={
    sedan:[[44,50],[58,33],[90,33],[104,49]],
    coupe:[[44,50],[61,35],[88,38],[106,49]],
    hatch:[[45,51],[57,31],[99,33],[108,51]],
    wagon:[[43,50],[56,29],[104,30],[113,49]],
    retro:[[41,50],[60,30],[86,31],[100,50]],
    pickup:[[42,51],[54,32],[78,32],[90,50]],
    van:[[42,50],[49,25],[107,25],[112,50]],
    rally:[[44,50],[55,31],[98,31],[110,50]],
  }[shape];
  ctx.fillStyle='#282238';ctx.fillRect(0,0,144,94);
  ctx.fillStyle='#3f3049';ctx.fillRect(0,73,144,21);
  oval(ctx,72,76,54,5,'#1c182a');
  silhouette(ctx,roof,paint);
  const [,a,b]=roof;
  silhouette(ctx,[[46,49],[a[0]+2,a[1]+4],[b[0]-2,b[1]+4],[roof[3][0]-4,49]],'#343145');
  ctx.fillStyle=paint;ctx.fillRect(69,36,3,14);
  silhouette(ctx,[[22,57],[25,49],[45,48],[101,49],[119,51],[126,57],[124,68],[22,68]],paint);
  ctx.fillStyle=hex(trim);ctx.fillRect(23,61,101,4);
  ctx.fillStyle='#fff0bd';ctx.fillRect(21,53,7,4);
  ctx.fillStyle='#f57375';ctx.fillRect(119,54,7,4);
  for(const x of [41,105]) {
    oval(ctx,x,68,10,10,'#211b2e');
    oval(ctx,x,68,5,5,'#a8a0ae');
  }
  ctx.fillStyle='#ffce70';ctx.fillRect(67,roof[1][1]-7,16,6);
  ctx.fillStyle='#623c55';ctx.fillRect(69,roof[1][1]-5,12,1.7);
  if(shape==='coupe'||shape==='rally') {
    ctx.fillStyle=hex(trim);ctx.fillRect(112,44,15,3);ctx.fillRect(118,46,3,6);
  }
}
export function garageImage(item, kind) {
  if(!images.has(item.id)) {
    const canvas=document.createElement('canvas');
    canvas.width=144;canvas.height=94;
    (kind==='driver'?portrait:car)(canvas.getContext('2d'),item);
    images.set(item.id,canvas.toDataURL());
  }
  return images.get(item.id);
}
export function garagePanel(kind, chosenCar, chosenDriver) {
  const isDriver=kind==='driver';
  const list=isDriver?DRIVERS:VEHICLES;
  const picked=isDriver?chosenDriver:chosenCar;
  const stats=isDriver?'<div class="crew-origin">'+picked.home+'</div>':`
    <div class="fleet-stats">
      <div><strong>${Math.round(picked.speed*3.6*CITY_SPEED_FACTOR)}</strong><small>KM/H CITY</small></div>
      <div><strong>${(picked.accel*CITY_ACCEL_FACTOR).toFixed(1)}</strong><small>ACCEL · M/S²</small></div>
      <div><strong>${Math.round(picked.steer*100)}</strong><small>STEERING INDEX</small></div>
      <div><strong>${picked.tank}</strong><small>TANK INDEX</small></div>
    </div>`;
  return `
    <div class="garage-tabs" aria-label="Garage collection">
      <button type="button" data-garage="car" aria-pressed="${!isDriver}">Vehicles <span>8</span></button>
      <button type="button" data-garage="driver" aria-pressed="${isDriver}">Drivers <span>8</span></button>
    </div>
    <div class="garage-grid">${list.map(item=>`
      <button type="button" class="garage-card" data-garage-choice="${item.id}" aria-pressed="${item===picked}">
        <img src="${garageImage(item,kind)}" alt="" width="144" height="94">
        <span>${item.name}</span><small>${item.type??item.home}</small>
      </button>`).join('')}</div>
    <div class="garage-selection">
      <div><strong>${picked.name}</strong><p>${picked.note}</p></div>
      ${stats}
    </div>
    <div class="panel-actions"><button type="button" class="primary" data-act="close">Done</button><button type="button" class="ghost" data-act="routes">Choose a route</button></div>`;
}
