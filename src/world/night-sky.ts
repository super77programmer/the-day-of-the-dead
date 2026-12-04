import * as T from 'three';
import {random} from './materials';
import {fireworkFrame} from './celebration-motion.mjs';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function createRadialTexture(inner:string,mid:string,outer:string,size=64){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  if(ctx&&typeof ctx.createRadialGradient==='function'){
    const h=size/2,g=ctx.createRadialGradient(h,h,0,h,h,h);
    if(g){g.addColorStop(0,inner);g.addColorStop(0.32,mid);g.addColorStop(1,outer);ctx.fillStyle=g;ctx.fillRect(0,0,size,size);}
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}

export function createNightSky(scene:T.Scene,options:{offset?:[number,number,number];fireworks?:boolean;moon?:boolean}={}){
  const root=new T.Group();root.name='Moon stars and celebration fireworks';root.visible=false;scene.add(root);if(options.offset)root.position.fromArray(options.offset);
  const domeGeometry=new T.SphereGeometry(850,32,16),domeMaterial=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{time:{value:0},nightMix:{value:0}},vertexShader:'varying vec3 skyDir; void main(){skyDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform float time;uniform float nightMix;varying vec3 skyDir;\nfloat hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}\nvoid main(){float h=skyDir.y;vec3 color=mix(vec3(.82,.28,.36),vec3(.30,.20,.56),smoothstep(-.02,.36,h));color=mix(color,vec3(.075,.075,.24),smoothstep(.24,.82,h));vec3 nightColor=mix(vec3(.13,.095,.18),vec3(.035,.045,.12),smoothstep(-.08,.78,h));color=mix(color,nightColor,nightMix);float sun=exp(-length(skyDir-vec3(-.43,.10,-.90))*42.0);color+=vec3(1.0,.43,.15)*sun*.95*(1.0-smoothstep(.08,.62,nightMix));vec2 p=skyDir.xz*7.0+vec2(time*.008,-time*.003);float cloud=smoothstep(.57,.76,noise(p)+noise(p*2.1)*.34)*smoothstep(-.03,.22,h)*(1.0-smoothstep(.32,.55,h));vec3 cloudColor=mix(vec3(.82,.42,.48),vec3(.20,.16,.30),nightMix);color=mix(color,cloudColor,cloud*(.25-.12*nightMix));float edge=smoothstep(.24,.94,length(skyDir.xz));color*=1.0-edge*.18;gl_FragColor=vec4(color,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const dome=new T.Mesh(domeGeometry,domeMaterial);dome.position.set(12,0,-34);dome.renderOrder=-10;root.add(dome);
  const fogBanks:T.Mesh[]=[];
  if(options.fireworks!==false){for(const [x,z,w] of [[56,-5,72],[-8,-54,58]]){const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0},night:{value:0}},vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float time;uniform float night;varying vec2 uv0;void main(){float edge=1.-smoothstep(.08,.5,length((uv0-.5)*vec2(1.,1.8)));float wisps=.55+.45*sin(uv0.x*19.+time*.035)*sin(uv0.y*13.-time*.022);float a=edge*wisps*(.035+.08*night);gl_FragColor=vec4(.66,.62,.82,a);}'});const fog=new T.Mesh(new T.PlaneGeometry(w,18),material);fog.rotation.x=-Math.PI/2;fog.position.set(x,.32,z);fog.renderOrder=-2;root.add(fog);fogBanks.push(fog);}}
  const sparkTex=createRadialTexture('rgba(255,255,255,1)','rgba(255,235,195,0.55)','rgba(255,200,140,0)');
  const haloTex=createRadialTexture('rgba(255,238,200,0.65)','rgba(210,185,245,0.22)','rgba(120,100,190,0)',128);
  const rng=random(714),positions=new Float32Array(6200*3),bandNormal=new T.Vector3(.58,.42,-.32).normalize(),bandU=new T.Vector3(0,1,0).cross(bandNormal).normalize(),bandV=bandNormal.clone().cross(bandU).normalize(),dir=new T.Vector3();
  for(let i=0;i<6200;i++){
    if(i<3600){const a=rng()*Math.PI*2,y=.06+rng()*.92,r=Math.sqrt(1-y*y);dir.set(Math.cos(a)*r,y,Math.sin(a)*r);}
    else{let tries=0;do{const a=rng()*Math.PI*2,spread=(rng()+rng()+rng()-1.5)*.20;dir.copy(bandU).multiplyScalar(Math.cos(a)).addScaledVector(bandV,Math.sin(a)).addScaledVector(bandNormal,spread+.12).normalize();}while(dir.y<.07&&++tries<8);if(dir.y<.07)dir.y=.07+rng()*.5;dir.normalize();}
    positions.set([dir.x*500+16,dir.y*500,dir.z*500-40],i*3);}
  const starsGeo=new T.BufferGeometry();starsGeo.setAttribute('position',new T.BufferAttribute(positions,3));
  const starsMat=new T.PointsMaterial({color:'#e4e6ff',map:sparkTex,alphaTest:.01,size:.36,sizeAttenuation:true,transparent:true,opacity:.86,depthWrite:false,fog:false});root.add(new T.Points(starsGeo,starsMat));
  const brightGeo=new T.BufferGeometry(),brightPositions=new Float32Array(180*3);
  for(let i=0;i<180;i++){const a=rng()*Math.PI*2,y=.12+rng()*.84,r=Math.sqrt(1-y*y)*480;brightPositions.set([Math.cos(a)*r+16,y*480,Math.sin(a)*r-40],i*3);}
  brightGeo.setAttribute('position',new T.BufferAttribute(brightPositions,3));
  const brightMat=new T.PointsMaterial({color:'#ffe8bc',map:sparkTex,alphaTest:.01,size:.62,transparent:true,opacity:.94,depthWrite:false,fog:false,toneMapped:false});root.add(new T.Points(brightGeo,brightMat));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!;
  c.fillStyle='#f5e3be';c.fillRect(0,0,256,256);
  for(let i=0;i<85;i++){c.fillStyle=`rgba(145,119,93,${.035+rng()*.1})`;c.beginPath();c.ellipse(rng()*256,rng()*256,2+rng()*17,2+rng()*13,rng()*3,0,Math.PI*2);c.fill();}
  const moonMap=new T.CanvasTexture(canvas);moonMap.colorSpace=T.SRGBColorSpace;
  const moonGeo=new T.SphereGeometry(8,24,16),moonMat=new T.MeshBasicMaterial({map:moonMap,color:'#ffebc6',fog:false,toneMapped:false});
  const moon=new T.Mesh(moonGeo,moonMat);moon.position.set(-28,110,-300);root.add(moon);moon.visible=options.moon!==false;
  const moonHaloMat=new T.SpriteMaterial({map:haloTex,color:'#ffdfa8',transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false});
  const moonHalo=new T.Sprite(moonHaloMat);moonHalo.position.copy(moon.position);moonHalo.scale.set(42,42,1);moonHalo.renderOrder=-9;root.add(moonHalo);moonHalo.visible=options.moon!==false;
  // Paper sky lanterns rising over the town, as in the project's key art: real 3D lanterns (one instanced draw) with a soft halo each.
  const lanternCount=84,lanternSeed=new Float32Array(lanternCount),lanternBase=new Float32Array(lanternCount*3),lanternHaloPos=new Float32Array(lanternCount*3),lanternHaloFade=new Float32Array(lanternCount);
  for(let i=0;i<lanternCount;i++){const a=rng()*Math.PI*2,r=34+rng()*190;lanternBase.set([16+Math.cos(a)*r,rng()*78,-40+Math.sin(a)*r],i*3);lanternSeed[i]=rng()*100;}
  const lanternGeo=(()=>{
    const paint=(g:T.BufferGeometry,shade:(y:number)=>T.Color)=>{const pos=g.getAttribute('position'),data=new Float32Array(pos.count*3);for(let k=0;k<pos.count;k++){const c=shade(pos.getY(k));data.set([c.r,c.g,c.b],k*3);}g.setAttribute('color',new T.BufferAttribute(data,3));return g;};
    const low=new T.Color('#fff0b0'),mid=new T.Color('#ffa834'),high=new T.Color('#e2501c'),tmp=new T.Color();
    const paper=(y:number)=>{const t=T.MathUtils.clamp((y+.45)/.95,0,1);return (t<.45?tmp.lerpColors(low,mid,t/.45):tmp.lerpColors(mid,high,(t-.45)/.55)).clone();};
    // Paper body, wider at the top, with a gathered crown, a bamboo ring and the flame cup.
    const body=paint(new T.CylinderGeometry(.44,.30,.82,12,3,true),paper);
    const crown=paint(new T.SphereGeometry(.44,12,5,0,Math.PI*2,0,Math.PI/2).scale(1,.42,1).translate(0,.41,0),paper);
    const ring=paint(new T.TorusGeometry(.30,.018,5,14).rotateX(Math.PI/2).translate(0,-.41,0),()=>new T.Color('#5a3418'));
    const flame=paint(new T.SphereGeometry(.09,8,6).scale(1,1.5,1).translate(0,-.30,0),()=>new T.Color('#fffbe0'));
    const merged=mergeGeometries([body,crown,ring,flame].map(g=>{g.deleteAttribute('uv');return g.index?g:g;}),false)!;return merged;
  })();
  const lanternMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false,toneMapped:false});
  const skyLanterns=new T.InstancedMesh(lanternGeo,lanternMat,lanternCount);skyLanterns.name='Rising paper sky lanterns';skyLanterns.frustumCulled=false;skyLanterns.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(skyLanterns);
  const lanternHaloGeo=new T.BufferGeometry();lanternHaloGeo.setAttribute('position',new T.BufferAttribute(lanternHaloPos,3).setUsage(T.DynamicDrawUsage));lanternHaloGeo.setAttribute('fade',new T.BufferAttribute(lanternHaloFade,1).setUsage(T.DynamicDrawUsage));
  const lanternHaloMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale:{value:600}},
    vertexShader:'attribute float fade;uniform float scale;varying float f;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(5.5*scale/max(1.0,-mv.z),3.0,120.0);f=fade;}',
    fragmentShader:'varying float f;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p)*4.0;float a=(exp(-r*3.2)*.34+exp(-r*14.0)*.22)*f;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.56,.16)*a,a);}'});
  const lanternHalos=new T.Points(lanternHaloGeo,lanternHaloMat);lanternHalos.frustumCulled=false;root.add(lanternHalos);
  const lanternDummy=new T.Object3D();
  function moveLanterns(time:number){
    for(let i=0;i<lanternCount;i++){
      const seed=lanternSeed[i],rise=(lanternBase[i*3+1]+time*(.5+(seed%1)*.5))%78,fade=T.MathUtils.smoothstep(rise,0,7)*(1-T.MathUtils.smoothstep(rise,64,78));
      const x=lanternBase[i*3]+Math.sin(time*.11+seed)*3.2,y=14+rise,z=lanternBase[i*3+2]+Math.cos(time*.09+seed*1.7)*3.2;
      lanternDummy.position.set(x,y,z);lanternDummy.rotation.set(Math.sin(time*.31+seed)*.09,seed+time*.05,Math.cos(time*.27+seed)*.09);lanternDummy.scale.setScalar((1.5+(seed*3.1%1)*1.5)*Math.max(.001,fade));lanternDummy.updateMatrix();skyLanterns.setMatrixAt(i,lanternDummy.matrix);
      lanternHaloPos[i*3]=x;lanternHaloPos[i*3+1]=y;lanternHaloPos[i*3+2]=z;lanternHaloFade[i]=fade*(.86+.14*Math.sin(time*3+seed*7));
    }
    skyLanterns.instanceMatrix.needsUpdate=true;lanternHaloGeo.attributes.position.needsUpdate=true;lanternHaloGeo.attributes.fade.needsUpdate=true;
  }
  moveLanterns(0);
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
    setPrewarm(active:boolean){root.visible=true;fireworks.forEach(f=>{f.points.visible=active&&options.fireworks!==false;});},
    update(time:number,motion:boolean,progress=1,frustum?:T.Frustum,inRoom=false,pixelHeight?:number,nightMix=0){
      root.visible=progress>.157;
      if(!root.visible)return;
      domeMaterial.uniforms.time.value=time;domeMaterial.uniforms.nightMix.value=nightMix;for(const fog of fogBanks){fog.material instanceof T.ShaderMaterial&&(fog.material.uniforms.time.value=time,fog.material.uniforms.night.value=nightMix);}
      starsMat.opacity=.12+nightMix*.68;brightMat.opacity=.18+nightMix*.72;moonHaloMat.opacity=.12+nightMix*.58;moon.visible=options.moon!==false&&nightMix>.04;moonHalo.visible=options.moon!==false&&nightMix>.04;
      if(!motion)return;
      skyLanterns.visible=lanternHalos.visible=!inRoom;if(!inRoom){lanternHaloMat.uniforms.scale.value=(pixelHeight||(typeof innerHeight==='number'?innerHeight:720))*.9;moveLanterns(time);}starsMat.opacity=(.12+nightMix*.68)+Math.sin(time*.24)*.025*nightMix;brightMat.opacity=(.18+nightMix*.72)+Math.sin(time*.17)*.035*nightMix;
      if(inRoom||options.fireworks===false){fireworks.forEach(f=>{f.points.visible=false;});return;}
      fireworks.forEach((f)=>{
        if(frustum&&!frustum.intersectsSphere(f.sphere)){f.points.visible=false;return;}
        const frame=fireworkFrame(time*f.speed,f.index);f.points.visible=frame.opacity>.001;f.mat.opacity=Math.min(.98,frame.opacity*(f.scale>2?1.25:1.1));if(!f.points.visible)return;
        const r=frame.radius*f.scale,dy=frame.y*(f.scale>2?1.5:1);
        f.directions.forEach((d,i)=>{f.data[i*3]=d.x*r;f.data[i*3+1]=dy+d.y*r;f.data[i*3+2]=d.z*r;});f.geo.attributes.position.needsUpdate=true;
      });
    },dispose(){root.removeFromParent();domeGeometry.dispose();domeMaterial.dispose();fogBanks.forEach(f=>{f.geometry.dispose();(f.material as T.Material).dispose();});starsGeo.dispose();starsMat.dispose();brightGeo.dispose();brightMat.dispose();moonGeo.dispose();moonMat.dispose();moonMap.dispose();moonHaloMat.dispose();sparkTex.dispose();haloTex.dispose();lanternGeo.dispose();lanternMat.dispose();lanternHaloGeo.dispose();lanternHaloMat.dispose();fireworks.forEach(f=>{f.geo.dispose();f.mat.dispose();});}};
}
