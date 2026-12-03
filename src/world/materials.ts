import * as T from 'three';

export function random(seed=7283) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};}
function surface(kind:'plaster'|'stone'|'cloth') {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d')!;const rng=random(kind.length*123);
  c.fillStyle=kind==='stone'?'#8c8175':'#e8dece';c.fillRect(0,0,512,512);
  if(kind==='stone') {
    c.fillStyle='#514d49';c.fillRect(0,0,512,512);
    for(let row=0;row<12;row++)for(let col=-1;col<8;col++) {
      const x=col*75+(row%2)*37,y=row*44;
      const n=105+rng()*50;c.fillStyle=`rgb(${n+14},${n+8},${n})`;
      c.beginPath();c.roundRect(x+2,y+2,69,38,8+rng()*5);c.fill();
      c.strokeStyle='rgba(246,227,193,.17)';c.stroke();
    }
  }
  for(let i=0;i<14000;i++) {c.fillStyle=`rgba(${rng()>.5?'255,247,225':'55,36,27'},${rng()*.055})`;const s=rng()*3+.3;c.fillRect(rng()*512,rng()*512,s,s);}
  if(kind==='plaster')for(let i=0;i<40;i++){c.strokeStyle='rgba(71,48,33,.065)';c.beginPath();let x=rng()*512,y=rng()*512;c.moveTo(x,y);for(let j=0;j<4;j++){x+=rng()*12-6;y+=rng()*20;c.lineTo(x,y);}c.stroke();}
  if(kind==='cloth')for(let y=0;y<512;y+=4){c.fillStyle='rgba(72,24,31,.06)';c.fillRect(0,y,512,1);}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(kind==='stone'?22:2,kind==='stone'?30:2);tex.anisotropy=8;return tex;
}
function woodTexture(dark:string,light:string){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d')!;const rng=random(911);
  c.fillStyle=light;c.fillRect(0,0,256,256);
  for(let i=0;i<40;i++){const y=rng()*256;c.strokeStyle='rgba(40,25,12,.18)';c.lineWidth=1+rng()*2;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(60,y+rng()*10-5,190,y+rng()*10-5,256,y);c.stroke();}
  c.strokeStyle='rgba(55,35,18,.22)';for(const y of [64,128,192]){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);tex.anisotropy=4;return tex;
}
function metalTexture(dark:string,light:string){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d')!;const rng=random(217);
  c.fillStyle=dark;c.fillRect(0,0,256,256);
  for(let i=0;i<200;i++){c.fillStyle=`rgba(150,160,170,${rng()*.12})`;c.fillRect(rng()*256,rng()*256,2+rng()*3,2+rng()*3);}
  c.strokeStyle='rgba(90,100,110,.25)';c.lineWidth=1;for(let i=0;i<6;i++){const y=40+i*36;c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,3);tex.anisotropy=4;return tex;
}
function grainTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d')!;const rng=random(555);
  c.fillStyle='rgba(200,180,150,.14)';c.fillRect(0,0,128,128);
  for(let i=0;i<900;i++){c.fillStyle=`rgba(${120+rng()*40},${90+rng()*40},${60+rng()*40},${rng()*.18})`;c.fillRect(rng()*128,rng()*128,1+rng()*2,1+rng()*2);}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(4,4);tex.anisotropy=4;return tex;
}
export function createPalette() {
  const plaster=surface('plaster'),stone=surface('stone'),cloth=surface('cloth');
  const standard=(color:T.ColorRepresentation,roughness=.85,map?:T.Texture)=>new T.MeshStandardMaterial({color,roughness,...(map?{map}:{})});
  // Procedural wood grain and brushed-metal maps so no large surface ships as one flat colour.
  const woodGrain=woodTexture('#8f5e3c','#5c3a1f');
  const metal=metalTexture('#3d424a','#262a32');
  // Subtle warm grain applied to every remaining flat material so no large merged
  // batch ships as one solid colour; the base colour still shows through the map.
  const grain=grainTexture();
  return {
    cream:standard('#f8e4bd',.72,plaster),ochre:standard('#d18a41',.95,plaster),rose:standard('#bf4f68',.95,plaster),teal:standard('#268e91',.95,plaster),blue:standard('#485b91',.95,plaster),terra:standard('#a34e34',.95,plaster),
    wall:standard('#c8a87c',.95,plaster),stone:standard('#9e9086',.92,stone),floor:standard('#c1886d',.92,stone),dark:standard('#291d29',.95,grain),wood:standard('#693e30',.85,woodGrain),woodLight:standard('#af7548',.85,woodGrain),gold:new T.MeshStandardMaterial({color:'#f0bd63',roughness:.34,metalness:.5,map:grain}),iron:standard('#292d36',.62,metal),green:standard('#465e3c'),leaf:standard('#6a8249',.95,grain),orange:new T.MeshStandardMaterial({color:'#f29821',roughness:.76,emissive:'#ff6a08',emissiveIntensity:.42,map:grain}),yellow:new T.MeshStandardMaterial({color:'#ffc852',roughness:.74,emissive:'#ffae22',emissiveIntensity:.30,map:grain}),pink:standard('#e83c78',.95,grain),purple:standard('#813f8b',.95,grain),paperTeal:standard('#46b5a4',.95,grain),white:standard('#fff0cc',.6,grain),bread:standard('#b66c31',.95,grain),icing:standard('#fae7c3',.95,grain),
    cloth:new T.MeshStandardMaterial({color:'#a92a60',roughness:1,map:cloth,side:T.DoubleSide}),
    wax:standard('#f2d89a',.55,grain),flame:new T.MeshBasicMaterial({color:'#ffe29a',toneMapped:false}),window:new T.MeshStandardMaterial({color:'#ffc876',emissive:'#ff9a2e',emissiveIntensity:.85,roughness:.62,map:grain}),
    water:new T.MeshStandardMaterial({color:'#4a9aa8',emissive:'#0c2a35',emissiveIntensity:.28,metalness:.12,roughness:.18,transparent:true,opacity:.74}),
  };
}
export type Palette=ReturnType<typeof createPalette>;
export function labelTexture(text:string,options:{background?:string;color?:string;width?:number;height?:number;size?:number}={}) {
  const canvas=document.createElement('canvas');canvas.width=options.width??1024;canvas.height=options.height??340;
  const c=canvas.getContext('2d')!;c.fillStyle=options.background??'#2a2029';c.fillRect(0,0,canvas.width,canvas.height);
  c.strokeStyle=options.color??'#ffe3ae';c.lineWidth=4;c.strokeRect(18,18,canvas.width-36,canvas.height-36);
  c.fillStyle=options.color??'#ffe3ae';c.textAlign='center';c.textBaseline='middle';const px=Math.round((options.size??52)*(canvas.width/768));c.font=`500 ${px}px Fraunces, Georgia`;
  text.split('\n').forEach((line,i,lines)=>c.fillText(line,canvas.width/2,canvas.height/2+(i-(lines.length-1)/2)*(px+Math.round(18*(canvas.width/768))),canvas.width-90));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
export function paperTexture() {
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=320;
  const c=canvas.getContext('2d')!;c.fillStyle='white';c.fillRect(0,0,256,290);
  for(let i=0;i<8;i++){c.beginPath();c.arc(16+i*32,290,16,0,Math.PI);c.fill();}
  c.globalCompositeOperation='destination-out';
  for(let y=22;y<290;y+=24)for(let x=16;x<256;x+=24){if(x<40||x>216||y<45||y>260){c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();}}
  c.beginPath();c.ellipse(128,125,49,60,0,0,Math.PI*2);c.fill();
  c.globalCompositeOperation='source-over';c.fillStyle='white';
  for(const x of [109,147]){c.beginPath();c.arc(x,120,14,0,Math.PI*2);c.fill();}
  c.fillRect(108,160,40,12);c.globalCompositeOperation='destination-out';
  for(let i=0;i<5;i++) {c.save();c.translate(128,220);c.rotate(i*Math.PI*2/5);c.beginPath();c.ellipse(0,-18,7,18,0,0,Math.PI*2);c.fill();c.restore();}
  for(const x of [53,203])for(const y of [84,170,230]){c.beginPath();c.moveTo(x,y-14);c.lineTo(x+10,y);c.lineTo(x,y+14);c.lineTo(x-10,y);c.closePath();c.fill();}
  const tex=new T.CanvasTexture(canvas);tex.anisotropy=8;return tex;
}
