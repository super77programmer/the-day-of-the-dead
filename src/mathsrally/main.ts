import * as THREE from 'three';
import {COLLISION_TIME_PENALTY,GATE_POSITIONS,RALLY_PIECES,ROAD_HAZARDS,applyRallyCollision,createRallyCar,createRallyState,questionFor,resetRallyState,stepRallyCar,taskFor} from './model.mjs';
import {createRallyController,presentRallyDialog} from './flow.mjs';
import {renderProfile as policyProfile,resolvePreset} from '../render-policy.mjs';
import {createPerfOverlay,perfRequested} from '../perf-overlay.mjs';
import {probeGraphicsInfo} from '../world/graphics-capability.mjs';
import {driveFeel} from '../world/cinematic-camera.mjs';
import {createDustPlumes} from '../world/dust-plumes';
import {controlForKey,createHeldInputs,keySourceId,shouldAutoPauseOnHide,shouldPreventGameKey,steerFromHeld} from '../input-lifecycle.mjs';
import {clampFrameDelta} from '../frame-delta.mjs';
import {attachContextRecovery} from '../webgl-recovery.mjs';
import {getSharedAudioContext,getSharedMasterDestination,resumeSharedAudio,closeSharedAudio,sharedBeep} from '../audio-manager';
import {createSkidMarks} from '../world/skid-marks';
import {createGateBanners} from '../world/gate-banners';
import {createCheerCrowd} from '../world/cheer-wave';
import './style.css';
import {mountHelpOverlay} from '../controls/help-overlay.ts';
import {mountVisitSettings} from '../controls/settings.ts';
import {mountGamepadBridge} from '../controls/gamepad-bridge.mjs';
import {RALLY_KEY_GROUPS} from '../controls/key-map.mjs';
const rallyControlForKey=(key:string)=>RALLY_KEY_GROUPS.find(group=>group.keys.includes(key))?.control??controlForKey(key);

const isTourMode = location.search.includes('tour=academic');
if (isTourMode) document.body.classList.add('mr-tour');

const $=<T extends HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
const host=$<HTMLElement>('#mr-scene'),overlay=$<HTMLElement>('#mr-overlay'),state=createRallyState(),controller=createRallyController(state);
export {state,controller};
const progressBar=$<HTMLElement>('#mr-progress-fill'),objective=$<HTMLElement>('#mr-objective'),distanceEl=$<HTMLElement>('#mr-distance');
const notes=$<HTMLOListElement>('#mr-notes'),sectionEl=$<HTMLElement>('#mr-section'),speedEl=$<HTMLElement>('#mr-speed');
const pieceList=$<HTMLElement>('#mr-piece-list'),rallyTime=$<HTMLElement>('#mr-rally-time'),sectorTime=$<HTMLElement>('#mr-sector-time'),sectorPar=$<HTMLElement>('#mr-sector-par');
let renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,car:THREE.Group;
// The local run scripts pass ?quality=high; the cloud site stays on the adaptive default.
// `detect` reads the GPU name from the same throwaway probe the town uses.
const preset=resolvePreset({search:location.search,gpu:()=>probeGraphicsInfo().name});
const perfOverlay=perfRequested(location.search)?createPerfOverlay():undefined;
const renderProfile=(options:Parameters<typeof policyProfile>[0]={})=>policyProfile({preset,...options});
let profile=renderProfile({width:1,height:1,dpr:1,preset});
let hasWebGL=false;
let visible=true,contextLost=false,autoPaused=false,pausedByVisibility=false,detachRecovery:()=>void=()=>{};
let disposed=false,started=false,paused=false,muted=false,dialogOpen=false,progress=0,velocity=0,lateral=0,lateralSpeed=0,steer=0,throttle=0,braking=false,lastTime=performance.now(),raf=0;
let lastGateX=0,brakingCue=false,showStopZone=false;
const gateRecords:number[]=[];
const heldInputs=createHeldInputs();
// The rally integrator object is reused across frames so its fixed-step leftover
// time carries over; a fresh object per frame would make the drive frame-rate bound.
const rallyCar=createRallyCar();
// ── Persist rally progress across Return to town / re-entry within the session ──
const RALLY_STORAGE_KEY='rally-session-state';
export function saveRallyState(){
  try{
    const payload={
      piece:state.piece,phase:state.phase,
      completedPieces:[...state.completedPieces],
      answers:[...state.answers],wrong:state.wrong,won:state.won,
      crosscheckStart:state.crosscheckStart,practiceIndex:state.practiceIndex,
      gateRecords:[...gateRecords],
      progress,velocity,rallySeconds,sectorSeconds,rallyPenalty,sectorPenalty,lastGateX
    };
    sessionStorage.setItem(RALLY_STORAGE_KEY,JSON.stringify(payload));
  }catch{}
}
export function loadRallyState():boolean{
  try{
    const raw=sessionStorage.getItem(RALLY_STORAGE_KEY);
    if(!raw)return false;
    const p=JSON.parse(raw);
    state.piece=p.piece??0;state.phase=p.phase??'start-gate';
    state.completedPieces.length=0;state.completedPieces.push(...(p.completedPieces??[]));
    state.answers.length=0;state.answers.push(...(p.answers??[]));
    state.wrong=p.wrong??0;state.won=p.won??false;
    state.crosscheckStart=p.crosscheckStart??null;state.practiceIndex=p.practiceIndex??0;
    gateRecords.length=0;gateRecords.push(...(p.gateRecords??[]));
    progress=p.progress??0;velocity=p.velocity??0;
    rallySeconds=p.rallySeconds??0;sectorSeconds=p.sectorSeconds??0;
    rallyPenalty=p.rallyPenalty??0;sectorPenalty=p.sectorPenalty??0;
    lastGateX=p.lastGateX??0;
    // Re-render gate records into the restored notebook so the player sees
    // what was collected before Return to town.
    gateRecords.forEach(x=>{const li=document.createElement('li');li.textContent=`Gate crossed at x = ${x} · endpoint collected`;notes.querySelector('.mr-empty')?.remove();notes.append(li);});
    return true;
  }catch{return false;}
}
// Restore on re-entry: keep gate record, objective and timer across Return to town.
let rallySeconds=0,sectorSeconds=0,rallyPenalty=0,sectorPenalty=0;
loadRallyState();
const spanSplits:number[]=[],SPAN_PAR_SECONDS=10,CROSSCHECK_PAR_SECONDS=18;
const obstacleHits=new Set<number>();
const obstacleSpecs=ROAD_HAZARDS;
let audio:AudioContext|null=null,engineOsc:OscillatorNode|null=null,engineGain:GainNode|null=null,ambientOsc:OscillatorNode|null=null,ambientGain:GainNode|null=null;
let burstGeometry:THREE.BufferGeometry|null=null,burstMaterial:THREE.PointsMaterial|null=null;
const burstLife=new Float32Array(36),burstVelocity=new Float32Array(108);
// Rally polish: dust plumes, skid ribbons, spinning gate banners and the
// instanced spectator crowd that cheers in a wave when the car passes.
let dust:ReturnType<typeof createDustPlumes>|null=null,skids:ReturnType<typeof createSkidMarks>|null=null,gateBanners:ReturnType<typeof createGateBanners>|null=null,cheerCrowd:ReturnType<typeof createCheerCrowd>|null=null;
let dustClock=0;
const polishRng=(n:number)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const worldScale=9,heightScale=3.45;
const graphY=(x:number)=>RALLY_PIECES.find((p,i)=>x<=p.hi||i===5)!.at(Math.max(0,Math.min(24,x)))*heightScale;
const worldZ=(x:number)=>-x*worldScale;
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));

function buildScene(){
  const w=Math.max(320,host.clientWidth),h=Math.max(240,host.clientHeight);
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{
    host.innerHTML='<div class="mr-fallback"><h2>WebGL is unavailable here</h2><p>The 3D rally needs WebGL. Use the 2D fallback to study the same six functions.</p><a href="/math-bridge.html">Open 2D Math Bridge</a></div>';throw new Error('WebGL unavailable');
  }
  profile=renderProfile({width:w,height:h,dpr:devicePixelRatio||1,quality:'auto'});
  // The preset only changes how many physical pixels are drawn: the adaptive
  // default keeps its existing ceiling, the local high preset raises the DPR cap.
  renderer.setPixelRatio(profile.ratio);renderer.setSize(w,h);renderer.outputColorSpace=THREE.SRGBColorSpace;
  host.dataset.qualityPreset=preset;host.dataset.pixelRatio=profile.ratio.toFixed(3);
  host.append(renderer.domElement);hasWebGL=true;
  scene=new THREE.Scene();scene.background=new THREE.Color('#160f25');scene.fog=new THREE.FogExp2('#21152b',.0025);
  const duskDome=new THREE.Mesh(new THREE.SphereGeometry(500,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 d;void main(){vec3 c=mix(vec3(.76,.28,.38),vec3(.28,.18,.52),smoothstep(-.08,.4,d.y));c=mix(c,vec3(.06,.07,.2),smoothstep(.36,.85,d.y));float s=exp(-length(d-vec3(-.4,.1,-.9))*38.);c+=vec3(1.,.4,.12)*s;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));scene.add(duskDome);
  camera=new THREE.PerspectiveCamera(62,w/h,.1,700);
  scene.add(new THREE.HemisphereLight('#ffdfbb','#251638',2.0));
  const moon=new THREE.DirectionalLight('#ffe1b1',2.5);moon.position.set(-20,40,30);scene.add(moon);
  const fill=new THREE.PointLight('#ff8049',16,80);fill.position.set(0,16,-55);scene.add(fill);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,270),new THREE.MeshStandardMaterial({color:'#171328',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(0,-2,-108);scene.add(ground);
  // Build the driving surface directly from the six Task Sheet functions.
  const roadMaterial=new THREE.MeshStandardMaterial({color:'#392c3e',roughness:.82,metalness:.05,side:THREE.DoubleSide});
  const edgeMaterial=new THREE.MeshStandardMaterial({color:'#e77b55',emissive:'#6d211e',emissiveIntensity:.38,roughness:.55});
  for(const piece of RALLY_PIECES){
    const positions:number[]=[],indices:number[]=[];const samples=48;
    for(let i=0;i<=samples;i++){
      const x=piece.lo+(piece.hi-piece.lo)*i/samples,z=worldZ(x),y=piece.at(x)*heightScale;
      positions.push(-4.1,y,z,4.1,y,z);
      if(i){const n=i*2;indices.push(n-2,n-1,n,n,n-1,n+1);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();scene.add(new THREE.Mesh(geo,roadMaterial));
    // bright side ribbons follow the same evaluated equation
    for(const side of [-1,1]){
      const edge:number[]=[],edgeIndices:number[]=[];
      for(let i=0;i<=samples;i++){const x=piece.lo+(piece.hi-piece.lo)*i/samples,z=worldZ(x),y=piece.at(x)*heightScale+.08;edge.push(side*4.08,y,z,side*4.23,y+.04,z);if(i){const n=i*2;edgeIndices.push(n-2,n-1,n,n,n-1,n+1);}}
      const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(edge,3));eg.setIndex(edgeIndices);eg.computeVertexNormals();scene.add(new THREE.Mesh(eg,edgeMaterial));
    }
  }
  // Arch gates: coordinates are literally the piece-domain endpoints.
  GATE_POSITIONS.forEach((x,index)=>addGate(x,index===0?'START':index===24?'FINISH':String(x)));
  RALLY_PIECES.forEach((piece,i)=>{
    const marker=new THREE.Group(),z=worldZ(piece.keyX),y=piece.keyY*heightScale;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.09,10,36),new THREE.MeshBasicMaterial({color:'#ffc857'}));ring.position.set(0,y+1.35,z);marker.add(ring);
    const halo=new THREE.PointLight('#ffc65d',5,20);halo.position.set(0,y+1.2,z);marker.add(halo);
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.075,.11,1.5,8),new THREE.MeshStandardMaterial({color:'#b65a3c',emissive:'#491c17'}));post.position.set(0,y+.72,z);marker.add(post);scene.add(marker);
    marker.userData.piece=i;scene.userData.markers??=[];scene.userData.markers.push(marker);
  });
  addScenery();car=buildCar();scene.add(car);
  // Rally polish: four bounded instanced pools — dust behind the wheels, skid
  // ribbons on the deck, spinning gate banners and instanced roadside crowds.
  dust=createDustPlumes(scene,{capacity:110});
  skids=createSkidMarks(scene,{capacity:210});
  gateBanners=createGateBanners(scene,{capacity:GATE_POSITIONS.length*2});
  const bannerPalette=['#e8734a','#f0a83c','#d94f70','#59b7a8'];
  GATE_POSITIONS.forEach((gateX,gateIndex)=>{
    const gateY=graphY(gateX),gateZ=worldZ(gateX);
    for(const side of [-1,1])gateBanners!.add({x:side*2.62,y:gateY+4.98,z:gateZ,color:bannerPalette[(gateIndex*2+(side>0?1:0))%bannerPalette.length]});
  });
  cheerCrowd=createCheerCrowd(scene,{capacity:64});
  const shirts=['#c8543c','#e0a13c','#7a4b8f','#3f7d78','#b8476f','#d97b45'];
  for(let i=0;i<26;i++)for(const side of [-1,1]){
    const coursePos=.9+i*.88+polishRng(i*2+(side>0?1:0))*.32;
    const lane=side*(5.1+polishRng(i*3+7)*1.05);
    cheerCrowd.add({x:lane,y:graphY(coursePos),z:worldZ(coursePos),courseX:coursePos,facing:side>0?-Math.PI/2:Math.PI/2,shirt:shirts[(i*2+(side>0?3:0))%shirts.length],scale:.92+polishRng(i*5+side)*.2});
  }
  burstGeometry=new THREE.BufferGeometry();burstGeometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(108),3));
  burstMaterial=new THREE.PointsMaterial({color:'#ffc65d',size:.34,transparent:true,opacity:0,depthWrite:false});scene.add(new THREE.Points(burstGeometry,burstMaterial));
  camera.position.set(0,9,20);camera.lookAt(0,4,-20);
}
function addGate(x:number,label:string){
  const z=worldZ(x),y=graphY(x),material=new THREE.MeshStandardMaterial({color:'#edac58',emissive:'#b44c31',emissiveIntensity:.65,metalness:.35,roughness:.35});
  for(const side of [-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,5.0,10),material);p.position.set(side*4.3,y+2.5,z);scene.add(p);const lamp=new THREE.PointLight('#ffad50',5,13);lamp.position.set(side*4.3,y+4.5,z);scene.add(lamp);}
  const arch=new THREE.Mesh(new THREE.BoxGeometry(8.8,.22,.3),material);arch.position.set(0,y+5,z);scene.add(arch);
  const plaque=document.createElement('canvas');plaque.width=384;plaque.height=160;const ctx=plaque.getContext('2d');
  if(ctx){ctx.fillStyle='#351b2d';ctx.fillRect(0,0,384,160);ctx.strokeStyle='#ffc66b';ctx.lineWidth=9;ctx.strokeRect(7,7,370,146);ctx.fillStyle='#ffdda0';ctx.font='700 94px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,192,83);}
  const texture=new THREE.CanvasTexture(plaque);texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:false}));sign.scale.set(3.05,1.27,1);sign.position.set(0,y+4.15,z);scene.add(sign);
}
function addScenery(){
  const trunkMat=new THREE.MeshStandardMaterial({color:'#3a2526',roughness:1}),leafMat=new THREE.MeshStandardMaterial({color:'#17352f',roughness:.9});
  for(let x=1;x<24;x+=1.65){const z=worldZ(x),y=graphY(x);for(const side of [-1,1]){
    const group=new THREE.Group();group.position.set(side*(8+Math.sin(x*1.7)*2),y-1.8,z);
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.23,3.8,7),trunkMat);trunk.position.y=1.7;group.add(trunk);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(1.1,8,6),leafMat);crown.scale.set(1.2,1.5,1);crown.position.y=4;group.add(crown);
    const flower=new THREE.Mesh(new THREE.SphereGeometry(.15,7,6),new THREE.MeshBasicMaterial({color:'#ff9d36'}));flower.position.set(side*.4,3.7,.8);group.add(flower);scene.add(group);
  }}
  // Roadside marigold beds and hanging lanterns make each span legible at speed.
  for(let x=.65;x<24;x+=1.55){
    const z=worldZ(x),roadY=graphY(x);
    for(const side of [-1,1]){
      const patch=new THREE.Group();patch.position.set(side*(5.4+(Math.floor(x*2)%2)*.5),roadY-1.7,z);scene.add(patch);
      for(let f=0;f<5;f++){const a=f*Math.PI*2/5,petal=new THREE.Mesh(new THREE.SphereGeometry(.18,6,5),new THREE.MeshBasicMaterial({color:f%2?'#f58a30':'#ffc044'}));petal.position.set(Math.cos(a)*.22,.12,Math.sin(a)*.22);petal.scale.set(1,.65,1);patch.add(petal);}
      const centre=new THREE.Mesh(new THREE.SphereGeometry(.1,6,5),new THREE.MeshBasicMaterial({color:'#5b321d'}));centre.position.y=.14;patch.add(centre);
    }
  }
  for(let x=1.7;x<24;x+=3.8){
    const z=worldZ(x),y=graphY(x),side=(Math.round(x)%2)?-1:1;
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,4.1,7),new THREE.MeshStandardMaterial({color:'#4b2d2b',roughness:.8}));post.position.set(side*5.35,y+.1, z);scene.add(post);
    const lantern=new THREE.Mesh(new THREE.BoxGeometry(.62,.76,.62),new THREE.MeshStandardMaterial({color:'#e89a48',emissive:'#bc581d',emissiveIntensity:1.25,roughness:.35}));lantern.position.set(side*5.35,y+2.12,z);scene.add(lantern);
    const light=new THREE.PointLight('#ffad52',7,19);light.position.set(side*5.35,y+2.1,z);scene.add(light);
  }
  // Softly visible course hazards: cones sit off the racing line and only cost a little speed.
  obstacleSpecs.forEach(({x,lane})=>{
    const z=worldZ(x),y=graphY(x),cone=new THREE.Mesh(new THREE.ConeGeometry(.43,1.08,7),new THREE.MeshStandardMaterial({color:'#e77840',emissive:'#542013',roughness:.55}));cone.position.set(lane,y+.54,z);scene.add(cone);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.31,.36,.14,7),new THREE.MeshBasicMaterial({color:'#ffe1a1'}));band.position.set(lane,y+.52,z);scene.add(band);
  });
  // Sparse warm fireflies are pooled and reused for soft ambience.
  const geo=new THREE.BufferGeometry(),pts:number[]=[];for(let i=0;i<110;i++)pts.push((Math.random()-.5)*22,2+Math.random()*10,-Math.random()*220);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:'#ffc26b',size:.16,transparent:true,opacity:.8,depthWrite:false})));
}
function emitBurst(){
 if(document.documentElement.dataset.reducedMotion==='true'||!burstGeometry)return;const attribute=burstGeometry.getAttribute('position') as THREE.BufferAttribute;const origin=new THREE.Vector3(lateral,graphY(progress)+1.6,worldZ(progress));let alive=0;
 for(let i=0;i<burstLife.length;i++){burstLife[i]=.55+Math.random()*.7;const j=i*3;attribute.setXYZ(i,origin.x,origin.y,origin.z);burstVelocity[j]=(Math.random()-.5)*5;burstVelocity[j+1]=2+Math.random()*5;burstVelocity[j+2]=(Math.random()-.5)*4;alive++;}attribute.needsUpdate=true;if(burstMaterial)burstMaterial.opacity=alive? .95:0;
}
function buildCar(){
  const group=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({color:'#542847',metalness:.35,roughness:.35}),glass=new THREE.MeshStandardMaterial({color:'#46bdb3',metalness:.2,roughness:.2,emissive:'#0b5651',emissiveIntensity:.45}),wheelmat=new THREE.MeshStandardMaterial({color:'#15131a',roughness:.85});
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.75,.58,3.45),bodyMat);body.position.y=.47;group.add(body);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(1.55,.26,1.05),bodyMat);hood.position.set(0,.79,-.98);group.add(hood);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.3,.56,1.57),glass);cabin.position.set(0,.96,.12);group.add(cabin);
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(.2,.035,3.46),new THREE.MeshBasicMaterial({color:'#f3a54f'}));stripe.position.set(0,.77,0);group.add(stripe);
  for(const sx of [-.9,.9])for(const sz of [-1.03,1.03]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.22,12),wheelmat);wheel.rotation.z=Math.PI/2;wheel.position.set(sx,.31,sz);group.add(wheel);}
  for(const sx of [-.62,.62]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.34,.12,.06),new THREE.MeshBasicMaterial({color:'#ff5367'}));lamp.position.set(sx,.55,1.74);group.add(lamp);}
  const glow=new THREE.PointLight('#ff8347',8,9);glow.position.set(0,.6,2);group.add(glow);group.userData.tailLight=glow;
  return group;
}

const storyBeats=[
  'At the first gate, the bridge-keeper finds a note beside the lantern: “The old road remembers its shape, but not its numbers.”',
  'A marigold flares at the first join. Lucía sees the road continue without a step; the next span curves over the ravine.',
  'The lantern swings over a straight descent. Its glow reaches the next marker, where two different pieces share one height.',
  'A quiet arch rises beneath the procession. The bridge-keeper records the vertex, then follows the road toward the far ridge.',
  'The last straight span meets another arch. Five joins now hold; the procession can see the cemetery lights.',
  'The final arch carries the lantern to the far pier. One last cross-check lap will show whether the whole road holds together.'
];
const equations=['y = 0.5x','y = −0.5(x − 6)² + 4','y = −0.25x + 4','y = −0.5(x − 14)² + 3','y = 0.25x − 3','y = −0.5(x − 22)² + 4'];
function showOverlay(html:string){dialogOpen=true;overlay.innerHTML=html;overlay.hidden=false;velocity=0;throttle=0;braking=false;steer=0;}
function hideOverlay(){dialogOpen=false;overlay.hidden=true;overlay.innerHTML='';lastTime=performance.now();}
function presentDialog(dialog:string|null|undefined){return presentRallyDialog(dialog,{state,question:showQuestion,story:showStory,finalLap:showFinalLapIntro,victory:showVictory});}
function intro(){showOverlay(`<article class="mr-dialog"><p class="mr-kicker">DÍA DE MUERTOS · TASK SHEET 2</p><h2 id="mr-overlay-title">The Night the Bridge Forgot</h2><p class="mr-story">The marigold bridge has forgotten its measurements. Carry its lantern to the cemetery before the procession arrives.</p><p>Drive through numbered gates. Park at each gold marker to evaluate f(x), then compare formulas at the joins. Wrong answers give a hint and another try. Finish with a full cross-check lap.</p><p><b>W / ↑</b> gas · <b>S / ↓</b> brake / reverse · <b>A / D or arrows</b> steer · <b>P</b> pause</p><div class="mr-dialog-actions"><button class="mr-primary" id="mr-start">Start the rally</button><a class="mr-secondary" href="/documents.html">Task Sheet 2</a></div></article>`);$('#mr-start').addEventListener('click',()=>{hideOverlay();started=true;});}
function showQuestion(){const q=questionFor(state);if(!q)return;const choices=q.choices.map(c=>`<button class="mr-choice" type="button" data-answer="${escapeAttr(c)}">${escapeHtml(c)}</button>`).join('');const checkpoint=q.type==='value'?'READ THE ROAD':q.type==='domain'?'GATE RECORD':q.type==='practice'?'BROKEN-JOIN PRACTICE':'JOIN ARITHMETIC';showOverlay(`<article class="mr-dialog"><p class="mr-kicker">CHECKPOINT · ${checkpoint}</p><h2 id="mr-overlay-title">${escapeHtml(q.prompt)}</h2><div class="mr-choice-list">${choices}</div><p id="mr-feedback" class="mr-feedback" role="status" aria-live="polite">Choose the answer earned by your drive.</p></article>`);
  overlay.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach(button=>button.addEventListener('click',()=>{
    const result=controller.answer(button.dataset.answer||'') as {correct:boolean;hint?:string;dialog?:string|null};const feedback=$<HTMLElement>('#mr-feedback');
    if(!result.correct){feedback.textContent=`Not quite. ${result.hint} Try again.`;return;}
    recordAnswer(q.type,q.prompt,button.textContent||'');if(q.type==='domain')recordSplit(state.piece);refreshNotebook();saveRallyState();hideOverlay();
    presentDialog(result.dialog);
    updateHud();
  }));
}
function escapeHtml(s:string){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));}
function escapeAttr(s:string){return escapeHtml(s);}
function showStory(index:number){const finale=index===5;const onward=finale?'Compare three deliberately shifted practice spans, then cross-check the complete road.':`<b>Next road:</b> ${equations[index+1]} · the next numbered gate is x = ${RALLY_PIECES[index+1].lo}.`;showOverlay(`<article class="mr-dialog"><p class="mr-kicker">STORY BEAT · ${finale?'THE FAR PIER':'SPAN '+(index+1)+' SECURED'}</p><h2 id="mr-overlay-title">${finale?'The last lantern is found':'A light finds the next pier'}</h2><p class="mr-story">${storyBeats[index]}</p><p>${onward}</p><div class="mr-dialog-actions"><button class="mr-primary" id="mr-continue">${finale?'Start the practice checks':'Continue driving'}</button></div></article>`);$('#mr-continue').addEventListener('click',()=>{hideOverlay();if(finale)showQuestion();else started=true;});}
function showFinalLapIntro(){saveRallyState();progress=0;velocity=lateral=lateralSpeed=0;rallyCar.remainder=0;started=false;showOverlay(`<article class="mr-dialog"><p class="mr-kicker">FINAL CROSS-CHECK · ALL SIX SPANS</p><h2 id="mr-overlay-title">The bridge remembers.</h2><p class="mr-story">Every domain, key value and join is recorded. The lantern is bright enough to reach the far cemetery. Drive the entire road once more to check the connected graph from x = 0 to x = 24.</p><div class="mr-dialog-actions"><button class="mr-primary" id="mr-lap">Begin cross-check lap</button></div></article>`);$('#mr-lap').addEventListener('click',()=>{controller.beginCrosscheck();sectorSeconds=0;sectorPenalty=0;obstacleHits.clear();hideOverlay();started=true;});updateHud();}
function showPause(){paused=true;showOverlay(`<article class="mr-dialog"><p class="mr-kicker">RALLY PAUSED</p><h2 id="mr-overlay-title">Take a breath.</h2><p>Your place on the road and every notebook entry are safe.</p><div class="mr-dialog-actions"><button class="mr-primary" id="mr-resume">Resume rally</button><button class="mr-secondary" id="mr-reset-gate">Reset to last gate (x = ${lastGateX})</button><button class="mr-secondary" id="mr-return-town">Return to town (keep progress)</button><button class="mr-secondary" id="mr-restart-dialog">Restart</button></div></article>`);$('#mr-resume').addEventListener('click',()=>{paused=false;hideOverlay();});$('#mr-reset-gate').addEventListener('click',()=>{progress=lastGateX;velocity=0;lateral=0;lateralSpeed=0;rallyCar.remainder=0;paused=false;hideOverlay();updateHud();});$('#mr-return-town').addEventListener('click',()=>{saveRallyState();if(window.parent!==window)window.parent.location.href='/';else location.href='/';});$('#mr-restart-dialog').addEventListener('click',restart);}
function showVictory(){started=false;const stars=spanSplits.filter(time=>Number.isFinite(time)&&time<=SPAN_PAR_SECONDS).length;showOverlay(`<article class="mr-dialog"><p class="mr-kicker">CROSSING COMPLETE · TASK SHEET 2</p><h2 id="mr-overlay-title">The light made it across.</h2><p class="mr-story">All six spans, their domains and values, all five joins, and the three shifted-join practice checks are recorded. The real road is one continuous path; the procession reaches the far ridge together.</p><p>Final coordinate: <b>(24, 2)</b> · six spans · five verified joins · <b>${stars}/6 sector stars</b>.</p><div class="mr-dialog-actions"><button class="mr-primary" id="mr-play-again">Drive again</button><a class="mr-secondary" href="/documents.html">Review Task Sheet 2</a></div></article>`);$('#mr-play-again').addEventListener('click',restart);if(isTourMode&&window.parent!==window)window.parent.postMessage({type:'math-bridge-complete'},location.origin);}
function recordAnswer(type:string,prompt:string,value:string){const li=document.createElement('li'),x=prompt.match(/x = ([\d]+)/)?.[1]??'';if(type==='value')li.textContent=`${prompt} → ${value}`;else if(type==='domain')li.textContent=`Domain recorded: ${value}`;else if(type==='practice'){const shift=prompt.match(/shifted (upward|downward) by (\d+)/);li.textContent=`Practice x = ${x} · right span shifted ${shift?.[1]??''} ${shift?.[2]??''}: ${value}`;}else li.textContent=`Join solved at x = ${x}: ${value}`;notes.querySelector('.mr-empty')?.remove();notes.append(li);}
function recordGate(x:number){gateRecords.push(x);const li=document.createElement('li');li.textContent=`Gate crossed at x = ${x} · endpoint collected`;notes.querySelector('.mr-empty')?.remove();notes.append(li);}
function formatClock(seconds:number){const whole=Math.max(0,seconds);return `${String(Math.floor(whole/60)).padStart(2,'0')}:${(whole%60).toFixed(1).padStart(4,'0')}`;}
function recordSplit(pieceIndex:number){const time=sectorSeconds+sectorPenalty;spanSplits[pieceIndex]=time;const li=document.createElement('li');li.textContent=`Span ${pieceIndex+1}: ${time.toFixed(1)}s / ${SPAN_PAR_SECONDS}s par · ${time<=SPAN_PAR_SECONDS?'★':'—'}`;notes.querySelector('.mr-empty')?.remove();notes.append(li);}
function miniGraph(piece:typeof RALLY_PIECES[number]){const values=Array.from({length:13},(_,i)=>piece.at(piece.lo+(piece.hi-piece.lo)*i/12));const low=Math.min(...values),high=Math.max(...values),span=Math.max(.01,high-low);const points=values.map((y,i)=>`${(i/12*42+1).toFixed(1)},${(21-(y-low)/span*16).toFixed(1)}`).join(' ');return `<svg class="mr-spark" viewBox="0 0 44 24" aria-hidden="true"><polyline points="${points}" fill="none" stroke="${piece.kind==='line'?'#e9b45f':'#ef8c88'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;}
function refreshNotebook(){const p=state.piece;pieceList.innerHTML=RALLY_PIECES.map((piece,i)=>`<div class="mr-piece ${i===p?'is-active':''} ${state.completedPieces.includes(i+1)||(state.won&&i===5)?'is-done':''}"><i>${String(i+1).padStart(2,'0')}</i><code>${equations[i]}</code>${miniGraph(piece)}</div>`).join('');}
function updateTelemetry(){speedEl.textContent=String(Math.round(Math.abs(velocity)*44));rallyTime.textContent=formatClock(rallySeconds+rallyPenalty);sectorTime.textContent=formatClock(sectorSeconds+sectorPenalty);progressBar.style.width=`${Math.max(0,Math.min(100,progress/24*100))}%`;const task=taskFor(state);sectorPar.textContent=task.type==='final-lap'?`LAP · PAR ${CROSSCHECK_PAR_SECONDS}s`:task.type==='practice-join'?'PRACTICE':`SECTOR · PAR ${SPAN_PAR_SECONDS}s`;if(task.type==='station')distanceEl.textContent=`Target ${task.x.toFixed(1)} · ${Math.abs(task.x-progress).toFixed(2)} x-units away · stop with S / ↓`;if(task.type==='final-lap')objective.textContent=`Cross-check the complete path: x = ${progress.toFixed(1)} / 24`;}
function updateHud(){const task=taskFor(state);sectionEl.textContent=state.won?'CROSSING COMPLETE':task.type==='final-lap'?'FINAL CROSS-CHECK':task.type==='practice-join'?`PRACTICE ${task.practiceIndex+1} / 3`:`SPAN ${Math.min(state.piece+1,6)} / 6`;
 if(task.type==='gate')objective.textContent=`Drive through the ${task.label.toLowerCase()} at x = ${task.x}`;
 else if(task.type==='station')objective.textContent=`Park at the glowing point x = ${task.x} to read f${task.piece}(x)`;
 else if(task.type==='value')objective.textContent=`Checkpoint ready · read the road at x = ${task.x}`;
 else if(task.type==='domain')objective.textContent=`Gate checkpoint · record the domain of piece ${task.piece}`;
 else if(task.type==='join')objective.textContent=`Join checkpoint at x = ${task.x} · confirm the two heights`;
 else if(task.type==='practice-join')objective.textContent=`Practice blueprint · compare the two outputs at x = ${task.x}`;
 else if(task.type==='final-lap')objective.textContent=`Cross-check the complete path: x = ${progress.toFixed(1)} / 24`;
 else objective.textContent=state.won?'The procession has crossed.':'Checkpoint ready.';
 const target=task.type==='station'?task.x:task.type==='gate'?task.x:task.type==='final-lap'?24:progress;
 distanceEl.textContent=task.type==='station'?`Target ${target.toFixed(1)} · ${Math.abs(target-progress).toFixed(2)} x-units away · stop with S / ↓`:'W / ↑ accelerate · S / ↓ brake / reverse · A D / ← → steer';
 progressBar.style.width=`${Math.max(0,Math.min(100,progress/24*100))}%`;speedEl.textContent=String(Math.round(Math.abs(velocity)*44));refreshNotebook();}

function startAudio(){if(muted)return;try{const ctx=getSharedAudioContext();if(!ctx)return;if(!audio){audio=ctx;const dest=getSharedMasterDestination()??ctx.destination;const eo=ctx.createOscillator();const eg=ctx.createGain();eo.type='sawtooth';eo.frequency.value=48;eg.gain.value=0;eo.connect(eg);eg.connect(dest);eo.start();const ao=ctx.createOscillator();const ag=ctx.createGain();ao.type='sine';ao.frequency.value=108;ag.gain.value=0;ao.connect(ag);ag.connect(dest);ao.start();engineOsc=eo;engineGain=eg;ambientOsc=ao;ambientGain=ag;}if(audio.state==='suspended')void audio.resume().catch(()=>{});}catch{}}
function unlockAudio(){if(disposed||muted)return;startAudio();resumeSharedAudio();}
function updateAudio(){if(audio&&engineOsc&&engineGain){engineOsc.frequency.setTargetAtTime(46+Math.abs(velocity)*32,audio.currentTime,.08);engineGain.gain.setTargetAtTime(muted?0:.012+Math.abs(velocity)*.005,audio.currentTime,.12);if(ambientGain)ambientGain.gain.setTargetAtTime(muted?0:.005,audio.currentTime,.18);}}
function beep(freq=700){if(muted)return;startAudio();sharedBeep(freq,.18,'sine',.055);}
function flashImpact(){const world=$<HTMLElement>('.mr-world');world.classList.remove('is-hit');void world.offsetWidth;world.classList.add('is-hit');window.setTimeout(()=>world.classList.remove('is-hit'),380);}
// Held controls come from every source (keys, on-screen pads) and are re-derived each frame,
// so a key still held after a dialog closes keeps driving and a released source never sticks.
function syncControls(){steer=steerFromHeld(heldInputs);throttle=heldInputs.active('gas')?1:0;braking=heldInputs.active('brake');}
function setControl(id:string,control:string,on:boolean){heldInputs.set(id,control,on);syncControls();}
function releaseControls(){heldInputs.releaseAll();syncControls();}
function resumeFromPause(){paused=false;autoPaused=false;hideOverlay();}
function onKeyDown(e:KeyboardEvent){if(shouldPreventGameKey(e.key,e.target,{dialogOpen}))e.preventDefault();if(e.repeat)return;
 if(dialogOpen){if(paused&&(e.key==='Escape'||e.key==='p'||e.key==='P')){e.preventDefault();resumeFromPause();}return;}
 if(e.key==='p'||e.key==='P'||e.key==='Escape'){showPause();return;}
 const control=rallyControlForKey(e.key);if(control)setControl(keySourceId(e.key),control,true);
}
// The release must name the same source id the press registered, otherwise the
// held-control tracker keeps steering/throttle/brake latched after the key is let go.
function onKeyUp(e:KeyboardEvent){const control=rallyControlForKey(e.key);if(control)setControl(keySourceId(e.key),control,false);}
function restart(){sessionStorage.removeItem('rally-session-state');state.piece=0;state.phase='start-gate';state.completedPieces.length=0;state.answers.length=0;state.wrong=0;state.won=false;state.crosscheckStart=null;state.practiceIndex=0;rallySeconds=sectorSeconds=rallyPenalty=sectorPenalty=0;spanSplits.length=0;progress=0;velocity=lateral=lateralSpeed=0;rallyCar.remainder=0;obstacleHits.clear();dust?.reset();skids?.reset();gateBanners?.reset();cheerCrowd?.reset();dustClock=0;started=false;paused=false;notes.innerHTML='<li class="mr-empty">No coordinates collected yet.</li>';hideOverlay();intro();updateHud();}

function tick(now:number){if(disposed||!visible||contextLost)return;raf=requestAnimationFrame(tick);const dt=clampFrameDelta((now-lastTime)/1000,{max:.04,min:.001});lastTime=now;if(!renderer)return;
 syncControls();
 if(started&&!paused&&!dialogOpen){
   rallySeconds+=dt;sectorSeconds+=dt;
   const previousProgress=progress;
   // The integrator object is reused every frame so the leftover fixed-step time
   // survives between frames; a fresh object each frame would drop it and make
   // the drive depend on the frame rate.
   rallyCar.x=progress;rallyCar.speed=velocity;rallyCar.lateral=lateral;rallyCar.lateralSpeed=lateralSpeed;
   const driving=stepRallyCar(rallyCar,{throttle,brake:braking,steer},dt);
   progress=driving.x;velocity=driving.speed;lateral=driving.lateral;lateralSpeed=driving.lateralSpeed;
   car.rotation.z=THREE.MathUtils.damp(car.rotation.z,-steer*.085-lateralSpeed*.025,4.2,dt);car.rotation.y=THREE.MathUtils.damp(car.rotation.y,-steer*.055-velocity*.009,4,dt);
   obstacleSpecs.forEach((hazard,index)=>{
     const crossed=previousProgress<=hazard.x+.14&&progress>=hazard.x-.14;
     if(!obstacleHits.has(index)&&crossed&&Math.abs(lateral-hazard.lane)<1.05){obstacleHits.add(index);applyRallyCollision(driving,hazard.lane);velocity=driving.speed;lateralSpeed=driving.lateralSpeed;rallyPenalty+=COLLISION_TIME_PENALTY;sectorPenalty+=COLLISION_TIME_PENALTY;flashImpact();beep(190);}
   });
   const event=controller.handleDrive({x:progress,speed:velocity});
   if(event.triggered){
     if(event.event==='gate'&&event.task?.type==='gate'){recordGate(event.task.x);lastGateX=event.task.x;if(taskFor(state).type==='station'){sectorSeconds=0;sectorPenalty=0;}emitBurst();beep(790);gateBanners?.pass(GATE_POSITIONS.indexOf(event.task.x));cheerCrowd?.waveAt(event.task.x,now/1000,1.2);saveRallyState();}
     if(event.event==='parked'){emitBurst();beep(650);saveRallyState();}
     if(event.event==='finish'){emitBurst();beep(880);cheerCrowd?.waveAt(24,now/1000,1.35);saveRallyState();}
     presentDialog(event.dialog);
     updateHud();
   }
   // Braking cue: approaching x = 2 (first station checkpoint) — show a
   // visible stop zone and warn to brake with S / ↓.
   const approachingFirstStation=state.piece===0&&state.phase==='start-gate'&&progress>1.3&&progress<2.0&&!brakingCue;
   if(approachingFirstStation){brakingCue=true;showStopZone=true;const cue=document.getElementById('mr-braking-cue');if(cue)cue.hidden=false;}
   if(showStopZone&&progress>=2.0){showStopZone=false;const cue=document.getElementById('mr-braking-cue');if(cue)cue.hidden=true;}
   // Dust plumes trail the rear wheels; skid ribbons paint the deck under slide.
   const speedAbs=Math.abs(velocity),sliding=Math.abs(lateralSpeed)>1.15;
   cheerCrowd?.observeCar(progress,now/1000);
   dustClock+=dt;
   if(dustClock>.055&&(speedAbs>.55||sliding)){
     dustClock=0;
     const strength=Math.min(1,speedAbs/5.4)*(.5+(braking?.5:0)+(sliding?.3:0));
     for(const side of [-1,1])dust?.emit({x:lateral+side*.82,y:graphY(progress)+.3,z:worldZ(progress)+1.18},{vx:side*.2,vy:.95,vz:1.35,size:.5+strength*.5,life:.95+strength*.55,strength});
   }
   if(((braking&&speedAbs>1.5)||sliding)&&speedAbs>.75)for(const side of [-1,1])skids?.mark(side<0?0:1,{x:lateral+side*.9,y:graphY(progress)+.01,z:worldZ(progress)+1.03});
 }
 const y=graphY(progress);car.position.set(lateral,y+.1,worldZ(progress));
 const speedRatio=Math.min(1,Math.abs(velocity)/5.4);
 const camTarget=new THREE.Vector3(lateral*.42-lateralSpeed*.22,y+4.25+speedRatio*.4,worldZ(progress)+14.5+speedRatio*3.2);
 camera.position.lerp(camTarget,1-Math.exp(-dt*(4.1+speedRatio*1.8)));
 // Camera lane: a few millimetres of speed shake and lean, added after the
 // chase camera has decided its pose. Absent at rest, so a parked car is still.
 const feel=driveFeel({speed:speedRatio,steer,time:now/1000});
 camera.position.x+=feel.x;camera.position.y+=feel.y;
 const chaseFov=THREE.MathUtils.damp(camera.fov,62+speedRatio*14,3.2,dt);
 camera.lookAt(lateral*.18-lateralSpeed*.12+feel.x*.6,y+1.5,worldZ(progress)-20-speedRatio*5.5);
 camera.rotation.z=THREE.MathUtils.damp(camera.rotation.z,-steer*.032-lateralSpeed*.008+feel.roll,3.5,dt);
 camera.fov=chaseFov+feel.fov;camera.updateProjectionMatrix();
 $<HTMLElement>('.mr-world').classList.toggle('is-fast',speedRatio>.55);
 const markers=(scene.userData.markers as THREE.Group[]|undefined)||[];markers.forEach((m,i)=>{const ring=m.children[0] as THREE.Mesh;ring.rotation.z=now*.0008+i*.6;ring.scale.setScalar(1+Math.sin(now*.003+i)*.055);});
 if(burstGeometry){const attr=burstGeometry.getAttribute('position') as THREE.BufferAttribute;let brightest=0;for(let i=0;i<burstLife.length;i++){const j=i*3;if(burstLife[i]>0){burstLife[i]-=dt;brightest=Math.max(brightest,burstLife[i]);attr.setXYZ(i,attr.getX(i)+burstVelocity[j]*dt,attr.getY(i)+burstVelocity[j+1]*dt,attr.getZ(i)+burstVelocity[j+2]*dt);burstVelocity[j+1]-=6*dt;}else attr.setXYZ(i,-100,-100,-100);}attr.needsUpdate=true;if(burstMaterial)burstMaterial.opacity=Math.min(1,brightest*1.5);}
 dust?.update(dt,camera);skids?.update(dt);gateBanners?.update(dt);cheerCrowd?.update(now/1000);
 updateTelemetry();updateAudio();renderer.render(scene,camera);
 perfOverlay?.frame(dt,{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??0,preset,quality:'auto',tier:0,ratio:profile.ratio,width:renderer.domElement.width,height:renderer.domElement.height,realm:'rally',fpsLimit:profile.fps});
}

try{buildScene();}catch{ /* A clear 2D fallback link is shown by buildScene when WebGL cannot initialize. */}
const onResize=()=>{if(!renderer)return;const w=host.clientWidth,h=host.clientHeight;profile=renderProfile({width:w,height:h,dpr:devicePixelRatio||1,quality:'auto',preset});renderer.setPixelRatio(profile.ratio);host.dataset.pixelRatio=renderProfile({width:w,height:h,dpr:devicePixelRatio||1,quality:'auto'}).ratio.toFixed(3);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};
const rallyHelp=mountHelpOverlay(document.querySelector<HTMLElement>('#rally-app')!,'rally');document.querySelector('.mr-actions')?.append(rallyHelp.button);
const rallySettings=mountVisitSettings(document.querySelector<HTMLElement>('#rally-app')!,{deferUntilReady:false});document.querySelector('#help-overlay .controls-help-card')?.append(rallySettings.element);
const gamepadBridge=mountGamepadBridge({profile:'rally'});
window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);window.addEventListener('resize',onResize);
$('#mr-pause').addEventListener('click',()=>{if(!dialogOpen)showPause();});$('#mr-mute').addEventListener('click',e=>{muted=!muted;(e.currentTarget as HTMLButtonElement).setAttribute('aria-pressed',String(muted));(e.currentTarget as HTMLButtonElement).textContent=muted?'♪̸':'♫';if(!muted)startAudio();updateAudio();});$('#mr-restart').addEventListener('click',restart);
document.querySelectorAll<HTMLButtonElement>('[data-control]').forEach(button=>{const key=button.dataset.control!;button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);setControl(key,key,true);});button.addEventListener('pointerup',()=>setControl(key,key,false));button.addEventListener('pointercancel',()=>setControl(key,key,false));button.addEventListener('lostpointercapture',()=>setControl(key,key,false));});
function onVisibilityChange(){visible=!document.hidden;if(!visible){releaseControls();if(!paused){paused=true;pausedByVisibility=true;}cancelAnimationFrame(raf);}else if(hasWebGL&&!disposed&&!contextLost){if(pausedByVisibility){paused=false;pausedByVisibility=false;}if(!paused){lastTime=performance.now();raf=requestAnimationFrame(tick);}}}
document.addEventListener('visibilitychange',onVisibilityChange);
window.addEventListener('blur',releaseControls);
// First gesture unlocks the shared audio context (browsers block audio until a user gesture).
window.addEventListener('pointerdown',unlockAudio,{passive:true});
window.addEventListener('keydown',unlockAudio);

function releaseRallyGpu(){if(!renderer)return;try{renderer.dispose();renderer.renderLists?.dispose();renderer.forceContextLoss?.();}catch{}const materials=new Set<THREE.Material>();const geometries=new Set<THREE.BufferGeometry>();scene?.traverse(object=>{if(!(object instanceof THREE.Mesh||object instanceof THREE.Points))return;geometries.add(object.geometry);for(const entry of Array.isArray(object.material)?object.material:[object.material])materials.add(entry);});geometries.forEach(geometry=>geometry.dispose());materials.forEach(material=>{for(const value of Object.values(material))if(value instanceof THREE.Texture)value.dispose();material.dispose();});}
function disposeRally(){disposed=true;cancelAnimationFrame(raf);rallyHelp.dispose();rallySettings.dispose();gamepadBridge.dispose();window.removeEventListener('keydown',onKeyDown);window.removeEventListener('keyup',onKeyUp);window.removeEventListener('blur',releaseControls);window.removeEventListener('pointerdown',unlockAudio);window.removeEventListener('keydown',unlockAudio);detachRecovery();window.removeEventListener('resize',onResize);document.removeEventListener('visibilitychange',onVisibilityChange);try{engineOsc?.stop();ambientOsc?.stop();scene?.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});dust?.dispose();skids?.dispose();gateBanners?.dispose();cheerCrowd?.dispose();releaseRallyGpu();}catch{}perfOverlay?.dispose();closeSharedAudio();}

refreshNotebook();updateHud();if(hasWebGL){intro();raf=requestAnimationFrame(tick);}else overlay.hidden=true;
if(hasWebGL)detachRecovery=attachContextRecovery(renderer!.domElement,{
 onLost(){contextLost=true;cancelAnimationFrame(raf);releaseControls();objective.textContent='Graphics reset · the rally waits until the view returns.';},
 onRestored(){if(disposed)return;contextLost=false;if(visible){lastTime=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);}updateHud();}
});
window.addEventListener('pagehide',event=>{if(!event.persisted)disposeRally();});
