import * as T from 'three';
import type {Palette} from './materials';
import {cropToLogical} from './texture-library';

type PortraitPalette={
  bgTop:string;
  bgBottom:string;
  skin:string;
  hair:string;
  garment:string;
  accent:string;
  label:string;
  hat?:boolean;
  braids?:boolean;
  glasses?:boolean;
  mustache?:boolean;
  guitar?:boolean;
  couple?:boolean;
};

const PORTRAIT_SPECS:PortraitPalette[]=[
  {bgTop:'#2a233d',bgBottom:'#523042',skin:'#bd7e58',hair:'#ece5d8',garment:'#7a2d43',accent:'#f3a845',label:'Abuela Elena',braids:true},
  {bgTop:'#1d2c3f',bgBottom:'#364857',skin:'#a86c48',hair:'#dcd5c9',garment:'#263849',accent:'#e2b457',label:'Don Mateo',hat:true,mustache:true,guitar:true},
  {bgTop:'#352236',bgBottom:'#683844',skin:'#c78c68',hair:'#2c1c18',garment:'#91384f',accent:'#5ad0c2',label:'Tía Carmen',braids:true},
  {bgTop:'#22312a',bgBottom:'#475946',skin:'#b0734f',hair:'#e3dbd0',garment:'#485c75',accent:'#f09a4a',label:'Abuelo Tomás',glasses:true,mustache:true},
  {bgTop:'#322439',bgBottom:'#59384a',skin:'#c38762',hair:'#e8dfd4',garment:'#b4573a',accent:'#ffc86b',label:'Los Abuelos',couple:true,braids:true,mustache:true},
  {bgTop:'#1f2a42',bgBottom:'#423859',skin:'#9c6241',hair:'#241715',garment:'#2b5f66',accent:'#f47c9b',label:'Cantor Miguel',hat:true,guitar:true,mustache:true},
  {bgTop:'#3a2528',bgBottom:'#663e34',skin:'#cc916b',hair:'#38231d',garment:'#4a736d',accent:'#ffbd59',label:'Mamá Sofía',braids:true},
  {bgTop:'#242038',bgBottom:'#4d314d',skin:'#b57752',hair:'#d9d2c5',garment:'#613962',accent:'#f7ad52',label:'Maestro Luis',glasses:true,guitar:true},
];

const cache=new Map<number,T.Texture>();
let fallbackTex:T.DataTexture|undefined;

function getFallbackTexture(){
  if(fallbackTex)return fallbackTex;
  const data=new Uint8Array([178,128,88,255,140,95,62,255,140,95,62,255,178,128,88,255]);
  fallbackTex=new T.DataTexture(data,2,2);
  fallbackTex.minFilter=T.LinearMipmapLinearFilter;fallbackTex.magFilter=T.LinearFilter;fallbackTex.generateMipmaps=true;
  fallbackTex.colorSpace=T.SRGBColorSpace;
  fallbackTex.needsUpdate=true;
  return fallbackTex;
}

function drawFigure(c:CanvasRenderingContext2D,spec:PortraitPalette,cx:number,cy:number,scale:number,isSecond=false){
  c.save();
  c.translate(cx,cy);
  c.scale(scale,scale);
  const hairColor=isSecond?'#dcd5c8':spec.hair;
  const garment=isSecond?'#34495e':spec.garment;
  // Shoulders & embroidered Mexican collar/rebozo
  c.fillStyle=garment;
  c.beginPath();
  c.moveTo(-64,110);
  c.quadraticCurveTo(-56,34,-18,24);
  c.lineTo(18,24);
  c.quadraticCurveTo(56,34,64,110);
  c.closePath();
  c.fill();
  // Shawl / embroidered trim
  c.strokeStyle=spec.accent;
  c.lineWidth=4;
  c.beginPath();
  c.moveTo(-24,30);
  c.quadraticCurveTo(0,56,24,30);
  c.stroke();
  // Neck & head
  c.fillStyle=spec.skin;
  c.fillRect(-10,4,20,28);
  c.beginPath();
  c.ellipse(0,-20,26,33,0,0,Math.PI*2);
  c.fill();
  // Warm cheek tint
  c.fillStyle='rgba(205,98,84,0.22)';
  c.beginPath();c.arc(-13,-14,7,0,Math.PI*2);c.arc(13,-14,7,0,Math.PI*2);c.fill();
  // Hair crown
  c.fillStyle=hairColor;
  c.beginPath();
  c.ellipse(0,-38,28,19,0,Math.PI,Math.PI*2);
  c.fill();
  if(spec.braids&&!isSecond){
    for(const s of [-1,1]){
      c.fillStyle=hairColor;
      c.beginPath();c.ellipse(s*24,-10,7,26,s*.12,0,Math.PI*2);c.fill();
      c.fillStyle=spec.accent;
      c.beginPath();c.arc(s*25,14,4.5,0,Math.PI*2);c.fill();
    }
  }
  if(spec.hat||isSecond){
    c.fillStyle='#2a2022';
    c.beginPath();c.ellipse(0,-44,44,10,0,0,Math.PI*2);c.fill();
    c.fillRect(-20,-64,40,22);
    c.fillStyle=spec.accent;
    c.fillRect(-20,-48,40,4);
  }
  // Eyes & warm expression
  c.fillStyle='#221716';
  for(const s of [-1,1]){
    c.beginPath();c.ellipse(s*10,-23,3.6,2.8,0,0,Math.PI*2);c.fill();
    c.fillStyle='#fff9ef';c.beginPath();c.arc(s*10+1,-24,1,0,Math.PI*2);c.fill();
    c.fillStyle='#221716';
    c.lineWidth=2;c.strokeStyle=hairColor;
    c.beginPath();c.moveTo(s*5,-30);c.quadraticCurveTo(s*10,-33,s*15,-29);c.stroke();
  }
  if(spec.glasses){
    c.strokeStyle='#e2be6e';c.lineWidth=1.8;
    for(const s of [-1,1]){c.beginPath();c.arc(s*10,-23,6.5,0,Math.PI*2);c.stroke();}
    c.beginPath();c.moveTo(-3.5,-23);c.lineTo(3.5,-23);c.stroke();
  }
  // Nose & kind smile
  c.strokeStyle='rgba(88,46,28,0.5)';c.lineWidth=2;
  c.beginPath();c.moveTo(0,-21);c.lineTo(-2,-11);c.lineTo(3,-10);c.stroke();
  if(spec.mustache||isSecond){
    c.fillStyle=hairColor;
    c.beginPath();c.ellipse(-6,-6,8,3.2,-.2,0,Math.PI*2);c.ellipse(6,-6,8,3.2,.2,0,Math.PI*2);c.fill();
  }
  c.strokeStyle='#7a3833';c.lineWidth=2;
  c.beginPath();c.arc(0,-6,7,.2,Math.PI-.2);c.stroke();
  if(spec.guitar&&!isSecond){
    c.fillStyle='#a85b2c';
    c.beginPath();c.ellipse(24,68,18,22,.35,0,Math.PI*2);c.fill();
    c.fillStyle='#2b1710';c.beginPath();c.arc(24,68,5,0,Math.PI*2);c.fill();
    c.strokeStyle='#5a3319';c.lineWidth=4;
    c.beginPath();c.moveTo(18,52);c.lineTo(6,22);c.stroke();
  }
  c.restore();
}

export function createPortraitTexture(variant=0):T.Texture{
  const idx=((Math.floor(variant)%PORTRAIT_SPECS.length)+PORTRAIT_SPECS.length)%PORTRAIT_SPECS.length;
  const cached=cache.get(idx);
  if(cached)return cached;
  if(typeof document==='undefined'||typeof document.createElement!=='function'){
    const fb=getFallbackTexture();cache.set(idx,fb);return fb;
  }
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=512;
  const c=canvas.getContext('2d');
  if(!c||typeof c.fillRect!=='function'||typeof c.beginPath!=='function'){
    const fb=getFallbackTexture();cache.set(idx,fb);return fb;
  }
  const spec=PORTRAIT_SPECS[idx];
  const grad=c.createLinearGradient?.(0,0,0,320);
  if(grad&&typeof grad.addColorStop==='function'){
    grad.addColorStop(0,spec.bgTop);grad.addColorStop(1,spec.bgBottom);
    c.fillStyle=grad;
  }else{
    c.fillStyle=spec.bgBottom;
  }
  c.fillRect(0,0,256,320);
  // Subtle warm candle vignette halo behind subject
  c.fillStyle='rgba(255,199,112,0.14)';
  c.beginPath();c.arc(128,150,94,0,Math.PI*2);c.fill();

  if(spec.couple){
    drawFigure(c,spec,88,162,.86,false);
    drawFigure(c,spec,170,154,.86,true);
  }else{
    drawFigure(c,spec,128,160,1.18,false);
  }

  // Painted floral corners & brass plaque
  for(const [fx,fy] of [[24,24],[232,24],[24,296],[232,296]]){
    c.fillStyle='#f69f3b';c.beginPath();c.arc(fx,fy,9,0,Math.PI*2);c.fill();
    c.fillStyle='#ffd876';c.beginPath();c.arc(fx,fy,4,0,Math.PI*2);c.fill();
  }
  c.strokeStyle='rgba(248,211,132,0.55)';
  c.lineWidth=4;
  c.strokeRect(10,10,236,300);

  c.fillStyle='rgba(28,19,22,0.78)';
  c.fillRect(46,274,164,26);
  c.fillStyle='#ffe7ba';
  c.font='bold 14px Georgia, serif';
  c.textAlign='center';
  c.fillText(spec.label,128,292);

  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;
  cropToLogical(tex,256,320);
  cache.set(idx,tex);
  return tex;
}

/** Framed portrait artwork with real painted texture on a wooden & gilt frame. */
export function buildPaintedPortrait(parent:T.Object3D,p:Palette,x:number,y:number,z:number,variant=0,w=.48,h=.62,angle=0){
  const g=new T.Group();g.name='Framed family portrait';g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);
  const frame=new T.Mesh(new T.BoxGeometry(w+.12,h+.12,.06),p.wood);
  frame.userData.solid='family portrait frame';
  g.add(frame);
  const gilt=new T.Mesh(new T.BoxGeometry(w+.04,h+.04,.025),p.gold);gilt.position.z=.025;g.add(gilt);
  const canvasMat=new T.MeshBasicMaterial({map:createPortraitTexture(variant)});
  const face=new T.Mesh(new T.PlaneGeometry(w-.02,h-.02),canvasMat);face.position.z=.041;g.add(face);
  return g;
}
