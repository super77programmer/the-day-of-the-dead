import * as T from 'three';
import {random} from './materials';
import {terrainHeight} from './terrain.mjs';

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
  // The sky city: tiers of towers and spires above the far hills.
  const city=new T.Vector3(64,150,-420),towerCount=150,towers=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:'#2a1c58',fog:false}),towerCount),spires=new T.InstancedMesh(new T.ConeGeometry(.6,1,6),new T.MeshBasicMaterial({color:'#4a2a86',fog:false}),towerCount);
  const m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3();
  for(let i=0;i<towerCount;i++){
    const a=rng()*Math.PI*2,r=Math.pow(rng(),.7)*74,tier=1-r/74,w=5+rng()*8,h=10+tier*62*(.5+rng()*.6),x=city.x+Math.cos(a)*r,z=city.z+Math.sin(a)*r*.5,base=city.y-16+tier*26;
    p.set(x,base+h/2,z);s.set(w,h,w);m.compose(p,q,s);towers.setMatrixAt(i,m);
    p.set(x,base+h+w*.9,z);s.set(w*1.05,w*1.8+tier*10,w*1.05);m.compose(p,q,s);spires.setMatrixAt(i,m);
    const windows=6+Math.floor(tier*22);
    for(let k=0;k<windows;k++){lights.push(x+(rng()-.5)*w,base+rng()*h,z+w*.55);const c=warm[Math.floor(rng()*warm.length)];tints.push(c.r,c.g,c.b);}
  }
  towers.frustumCulled=spires.frustumCulled=false;root.add(towers,spires);
  // The marigold bridge: a glowing ribbon from the edge of town up to the city gate.
  const curve=new T.CatmullRomCurve3([new T.Vector3(58,16,-176),new T.Vector3(60,34,-226),new T.Vector3(62,66,-286),new T.Vector3(63,104,-346),new T.Vector3(64,136,-402)]);
  const ribbon=new T.TubeGeometry(curve,48,3.4,6,false);
  const bridge=new T.Mesh(ribbon,new T.MeshBasicMaterial({color:'#ff9a26',fog:false,toneMapped:false}));bridge.name='Distant marigold bridge';
  // Re-fit the squashed ribbon to the curve's true heights so only its thickness is flattened.
  const pos=ribbon.getAttribute('position'),frames=48,ring=7;
  for(let i=0;i<=frames;i++){const centre=curve.getPoint(i/frames);for(let k=0;k<ring;k++){const index=i*ring+k,a=k/6*Math.PI*2,side=Math.cos(a)*3.4,lift=Math.sin(a)*.5;const tangent=curve.getTangent(i/frames),across=new T.Vector3(tangent.z,0,-tangent.x).normalize();pos.setXYZ(index,centre.x+across.x*side,centre.y+lift,centre.z+across.z*side);}
    for(let k=0;k<3;k++){const side=(rng()-.5)*5;lights.push(centre.x+side,centre.y+.9,centre.z);tints.push(1,.82,.45);}}
  pos.needsUpdate=true;root.add(bridge);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(lights,3));geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,uniforms:{time:{value:0},scale:{value:600}},
    vertexShader:'uniform float time;uniform float scale;varying vec3 tint;varying float twinkle;void main(){tint=color;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(2.6*scale/max(1.0,-mv.z),1.6,7.0);twinkle=.72+.28*sin(time*1.7+position.x*.37+position.z*.21);}',
    fragmentShader:'varying vec3 tint;varying float twinkle;void main(){vec2 c=gl_PointCoord-.5;float a=exp(-dot(c,c)*14.0)*twinkle;if(a<.02)discard;gl_FragColor=vec4(tint*a,a);}'});
  const points=new T.Points(geometry,material);points.name='Distant candle-lit windows';points.frustumCulled=false;root.add(points);
  return {root,update(time:number,height:number){material.uniforms.time.value=time;material.uniforms.scale.value=height*.9;},
    dispose(){root.removeFromParent();geometry.dispose();material.dispose();ribbon.dispose();(bridge.material as T.Material).dispose();towers.geometry.dispose();(towers.material as T.Material).dispose();spires.geometry.dispose();(spires.material as T.Material).dispose();}};
}
