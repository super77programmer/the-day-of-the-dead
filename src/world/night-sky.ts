import * as T from 'three';
import {random} from './materials';
import {fireworkFrame} from './celebration-motion.mjs';

function createRadialTexture(inner:string,mid:string,outer:string,size=64){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  if(ctx&&typeof ctx.createRadialGradient==='function'){
    const h=size/2,g=ctx.createRadialGradient(h,h,0,h,h,h);
    if(g){g.addColorStop(0,inner);g.addColorStop(0.32,mid);g.addColorStop(1,outer);ctx.fillStyle=g;ctx.fillRect(0,0,size,size);}
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}

export function createNightSky(scene:T.Scene){
  const root=new T.Group();root.name='Moon stars and celebration fireworks';root.visible=false;scene.add(root);
  const domeGeometry=new T.SphereGeometry(850,32,16),domeMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{zenith:{value:new T.Color('#0c152e')},middle:{value:new T.Color('#2d2952')},horizon:{value:new T.Color('#a46669')}},vertexShader:'varying vec3 skyDir; void main(){skyDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 zenith;uniform vec3 middle;uniform vec3 horizon;varying vec3 skyDir;void main(){float altitude=skyDir.y;vec3 color=mix(horizon,middle,smoothstep(-0.02,0.19,altitude));color=mix(color,zenith,smoothstep(0.14,0.72,altitude));float band=exp(-pow((skyDir.x*0.58+skyDir.y*0.42-skyDir.z*0.32-0.12)*4.4,2.0))*smoothstep(0.05,0.48,altitude);color+=vec3(0.09,0.06,0.16)*band;gl_FragColor=vec4(color,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const dome=new T.Mesh(domeGeometry,domeMaterial);dome.position.set(12,0,-34);dome.renderOrder=-10;root.add(dome);
  const sparkTex=createRadialTexture('rgba(255,255,255,1)','rgba(255,235,195,0.55)','rgba(255,200,140,0)');
  const haloTex=createRadialTexture('rgba(255,238,200,0.65)','rgba(210,185,245,0.22)','rgba(120,100,190,0)',128);
  const rng=random(714),positions=new Float32Array(1800*3);
  for(let i=0;i<1800;i++){const a=rng()*Math.PI*2,y=.08+rng()*.9,r=Math.sqrt(1-y*y)*500;positions.set([Math.cos(a)*r+16,y*500,Math.sin(a)*r-40],i*3);}
  const starsGeo=new T.BufferGeometry();starsGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const starsMat=new T.PointsMaterial({color:'#e4e6ff',map:sparkTex,alphaTest:.01,size:.34,sizeAttenuation:true,transparent:true,opacity:.82,depthWrite:false,fog:false});root.add(new T.Points(starsGeo,starsMat));
  const brightGeo=new T.BufferGeometry(),brightPositions=new Float32Array(180*3);
  for(let i=0;i<180;i++){const a=rng()*Math.PI*2,y=.12+rng()*.84,r=Math.sqrt(1-y*y)*480;brightPositions.set([Math.cos(a)*r+16,y*480,Math.sin(a)*r-40],i*3);}
  brightGeo.setAttribute('position',new T.BufferAttribute(brightPositions,3));
  const brightMat=new T.PointsMaterial({color:'#ffe8bc',map:sparkTex,alphaTest:.01,size:.62,transparent:true,opacity:.94,depthWrite:false,fog:false,toneMapped:false});root.add(new T.Points(brightGeo,brightMat));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!;
  c.fillStyle='#f5e3be';c.fillRect(0,0,256,256);
  for(let i=0;i<85;i++){c.fillStyle=`rgba(145,119,93,${.035+rng()*.1})`;c.beginPath();c.ellipse(rng()*256,rng()*256,2+rng()*17,2+rng()*13,rng()*3,0,Math.PI*2);c.fill();}
  const moonMap=new T.CanvasTexture(canvas);moonMap.colorSpace=T.SRGBColorSpace;
  const moonGeo=new T.SphereGeometry(8,24,16),moonMat=new T.MeshBasicMaterial({map:moonMap,color:'#ffebc6',fog:false,toneMapped:false});
  const moon=new T.Mesh(moonGeo,moonMat);moon.position.set(-28,110,-300);root.add(moon);
  const moonHaloMat=new T.SpriteMaterial({map:haloTex,color:'#ffdfa8',transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false});
  const moonHalo=new T.Sprite(moonHaloMat);moonHalo.position.copy(moon.position);moonHalo.scale.set(42,42,1);moonHalo.renderOrder=-9;root.add(moonHalo);
  const fireworks=[
    ...([[-25,0,-76],[-7,5,-88],[14,0,-84],[32,7,-83],[53,0,-77],[65,4,-58],[37,0,-7]] as [number,number,number][]).map((anchor,index)=>({anchor,scale:1.18,size:.56,count:120,speed:1,index})),
    ...([[-145,28,-225],[-95,36,-250],[-38,42,-265],[22,40,-270],[78,44,-260],[138,38,-245],[195,30,-220],[-205,24,-65],[225,26,-70],[8,28,-195]] as [number,number,number][]).map((anchor,offset)=>({anchor,scale:3.25,size:1.75,count:140,speed:.95+offset*.03,index:offset+1}))
  ].map(({anchor,scale,size,count,speed,index},idx)=>{
    const directions=Array.from({length:count},()=>{const az=rng()*Math.PI*2,z=rng()*2-1,s=Math.sqrt(1-z*z);return new T.Vector3(Math.cos(az)*s,z,Math.sin(az)*s);});
    const data=new Float32Array(directions.length*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
    const mat=new T.PointsMaterial({color:['#ffc677','#ff6ca8','#52ebd8','#ffa63b','#d29eff'][idx%5],map:sparkTex,alphaTest:.01,size,transparent:true,opacity:0,depthWrite:false,fog:false,blending:T.AdditiveBlending,toneMapped:false});
    const points=new T.Points(geo,mat);points.position.fromArray(anchor);points.frustumCulled=false;root.add(points);
    const sphere=new T.Sphere(new T.Vector3(anchor[0],anchor[1]+16*scale,anchor[2]),22*scale);
    return {directions,data,geo,mat,points,scale,speed,index,sphere};
  });
  return {
    setPrewarm(active:boolean){root.visible=true;fireworks.forEach(f=>{f.points.visible=active;});},
    update(time:number,motion:boolean,progress=1,frustum?:T.Frustum,inRoom=false){
      root.visible=progress>.157;
      if(!root.visible||!motion)return;
      starsMat.opacity=.78+Math.sin(time*.24)*.04;brightMat.opacity=.90+Math.sin(time*.17)*.05;
      if(inRoom){fireworks.forEach(f=>{f.points.visible=false;});return;}
      fireworks.forEach((f)=>{
        if(frustum&&!frustum.intersectsSphere(f.sphere)){f.points.visible=false;return;}
        const frame=fireworkFrame(time*f.speed,f.index);f.points.visible=frame.opacity>.001;f.mat.opacity=Math.min(.98,frame.opacity*(f.scale>2?1.25:1.1));if(!f.points.visible)return;
        const r=frame.radius*f.scale,dy=frame.y*(f.scale>2?1.5:1);
        f.directions.forEach((d,i)=>{f.data[i*3]=d.x*r;f.data[i*3+1]=dy+d.y*r;f.data[i*3+2]=d.z*r;});f.geo.attributes.position.needsUpdate=true;
      });
    },dispose(){root.removeFromParent();domeGeometry.dispose();domeMaterial.dispose();starsGeo.dispose();starsMat.dispose();brightGeo.dispose();brightMat.dispose();moonGeo.dispose();moonMat.dispose();moonMap.dispose();moonHaloMat.dispose();sparkTex.dispose();haloTex.dispose();fireworks.forEach(f=>{f.geo.dispose();f.mat.dispose();});}};
}
