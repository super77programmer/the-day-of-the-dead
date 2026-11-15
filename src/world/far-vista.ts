import * as T from 'three';
import {random} from './materials';
import {terrainHeight} from './terrain.mjs';

/**
 * The far view from the living town, after the project's key art: hillside villages picked out in
 * candle-light. The lantern ascent belongs to the separate crossing scene.
 */
export function createFarVista(parent:T.Object3D){
  const root=new T.Group();root.name='Distant hill villages';parent.add(root);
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
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(lights,3));geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,uniforms:{time:{value:0},scale:{value:600}},
    vertexShader:'uniform float time;uniform float scale;varying vec3 tint;varying float twinkle;void main(){tint=color;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(2.6*scale/max(1.0,-mv.z),1.6,7.0);twinkle=.72+.28*sin(time*1.7+position.x*.37+position.z*.21);}',
    fragmentShader:'varying vec3 tint;varying float twinkle;void main(){vec2 c=gl_PointCoord-.5;float a=exp(-dot(c,c)*14.0)*twinkle;if(a<.02)discard;gl_FragColor=vec4(tint*a,a);}'});
  const points=new T.Points(geometry,material);points.name='Distant candle-lit windows';points.frustumCulled=false;root.add(points);
  return {root,update(time:number,height:number){material.uniforms.time.value=time;material.uniforms.scale.value=height*.9;},
    dispose(){root.removeFromParent();geometry.dispose();material.dispose();}};
}
