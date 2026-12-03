import * as T from 'three';

/** Quiet fictional atmosphere: drifting candle motes and ground mist, two draws. */
export function createNightAtmosphere(parent:T.Group){
 const root=new T.Group();root.name='Fictional evening mist and candle motes';parent.add(root);
 const centers=[[-46,12],[-46,26],[20.5,-51.5],[54,-32.5],[64.5,-21],[60,-18],[-57,11],[-35,11],[-37.3,-31.5],[55.0,-50.5],[85.2,-42.0]];
 function particles(mist:boolean){
  const count=mist?16:56,positions=new Float32Array(count*3),seeds=new Float32Array(count);
  for(let i=0;i<count;i++){const [x,z]=centers[i%centers.length],a=i*2.399,r=(.25+(i*17%31)/31)*(mist?3.5:4);positions.set([x+Math.cos(a)*r,mist?.12+(i%3)*.10:.45+(i%11)*.24,z+Math.sin(a)*r],i*3);seeds[i]=i*.731;}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('seed',new T.BufferAttribute(seeds,1));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},mist:{value:mist?1:0}},
   vertexShader:'attribute float seed;uniform float time;uniform float mist;varying float fade;void main(){vec3 p=position;p.x+=sin(time*.12+seed)*.38;p.z+=cos(time*.10+seed)*.30;p.y+=sin(time*.3+seed)*mix(.10,.025,mist);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=min(mix(60.0,1250.0,mist)/max(1.0,-mv.z),mix(5.0,100.0,mist));fade=mix(.40,.11,mist)*clamp((-mv.z-1.0)/3.0,0.0,1.0);}',
   fragmentShader:'uniform float mist;varying float fade;void main(){vec2 p=gl_PointCoord-.5;p.y*=mix(1.0,3.5,mist);float a=exp(-dot(p,p)*18.0)*fade;if(a<.004)discard;gl_FragColor=vec4(mix(vec3(1.0,.70,.28),vec3(.60,.70,.79),mist),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const points=new T.Points(geo,material);points.name=mist?'Low cemetery and courtyard mist':'Slow candle motes';root.add(points);return material;
 }
 const mist=particles(true),motes=particles(false);let elapsed=0,last=0;
 return {setVisible(v:boolean){root.visible=v;},update(time:number,motion:boolean){if(motion&&root.visible)elapsed+=Math.max(0,time-last);last=time;mist.uniforms.time.value=elapsed;motes.uniforms.time.value=elapsed;}};
}
