import * as T from 'three';
import {random} from './materials';
import {fireworkFrame} from './celebration-motion.mjs';

export function createNightSky(scene:T.Scene){
  const root=new T.Group();root.name='Moon stars and celebration fireworks';root.visible=false;scene.add(root);
  const domeGeometry=new T.SphereGeometry(850,32,16),domeMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{zenith:{value:new T.Color('#152338')},middle:{value:new T.Color('#52556f')},horizon:{value:new T.Color('#b58b81')}},vertexShader:'varying float altitude; void main(){altitude=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 zenith;uniform vec3 middle;uniform vec3 horizon;varying float altitude;void main(){vec3 color=mix(horizon,middle,smoothstep(-0.02,0.17,altitude));color=mix(color,zenith,smoothstep(0.12,0.72,altitude));gl_FragColor=vec4(color,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const dome=new T.Mesh(domeGeometry,domeMaterial);dome.position.set(12,0,-34);dome.renderOrder=-10;root.add(dome);
  const rng=random(714),positions=new Float32Array(1800*3);
  for(let i=0;i<1800;i++){const a=rng()*Math.PI*2,y=.08+rng()*.9,r=Math.sqrt(1-y*y)*500;positions.set([Math.cos(a)*r+16,y*500,Math.sin(a)*r-40],i*3);}
  const starsGeo=new T.BufferGeometry();starsGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const starsMat=new T.PointsMaterial({color:'#d8d9f3',size:.18,sizeAttenuation:true,transparent:true,opacity:.72,depthWrite:false,fog:false});root.add(new T.Points(starsGeo,starsMat));
  const brightGeo=new T.BufferGeometry(),brightPositions=new Float32Array(180*3);
  for(let i=0;i<180;i++){const a=rng()*Math.PI*2,y=.12+rng()*.84,r=Math.sqrt(1-y*y)*480;brightPositions.set([Math.cos(a)*r+16,y*480,Math.sin(a)*r-40],i*3);}
  brightGeo.setAttribute('position',new T.BufferAttribute(brightPositions,3));
  const brightMat=new T.PointsMaterial({color:'#ffe5b5',size:.32,transparent:true,opacity:.88,depthWrite:false,fog:false,toneMapped:false});root.add(new T.Points(brightGeo,brightMat));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!;
  c.fillStyle='#f3dfb9';c.fillRect(0,0,256,256);
  for(let i=0;i<85;i++){c.fillStyle=`rgba(145,119,93,${.035+rng()*.1})`;c.beginPath();c.ellipse(rng()*256,rng()*256,2+rng()*17,2+rng()*13,rng()*3,0,Math.PI*2);c.fill();}
  const moonMap=new T.CanvasTexture(canvas);moonMap.colorSpace=T.SRGBColorSpace;
  const moonGeo=new T.SphereGeometry(8,24,16),moonMat=new T.MeshBasicMaterial({map:moonMap,color:'#ffe8bf',fog:false,toneMapped:false});
  const moon=new T.Mesh(moonGeo,moonMat);moon.position.set(-28,110,-300);root.add(moon);
  const fireworks=[
    ...([[-25,0,-76],[-7,5,-88],[14,0,-84],[32,7,-83],[53,0,-77],[65,4,-58],[37,0,-7]] as [number,number,number][]).map((anchor,index)=>({anchor,scale:1.18,size:.30,count:120,speed:1,index})),
    ...([[-145,28,-225],[-95,36,-250],[-38,42,-265],[22,40,-270],[78,44,-260],[138,38,-245],[195,30,-220],[-205,24,-65],[225,26,-70],[8,28,-195]] as [number,number,number][]).map((anchor,offset)=>({anchor,scale:3.25,size:.95,count:140,speed:.95+offset*.03,index:offset+1}))
  ].map(({anchor,scale,size,count,speed,index},idx)=>{
    const directions=Array.from({length:count},()=>{const az=rng()*Math.PI*2,z=rng()*2-1,s=Math.sqrt(1-z*z);return new T.Vector3(Math.cos(az)*s,z,Math.sin(az)*s);});
    const data=new Float32Array(directions.length*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
    const mat=new T.PointsMaterial({color:['#ffc677','#ff6ca8','#52ebd8','#ffa63b','#d29eff'][idx%5],size,transparent:true,opacity:0,depthWrite:false,fog:false,blending:T.AdditiveBlending,toneMapped:false});
    const points=new T.Points(geo,mat);points.position.fromArray(anchor);points.frustumCulled=false;root.add(points);return {directions,data,geo,mat,points,scale,speed,index};
  });
  return {update(time:number,motion:boolean,progress=1){
    root.visible=progress>.157;
    if(!motion)return;starsMat.opacity=.71+Math.sin(time*.24)*.025;brightMat.opacity=.86+Math.sin(time*.17)*.03;
    fireworks.forEach((f)=>{const frame=fireworkFrame(time*f.speed,f.index);f.points.visible=frame.opacity>.001;f.mat.opacity=Math.min(.95,frame.opacity*(f.scale>2?1.25:1.1));if(!f.points.visible)return;
      const r=frame.radius*f.scale,dy=frame.y*(f.scale>2?1.5:1);
      f.directions.forEach((d,i)=>{f.data[i*3]=d.x*r;f.data[i*3+1]=dy+d.y*r;f.data[i*3+2]=d.z*r;});f.geo.attributes.position.needsUpdate=true;
    });
  },dispose(){root.removeFromParent();domeGeometry.dispose();domeMaterial.dispose();starsGeo.dispose();starsMat.dispose();brightGeo.dispose();brightMat.dispose();moonGeo.dispose();moonMat.dispose();moonMap.dispose();fireworks.forEach(f=>{f.geo.dispose();f.mat.dispose();});}};
}
