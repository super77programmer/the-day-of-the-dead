import * as T from 'three';
import {random} from './materials';
import {terrainHeight} from './terrain.mjs';
import {createFacadeMaterial} from './architecture';

/**
 * The far view from the living town, after the project's key art: hillside villages picked out in
 * candle-light, and a marigold bridge climbing to a glowing city in the sky. Four draw calls, no shadows.
 */
export function createFarVista(parent:T.Object3D){
  const root=new T.Group();root.name='Distant hill villages and the sky city';parent.add(root);
  const rng=random(4471);
  // Hill villages: clusters of warm windows sitting on the terrain.
  const lights:number[]=[],tints:number[]=[],warm=[new T.Color('#ffc46a'),new T.Color('#ff9a3c'),new T.Color('#ffe2a6'),new T.Color('#ff7fb0')];
  for(let village=0;village<34;village++){
    const angle=rng()*Math.PI*2,reach=150+rng()*380,cx=12+Math.cos(angle)*reach,cz=-34+Math.sin(angle)*reach,spread=14+rng()*30,houses=30+Math.floor(rng()*70);
    for(let i=0;i<houses;i++){
      const a=rng()*Math.PI*2,r=Math.sqrt(rng())*spread,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.7,y=terrainHeight(x,z)+.8+rng()*2.6;
      lights.push(x,y,z);const c=warm[Math.floor(rng()*warm.length)];tints.push(c.r,c.g,c.b);
    }
  }
  const villageLightCount=lights.length;
  const skyCity=new T.Group();skyCity.name='Afterlife distant city and bridge';skyCity.visible=false;root.add(skyCity);
  // The sky city: a hill of storeyed, lit houses rising in tiers to a domed summit, as in the key art.
  // One instanced draw for every house front (windows are drawn by the façade material), one each for domes and spires.
  const city=new T.Vector3(64,128,-430),reach=96;
  const facade=createFacadeMaterial({fog:false,glow:1.7,haze:'#ff8a3c',hazeAmount:.2}),crownMat=new T.MeshBasicMaterial({color:'#ffffff',fog:false});
  const houseCount=230,towers=new T.InstancedMesh(new T.BoxGeometry(1,1,1),facade,houseCount*2),domes=new T.InstancedMesh(new T.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2),crownMat,houseCount),spires=new T.InstancedMesh(new T.ConeGeometry(1,1,8),crownMat,houseCount);
  const paints=['#c85a8a','#e0963c','#3a9aa6','#7a56c2','#d8643c','#4a72c8','#e6b04a'].map(c=>new T.Color(c)),crowns=['#ffc45a','#ff8fb8','#6fe0d6','#ffe2a0'].map(c=>new T.Color(c)),dusk=new T.Color('#3a2a7a');
  const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),tint=new T.Color();
  let boxes=0,domeCount=0,spireCount=0;
  for(let i=0;i<houseCount;i++){
    const a=rng()*Math.PI*2,r=Math.pow(rng(),.62)*reach,tier=1-r/reach,depth=Math.sin(a)*r*.55;
    const w=7+rng()*9,h=(16+tier*46)*(.6+rng()*.7),x=city.x+Math.cos(a)*r,z=city.z+depth,base=city.y-22+tier*tier*58+tier*14;
    // Houses at the back are cooler and dimmer than those in front: aerial perspective inside the city itself.
    const near=T.MathUtils.clamp(.5+depth/(reach*1.1),0,1);
    tint.copy(paints[Math.floor(rng()*paints.length)]).multiplyScalar(.5+rng()*.2).lerp(dusk,.55*(1-near));
    p.set(x,base+h/2,z);s.set(w,h,w*.9);m.compose(p,q,s);towers.setMatrixAt(boxes,m);towers.setColorAt(boxes++,tint);
    tint.copy(crowns[i%4]).multiplyScalar(.5+near*.3);
    p.set(x,base+h+.6,z);s.set(w*1.12,1.2,w);m.compose(p,q,s);towers.setMatrixAt(boxes,m);towers.setColorAt(boxes++,tint);
    if(i%3===0){p.set(x,base+h+1.2,z);s.set(w*.46,w*.5,w*.46);m.compose(p,q,s);domes.setMatrixAt(domeCount,m);domes.setColorAt(domeCount++,tint);}
    else if(i%3===1){const sh=w*1.5+tier*16;p.set(x,base+h+1.2+sh/2,z);s.set(w*.34,sh,w*.34);m.compose(p,q,s);spires.setMatrixAt(spireCount,m);spires.setColorAt(spireCount++,tint);}
    for(let k=0;k<3;k++){lights.push(x+(rng()-.5)*w,base+h+1+rng()*3,z+w*.5);const c=warm[Math.floor(rng()*warm.length)];tints.push(c.r,c.g,c.b);}
  }
  towers.count=boxes;domes.count=domeCount;spires.count=spireCount;
  for(const batch of [towers,domes,spires]){batch.frustumCulled=false;batch.instanceMatrix.needsUpdate=true;if(batch.instanceColor)batch.instanceColor.needsUpdate=true;skyCity.add(batch);}
  // A warm bloom of light behind and beneath the city separates it from the night sky and gives it scale.
  const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=256;const hc=haloCanvas.getContext('2d')!;
  const gradient=hc.createRadialGradient(128,128,0,128,128,128);gradient.addColorStop(0,'rgba(255,196,110,.95)');gradient.addColorStop(.3,'rgba(255,128,70,.5)');gradient.addColorStop(.62,'rgba(214,70,150,.2)');gradient.addColorStop(1,'rgba(120,60,200,0)');hc.fillStyle=gradient;hc.fillRect(0,0,256,256);
  const haloMap=new T.CanvasTexture(haloCanvas);haloMap.colorSpace=T.SRGBColorSpace;
  const haloMat=new T.MeshBasicMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.55}),haloGeo=new T.PlaneGeometry(1,1);
  const halo=new T.Mesh(haloGeo,haloMat);halo.position.set(city.x,city.y+26,city.z-70);halo.scale.set(520,300,1);halo.renderOrder=-1;skyCity.add(halo);
  const mist=new T.Mesh(haloGeo,haloMat);mist.position.set(city.x,city.y-26,city.z+62);mist.scale.set(380,70,1);skyCity.add(mist);
  // The marigold bridge: a glowing causeway from the hills behind the town up to the city gate, with arches along it.
  const start=new T.Vector3(57,terrainHeight(57,-150)+2,-150);
  const curve=new T.CatmullRomCurve3([start,new T.Vector3(58,start.y+10,-196),new T.Vector3(60,54,-262),new T.Vector3(62,88,-330),new T.Vector3(64,city.y-10,city.z+58)]);
  const frames=64,ring=5,ribbon=new T.BufferGeometry(),ribbonPos=new Float32Array((frames+1)*ring*3),ribbonColor=new Float32Array((frames+1)*ring*3),index:number[]=[];
  const across=new T.Vector3(),centre=new T.Vector3(),tangent=new T.Vector3(),edge=new T.Color('#ff7a12'),core=new T.Color('#ffd070');
  for(let i=0;i<=frames;i++){
    const u=i/frames;curve.getPoint(u,centre);curve.getTangent(u,tangent);across.set(tangent.z,0,-tangent.x).normalize();
    const half=5.2-u*1.2;
    for(let k=0;k<ring;k++){
      const side=(k/(ring-1)-.5)*2,n=(i*ring+k)*3;
      ribbonPos[n]=centre.x+across.x*side*half;ribbonPos[n+1]=centre.y-Math.abs(side)*.7;ribbonPos[n+2]=centre.z+across.z*side*half;
      tint.copy(core).lerp(edge,Math.abs(side)).multiplyScalar(.75+.25*Math.sin(i*1.9+k));ribbonColor[n]=tint.r;ribbonColor[n+1]=tint.g;ribbonColor[n+2]=tint.b;
    }
    if(i<frames)for(let k=0;k<ring-1;k++){const a=i*ring+k,b=a+ring;index.push(a,b,a+1,a+1,b,b+1);}
    for(const side of [-1,1]){lights.push(centre.x+across.x*side*half,centre.y+1.4,centre.z+across.z*side*half);tints.push(1,.86,.5);}
    for(let k=0;k<2;k++){const side=(rng()-.5)*1.6;lights.push(centre.x+across.x*side*half,centre.y+.5,centre.z+across.z*side*half);tints.push(1,.7,.3);}
  }
  ribbon.setAttribute('position',new T.BufferAttribute(ribbonPos,3));ribbon.setAttribute('color',new T.BufferAttribute(ribbonColor,3));ribbon.setIndex(index);
  const bridgeMat=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide});
  const bridge=new T.Mesh(ribbon,bridgeMat);bridge.name='Distant marigold bridge';bridge.frustumCulled=false;skyCity.add(bridge);
  // Flower arches stride up the bridge; they shrink with distance, which is what gives the climb its depth.
  const archGeo=new T.TorusGeometry(1,.09,5,14,Math.PI),arches=new T.InstancedMesh(archGeo,new T.MeshBasicMaterial({color:'#ffb23a',fog:false,toneMapped:false}),14);
  for(let i=0;i<14;i++){const u=.04+i/14*.92;curve.getPoint(u,centre);curve.getTangent(u,tangent);const half=5.4-u*1.2;p.copy(centre);q.setFromRotationMatrix(m.lookAt(centre,centre.clone().add(tangent.setY(0)),T.Object3D.DEFAULT_UP));s.set(half,half*1.25,half);m.compose(p,q,s);arches.setMatrixAt(i,m);}
  q.identity();arches.frustumCulled=false;skyCity.add(arches);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(lights.slice(0,villageLightCount),3));geometry.setAttribute('color',new T.Float32BufferAttribute(tints.slice(0,villageLightCount),3));
  const skyGeometry=new T.BufferGeometry();skyGeometry.setAttribute('position',new T.Float32BufferAttribute(lights.slice(villageLightCount),3));skyGeometry.setAttribute('color',new T.Float32BufferAttribute(tints.slice(villageLightCount),3));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,uniforms:{time:{value:0},scale:{value:600}},
    vertexShader:'uniform float time;uniform float scale;varying vec3 tint;varying float twinkle;void main(){tint=color;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(2.6*scale/max(1.0,-mv.z),1.6,7.0);twinkle=.72+.28*sin(time*1.7+position.x*.37+position.z*.21);}',
    fragmentShader:'varying vec3 tint;varying float twinkle;void main(){vec2 c=gl_PointCoord-.5;float a=exp(-dot(c,c)*14.0)*twinkle;if(a<.02)discard;gl_FragColor=vec4(tint*a,a);}'});
  const points=new T.Points(geometry,material);points.name='Distant candle-lit windows';points.frustumCulled=false;root.add(points);
  const skyPoints=new T.Points(skyGeometry,material);skyPoints.name='Afterlife distant lights';skyPoints.frustumCulled=false;skyCity.add(skyPoints);
  return {root,setCrossing(active:boolean){skyCity.visible=active;},update(time:number,height:number){material.uniforms.time.value=time;material.uniforms.scale.value=height*.9;facade.uniforms.time.value=time;},
    dispose(){root.removeFromParent();geometry.dispose();skyGeometry.dispose();material.dispose();ribbon.dispose();bridgeMat.dispose();facade.dispose();crownMat.dispose();haloMap.dispose();haloMat.dispose();haloGeo.dispose();archGeo.dispose();(arches.material as T.Material).dispose();for(const batch of [towers,domes,spires])batch.geometry.dispose();}};
}
