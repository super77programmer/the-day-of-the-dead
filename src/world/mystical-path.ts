import * as T from 'three';
import {marigoldRoute, marigoldWidth} from './marigold-path.mjs';

/** A small, self-lit effect: no added lights, textures, or postprocessing passes. */
export function createMysticalPath(parent:T.Group) {
  const root = new T.Group();
  root.name = 'Ground light path to the skull';
  parent.add(root);
  const curve = new T.CatmullRomCurve3(marigoldRoute.map(p => new T.Vector3(...p as [number,number,number])), false, 'centripetal');
  const segments = 200, positions:number[] = [], uvs:number[] = [], indices:number[] = [];
  const point = new T.Vector3(), tangent = new T.Vector3(), across = new T.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, point); curve.getTangentAt(t, tangent);
    point.y = Math.max(.065, point.y);
    across.set(-tangent.z, 0, tangent.x).normalize();
    const width = marigoldWidth(point.z);
    for (const side of [-1, 1]) {
      positions.push(point.x + across.x * width * side, point.y, point.z + across.z * width * side);
      uvs.push((side + 1) / 2, t);
    }
    if (i < segments) {const a = i * 2; indices.push(a, a+2, a+1, a+1, a+2, a+3);}
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); geometry.setIndex(indices);
  const uniforms = {time:{value:0}, strength:{value:1}};
  const ribbonMaterial = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, side:T.DoubleSide,
    blending:T.AdditiveBlending, toneMapped:false,
    vertexShader:`varying vec2 pathUV;
      void main(){pathUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 pathUV; uniform float time; uniform float strength;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        float x=pathUV.x*2.0-1.0; float v=pathUV.y;
        float edge=pow(max(0.0,1.0-x*x),2.8);
        float wave=sin(v*77.0-time*1.1)*.16+sin(v*39.0+time*.3)*.09;
        float threads=pow(.5+.5*cos((x-wave)*48.0+sin(v*86.0-time)*1.6),15.0);
        float pulse=pow(.5+.5*cos(v*62.0-time*2.4),9.0);
        vec2 tile=vec2(pathUV.x*34.0,v*790.0+time*1.4);
        float petals=step(.83,hash(floor(tile)))*(1.0-smoothstep(.15,.47,length(fract(tile)-.5)));
        float ends=smoothstep(0.0,.035,v)*(1.0-smoothstep(.975,1.0,v));
        float alpha=edge*(.19+threads*.52+pulse*.35+petals*.85)*ends*strength;
        vec3 gold=mix(vec3(1.0,.27,.025),vec3(1.0,.78,.25),threads*.5+pulse*.4);
        gl_FragColor=vec4(gold,alpha);
        #include <colorspace_fragment>
      }`,
  });
  const ribbon = new T.Mesh(geometry, ribbonMaterial);
  ribbon.name = 'Soft flowing golden threads'; root.add(ribbon);

  const count = 300, motes:number[] = [], directions:number[] = [], seeds:number[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i + .5) / count;
    curve.getPointAt(t, point); curve.getTangentAt(t, tangent);
    const width = marigoldWidth(point.z), seed = i * 2.399963;
    const offset = Math.sin(seed) * width * .82;
    across.set(-tangent.z, 0, tangent.x).normalize();
    motes.push(point.x + across.x * offset, Math.max(.08, point.y) + .04 + (i % 7) * .045, point.z + across.z * offset);
    directions.push(tangent.x, tangent.y, tangent.z); seeds.push(seed);
  }
  const moteGeometry = new T.BufferGeometry();
  moteGeometry.setAttribute('position', new T.Float32BufferAttribute(motes, 3));
  moteGeometry.setAttribute('flow', new T.Float32BufferAttribute(directions, 3));
  moteGeometry.setAttribute('seed', new T.Float32BufferAttribute(seeds, 1));
  const moteMaterial = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, blending:T.AdditiveBlending, toneMapped:false,
    vertexShader:`attribute vec3 flow; attribute float seed; uniform float time;
      varying float glow;
      void main(){float phase=fract(seed*.13+time*.13);
        vec3 p=position+flow*(phase-.5)*.65;
        p.y+=sin(time*.8+seed)*.035;
        vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(42.0/max(1.0,-mv.z),1.0,5.0);
        glow=(.35+.65*sin(phase*3.14159))*(.65+.35*sin(seed+time));}`,
    fragmentShader:`uniform float strength;varying float glow;
      void main(){vec2 p=gl_PointCoord-.5;float a=exp(-dot(p,p)*20.0)*glow*strength;
        if(a<.01)discard;gl_FragColor=vec4(1.0,.62,.12,a);
        #include <colorspace_fragment>
      }`,
  });
  const sparks = new T.Points(moteGeometry, moteMaterial);
  sparks.name = 'Marigold sparks flowing toward the skull';
  // Shader offsets stay within this expanded native culling envelope.
  moteGeometry.computeBoundingSphere(); moteGeometry.boundingSphere!.radius += 1;
  root.add(sparks);
  const petalGeometry=new T.SphereGeometry(1,5,3),petalMaterial=new T.MeshBasicMaterial({color:0xffffff});
  const petals=new T.InstancedMesh(petalGeometry,petalMaterial,1800),dummy=new T.Object3D();
  const colors=['#ffa22f','#ffbf43','#f78c19','#ffd16b'].map(color=>new T.Color(color));
  for(let i=0;i<petals.count;i++){
    const t=(i+.5)/petals.count;curve.getPointAt(t,point);curve.getTangentAt(t,tangent);across.set(-tangent.z,0,tangent.x).normalize();
    const spread=Math.sin(i*47.13)*marigoldWidth(point.z)*(.2+(i%13)/16);
    dummy.position.set(point.x+across.x*spread,.081+(i%4)*.004,point.z+across.z*spread);
    dummy.rotation.set(0,i*2.399,.08*Math.sin(i));dummy.scale.set(.045+(i%5)*.010,.009,.025+(i%4)*.007);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);petals.setColorAt(i,colors[i%4]);
  }
  petals.name='Luminous marigold petal carpet toward the skull';petals.computeBoundingSphere();root.add(petals);
  let elapsed = 0, last = 0;
  return {update(time:number, motion:boolean, camera:T.Vector3) {
    if (motion) elapsed += Math.max(0, time-last);
    last=time; uniforms.time.value=elapsed;
    root.visible = camera.x > -12 && camera.x < 12 && camera.z > -.8;
  }};
}
