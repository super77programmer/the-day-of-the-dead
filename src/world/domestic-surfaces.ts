import * as T from 'three';
import type {Palette} from './materials';

type DomesticSurfaces={plaster:T.MeshStandardMaterial;timber:T.MeshStandardMaterial;terracotta:T.MeshStandardMaterial;hydraulic:T.MeshStandardMaterial;talavera:T.MeshStandardMaterial};
const surfaceCache=new WeakMap<Palette,DomesticSurfaces>();

/** Shared plaster plus compact reusable maps, never one texture per object. */
export function createDomesticSurfaces(p:Palette):DomesticSurfaces {
  const cached=surfaceCache.get(p);if(cached)return cached;
  const plaster=p.cream.clone();plaster.color.set('#efe3cf');plaster.roughness=.96;
  const timber=p.wood.clone(),terracotta=p.terra.clone(),hydraulic=p.cream.clone(),talavera=p.cream.clone();
  timber.color.set('#96633d');terracotta.color.set('#ffffff');hydraulic.color.set('#ffffff');talavera.color.set('#ffffff');
  timber.roughness=.86;terracotta.roughness=.92;hydraulic.roughness=.84;talavera.roughness=.42;
  const surfaces={plaster,timber,terracotta,hydraulic,talavera};surfaceCache.set(p,surfaces);
  // Geometry tests can build the same rooms without a DOM or WebGL renderer.
  if(typeof document==='undefined')return surfaces;
  function texture(draw:(context:CanvasRenderingContext2D)=>void,rx=1,ry=1) {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    draw(canvas.getContext('2d')!);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,ry);map.anisotropy=4;return map;
  }
  timber.map=texture(c=>{
    c.fillStyle='#be9568';c.fillRect(0,0,256,256);
    for(let i=0;i<78;i++){
      const y=(i*37)%256;c.strokeStyle=i%3?'rgba(74,38,20,.15)':'rgba(255,228,180,.24)';c.lineWidth=i%5===0?2:1;
      c.beginPath();c.moveTo(0,y);c.bezierCurveTo(62,y-3,173,y+3,256,y-1);c.stroke();
    }
    c.strokeStyle='rgba(62,36,23,.25)';for(const y of [63,127,191]){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();}
  });
  terracotta.map=texture(c=>{
    c.fillStyle='#c4a782';c.fillRect(0,0,256,256);
    const shades=['#b66847','#bf7250','#ad5c3e','#c47956','#b86d4b','#c27a57'];
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      const x=col*64,y=row*64;c.fillStyle=shades[(row*3+col*5)%shades.length];c.fillRect(x+1.5,y+1.5,61,61);
      c.strokeStyle='rgba(246,204,158,.24)';c.lineWidth=1;c.strokeRect(x+3,y+3,57,57);
      for(let i=0;i<11;i++){c.fillStyle='rgba(74,36,24,.05)';c.fillRect(x+5+(i*17)%53,y+5+(i*29)%53,3,2);}
    }
  },9.9/1.6,5.2/1.6);
  hydraulic.map=texture(c=>{
    c.fillStyle='#e4d5b4';c.fillRect(0,0,256,256);
    for(let row=0;row<2;row++)for(let col=0;col<2;col++){
      const x=col*128,y=row*128;c.strokeStyle='#aa9c81';c.lineWidth=2;c.strokeRect(x+1,y+1,126,126);
      c.strokeStyle='#245c7a';c.lineWidth=3;c.strokeRect(x+10,y+10,108,108);
      c.fillStyle='#3c7e79';for(let i=0;i<4;i++){
        c.save();c.translate(x+64,y+64);c.rotate(i*Math.PI/2);c.beginPath();c.ellipse(0,-23,11,24,0,0,Math.PI*2);c.fill();c.restore();
      }
      c.fillStyle='#d17746';for(const xx of [20,108])for(const yy of [20,108]){c.beginPath();c.arc(x+xx,y+yy,5,0,Math.PI*2);c.fill();}
      c.fillStyle='#eab143';c.beginPath();c.arc(x+64,y+64,9,0,Math.PI*2);c.fill();
    }
  },9.9/.8,5.2/.8);
  talavera.map=texture(c=>{
    c.fillStyle='#f8f1e2';c.fillRect(0,0,256,256);
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      const x=col*64,y=row*64;
      c.strokeStyle='#1d4f8c';c.lineWidth=2;c.strokeRect(x+2,y+2,60,60);
      c.fillStyle='#1d4f8c';
      for(let i=0;i<4;i++){
        c.save();c.translate(x+32,y+32);c.rotate(i*Math.PI/2);
        c.beginPath();c.ellipse(0,-15,6,12,0,0,Math.PI*2);c.fill();
        c.restore();
      }
      c.fillStyle='#e5942b';c.beginPath();c.arc(x+32,y+32,7,0,Math.PI*2);c.fill();
      c.fillStyle='#2a8a7e';
      for(const dx of [10,54])for(const dy of [10,54]){c.beginPath();c.arc(x+dx,y+dy,4,0,Math.PI*2);c.fill();}
    }
  },6,1);
  return surfaces;
}

/** Give marked box floors a consistent 40 cm tile size while retaining shared
 * materials. The authored texture contains four tiles across a 1.6 m repeat.
 * Scaling UVs instead of making one material per room preserves static batching. */
export function fitDomesticFloorUV(root:T.Object3D){
  root.traverse(object=>{
    if(!(object instanceof T.Mesh)||object.userData.floorHeight===undefined||Array.isArray(object.material))return;
    const material=object.material as T.MeshStandardMaterial,map=material.map;
    if(!map||!object.geometry.attributes.uv||object.userData.domesticFloorUV)return;
    const geometry=object.geometry.clone(),uv=geometry.attributes.uv,normal=geometry.attributes.normal;
    if(!normal)return;
    const width=Math.abs(object.scale.x),depth=Math.abs(object.scale.z);
    const repeatX=map.repeat.x||1,repeatY=map.repeat.y||1;
    for(let i=0;i<uv.count;i++)if(Math.abs(normal.getY(i))>.9)
      uv.setXY(i,uv.getX(i)*width/(1.6*repeatX),uv.getY(i)*depth/(1.6*repeatY));
    uv.needsUpdate=true;object.geometry=geometry;object.userData.domesticFloorUV=true;
  });
}
