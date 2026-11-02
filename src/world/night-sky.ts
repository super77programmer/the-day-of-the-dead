import * as T from 'three';
import {random} from './materials';
import {fireworkFrame} from './celebration-motion.mjs';

export function createNightSky(scene:T.Scene){
  const root=new T.Group();root.name='Moon stars and celebration fireworks';scene.add(root);
  const rng=random(714),positions=new Float32Array(520*3);
  for(let i=0;i<520;i++){const a=rng()*Math.PI*2,y=.13+rng()*.85,r=Math.sqrt(1-y*y)*132;positions.set([Math.cos(a)*r,y*132,Math.sin(a)*r-35],i*3);}
  const starsGeo=new T.BufferGeometry();starsGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const starsMat=new T.PointsMaterial({color:'#f3dfc1',size:.14,sizeAttenuation:true,transparent:true,opacity:.75,depthWrite:false,fog:false});root.add(new T.Points(starsGeo,starsMat));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!;
  c.fillStyle='#f3dfb9';c.fillRect(0,0,256,256);
  for(let i=0;i<85;i++){c.fillStyle=`rgba(145,119,93,${.035+rng()*.1})`;c.beginPath();c.ellipse(rng()*256,rng()*256,2+rng()*17,2+rng()*13,rng()*3,0,Math.PI*2);c.fill();}
  const moonMap=new T.CanvasTexture(canvas);moonMap.colorSpace=T.SRGBColorSpace;
  const moonGeo=new T.SphereGeometry(3.1,24,16),moonMat=new T.MeshBasicMaterial({map:moonMap,color:'#ffe8bf',fog:false,toneMapped:false});
  const moon=new T.Mesh(moonGeo,moonMat);moon.position.set(-14,48,-115);root.add(moon);
  const fireworks=[[-14,0,-79],[12,0,-87],[27,0,-73]].map((anchor,index)=>{
    const directions=Array.from({length:76},()=>{const az=rng()*Math.PI*2,z=rng()*2-1,s=Math.sqrt(1-z*z);return new T.Vector3(Math.cos(az)*s,z,Math.sin(az)*s);});
    const data=new Float32Array(directions.length*3),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
    const mat=new T.PointsMaterial({color:['#ffc677','#e7a6c4','#9fd2cb'][index],size:.13,transparent:true,opacity:0,depthWrite:false,fog:false,blending:T.AdditiveBlending,toneMapped:false});
    const points=new T.Points(geo,mat);points.position.fromArray(anchor);points.frustumCulled=false;root.add(points);return {directions,data,geo,mat,points};
  });
  return {update(time:number,motion:boolean){
    if(!motion)return;starsMat.opacity=.73+Math.sin(time*.24)*.035;
    fireworks.forEach((f,index)=>{const frame=fireworkFrame(time,index);f.points.visible=frame.opacity>.001;f.mat.opacity=frame.opacity;if(!f.points.visible)return;
      f.directions.forEach((d,i)=>{f.data[i*3]=d.x*frame.radius;f.data[i*3+1]=frame.y+index*4+d.y*frame.radius;f.data[i*3+2]=d.z*frame.radius;});f.geo.attributes.position.needsUpdate=true;
    });
  },dispose(){root.removeFromParent();starsGeo.dispose();starsMat.dispose();moonGeo.dispose();moonMat.dispose();moonMap.dispose();fireworks.forEach(f=>{f.geo.dispose();f.mat.dispose();});}};
}
