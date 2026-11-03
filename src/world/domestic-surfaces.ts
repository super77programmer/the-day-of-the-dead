import * as T from 'three';
import type {Palette} from './materials';

type DomesticSurfaces={plaster:T.MeshStandardMaterial;timber:T.MeshStandardMaterial;terracotta:T.MeshStandardMaterial;hydraulic:T.MeshStandardMaterial};
const surfaceCache=new WeakMap<Palette,DomesticSurfaces>();

/** Shared plaster plus three small reusable maps, never one texture per object. */
export function createDomesticSurfaces(p:Palette):DomesticSurfaces {
  const cached=surfaceCache.get(p);if(cached)return cached;
  const plaster=p.cream.clone();plaster.color.set('#e6ddc9');plaster.roughness=.98;
  const timber=p.wood.clone(),terracotta=p.terra.clone(),hydraulic=p.cream.clone();
  timber.color.set('#916443');terracotta.color.set('#ffffff');hydraulic.color.set('#ffffff');
  timber.roughness=.88;terracotta.roughness=.94;hydraulic.roughness=.86;
  const surfaces={plaster,timber,terracotta,hydraulic};surfaceCache.set(p,surfaces);
  // Geometry tests can build the same rooms without a DOM or WebGL renderer.
  if(typeof document==='undefined')return surfaces;
  function texture(draw:(context:CanvasRenderingContext2D)=>void,rx=1,ry=1) {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    draw(canvas.getContext('2d')!);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);map.anisotropy=4;return map;
  }
  timber.map=texture(c=>{
    c.fillStyle='#bd9970';c.fillRect(0,0,256,256);
    for(let i=0;i<78;i++){
      const y=(i*37)%256;c.strokeStyle=i%3?'rgba(77,43,25,.13)':'rgba(255,229,185,.23)';c.lineWidth=i%5===0?2:1;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(62,y-3,173,y+3,256,y-1);c.stroke();
    }
    c.strokeStyle='rgba(62,36,23,.23)';for(const y of [63,127,191]){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();}
  });
  terracotta.map=texture(c=>{
    c.fillStyle='#c5ab85';c.fillRect(0,0,256,256);
    const shades=['#ac6849','#b57050','#a95f43','#b97655','#b16d4e','#bb7855'];
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      const x=col*64,y=row*64;c.fillStyle=shades[(row*3+col*5)%shades.length];c.fillRect(x+1.5,y+1.5,61,61);
      c.strokeStyle='rgba(241,191,142,.2)';c.lineWidth=1;c.strokeRect(x+3,y+3,57,57);
      for(let i=0;i<11;i++){c.fillStyle='rgba(74,36,24,.045)';c.fillRect(x+5+(i*17)%53,y+5+(i*29)%53,3,2);}
    }
  },9.9/1.6,5.2/1.6);
  hydraulic.map=texture(c=>{
    c.fillStyle='#dfcfae';c.fillRect(0,0,256,256);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){
      const x=col*128,y=row*128;c.strokeStyle='#aa9c81';c.lineWidth=2;c.strokeRect(x+1,y+1,126,126);
      c.strokeStyle='#37716e';c.lineWidth=3;c.strokeRect(x+10,y+10,108,108);
      c.fillStyle='#51817a';for(let i=0;i<4;i++){
        c.save();c.translate(x+64,y+64);c.rotate(i*Math.PI/2);c.beginPath();c.ellipse(0,-23,11,24,0,0,Math.PI*2);c.fill();c.restore();
      }
      c.fillStyle='#b57653';for(const xx of [20,108])for(const yy of [20,108]){c.beginPath();c.arc(x+xx,y+yy,5,0,Math.PI*2);c.fill();}
      c.fillStyle='#e3d2ae';c.beginPath();c.arc(x+64,y+64,8,0,Math.PI*2);c.fill();
    }
  },9.9/.8,5.2/.8);
  return surfaces;
}
