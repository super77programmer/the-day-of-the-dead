import * as T from 'three';
import {random} from './materials';
import {terrainHeight} from './terrain.mjs';

/**
 * The far view from the living town, after the project's key art: hillside villages picked out in
 * candle-light and a marigold bridge used during the crossing.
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
  // Keep the crossing bridge without the floating city in the Living World sky.
  const city=new T.Vector3(64,128,-430);
  const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3(),tint=new T.Color();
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
  return {root,setCrossing(active:boolean){skyCity.visible=active;},update(time:number,height:number){material.uniforms.time.value=time;material.uniforms.scale.value=height*.9;},
    dispose(){root.removeFromParent();geometry.dispose();skyGeometry.dispose();material.dispose();ribbon.dispose();bridgeMat.dispose();archGeo.dispose();(arches.material as T.Material).dispose();}};
}
