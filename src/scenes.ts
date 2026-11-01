import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

type Kind='altar'|'map';
type Exhibit={select:(id:string)=>void;reset:()=>void;setMotion:(moving:boolean)=>void;setStoryProgress:(p:number)=>void;dispose:()=>void};
const colors={gold:0xffae32,orange:0xef771d,pink:0xde558c,ivory:0xfff3dc,purple:0x602759,green:0x57744d};

export function createExhibit(host:HTMLElement,kind:Kind,onSelect:(id:string)=>void):Exhibit{
  let renderer:THREE.WebGLRenderer;
  const fallback=()=>{host.classList.add('fallback');host.dataset.renderer='fallback';host.innerHTML=`<p>${kind==='altar'?'Explore the offerings using the buttons below.':'Choose a region below to explore its traditions.'} The 3D view is unavailable on this device.</p>`;};
  try{if(new URLSearchParams(location.search).has('no3d'))throw Error('Static view requested');renderer=new THREE.WebGLRenderer({antialias:devicePixelRatio<2,alpha:true,powerPreference:'low-power'});}catch{fallback();return {select(){},reset(){},setMotion(){},setStoryProgress(){},dispose(){}};}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  renderer.shadowMap.enabled=kind==='altar';renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  host.replaceChildren(renderer.domElement);host.dataset.renderer='webgl';
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(kind==='altar'?38:42,1,.1,80);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=false;controls.enableZoom=true;controls.zoomSpeed=.65;controls.rotateSpeed=.6;controls.minDistance=kind==='altar'?8:7;controls.maxDistance=kind==='altar'?17:15;controls.minPolarAngle=.5;controls.maxPolarAngle=kind==='altar'?1.5:1.15;controls.minAzimuthAngle=-.65;controls.maxAzimuthAngle=.65;controls.enableRotate=true;
  // One-finger gestures keep mobile page scrolling; two fingers orbit or zoom.
  controls.touches.ONE=THREE.TOUCH.PAN;controls.touches.TWO=THREE.TOUCH.DOLLY_ROTATE;
  renderer.domElement.style.touchAction='pan-y';
  const root=new THREE.Group();scene.add(root);
  const selectable:THREE.Object3D[]=[];const flames:THREE.Mesh[]=[];const lanternLights:THREE.PointLight[]=[];
  const resources=new Set<THREE.BufferGeometry|THREE.Material|THREE.Texture>();
  const own=<T extends THREE.BufferGeometry|THREE.Material|THREE.Texture>(v:T):T=>{resources.add(v);return v;};
  const materialCache=new Map<string,THREE.MeshStandardMaterial>();
  function mat(color:number,metalness=0,roughness=.75){const key=`${color}-${metalness}-${roughness}`;let m=materialCache.get(key);if(!m){m=own(new THREE.MeshStandardMaterial({color,metalness,roughness}));materialCache.set(key,m);}return m;}
  const boxGeometry=own(new THREE.BoxGeometry(1,1,1));const sphereGeometry=own(new THREE.SphereGeometry(1,16,12));const cylinderGeometry=own(new THREE.CylinderGeometry(1,1,1,24));
  function mesh(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,sx=1,sy=sx,sz=sx,parent:THREE.Object3D=root){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,parent:THREE.Object3D=root)=>mesh(boxGeometry,mat(color),x,y,z,w,h,d,parent);
  const ball=(x:number,y:number,z:number,r:number,color:number,parent:THREE.Object3D=root)=>mesh(sphereGeometry,mat(color),x,y,z,r,r,r,parent);
  function tagged(group:THREE.Object3D,id:string){group.traverse(o=>o.userData.id=id);selectable.push(group);return group;}
  scene.add(new THREE.HemisphereLight(0xffead8,0x422144,2.3));
  const key=new THREE.DirectionalLight(0xffd2a2,kind==='altar'?4:3);key.position.set(-4,8,6);key.castShadow=kind==='altar';key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=8;key.shadow.camera.bottom=-2;key.shadow.normalBias=.035;scene.add(key);
  const rim=new THREE.DirectionalLight(0xe38cc6,2.8);rim.position.set(4,5,-4);scene.add(rim);
  let selection:THREE.Object3D|undefined;
  const highlight=mesh(own(new THREE.TorusGeometry(.32,.018,8,40)),own(new THREE.MeshBasicMaterial({color:colors.gold,transparent:true,opacity:.9})),0,0,0);highlight.visible=false;
  const markerGroups=new Map<string,THREE.Group>();
  if(kind==='altar'){
    // A courtyard arch frames the altar without blocking the movable camera.
    const archShape=new THREE.Shape();archShape.moveTo(-3.4,0);archShape.lineTo(-3.4,3.8);archShape.absarc(0,3.8,3.4,Math.PI,0,true);archShape.lineTo(3.4,0);archShape.lineTo(2.94,0);archShape.lineTo(2.94,3.8);archShape.absarc(0,3.8,2.94,0,Math.PI,false);archShape.lineTo(-2.94,0);archShape.closePath();
    const arch=mesh(own(new THREE.ExtrudeGeometry(archShape,{depth:.38,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2,steps:1})),mat(0x552b4e),0,-.32,-1.7);arch.receiveShadow=true;
    const floor=mesh(own(new THREE.CylinderGeometry(4.25,4.45,.22,64)),mat(0x362038),0,-.19,.2);floor.receiveShadow=true;
    const steps=[{y:.16,w:6,d:3.3,h:.5,c:0x52214a,z:.25},{y:.72,w:4.85,d:2.65,h:.62,c:0x742956,z:-.05},{y:1.36,w:3.6,d:1.95,h:.65,c:0x8b345f,z:-.35}];
    for(const s of steps){const block=box(0,s.y,s.z,s.w,s.h,s.d,s.c);block.receiveShadow=true;block.castShadow=true;box(0,s.y+s.h/2+.015,s.z,s.w+.09,.045,s.d+.06,0x772957);box(0,s.y-.07,s.z+s.d/2+.025,s.w,.055,.03,0xd7a04f);for(let x=-s.w/2+.12;x<s.w/2;x+=.23){box(x,s.y-.13,s.z+s.d/2+.04,.055,.16,.035,0xc27867);}}
    // Hundreds of marigold heads are batched into two instanced meshes.
    const petalsA:THREE.Matrix4[]=[];const petalsB:THREE.Matrix4[]=[];const dummy=new THREE.Object3D();
    const flower=(x:number,y:number,z:number,r=.12)=>{for(let p=0;p<12;p++){const a=p*Math.PI*2/12;dummy.position.set(x+Math.cos(a)*r*.66,y+(p%3)*.017,z+Math.sin(a)*r*.66);dummy.rotation.set(0,a,0);dummy.scale.set(r*.62,r*.55,r*.42);dummy.updateMatrix();(p%2?petalsA:petalsB).push(dummy.matrix.clone());}dummy.position.set(x,y+.015,z);dummy.scale.set(r*.63,r*.64,r*.63);dummy.updateMatrix();petalsA.push(dummy.matrix.clone());};
    for(let i=0;i<72;i++){const a=i/71*Math.PI;flower(Math.cos(a)*2.68,3.75+Math.sin(a)*2.68,-1.18,.15);if(i%2===0)flower(Math.cos(a)*2.91,3.75+Math.sin(a)*2.91,-1.21,.13);}
    for(let y=.2;y<3.8;y+=.21){flower(-2.68,y,-1.18,.15);flower(2.68,y,-1.18,.15);}
    for(const s of steps){for(let x=-s.w/2+.12;x<s.w/2;x+=.22){flower(x,s.y+s.h/2+.1,s.z+s.d/2-.04,.115);}}
    const flowerGroup=new THREE.Group();root.add(flowerGroup);
    for(let side=-1;side<=1;side+=2){const vase=mesh(own(new THREE.CylinderGeometry(.26,.18,.65,24)),mat(0xb35a37),side*2.1,.75,.45);tagged(vase,'flowers');for(let j=0;j<20;j++){const a=j*2.399;const r=.48*Math.sqrt(j/20);flower(side*2.1+Math.cos(a)*r,1.22+(1-j/25)*.3,.45+Math.sin(a)*r,.14);}}
    for(let i=0;i<45;i++){const a=i*2.399;flower(Math.cos(a)*(1.2+i*.04),.0,1.2+Math.sin(a)*.85,.07);}
    for(const [matrices,c]of [[petalsA,colors.gold],[petalsB,colors.orange]] as const){const instanced=new THREE.InstancedMesh(sphereGeometry,mat(c),matrices.length);matrices.forEach((matrix,i)=>instanced.setMatrixAt(i,matrix));instanced.instanceMatrix.needsUpdate=true;flowerGroup.add(instanced);}tagged(flowerGroup,'flowers');
    // Picture frame: an intentionally abstract memorial portrait.
    const frame=new THREE.Group();frame.position.set(0,2.4,-.6);frame.rotation.x=-.06;root.add(frame);
    box(0,0,0,1.25,1.53,.12,0xc49143,frame);box(0,0,.075,1.06,1.34,.05,0x40253e,frame);box(0,0,.11,.91,1.18,.02,0xddb27a,frame);
    mesh(sphereGeometry,mat(0x795046),0,.17,.15,.23,.28,.025,frame);mesh(sphereGeometry,mat(0x68453c),0,-.4,.15,.39,.36,.025,frame);mesh(sphereGeometry,mat(0x51352f),-.05,.31,.16,.24,.17,.02,frame);tagged(frame,'portrait');
    function candle(x:number,y:number,z:number,height:number){const group=new THREE.Group();group.position.set(x,y,z);root.add(group);mesh(cylinderGeometry,mat(0xb18449,.55,.36),0,.025,0,.2,.045,.2,group);mesh(cylinderGeometry,mat(0xf4d8a0),0,height/2+.04,0,.1,height,.1,group);mesh(cylinderGeometry,mat(0x593829),0,height+.06,0,.011,.07,.011,group);const flame=mesh(sphereGeometry,own(new THREE.MeshBasicMaterial({color:0xffd97a})),0,height+.16,0,.045,.105,.045,group);flames.push(flame);const outer=mesh(sphereGeometry,own(new THREE.MeshBasicMaterial({color:0xff9c35,transparent:true,opacity:.18,depthWrite:false})),0,height+.16,0,.075,.14,.075,group);flames.push(outer);tagged(group,'candles');}
    [[-1.35,1.7,-.3,.75],[1.35,1.7,-.3,.9],[-1.9,1.05,.0,.85],[1.9,1.05,.0,.65],[-2.65,.42,1.0,.65],[2.65,.42,1.0,.9],[-.95,.42,1.4,.42],[.95,.42,1.4,.6],[-.7,1.7,-.8,.42],[.7,1.7,-.8,.5]].forEach(p=>candle(p[0],p[1],p[2],p[3]));
    for(const x of [-1.3,1.3]){const light=new THREE.PointLight(0xff9f35,6,5,2);light.position.set(x,2.6,.5);scene.add(light);lanternLights.push(light);}
    // Sugar skull, with inset eyes, teeth and piped icing.
    const skull=new THREE.Group();skull.position.set(0,1.28,.52);root.add(skull);mesh(sphereGeometry,mat(colors.ivory),0,.19,0,.36,.4,.28,skull);box(0,-.05,.04,.48,.34,.4,colors.ivory,skull);
    for(const x of [-.135,.135]){mesh(sphereGeometry,mat(0x351b3b),x,.23,.24,.094,.105,.035,skull);for(let j=0;j<8;j++){const a=j*Math.PI/4;ball(x+Math.cos(a)*.112,.23+Math.sin(a)*.12,.259,.025,colors.pink,skull);}}mesh(sphereGeometry,mat(0x351b3b),0,.055,.273,.04,.055,.017,skull);
    box(0,-.09,.25,.33,.026,.025,0x7a4c51,skull);for(let x=-.13;x<.16;x+=.065)box(x,-.09,.27,.012,.09,.012,0x7a4c51,skull);
    for(let j=0;j<7;j++){const a=j*Math.PI*2/7;ball(Math.cos(a)*.065,.43+Math.sin(a)*.065,.204,.028,colors.gold,skull);}tagged(skull,'skull');
    const bread=new THREE.Group();bread.position.set(-.85,.56,1.0);root.add(bread);mesh(cylinderGeometry,mat(0x967158,.1),0,.02,0,.39,.035,.39,bread);mesh(sphereGeometry,mat(0xb97334),0,.14,0,.32,.19,.3,bread);for(const a of [0,Math.PI/2]){const strip=mesh(own(new THREE.CapsuleGeometry(.042,.45,3,8)),mat(0xe5b06b),0,.26,0,1,1,1,bread);strip.rotation.z=Math.PI/2;strip.rotation.y=a;}ball(0,.31,0,.07,0xe5b06b,bread);tagged(bread,'bread');
    const water=new THREE.Group();water.position.set(.8,1.05,.55);root.add(water);const glassMat=own(new THREE.MeshStandardMaterial({color:0xe9dadd,transparent:true,opacity:.34,roughness:.18,metalness:.18,side:THREE.DoubleSide}));mesh(own(new THREE.CylinderGeometry(.115,.09,.4,24,1,true)),glassMat,0,.22,0,1,1,1,water);mesh(cylinderGeometry,own(new THREE.MeshStandardMaterial({color:0x80a9b4,transparent:true,opacity:.7,roughness:.2})),0,.16,0,.095,.25,.095,water);tagged(water,'water');
    // Cut-paper banners: actual perforated geometry.
    for(let i=0;i<9;i++){const x=(i-4)*.7;const y=5.65+.06*x*x;const shape=new THREE.Shape();shape.moveTo(-.28,.2);shape.lineTo(.28,.2);shape.lineTo(.28,-.36);shape.lineTo(.18,-.46);shape.lineTo(0,-.39);shape.lineTo(-.18,-.46);shape.lineTo(-.28,-.36);shape.closePath();for(const hx of [-.14,0,.14])for(const hy of [-.2,0]){const hole=new THREE.Path();hole.absellipse(hx,hy,.045,.057,0,Math.PI*2,true,0);shape.holes.push(hole);}const flag=mesh(own(new THREE.ShapeGeometry(shape)),own(new THREE.MeshStandardMaterial({color:[colors.pink,colors.gold,0x9a4498][i%3],side:THREE.DoubleSide,roughness:.8})),x,y,.12);flag.rotation.z=(i-4)*.04;}
    const string=own(new THREE.BufferGeometry().setFromPoints(Array.from({length:30},(_,i)=>{const x=(i/29-.5)*6.5;return new THREE.Vector3(x,5.88+.06*x*x,.13);})));root.add(new THREE.Line(string,own(new THREE.LineBasicMaterial({color:0xd4ab75}))));
    controls.target.set(0,2.7,0);camera.position.set(7.0,5.1,12.8);controls.maxAzimuthAngle=.65;controls.minAzimuthAngle=-.65;
  }else{
    const mainland=[[-117,32.5],[-114.7,32.7],[-111,31.3],[-108.2,31.3],[-108.2,31.8],[-106.5,31.8],[-104.5,29.5],[-102.5,29.8],[-100.7,29],[-99.5,27.5],[-97.2,25.9],[-97.7,22.5],[-96.5,20.5],[-96,19.4],[-94.4,18.2],[-91.5,18.5],[-90.5,20.9],[-87,21.5],[-86.8,20.5],[-88.1,18.4],[-89.2,17.8],[-90.9,17.8],[-92.2,15.1],[-94.7,16],[-96,15.6],[-98.1,16.1],[-100.5,17.2],[-102,18],[-103.8,18.4],[-105.6,20.5],[-105.3,22.5],[-107,24],[-109.2,25.7],[-110.5,27.8],[-112.5,29.4],[-114.7,31.5]];
    const baja=[[-117,32.5],[-115.3,31.9],[-114.7,30.2],[-113.3,28.8],[-112.2,28.5],[-111.5,26.7],[-110.7,25.1],[-109.4,23],[-110,22.9],[-111.6,24.2],[-112.2,25.8],[-113.2,26.5],[-114.7,27.8],[-115.7,29.8]];
    const project=(lon:number,lat:number)=>new THREE.Vector2((lon+102)*.32,(lat-24)*.32);
    for(const coordinates of [mainland,baja]){const shape=new THREE.Shape(coordinates.map(c=>project(c[0],c[1])));const geo=own(new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:true,bevelSize:.035,bevelThickness:.025,bevelSegments:2,steps:1}));const land=mesh(geo,mat(0x977343,.2,.8),0,.1,0);land.rotation.x=-Math.PI/2;const edges=new THREE.LineSegments(own(new THREE.EdgesGeometry(geo,30)),own(new THREE.LineBasicMaterial({color:0xffc36d,transparent:true,opacity:.65})));land.add(edges);}
    const base=mesh(own(new THREE.CylinderGeometry(6.5,6.5,.08,80)),mat(0x301c3b),0,-.2,0);base.scale.z=.7;
    for(const r of [{id:'michoacan',name:'Michoacán',lon:-101.6,lat:19.6,dx:-.85,dz:.1},{id:'mexico-city',name:'Mexico City',lon:-99.13,lat:19.43,dx:.3,dz:-.65},{id:'oaxaca',name:'Oaxaca',lon:-96.73,lat:17.07,dx:.6,dz:.15}]){
      const pos=project(r.lon,r.lat);const g=new THREE.Group();g.position.set(pos.x,.37,-pos.y);root.add(g);mesh(cylinderGeometry,mat(colors.gold,.2),0,.25,0,.025,.5,.025,g);ball(0,.55,0,.09,colors.gold,g);const ring=mesh(own(new THREE.TorusGeometry(.17,.023,8,32)),mat(colors.gold),0,.01,0,1,1,1,g);ring.rotation.x=-Math.PI/2;markerGroups.set(r.id,g);tagged(g,r.id);
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=110;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#21112b';ctx.beginPath();ctx.roundRect(0,0,512,110,20);ctx.fill();ctx.fillStyle='#fff3dc';ctx.font='500 43px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(r.name,256,56);const texture=own(new THREE.CanvasTexture(canvas));texture.colorSpace=THREE.SRGBColorSpace;const sprite=new THREE.Sprite(own(new THREE.SpriteMaterial({map:texture,depthTest:false})));sprite.scale.set(1.55,.34,1);sprite.position.set(r.dx,.83,r.dz);g.add(sprite);sprite.userData.id=r.id;
    }
    controls.target.set(-.6,0,.3);camera.position.set(-.6,8.5,8.7);
  }
  const initialPosition=camera.position.clone();const initialTarget=controls.target.clone();controls.update();controls.saveState();
  let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;let visible=true;let disposed=false;let pointerStart={x:0,y:0};let pending=0;
  function render(){if(disposed)return;renderer.render(scene,camera);}
  function resize(){if(disposed)return;const width=host.clientWidth;const height=host.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();render();}
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
  function animate(time:number){if(!visible||document.hidden||!moving||disposed)return;flames.forEach((f,i)=>{f.scale.y=(i%2===0?.105:.14)*(1+Math.sin(time*.004+i*1.8)*.09);});lanternLights.forEach((l,i)=>l.intensity=6+Math.sin(time*.003+i)*.45);render();}
  function updateLoop(){renderer.setAnimationLoop(kind==='altar'&&moving&&visible&&!document.hidden?animate:null);render();}
  const visibilityObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;updateLoop();},{threshold:.01});visibilityObserver.observe(host);document.addEventListener('visibilitychange',updateLoop);
  controls.addEventListener('change',render);
  const raycaster=new THREE.Raycaster();
  function pick(e:PointerEvent){if(Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>8)return;const rect=renderer.domElement.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=raycaster.intersectObjects(selectable,true).find(h=>h.object.userData.id);if(hit)onSelect(hit.object.userData.id);}
  const onWheelIntent=(event:WheelEvent)=>{controls.enableZoom=event.ctrlKey||event.metaKey;};
  renderer.domElement.addEventListener('wheel',onWheelIntent,{capture:true,passive:true});
  const onDown=(e:PointerEvent)=>{controls.enableZoom=true;pointerStart={x:e.clientX,y:e.clientY};};renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointerup',pick);
  function contextLost(e:Event){e.preventDefault();renderer.setAnimationLoop(null);fallback();}renderer.domElement.addEventListener('webglcontextlost',contextLost);
  updateLoop();
  return {
    select(id){selection=selectable.find(g=>g.userData.id===id);if(kind==='map'){markerGroups.forEach((g,key)=>{g.scale.setScalar(key===id?1.16:1);});}else if(selection){const bounds=new THREE.Box3().setFromObject(selection);const center=bounds.getCenter(new THREE.Vector3());if(id==='flowers'){highlight.position.set(-2.1,1.45,.98);highlight.scale.setScalar(1.15);}else{highlight.position.copy(center);highlight.position.z=bounds.max.z+.09;highlight.scale.setScalar(id==='portrait'?1.8:id==='candles'?.8:1);}highlight.visible=true;}render();},
    reset(){camera.position.copy(initialPosition);controls.target.copy(initialTarget);controls.update();render();},
    setMotion(value){moving=value;updateLoop();},
    setStoryProgress(value){const p=Math.max(0,Math.min(1,value));root.rotation.y=kind==='altar'?(p-.5)*.16:(p-.5)*.2;root.position.y=kind==='altar'?(1-p)*-.15:0;render();},
    dispose(){if(disposed)return;disposed=true;renderer.setAnimationLoop(null);cancelAnimationFrame(pending);resizeObserver.disconnect();visibilityObserver.disconnect();document.removeEventListener('visibilitychange',updateLoop);renderer.domElement.removeEventListener('wheel',onWheelIntent,true);renderer.domElement.removeEventListener('pointerdown',onDown);renderer.domElement.removeEventListener('pointerup',pick);renderer.domElement.removeEventListener('webglcontextlost',contextLost);controls.dispose();resources.forEach(r=>r.dispose());renderer.dispose();}
  };
}
