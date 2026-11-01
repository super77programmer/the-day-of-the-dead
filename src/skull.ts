import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {portalFrame} from './portal-frames.mjs';

export type SkullPortal={setProgress:(p:number)=>void;setMotion:(moving:boolean)=>void;tick:(time:number)=>void;dispose:()=>void};

export function createSkullPortal(host:HTMLElement):SkullPortal|null{
  let renderer:THREE.WebGLRenderer;
  try{if(new URLSearchParams(location.search).has('no3d'))return null;renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});}catch{return null;}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  host.replaceChildren(renderer.domElement);host.dataset.renderer='webgl';
  const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(38,1,.006,80);
  const skull=new THREE.Group();scene.add(skull);
  const owned=new Set<THREE.BufferGeometry|THREE.Material|THREE.Texture>();
  const own=<T extends THREE.BufferGeometry|THREE.Material|THREE.Texture>(item:T):T=>{owned.add(item);return item;};
  const ivory=own(new THREE.MeshPhysicalMaterial({color:0xf3e1c4,roughness:.34,metalness:.05,clearcoat:.55,clearcoatRoughness:.3}));
  const gold=own(new THREE.MeshStandardMaterial({color:0xe4a83e,roughness:.29,metalness:.64}));
  const rose=own(new THREE.MeshPhysicalMaterial({color:0xc34779,roughness:.3,metalness:.12,clearcoat:.7}));
  const teal=own(new THREE.MeshStandardMaterial({color:0x4e8e81,roughness:.38,metalness:.22}));
  const dark=own(new THREE.MeshStandardMaterial({color:0x200d24,roughness:.85}));
  const sphere=own(new THREE.SphereGeometry(1,24,16));
  const bead=(x:number,y:number,z:number,size:number,material:THREE.Material=gold,parent:THREE.Object3D=skull)=>{const mesh=new THREE.Mesh(sphere,material);mesh.position.set(x,y,z);mesh.scale.setScalar(size);parent.add(mesh);return mesh;};
  const face=new THREE.Shape();face.moveTo(0,2.35);face.bezierCurveTo(1.32,2.35,1.92,1.75,1.94,.68);face.bezierCurveTo(2.0,.05,1.8,-.48,1.48,-.79);face.bezierCurveTo(1.28,-1.0,1.24,-1.74,.89,-2.05);face.bezierCurveTo(.58,-2.31,-.58,-2.31,-.89,-2.05);face.bezierCurveTo(-1.24,-1.74,-1.28,-1.0,-1.48,-.79);face.bezierCurveTo(-1.8,-.48,-2.0,.05,-1.94,.68);face.bezierCurveTo(-1.92,1.75,-1.32,2.35,0,2.35);
  for(const x of [-.78,.78]){const hole=new THREE.Path();hole.absellipse(x,.5,.55,.6,0,Math.PI*2,true,x<0?-.12:.12);face.holes.push(hole);}
  const nose=new THREE.Path();nose.moveTo(0,.0);nose.bezierCurveTo(-.07,-.08,-.3,-.4,-.22,-.52);nose.bezierCurveTo(-.12,-.6,0,-.45,0,-.45);nose.bezierCurveTo(.12,-.6,.3,-.6,.23,-.4);nose.lineTo(0,0);face.holes.push(nose);
  const mouth=new THREE.Path();mouth.moveTo(-1.02,-.95);mouth.bezierCurveTo(-.6,-1.03,.6,-1.03,1.02,-.95);mouth.lineTo(.93,-1.45);mouth.bezierCurveTo(.5,-1.62,-.5,-1.62,-.93,-1.45);mouth.closePath();face.holes.push(mouth);
  const extruded=own(new THREE.ExtrudeGeometry(face,{depth:.82,bevelEnabled:true,bevelSegments:7,bevelSize:.18,bevelThickness:.32,steps:1,curveSegments:48}));
  const bone=new THREE.Mesh(extruded,ivory);bone.position.z=-.6;skull.add(bone);
  // Hollow eye sockets are genuine openings through the solid face.
  // A dark tunnel extends behind the left socket for the camera to pass into.
  const tunnelMaterial=own(new THREE.MeshBasicMaterial({color:0x120a19,side:THREE.BackSide,toneMapped:false}));
  const tunnel=new THREE.Mesh(own(new THREE.CylinderGeometry(.54,.66,7,48,1,true)),tunnelMaterial);tunnel.rotation.x=Math.PI/2;tunnel.position.set(-.78,.5,-3.65);skull.add(tunnel);
  const secondTunnel=new THREE.Mesh(tunnel.geometry,tunnel.material);secondTunnel.rotation.x=Math.PI/2;secondTunnel.position.set(.78,.5,-3.65);skull.add(secondTunnel);
  const socketEndGeometry=own(new THREE.CircleGeometry(.68,48));const socketEndMaterial=own(new THREE.MeshBasicMaterial({color:0x120a19,toneMapped:false}));for(const x of [-.78,.78]){for(const depth of [-.58,-7.1]){const end=new THREE.Mesh(socketEndGeometry,socketEndMaterial);end.position.set(x,.5,depth);skull.add(end);}}
  for(const x of [-.78,.78]){
    const ring=new THREE.Mesh(own(new THREE.TorusGeometry(.66,.035,10,80)),gold);ring.position.set(x,.5,.54);ring.scale.y=1.1;skull.add(ring);
    for(let j=0;j<16;j++){const a=j/16*Math.PI*2;const petal=bead(x+Math.cos(a)*.695,.5+Math.sin(a)*.765,.59,.075,rose);petal.scale.set(.065,.12,.035);petal.rotation.z=a-Math.PI/2;}
    for(let j=0;j<48;j++){const a=j/48*Math.PI*2;bead(x+Math.cos(a)*.83,.5+Math.sin(a)*.88,.55,.022,gold);}
  }
  const toothGeometry=own(new RoundedBoxGeometry(.167,.255,.15,3,.045));
  for(let i=0;i<10;i++){const x=(i-4.5)*.187;for(const row of [0,1]){const tooth=new THREE.Mesh(toothGeometry,ivory);const y=-1.08-row*.27+.075*Math.pow(x,2);tooth.position.set(x,y,.51);tooth.rotation.z=-x*.035;skull.add(tooth);}}
  function flower(x:number,y:number,radius:number,petals:number=8){for(let j=0;j<petals;j++){const a=j/petals*Math.PI*2;const petal=bead(x+Math.cos(a)*radius*.6,y+Math.sin(a)*radius*.6,.61,radius*.35,rose);petal.scale.set(radius*.25,radius*.53,.055);petal.rotation.z=a-Math.PI/2;}bead(x,y,.66,radius*.19,gold);for(let j=0;j<18;j++){const a=j/18*Math.PI*2;bead(x+Math.cos(a)*radius*1.15,y+Math.sin(a)*radius*1.15,.56,.022,gold);}}
  flower(0,1.62,.38,10);flower(-1.43,-.4,.18,7);flower(1.43,-.4,.18,7);flower(0,-1.9,.16,6);
  function vine(points:number[][],material:THREE.Material=teal,radius=.025){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],p[1],p[2]??.55)));const mesh=new THREE.Mesh(own(new THREE.TubeGeometry(curve,36,radius,7,false)),material);skull.add(mesh);}
  for(const side of [-1,1]){
    vine([[side*.16,1.65],[side*.6,1.9],[side*1.05,1.8],[side*1.32,1.45],[side*1.48,1.35]],gold,.02);
    vine([[side*1.68,.65],[side*1.77,.08],[side*1.62,-.15],[side*1.42,-.2]],teal,.026);
    vine([[side*.47,-1.8],[side*.75,-1.91],[side*.9,-1.72]],gold,.019);
    for(let j=0;j<5;j++){const x=side*(.54+j*.14),y=1.99-j*.07;const leaf=bead(x,y,.55,.08,teal);leaf.scale.set(.045,.12,.025);leaf.rotation.z=side*-.7;}
    for(let j=0;j<5;j++)bead(side*(1.22+j*.05),-.72-j*.13,.56,.026,rose);
  }
  // Small embossed ornaments catch the rim light when the skull turns.
  for(let j=0;j<23;j++){const a=j/22*Math.PI;bead(Math.cos(a)*1.62,.66+Math.sin(a)*1.47,.48,.028,gold);}
  const noseEdge=new THREE.Mesh(own(new THREE.TorusGeometry(.15,.018,8,40)),gold);noseEdge.position.set(0,-.36,.56);noseEdge.scale.set(.8,1.3,1);skull.add(noseEdge);
  // Flecks of light sit beyond the socket, rather than on top of the interface.
  const dustMaterial=own(new THREE.MeshBasicMaterial({color:0xf6c66a,transparent:true,opacity:.5}));
  const dust=new THREE.InstancedMesh(sphere,dustMaterial,150);const dummy=new THREE.Object3D();const original:THREE.Vector3[]=[];
  for(let i=0;i<150;i++){const a=i*2.399963;const radius=2.6+(i%17)*.17;const point=new THREE.Vector3(Math.cos(a)*radius,Math.sin(a)*radius*.85,Math.sin(i*3.7)*3-2);original.push(point);dummy.position.copy(point);dummy.scale.set(.016+(i%4)*.008,.055+(i%3)*.02,.012);dummy.rotation.z=a;dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);}scene.add(dust);
  scene.add(new THREE.HemisphereLight(0xffe7cf,0x361732,1.75));
  const key=new THREE.DirectionalLight(0xffe4bc,4);key.position.set(-3,4,7);scene.add(key);
  const fill=new THREE.DirectionalLight(0x7aa5bd,1.2);fill.position.set(4,-1,4);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xea428d,4);rim.position.set(3,2,-2);scene.add(rim);
  const bottom=new THREE.PointLight(0xf8a03a,14,12);bottom.position.set(-2,-3,3);scene.add(bottom);
  let progress=0,moving=true,visible=true,disposed=false,pointerX=0,pointerY=0,lastTime=0;
  function draw(time=lastTime){if(disposed)return;lastTime=time;const f=portalFrame(progress,camera.aspect);camera.position.set(f.camera.x,f.camera.y,f.camera.z);camera.lookAt(f.target.x,f.target.y,f.target.z);skull.rotation.y=f.yaw+pointerX*.055*(1-progress);skull.rotation.x=pointerY*.025*(1-progress)+(moving?Math.sin(time*.4)*.016:0)*(1-progress);skull.position.y=(moving?Math.sin(time*.55)*.035:0)*(1-progress);dust.rotation.z=time*.012*(1-progress);dust.rotation.y=progress*.4;renderer.render(scene,camera);host.dataset.phase=f.phase;}
  function resize(){const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();draw();}
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;},{threshold:.01});observer.observe(host);
  const pointer=(e:PointerEvent)=>{const rect=host.getBoundingClientRect();pointerX=(e.clientX-rect.left)/rect.width-.5;pointerY=(e.clientY-rect.top)/rect.height-.5;if(!moving)draw();};host.addEventListener('pointermove',pointer,{passive:true});
  const contextLost=(event:Event)=>{event.preventDefault();host.dispatchEvent(new CustomEvent('portal-unavailable',{bubbles:true}));};renderer.domElement.addEventListener('webglcontextlost',contextLost);
  return {setProgress(value){progress=value;if(!moving)draw();},setMotion(value){moving=value;draw();},tick(time){if(visible&&!document.hidden&&moving&&progress<1)draw(time);},dispose(){if(disposed)return;disposed=true;observer.disconnect();resizeObserver.disconnect();host.removeEventListener('pointermove',pointer);renderer.domElement.removeEventListener('webglcontextlost',contextLost);owned.forEach(r=>r.dispose());renderer.dispose();host.replaceChildren();}};
}
