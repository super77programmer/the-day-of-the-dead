import * as T from 'three';

export function random(seed=7283) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};}
function surface(kind:'plaster'|'stone'|'cloth'|'wood'|'woodLight'|'weave'|'metal'|'earth') {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d')!;const rng=random(kind.length*123);
  const base=kind==='stone'?'#8c8175':kind==='wood'?'#a9793f':kind==='woodLight'?'#c39a63':kind==='metal'?'#8e8b86':kind==='earth'?'#b08a63':'#e8dece';
  c.fillStyle=base;c.fillRect(0,0,512,512);
  // Timber: long grain, knots and end-grain figure, so a table leg and a door read as wood.
  if(kind==='wood'||kind==='woodLight'){
    const dark=kind==='wood'?'66,38,24':'96,64,34',light=kind==='wood'?'255,226,178':'255,238,204';
    for(let i=0;i<150;i++){
      const y=rng()*512;c.strokeStyle=`rgba(${i%4?dark:light},${i%4?.10+rng()*.10:.16+rng()*.10})`;
      c.lineWidth=i%9===0?2.6:rng()*1.5+.4;c.beginPath();c.moveTo(0,y);
      c.bezierCurveTo(150,y+(rng()-.5)*9,340,y+(rng()-.5)*9,512,y+(rng()-.5)*4);c.stroke();
    }
    for(let k=0;k<7;k++){
      const x=rng()*512,y=rng()*512,r=3+rng()*7;
      for(let ring=0;ring<4;ring++){c.strokeStyle=`rgba(${dark},${.20-ring*.04})`;c.lineWidth=1.3;
        c.beginPath();c.ellipse(x,y,r+ring*2.4,(r+ring*2.4)*.62,0,0,Math.PI*2);c.stroke();}
    }
  }
  // Woven textile / lacquer: an over-under basket weave for cloth, screens and matting.
  if(kind==='weave'){
    for(let y=0;y<512;y+=16)for(let x=0;x<512;x+=16){
      const over=((x/16)+(y/16))%2===0;
      c.fillStyle=over?'rgba(255,244,220,.16)':'rgba(58,30,24,.16)';c.fillRect(x+1,y+1,14,14);
      c.fillStyle=over?'rgba(58,30,24,.10)':'rgba(255,244,220,.10)';c.fillRect(x+(over?3:9),y+2,3,12);
    }
  }
  // Burnished metal: directional brush plus specular flecks.
  if(kind==='metal'){
    for(let i=0;i<900;i++){const y=rng()*512;c.strokeStyle=`rgba(${rng()>.5?'255,252,244':'58,52,46'},${rng()*.09})`;
      c.lineWidth=rng()*1.4+.3;c.beginPath();c.moveTo(rng()*512,y);c.lineTo(rng()*512,y+(rng()-.5)*3);c.stroke();}
  }
  // Packed earth and lime render, mottled rather than flat.
  if(kind==='earth'){
    for(let i=0;i<2600;i++){const r=1+rng()*7;c.fillStyle=`rgba(${rng()>.5?'255,236,205':'84,58,36'},${rng()*.07})`;
      c.beginPath();c.arc(rng()*512,rng()*512,r,0,Math.PI*2);c.fill();}
  }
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
  // Timber, wicker, worked metal and packed earth each get their own procedural map. Each is
  // built once per palette, so a thousand timber boxes stay one material and one texture.
  const wood=surface('wood'),woodLight=surface('woodLight'),weave=surface('weave'),metal=surface('metal'),earth=surface('earth');
  const standard=(color:T.ColorRepresentation,roughness=.85,map?:T.Texture)=>new T.MeshStandardMaterial({color,roughness,...(map?{map}:{})});
  return {
    cream:standard('#f8e4bd',.72,plaster),ochre:standard('#d18a41',.95,plaster),rose:standard('#bf4f68',.95,plaster),teal:standard('#268e91',.95,plaster),blue:standard('#485b91',.95,plaster),terra:standard('#a34e34',.95,plaster),
    wall:standard('#c8a87c',.95,plaster),stone:standard('#9e9086',.92,stone),floor:standard('#c1886d',.92,stone),dark:standard('#291d29',.92,earth),wood:standard('#693e30',.86,wood),woodLight:standard('#af7548',.82,woodLight),gold:new T.MeshStandardMaterial({color:'#f0bd63',roughness:.34,metalness:.5,map:metal}),iron:new T.MeshStandardMaterial({color:'#292d36',roughness:.62,metalness:.18,map:metal}),green:standard('#465e3c',.94,weave),leaf:standard('#6a8249',.9,weave),orange:new T.MeshStandardMaterial({color:'#f29821',roughness:.76,emissive:'#ff6a08',emissiveIntensity:.42,map:weave}),yellow:new T.MeshStandardMaterial({color:'#ffc852',roughness:.74,emissive:'#ffae22',emissiveIntensity:.30,map:weave}),pink:standard('#e83c78',.9,weave),purple:standard('#813f8b',.9,weave),paperTeal:standard('#46b5a4',.88,weave),white:standard('#fff0cc',.6,plaster),bread:standard('#b66c31',.9,earth),icing:standard('#fae7c3',.7,plaster),
    cloth:new T.MeshStandardMaterial({color:'#a92a60',roughness:1,map:cloth,side:T.DoubleSide}),
    wax:standard('#f2d89a',.55,metal),flame:new T.MeshBasicMaterial({color:'#ffe29a',toneMapped:false}),window:new T.MeshStandardMaterial({color:'#ffc876',emissive:'#ff9a2e',emissiveIntensity:.85,roughness:.62}),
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
