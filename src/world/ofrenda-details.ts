import * as T from 'three';
import type {Palette} from './materials';
import {paperTexture} from './materials';
import {ball,box,candle,cylinder,flower,frame,line,mesh} from './objects';

/** Original fictional portraits: the household, rather than a film character, is central. */
export function remembrancePortrait(variant=0){
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=400;const ctx=canvas.getContext('2d')!;
 ctx.fillStyle=['#645244','#6d534a','#555b55'][variant%3];ctx.fillRect(0,0,320,400);
 ctx.fillStyle='#bba076';ctx.fillRect(18,18,284,364);ctx.fillStyle='#796b57';ctx.fillRect(27,27,266,346);
 ctx.fillStyle=['#463b39','#5c4143','#435654'][variant%3];ctx.beginPath();ctx.ellipse(160,342,105,135,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#bd8b68';ctx.fillRect(140,224,40,49);ctx.beginPath();ctx.ellipse(160,162,64,87,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#44322b';ctx.beginPath();ctx.ellipse(160,107,66,44,0,Math.PI,Math.PI*2);ctx.fill();
 ctx.fillStyle='#302725';for(const x of [137,183]){ctx.beginPath();ctx.ellipse(x,160,7,4,0,0,Math.PI*2);ctx.fill();}
 ctx.strokeStyle='#744e3e';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(145,209);ctx.quadraticCurveTo(160,216,175,209);ctx.stroke();
 ctx.strokeStyle='#d4b579';ctx.lineWidth=3;ctx.strokeRect(10,10,300,380);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return texture;
}

/** Museum-informed offering details, with variation rather than a universal altar rule. */
export function addResearchedOfrenda(parent:T.Group,p:Palette){
 const g=new T.Group();g.name='Family photographs, marigold arch and personal offerings';parent.add(g);
 frame(g,p,remembrancePortrait(0),0,2.28,-.42,.78,1.03);
 for(const side of [-1,1])frame(g,p,remembrancePortrait(side<0?1:2),side*.9,1.99,-.12,.35,.46);
 for(const side of [-1,1])line(g,p.wood,[new T.Vector3(side*1.72,.7,-.84),new T.Vector3(side*1.72,2.45,-.84)],.035);
 const arch=Array.from({length:25},(_,i)=>{const a=i/24*Math.PI;return new T.Vector3(Math.cos(a)*1.72,2.42+Math.sin(a)*.65,-.84);});
 line(g,p.wood,arch,.035);
 arch.forEach((at,i)=>flower(g,p,at.x,at.y,at.z+.06,.14,i%5?p.orange:p.yellow));
 for(const side of [-1,1])for(let i=0;i<8;i++)flower(g,p,side*1.72,.82+i*.21,-.78,.13,i%4?p.orange:p.yellow);
 const alpha=paperTexture();const lace=new T.MeshStandardMaterial({color:'#fff0cf',alphaMap:alpha,alphaTest:.5,side:T.DoubleSide,roughness:1});
 for(let i=0;i<8;i++)mesh(g,new T.PlaneGeometry(.40,.31),lace,-1.5+i*.43,.49,.60);
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const x=side*(1.18+i*.19),z=.22+(i%2)*.19;const h=.16+(i%3)*.07;
  cylinder(g,p.gold,x,.73,z,.085,.02);candle(g,p,x,.74,z,h);
 }
 // Bowls, fruit, water and a small copal vessel make the welcome personal.
 cylinder(g,p.terra,-.96,.81,.34,.14,.10);cylinder(g,p.dark,-.96,.87,.34,.105,.015);
 for(let i=0;i<5;i++)ball(g,p.orange,.43+(i%3)*.15,.83+Math.floor(i/3)*.10,.34+(i%2)*.14,.085);
 cylinder(g,p.cream,.72,.74,.36,.32,.025);
 for(let i=0;i<3;i++){const banana=mesh(g,new T.TorusGeometry(.15,.025,4,12,Math.PI*.8),p.yellow,.76+i*.045,.82,.27+i*.035);banana.rotation.set(Math.PI/2,0,.2+i*.2);}
 const salt=cylinder(g,p.cream,-.45,.755,.45,.13,.018);salt.name='Small dish of salt';
 ball(g,p.white,-.45,.78,.45,.09,.015,.09);
 for(let i=0;i<4;i++)cylinder(g,p.woodLight,1.1+i*.07,.82,-.1,.017,.29).rotation.z=.7;
 return g;
}
