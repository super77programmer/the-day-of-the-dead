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
export function createPalette() {
  const plaster=surface('plaster'),stone=surface('stone'),cloth=surface('cloth');
  const standard=(color:T.ColorRepresentation,roughness=.85,map?:T.Texture)=>new T.MeshStandardMaterial({color,roughness,...(map?{map}:{})});
  return {
    cream:standard('#f8e4bd',.65,plaster),ochre:standard('#d18a41',.95,plaster),rose:standard('#bf4f68',.95,plaster),teal:standard('#268e91',.95,plaster),blue:standard('#485b91',.95,plaster),terra:standard('#a34e34',.95,plaster),
    wall:standard('#c8a87c',.95,plaster),stone:standard('#9e9086',.92,stone),floor:standard('#c1886d',.92,stone),dark:standard('#291d29'),wood:standard('#693e30'),woodLight:standard('#af7548'),gold:new T.MeshStandardMaterial({color:'#e8b658',roughness:.28,metalness:.72}),iron:new T.MeshStandardMaterial({color:'#292d36',roughness:.55,metalness:.35}),green:standard('#465e3c'),leaf:standard('#6a8249'),orange:new T.MeshStandardMaterial({color:'#f29821',roughness:.76,emissive:'#ff6a08',emissiveIntensity:.42}),yellow:new T.MeshStandardMaterial({color:'#ffc852',roughness:.74,emissive:'#ffae22',emissiveIntensity:.30}),pink:standard('#e83c78'),purple:standard('#813f8b'),paperTeal:standard('#46b5a4'),white:standard('#fff0cc',.6),bread:standard('#b66c31'),icing:standard('#fae7c3'),
    cloth:new T.MeshStandardMaterial({color:'#a92a60',roughness:1,map:cloth,side:T.DoubleSide}),
    wax:standard('#ead09a',.48),flame:new T.MeshBasicMaterial({color:'#ffe29a',toneMapped:false}),window:new T.MeshStandardMaterial({color:'#f3be72',emissive:'#ff9a2e',emissiveIntensity:1.05,roughness:.65}),
    water:new T.MeshStandardMaterial({color:'#4296a4',emissive:'#0c2a35',emissiveIntensity:.45,metalness:.38,roughness:.08,transparent:true,opacity:.74}),
  };
}
export type Palette=ReturnType<typeof createPalette>;
export function labelTexture(text:string,options:{background?:string;color?:string;width?:number;height?:number;size?:number}={}) {
  const canvas=document.createElement('canvas');canvas.width=options.width??1024;canvas.height=options.height??340;
  const c=canvas.getContext('2d')!;c.fillStyle=options.background??'#244844';c.fillRect(0,0,canvas.width,canvas.height);
  c.strokeStyle=options.color??'#f7dbad';c.lineWidth=4;c.strokeRect(18,18,canvas.width-36,canvas.height-36);
  c.fillStyle=options.color??'#f7dbad';c.textAlign='center';c.textBaseline='middle';const px=Math.round((options.size??52)*(canvas.width/768));c.font=`500 ${px}px Fraunces, Georgia`;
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
