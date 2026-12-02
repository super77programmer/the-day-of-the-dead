import * as T from 'three';

/** Small, deterministic GPU-driven ambient particle fields for the living city. */
export function createAmbientMotion(parent:T.Object3D){
  const root=new T.Group();root.name='District ambient motion';parent.add(root);
  const fields:[string,[number,number,number],number,string][]=[
    ['plaza',[-8,4,-29],80,'#ffc653'],
    ['market',[34,3,-42],88,'#f79d39'],
    ['artisan-quarter',[57,3,-43],72,'#ffbf56'],
  ];
  const systems=fields.map(([name,center,count,color],district)=>{
    const positions=new Float32Array(count*3),seed=new Float32Array(count);
    for(let i=0;i<count;i++){
      const a=i*2.3999632297+district*.71,r=2.5+(i%13)*.27;
      positions.set([Math.cos(a)*r,(i%11)*.48,Math.sin(a)*r],i*3);seed[i]=(i*17.17+district*31.7)%Math.PI*2;
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('seed',new T.BufferAttribute(seed,1));
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0}},
      vertexShader:'attribute float seed;uniform float uTime;varying float alpha;varying float turn;void main(){vec3 p=position;p.x+=sin(uTime*.42+seed)*.42;p.z+=cos(uTime*.31+seed*1.7)*.28;p.y+=sin(uTime*.55+seed)*.12;vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(95.0/max(1.0,-mv.z),1.8,6.0);alpha=.30+.22*(.5+.5*sin(uTime*.8+seed*2.0));turn=seed;}',
      fragmentShader:`varying float alpha;varying float turn;void main(){vec2 q=gl_PointCoord-.5;float a=1.0-smoothstep(.16,.5,length(q));if(a<.02)discard;gl_FragColor=vec4(${new T.Color(color).r.toFixed(3)},${new T.Color(color).g.toFixed(3)},${new T.Color(color).b.toFixed(3)},a*alpha);}`});
    const points=new T.Points(geo,mat);points.name=`${name} instanced wind-driven marigold petals`;points.position.set(...center);points.frustumCulled=false;root.add(points);
    return {geo,mat,points};
  });
  // One low-count shader field above the shared cemetery altar; wisps rise and dissipate without lights.
  const count=28,pos=new Float32Array(count*3),seed=new Float32Array(count);
  for(let i=0;i<count;i++){pos.set([0,(i%14)*.12,0],i*3);seed[i]=i*2.399;}
  const smokeGeo=new T.BufferGeometry();smokeGeo.setAttribute('position',new T.BufferAttribute(pos,3));smokeGeo.setAttribute('seed',new T.BufferAttribute(seed,1));
  const smokeMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0}},vertexShader:'attribute float seed;uniform float uTime;varying float fade;void main(){float phase=mod(uTime*.34+seed*.159,1.0);vec3 p=position;p.x+=sin(uTime*.7+seed)*(.08+phase*.25);p.z+=cos(uTime*.55+seed)*(.06+phase*.2);p.y=phase*2.8;vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(52.0/max(1.0,-mv.z),1.2,4.5);fade=(1.0-phase)*.24;}',fragmentShader:'varying float fade;void main(){float r=length(gl_PointCoord-.5);float a=(1.0-smoothstep(.08,.5,r))*fade;if(a<.008)discard;gl_FragColor=vec4(.75,.73,.82,a);}' });
  const smoke=new T.Points(smokeGeo,smokeMat);smoke.name='Cemetery ofrenda incense smoke';smoke.position.set(54,2.2,-31.8);smoke.frustumCulled=false;root.add(smoke);
  return {update(time:number,motion:boolean){if(!motion)return;for(const s of systems)s.mat.uniforms.uTime.value=time;smokeMat.uniforms.uTime.value=time;},dispose(){for(const s of systems){s.geo.dispose();s.mat.dispose();}smokeGeo.dispose();smokeMat.dispose();root.removeFromParent();}};
}
