import * as T from 'three';
import {box,calavera,cylinder,sign} from './objects';
import {pomScatter} from './flora';
import type {Palette} from './materials';
import {townGate} from './town-gate.mjs';

export function buildTownGateway(statics:T.Group,details:T.Group,p:Palette){
 const gate=new T.Group();gate.name='Cantera gateway · town entrance';statics.add(gate);
 const [crestX,crestY,crestZ]=townGate.crest;
 const portalRadius=townGate.opening[1],spring=2.55,depth=townGate.depth;
 for(const side of [-1,1]){
  const x=side*(portalRadius+.32);
  box(gate,p.ochre,x,1.25,0,.64,2.50,depth).userData.solid='Town gate pier';
  box(gate,p.stone,x,.16,0,.82,.32,depth+.20);
  box(gate,p.dark,x-side*.255,1.22,depth/2+.018,.13,2.18,.044);
  box(gate,p.iron,side*3.42,2.24,2.9,.085,4.48,.085);
  box(gate,p.cream,x,2.49,0,.78,.20,depth+.10);
  box(gate,p.ochre,side*3.56,1.30,0,1.54,2.60,.64).userData.solid='Town gate flank';
  box(gate,p.terra,side*3.56,2.64,0,1.64,.16,.77);
  box(gate,p.iron,x,1.97,.64,.06,.06,.40);
  box(gate,p.iron,x,1.81,.81,.06,.33,.06);
  box(gate,p.window,x,1.68,.81,.26,.39,.24);
  for(const dx of [-.14,.14])for(const dz of [-.13,.13])box(gate,p.iron,x+dx,1.68,.81+dz,.023,.46,.023);
  box(gate,p.iron,x,1.905,.81,.34,.06,.32);
  box(gate,p.iron,x,1.47,.81,.34,.07,.32);
 }
 // A stone arch with individual joints and an open sightline along the street.
 for(let i=0;i<15;i++){
  const a=Math.PI*(i+.5)/15;
  const x=Math.cos(a)*2.48,y=spring+Math.sin(a)*1.62;
  const stone=box(gate,i===7?p.gold:i%3===0?p.wall:p.cream,x,y,0,.53,.35,depth);
  stone.rotation.z=Math.atan2(1.62*Math.cos(a),-2.48*Math.sin(a));
 }
 box(gate,p.terra,0,4.49,0,1.62,.15,depth+.10);
 box(gate,p.stone,0,4.36,0,1.40,.14,depth);
 const crest=calavera(p,true);
 crest.name='Town gateway calavera';crest.position.set(crestX,crestY,crestZ);crest.scale.setScalar(.43);details.add(crest);
 // Short retaining planters and marigold borders lead to the entrance at walking height.
 for(const side of [-1,1]){
  box(gate,p.stone,side*2.36,.18,4.6,.56,.36,5.4).userData.solid='Entrance flower bed';
  box(gate,p.terra,side*2.36,.36,4.6,.58,.09,5.48);
  for(const z of [2.0,4.65,7.28]){
   cylinder(gate,p.iron,side*2.66,.56,z,.035,1.10);
   box(gate,p.window,side*2.66,1.12,z,.16,.24,.16);
   box(gate,p.iron,side*2.66,1.245,z,.24,.06,.24);
  }
 }
 box(gate,p.stone,0,-.035,4.25,4.06,.08,8.5);
 for(let i=0;i<12;i++){
  const z=.45+i*.66;
  for(const side of [-1,1])box(gate,i%2?p.terra:p.cream,side*1.92,.015,z,.16,.022,.42);
 }
 pomScatter(gate,[p.orange,p.yellow,p.pink],Array.from({length:52},(_,i)=>[(i%2?1:-1)*(2.35+Math.sin(i*1.4)*.14),.43,2.1+(i>>1)*.19] as [number,number,number]),.16);
 pomScatter(gate,[p.orange,p.gold,p.yellow],Array.from({length:26},(_,i)=>[
  (i%2===0?-1:1)*(2.20+((i>>1)%4)*.115),
  .52+Math.sin(i*2.2)*.085,
  .66+Math.floor((i>>1)/4)*.17
 ] as [number,number,number]),.20);
 if(typeof document!=='undefined')sign(gate,'BIENVENIDOS',0,3.86,.59,1.24,.28);
 return crest;
}

/** Static opening dressing: one draw each for paper, cord, light pools and sky.
 * Light pools are baked falloffs, not shadow-casting lights or screen effects. */
export function buildGateOpening(parent:T.Group){
 const root=new T.Group();root.name='Town opening · dusk and practical light';parent.add(root);
 const palette=['#e99439','#b94d76','#3d9d91','#d39f52'].map(color=>new T.Color(color));
 const paper:number[]=[],colors:number[]=[],cord:number[]=[];
 const triangle=(a:number[],b:number[],c:number[],tint:T.Color)=>{
  paper.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b);
 };
 for(const [z,span,height] of [[2.9,3.42,4.42],[-2.9,3.9,4.9],[-8.8,3.9,4.82]]){
  const sag=(x:number)=>height-.39*(1-(x/span)**2)+.10*x/span;
  const step=span*2/16;
  for(let i=0;i<16;i++){
   const left=-span+i*step,right=left+step;
   cord.push(left,sag(left),z,right,sag(right),z);
   if(i===0||i===15)continue;
   const x=(left+right)/2,y=sag(x),w=.15,h=.31,c=palette[(i+Math.round(z*2)+40)%palette.length];
   // Cutout centre with four panels; drawn from either side of the street.
   const topL=[x-w,y,z],topR=[x+w,y,z],bottomL=[x-w,y-h,z+.065],bottomR=[x+w,y-h,z+.065];
   const holeT=[x,y-.082,z+.016],holeR=[x+.068,y-.16,z+.032],holeB=[x,y-.235,z+.048],holeL=[x-.068,y-.16,z+.032];
   triangle(topL,topR,holeT,c);triangle(topR,holeR,holeT,c);
   triangle(topR,bottomR,holeR,c);triangle(bottomR,holeB,holeR,c);
   triangle(bottomR,bottomL,holeB,c);triangle(bottomL,holeL,holeB,c);
   triangle(bottomL,topL,holeL,c);triangle(topL,holeT,holeL,c);
  }
 }
 const textile=new T.BufferGeometry();textile.setAttribute('position',new T.Float32BufferAttribute(paper,3));
 textile.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 root.add(new T.Mesh(textile,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
 const strings=new T.BufferGeometry();strings.setAttribute('position',new T.Float32BufferAttribute(cord,3));
 root.add(new T.LineSegments(strings,new T.LineBasicMaterial({color:'#70534a'})));
 const texSize=32,data=new Uint8Array(texSize**2*4);
 for(let y=0;y<texSize;y++)for(let x=0;x<texSize;x++){
  const r=Math.hypot((x+.5)/texSize*2-1,(y+.5)/texSize*2-1);
  data.set([255,160,79,Math.round(255*Math.max(0,1-r*r)**3)],(y*texSize+x)*4);
 }
 const map=new T.DataTexture(data,texSize,texSize);map.colorSpace=T.SRGBColorSpace;
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
 const sources=[[-2,2,1.65],[2,2,1.65],[-2,4.65,1.75],[2,4.65,1.75],[-2,7.28,1.7],[2,7.28,1.7],[-2.1,-5.5,2.2],[2.1,-5.5,2.2],[-2.3,-10.5,2.8],[2.3,-10.5,2.8],
  [-2.32,2.3,1.05], [2.32,2.3,1.05]];
 const light=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const pools=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),light,sources.length);
 const matrix=new T.Matrix4();
 sources.forEach(([x,z,size],i)=>pools.setMatrixAt(i,matrix.makeScale(size*1.3,1,size).setPosition(x,i>=10?.42:z>0?.04:.047,z)));
 pools.computeBoundingSphere();root.add(pools);
 const dusk=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,transparent:true,
  uniforms:{weight:{value:1},warm:{value:new T.Color('#b26b53')},violet:{value:new T.Color('#403150')},blue:{value:new T.Color('#0b1030')}},
  vertexShader:'varying vec3 sky; void main(){sky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 sky; uniform float weight;uniform vec3 warm;uniform vec3 violet;uniform vec3 blue;
  void main(){vec3 d=normalize(sky);float h=max(d.y,0.);vec3 c=mix(violet,blue,smoothstep(.04,.52,h));
  c=mix(c,warm,(1.-smoothstep(.0,.20,h))*smoothstep(.05,.93,-d.z)*.76);
  gl_FragColor=vec4(c,weight);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 });
 const sky=new T.Mesh(new T.SphereGeometry(170,20,12),dusk);sky.renderOrder=-15;root.add(sky);
 const hazeMaterial=new T.MeshBasicMaterial({color:'#b68880',map,transparent:true,depthWrite:false,opacity:.13});
 // A local veil behind the arch, with soft edges and foreground occlusion.
 const haze=new T.Mesh(new T.PlaneGeometry(10,6),hazeMaterial);
 haze.position.set(0,1.65,-13.2);root.add(haze);
 return {update(camera:T.Vector3,active:boolean){
  const inEntrance=active&&camera.z>-19&&camera.z<22&&Math.abs(camera.x)<14&&camera.y<5;
  root.visible=inEntrance;if(!inEntrance)return;
  dusk.uniforms.weight.value=T.MathUtils.smoothstep(camera.z,-19,-8);
  hazeMaterial.opacity=.13*T.MathUtils.smoothstep(camera.z,-11,-5);
 }};
}
