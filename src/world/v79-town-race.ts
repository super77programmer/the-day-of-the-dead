import * as T from 'three';
import './v79-town-race.css';
import {graphSegments} from '../learning-trail.mjs';
import {arenaCars,arenaMap,buildArenaGrandstands} from './arena-presentation';

interface RaceOptions {
  renderer:T.WebGLRenderer;
  scene:T.Scene;
  camera:T.PerspectiveCamera;
  mount?:HTMLElement;
  setPaused:(paused:boolean)=>void;
  wasPaused:boolean;
  prepareFrame?:(camera:T.PerspectiveCamera)=>void;
  onClose?:(completed:boolean)=>void;
}

/** Closed route inside Lantern Market, surrounded by the original court and shopfronts. */
export const townRaceWaypoints=[
  [31.2,-51.4],[32.8,-49],[32.78,-46.4],[31.7,-44.2],[33.5,-42.45],[36.5,-42.38],
  [37.25,-44.3],[36.39,-46.45],[36.41,-48.5],[37.8,-50.5],[36.8,-52.6],[33.9,-53],
] as const;

const GRAPH_LENGTH=16.5, RAMP_OUT=2.7, BRIDGE_Y_PER_UNIT=.115, ROAD_Y=.054;
// Keep the deck in its original physical location, but put the start/finish at its exit.
const COURSE_ORIGIN=4+GRAPH_LENGTH+RAMP_OUT;
type Piece=(typeof graphSegments)[number];
const openingQuestions=[
  {prompt:'Which x-value belongs to this piece?',choices:['6','2','9'],correct:1,hint:'A domain gives the allowed x-values. Look between the two endpoints.'},
  {prompt:'Which of these x-values can you use in this piece?',choices:['5','12','3'],correct:2,hint:'Compare each choice with both endpoints. Anything outside the interval belongs to another piece.'},
  {prompt:'Which of these x-values is on this piece, including its endpoints?',choices:['4','10','8'],correct:0,hint:'The ≤ signs include the endpoints as well as everything between them.'},
] as const;
function checkpointQuestion(piece:Piece,attempt:number){
  if(piece.id===1){
    const q=openingQuestions[attempt%openingQuestions.length];
    return {...q,explain:(answer:string)=>answer+' lies in ['+piece.lo+', '+piece.hi+']. This ramp follows '+piece.equation+'.'};
  }
  const x=piece.lo+[2,1,3][attempt%3], y=piece.at(x);
  const correct=(piece.id+attempt)%3,choices=[y+1,y-1].map(String);
  choices.splice(correct,0,String(y));
  return {prompt:'What is y when x = '+x+'?',choices,correct,
    hint:piece.kind==='parabola'?'Subtract inside the brackets, square the result, then multiply and add.':'Multiply the given x by its coefficient, then add or subtract the constant.',
    explain:()=> 'Putting x = '+x+' into '+piece.equation+' gives y = '+y+'.'};
}
function placementText(place:number,total:number){return (['','1st','2nd','3rd'][place]??place+'th')+' of '+total;}
function bridgeProfile(lapDistance:number,bridgeStart:number){
  const t=(lapDistance-bridgeStart)/GRAPH_LENGTH;
  if(t<0||t>1+RAMP_OUT/GRAPH_LENGTH)return {height:ROAD_Y,piece:null,x:0};
  if(t>1)return {height:ROAD_Y+BRIDGE_Y_PER_UNIT*graphSegments[5].at(24)*(1-(t-1)*GRAPH_LENGTH/RAMP_OUT),piece:null,x:24};
  const x=t*24,piece=graphSegments.find(p=>x<=p.hi)??graphSegments[5];
  return {height:ROAD_Y+BRIDGE_Y_PER_UNIT*piece.at(x),piece,x};
}

/** Optional local playtest. Caller owns tour state; we add temporary objects only. */
export function openTownRace({renderer,scene,camera:tourCamera,mount=document.body,setPaused,wasPaused,prepareFrame,onClose}:RaceOptions){
  if(document.querySelector('.v79-race')) throw new Error('Town race is already open');
  const focusBefore=document.activeElement;
  const camera=tourCamera.clone();
  camera.layers.set(0); camera.near=.12; camera.far=105; camera.fov=66; camera.updateProjectionMatrix();
  const course=new T.CatmullRomCurve3(townRaceWaypoints.map(([x,z])=>new T.Vector3(x,0,z)),true,'centripetal');
  course.arcLengthDivisions=512;
  const lap=course.getLength(), finish=lap;
  const bridgeStart=finish-GRAPH_LENGTH-RAMP_OUT;
  const bridgeAt=(lapDistance:number)=>bridgeProfile(lapDistance,bridgeStart);
  const root=new T.Group(); root.name='optional-town-race';
  const ownedGeometry=new Set<T.BufferGeometry>(),ownedMaterials=new Set<T.Material>();
  const box=new T.BoxGeometry(), wheel=new T.CylinderGeometry(.24,.24,.20,12);
  ownedGeometry.add(box).add(wheel);
  function material(color:string){const m=new T.MeshStandardMaterial({color,roughness:.7});ownedMaterials.add(m);return m;}
  const rubber=material('#171726'),glass=material('#504f76'),metal=material('#edd9b8'),pink=material('#b43063'),lineLight=material('#ffe7bc'),lineDark=material('#2a2338'),marigold=material('#eda347');
  function mesh(parent:T.Group,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  }
  const player=new T.Group(),carShell=new T.Group();root.add(player);player.add(carShell);
  // Tapered body sections produce a rounded nose and wide rear haunches.
  function loft(rings:number[][]){
    const points:number[]=[],faces:number[]=[];
    for(const [z,w,low,high,tuck] of rings)points.push(-w,low,z,w,low,z,w-tuck,high,z,-w+tuck,high,z);
    for(let i=1;i<rings.length;i++) for(let j=0;j<4;j++){
      const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4,c=i*4+j,d=i*4+(j+1)%4;
      faces.push(a,b,c,c,b,d);
    }
    const t=(rings.length-1)*4;faces.push(0,2,1,0,3,2,t,t+1,t+2,t,t+2,t+3);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(faces);g.computeVertexNormals();ownedGeometry.add(g);return g;
  }
  const bodyGeo=loft([[-.96,.43,.20,.37,.06],[-.79,.53,.19,.45,.045],[-.30,.57,.18,.52,.055],[.37,.57,.18,.53,.06],[.80,.53,.20,.49,.04],[.96,.45,.25,.41,.045]]);
  const cabinGeo=loft([[-.43,.37,.49,.51,.01],[-.23,.39,.49,.77,.105],[.21,.40,.50,.82,.11],[.46,.39,.50,.75,.12],[.62,.36,.49,.52,.035]]);
  const roofGeo=loft([[-.23,.278,.769,.785,.006],[.21,.287,.814,.831,.007],[.44,.273,.748,.771,.01]]);
  // The cabin is dark glass, with a separately painted roof and slim pillars.
  glass.side=T.DoubleSide;marigold.side=T.DoubleSide;
  mesh(carShell,bodyGeo,marigold,0,0,0);
  const playerCabin=mesh(carShell,cabinGeo,glass,0,0,0);
  const playerRoof=mesh(carShell,roofGeo,marigold,0,0,0);
  mesh(carShell,box,rubber,0,.30,-.933,.50,.12,.073);
  mesh(carShell,box,rubber,0,.26,.908,.93,.11,.10);
  const archTrim=material('#553149');
  const hubGeo=new T.CylinderGeometry(.13,.13,.214,10);ownedGeometry.add(hubGeo);
  const archGeo=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:11},(_,i)=>{
    const a=i*Math.PI/10;return new T.Vector3(0,.238+Math.sin(a)*.253,Math.cos(a)*.27);
  })),14,.025,5,false);ownedGeometry.add(archGeo);
  for(const x of [-.55,.55]){
    for(const z of [-.57,.59]){
      mesh(player,wheel,rubber,x,.24,z).rotation.z=Math.PI/2;
      mesh(player,hubGeo,metal,x,.24,z).rotation.z=Math.PI/2;
      mesh(carShell,archGeo,archTrim,x*.95,0,z);
    }
    const pillar=mesh(carShell,box,marigold,x*.60,.633,.278,.024,.25,.036);
    pillar.rotation.z=Math.sign(x)*.24;
    mesh(carShell,box,metal,x*.65,.368,-.914,.18,.075,.092);
    mesh(carShell,box,pink,x*.683,.353,.934,.195,.075,.041);
  }
  // Share the player's existing meshes and wheels; only the rival paint is new.
  const rivals=[
    {color:'#37bba6',lane:-1,gap:1.75,finished:false,phase:.2},
    {color:'#9568e8',lane:1,gap:-1.45,finished:false,phase:2.1},
  ].map(spec=>{
    const paint=material(spec.color);paint.side=marigold.side;
    const car=player.clone(true);
    car.name=spec.lane<0?'Teal rival':'Violet rival';
    car.scale.setScalar(.82);
    car.traverse(o=>{if(o instanceof T.Mesh&&o.material===marigold)o.material=paint;});
    root.add(car);
    return {...spec,car,offset:spec.lane*.73};
  });
  const place=()=>1+rivals.filter(r=>r.finished||r.gap>.03).length;
  const total=rivals.length+1;
  // Small removable markers, batched into one draw; no changes to the town geometry.
  const marks=new T.InstancedMesh(box,marigold,34),obj=new T.Object3D();
  const sample=new T.Vector3(),ahead=new T.Vector3(),side=new T.Vector3();
  function pose(distance:number,offset:number){
    const local=((distance%lap)+lap)%lap;
    const u=(local+COURSE_ORIGIN)%lap/lap;
    course.getPointAt(u,sample);
    course.getTangentAt(u,ahead);
    side.set(-ahead.z,0,ahead.x);
    sample.addScaledVector(side,offset);
    sample.y=bridgeAt(local).height;
  }
  const courseSamples=Array.from({length:144},(_,i)=>{pose(lap*i/144,0);return {x:sample.x,z:sample.z};});
  const courseCheckpoints=graphSegments.map(p=>{pose(bridgeStart+GRAPH_LENGTH*p.lo/24,0);return {x:sample.x,z:sample.z};});
  const minimap=arenaMap(courseSamples,courseCheckpoints);
  const grandstands=buildArenaGrandstands(root,box,courseSamples);
  const selectedPaint=material(arenaCars[0].color);selectedPaint.side=marigold.side;
  carShell.traverse(o=>{if(o instanceof T.Mesh&&o.material===marigold)o.material=selectedPaint;});
  for(let i=0;i<34;i++){pose(i*lap/34,0);obj.position.set(sample.x,sample.y+.008,sample.z);obj.rotation.y=Math.atan2(-ahead.x,-ahead.z);obj.scale.set(.07,.025,.45);obj.updateMatrix();marks.setMatrixAt(i,obj.matrix);}
  root.add(marks);
  // Dress the existing circuit without changing its route, questions, or collision model.
  // A single vertex-coloured instance batch carries the stadium architecture.
  const fixtures:{matrix:T.Matrix4;color:T.Color}[]=[];
  function fixture(x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number,color:string){
    obj.position.set(x,y,z);obj.rotation.set(0,yaw,0);obj.scale.set(sx,sy,sz);
    obj.updateMatrix();fixtures.push({matrix:obj.matrix.clone(),color:new T.Color(color)});
  }
  function trackFixture(d:number,offset:number,height:number,sx:number,sy:number,sz:number,color:string){
    pose(d,offset);fixture(sample.x,sample.y+height,sample.z,sx,sy,sz,Math.atan2(-ahead.x,-ahead.z),color);
  }
  const indigo='#253147',creamStone='#f4d4a0',trackPink='#d05279',gold='#ffb251';
  // Both painted edge strips remain passable at the car's full steering reach.
  // Flush reflectors mark the edge; no walls cross the lane.
  for(let i=0;i<88;i++){
    const d=i*lap/88;
    for(const side of [-1,1]){
      trackFixture(d,1.18*side,-.011,.095,.018,.365,i%6<3?creamStone:trackPink);
      // Flush reflector caps read as boundaries without narrowing the turns.
      if(i%8===0)trackFixture(d,1.36*side,-.013,.10,.017,.10,gold);
    }
  }
  // One circuit from the same grid, after the last equation's runoff.
  for(let row=0;row<2;row++)for(let col=0;col<8;col++){
    pose(finish,0);
    const yaw=Math.atan2(-ahead.x,-ahead.z),basis=new T.Vector3((col-3.5)*.28,0,(row-.5)*.21).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw);
    fixture(sample.x+basis.x,sample.y-.01,sample.z+basis.z,.28,.018,.21,yaw,(row+col)%2?indigo:creamStone);
  }
  for(const side of [-1,1]){
    trackFixture(0,2.03*side,1.67,.15,3.36,.18,indigo);
    trackFixture(0,2.03*side,.61,.17,.12,.20,gold);
    trackFixture(0,2.03*side,1.82,.17,.12,.20,gold);
  }
  trackFixture(0,0,3.39,4.23,.09,.14,indigo);
  trackFixture(0,0,3.46,4.30,.04,.17,gold);
  const fixturesMaterial=new T.MeshStandardMaterial({color:'#ffffff',roughness:.83});
  ownedMaterials.add(fixturesMaterial);
  const stadium=new T.InstancedMesh(box,fixturesMaterial,fixtures.length);
  stadium.name='Lantern Market stadium and track boundaries';
  fixtures.forEach(({matrix,color},i)=>{stadium.setMatrixAt(i,matrix);stadium.setColorAt(i,color);});
  root.add(stadium);
  // Canvas-backed lettering is only created after the race loads, not on normal visits.
  const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=96;
  const signContext=typeof window.CanvasRenderingContext2D==='undefined'?null:signCanvas.getContext('2d');
  let stadiumLabel:T.CanvasTexture|undefined;
  if(signContext){
    signContext.fillStyle=indigo;signContext.fillRect(0,0,512,96);
    signContext.fillStyle=creamStone;signContext.textAlign='center';
    signContext.font='bold 32px system-ui';signContext.fillText('MARIGOLD ARENA',256,38);
    signContext.fillStyle=gold;signContext.font='bold 23px system-ui';signContext.fillText('START  /  FINISH',256,73);
    stadiumLabel=new T.CanvasTexture(signCanvas);stadiumLabel.colorSpace=T.SRGBColorSpace;
    const labelMaterial=new T.MeshBasicMaterial({map:stadiumLabel});ownedMaterials.add(labelMaterial);
    const labelGeo=new T.PlaneGeometry(1.14,.32);ownedGeometry.add(labelGeo);
    pose(0,2.36);
    const yaw=Math.atan2(-ahead.x,-ahead.z);
    for(const dir of [-1,1]){
      const label=mesh(root,labelGeo,labelMaterial,sample.x+dir*ahead.x*.111,sample.y+1.77,sample.z+dir*ahead.z*.111);
      label.rotation.y=yaw+(dir===1?Math.PI:0);
    }
  }
  function disposeStadium(){grandstands.dispose();stadium.dispose();stadiumLabel?.dispose();}
  // All four of the authored Lantern Stage dancers stand <0.60 m from the
  // final turn's centreline. No other market residents are modified.
  const gridDancerPositions=[[33.5,-53.4],[36.5,-53.4],[34.2,-52.5],[35.8,-52.5]];
  const hiddenGridDancers=new Map<T.Object3D,boolean>();
  function reserveStartGrid(){
    scene.traverse(actor=>{
      if(actor.name!=='Lantern market dancer')return;
      if(!gridDancerPositions.some(([x,z])=>Math.abs(actor.position.x-x)<.025&&Math.abs(actor.position.z-z)<.025))return;
      hiddenGridDancers.set(actor,actor.visible);actor.visible=false;
    });
  }
  function restoreStartGrid(){for(const [actor,visible] of hiddenGridDancers)actor.visible=visible;hiddenGridDancers.clear();}

  // One removable 3D deck, profiled directly from the six task-sheet equations.
  const deck=new T.BufferGeometry(), vertices:number[]=[],index:number[]=[];
  const stripeColors:number[]=[];
  const deckStops=Array.from({length:91},(_,i)=>bridgeStart+i*(GRAPH_LENGTH+RAMP_OUT)/90);
  // Include exact segment joins even when the mesh sampling step falls between them.
  for(const p of graphSegments)if(p.id<6)deckStops.push(bridgeStart+GRAPH_LENGTH*p.hi/24);
  deckStops.sort((a,b)=>a-b);
  const cream=new T.Color('#a25936'),terracotta=new T.Color('#703c49'),trim=new T.Color('#ffb852');
  for(const [i,d] of deckStops.entries()){
    const p=bridgeAt(d);
    for(const offset of [-1.27,-1.16,1.16,1.27]){
      pose(d,offset);vertices.push(sample.x,p.height-.026,sample.z);
      const color=Math.abs(offset)>1.2?trim:(p.piece?.kind==='parabola'?terracotta:cream);stripeColors.push(color.r,color.g,color.b);
    }
    if(i)for(let k=0;k<3;k++){const a=(i-1)*4+k,b=i*4+k;index.push(a,a+1,b,b,a+1,b+1);}
  }
  deck.setIndex(index);deck.setAttribute('position',new T.Float32BufferAttribute(vertices,3));deck.setAttribute('color',new T.Float32BufferAttribute(stripeColors,3));deck.computeVertexNormals();ownedGeometry.add(deck);
  const deckMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93});ownedMaterials.add(deckMaterial);
  const bridge=new T.Mesh(deck,deckMaterial);bridge.name='Six-function race crossing';root.add(bridge);

  const ui=document.createElement('dialog');ui.className='v79-race';ui.setAttribute('aria-label','The Last Lantern Run');
  ui.innerHTML=`<div class="v79-race-hud"><span data-speed>0 km/h</span><span data-lap>Lap 1 / 1</span><strong data-position aria-label="Race position">2nd of 3</strong><label>Boost <meter min="0" max="100" value="100"></meter></label><button data-exit>Exit race</button></div><p class="v79-race-keyboard" hidden>A/D or ←/→ steer · S or ↓ brake · Space boost</p><p data-bridge-label class="v79-race-bridge-label" hidden></p><div class="v79-race-card" role="dialog" aria-label="Race checkpoint"><h2>The Last Lantern Run</h2><p class="arena-kicker">Marigold Arena · Lantern Market</p><p>One lap. Six bridge checkpoints. Pick your livery, then bring the lantern home.</p><fieldset class="arena-car-picker"><legend>Choose your car <small>Looks only · same handling</small></legend>${arenaCars.map((car,i)=>`<label><input type="radio" name="arena-car" value="${i}" ${i===0?'checked':''}><span class="arena-car-option"><svg viewBox="0 0 64 26" aria-hidden="true"><path d="${['M3 18l7-5 9-1 8-8h13l10 9 8 1 4 5v2H3z','M3 18l5-6 12-1 6-9h19l9 12 6 2 2 4H3z','M3 18l10-5 9-1 8-6h11l9 5 10 4 2 5H3z'][i]}" fill="${car.color}"/><path d="M25 13l5-6h10l7 6z" fill="#29223b"/><circle cx="15" cy="20" r="5"/><circle cx="50" cy="20" r="5"/></svg><strong>${car.name}</strong></span></label>`).join('')}</fieldset><p class="arena-controls-hint">The car follows the track. Steer side to side, brake, or hold Boost.</p><button data-start>Start race</button></div><aside class="arena-minimap" aria-label="Track map" hidden><span>Track map</span>${minimap.markup}</aside><div class="arena-countdown" role="status" aria-live="polite" hidden></div><div class="v79-race-controls" hidden><button data-control="left" aria-label="Steer left">‹</button><button data-control="right" aria-label="Steer right">›</button><button data-control="brake" aria-label="Brake">Brake</button><button data-control="boost" aria-label="Boost">Boost</button></div>`;
  const card=ui.querySelector<HTMLElement>('.v79-race-card')!, controls=ui.querySelector<HTMLElement>('.v79-race-controls')!;
  const keyboard=ui.querySelector<HTMLElement>('.v79-race-keyboard')!;
  const speedLabel=ui.querySelector<HTMLElement>('[data-speed]')!,meter=ui.querySelector<HTMLMeterElement>('meter')!;
  const positionLabel=ui.querySelector<HTMLElement>('[data-position]')!;
  const bridgeLabel=ui.querySelector<HTMLElement>('[data-bridge-label]')!;
  const mapPanel=ui.querySelector<HTMLElement>('.arena-minimap')!;
  const mapCar=ui.querySelector<SVGCircleElement>('[data-map-car]')!;
  const countdown=ui.querySelector<HTMLElement>('.arena-countdown')!;
  let introRemaining=0,goRemaining=0;
  for(const input of ui.querySelectorAll<HTMLInputElement>('[name="arena-car"]')){
    input.addEventListener('change',()=>{
      if(!input.checked)return;
      const car=arenaCars[Number(input.value)];
      selectedPaint.color.set(car.color);
      const taller=car.profile==='rally',lower=car.profile==='sprint';
      const height=taller?1.14:lower?.90:1;
      for(const part of [playerCabin,playerRoof]){
        part.scale.set(taller?1.03:1,height,taller?1.12:lower?.90:1);
        part.position.y=.49*(1-height);
      }
    });
  }
  function startGrid(){
    card.hidden=true;mapPanel.hidden=false;countdown.hidden=false;countdown.textContent='3';
    introRemaining=3;
    ui.querySelector<HTMLButtonElement>('[data-exit]')?.focus({preventScroll:true});
  }
  function updateGrid(dt:number){
    if(introRemaining>0){
      introRemaining=Math.max(0,introRemaining-dt);
      const count=introRemaining>1e-6?String(Math.ceil(introRemaining-1e-6)):'GO';
      if(count!==countdown.textContent)countdown.textContent=count;
      if(count==='GO'){introRemaining=0;goRemaining=.65;start();}
    }else if(goRemaining>0){
      goRemaining=Math.max(0,goRemaining-dt);
      if(!goRemaining)countdown.hidden=true;
    }
  }
  const held=new Set<string>(), pressed=new Map<number,string>();
  const keys:Record<string,string>={ArrowLeft:'left',ArrowRight:'right',a:'left',d:'right',ArrowDown:'brake',s:'brake',' ':'boost'};
  const control=(k:string)=>held.has(k)||[...pressed.values()].includes(k);
  let alive=true,frame=0,last=0,distance=0,speed=0,boost=100,offset=0,previousHud=0,answerAttempt=0,checkpoint=0,running=false,completed=false;
  const wanted=new T.Vector3(),look=new T.Vector3();
  function clear(){held.clear();pressed.clear();}
  function visibilityChanged(){last=0;clear();}
  function close(){
    if(!alive)return;
    alive=false;cancelAnimationFrame(frame);clear();
    window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',clear);
    document.removeEventListener('visibilitychange',visibilityChanged);
    ui.close();ui.remove();document.body.classList.remove('v79-race-active');root.removeFromParent();
    restoreStartGrid();marks.dispose();disposeStadium();ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());
    setPaused(wasPaused);
    if(wasPaused) renderer.render(scene,tourCamera);
    if(focusBefore instanceof HTMLElement&&focusBefore.isConnected)focusBefore.focus({preventScroll:true});
    onClose?.(completed);
  }
  function keydown(e:KeyboardEvent){
    if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();close();return;}
    const k=keys[e.key]??keys[e.key.toLowerCase()];
    if(!running||!k)return;
    e.preventDefault();e.stopImmediatePropagation();held.add(k);
  }
  function keyup(e:KeyboardEvent){const k=keys[e.key]??keys[e.key.toLowerCase()];if(k){held.delete(k);if(running)e.stopImmediatePropagation();}}
  function start(){card.classList.remove('v79-race-question');card.hidden=true;controls.hidden=false;keyboard.hidden=false;last=0;clear();running=true;const exit=ui.querySelector<HTMLButtonElement>('[data-exit]')!;exit.focus({preventScroll:true});}
  function showQuestion(previousHint?:string){
    running=false;clear();card.classList.add('v79-race-question');card.hidden=false;controls.hidden=true;keyboard.hidden=true;card.replaceChildren();
    const questionPiece=graphSegments[checkpoint],question=checkpointQuestion(questionPiece,answerAttempt);
    const title=document.createElement('h2');title.textContent='Bridge checkpoint '+(checkpoint+1)+' of '+graphSegments.length;card.append(title);
    if(previousHint){const hint=document.createElement('p');hint.setAttribute('role','status');hint.textContent='Not quite. '+previousHint;card.append(hint);}
    const equation=document.createElement('p');equation.className='v79-race-formula';
    equation.textContent='Piece '+questionPiece.id+': '+questionPiece.equation+' · '+questionPiece.lo+' ≤ x ≤ '+questionPiece.hi;
    card.append(equation);
    const prompt=document.createElement('p');prompt.textContent=question.prompt;card.append(prompt);
    for(const [i,label] of question.choices.entries()){
      const button=document.createElement('button');button.textContent=label;card.append(button);
      button.onclick=()=>{
        if(i!==question.correct){answerAttempt++;showQuestion(question.hint);return;}
        checkpoint++;answerAttempt=0;
        const explanation=document.createElement('p');explanation.setAttribute('role','status');
        explanation.textContent=question.explain(label);
        const next=document.createElement('button');next.textContent='Drive the crossing';next.onclick=()=>{next.disabled=true;start();};
        card.replaceChildren(title,equation,explanation,next);next.focus();
      };
    }
    card.querySelector('button')?.focus();
  }
  function showFinish(){
    completed=true;running=false;clear();controls.hidden=true;keyboard.hidden=true;card.hidden=false;
    speed=0;speedLabel.textContent='0 km/h';bridgeLabel.hidden=true;
    card.setAttribute('aria-label','Race complete');
    const rank=placementText(place(),total);positionLabel.textContent=rank;
    card.innerHTML='<h2>Race complete</h2><p>Finished '+rank+' · 1 of 1 laps · All six pieces crossed</p><button type="button">Deliver the lantern</button>';
    const button=card.querySelector('button')!;button.onclick=showPayoff;button.focus();
  }
  function showPayoff(){
    card.setAttribute('aria-label','Lantern delivered');
    card.innerHTML='<h2>Lantern delivered</h2><p>The last lantern made it back to Lantern Market in time for the procession.</p><button type="button">Return to the Playroom CD</button>';
    const button=card.querySelector('button')!;button.onclick=close;button.focus();
  }
  function drawCar(group:T.Group,d:number,off:number){pose(d,off);group.position.copy(sample);const yaw=Math.atan2(-ahead.x,-ahead.z);
    const rise=bridgeAt((((d+.4)%lap)+lap)%lap).height-bridgeAt((((d-.4)%lap)+lap)%lap).height;
    group.rotation.set(Math.atan2(rise,.8),yaw,0,'YXZ');}
  function tick(now:number){
    if(!alive)return;
    const dt=document.hidden?0:Math.min(.25,last?Math.max(0,(now-last)/1000):0);last=document.hidden?0:now;
    for(let left=dt;running&&left>1e-6;){
      const step=Math.min(.025,left);left-=step;
      const steer=(control('right')?1:0)-(control('left')?1:0);
      offset=T.MathUtils.clamp(offset+steer*step*1.25,-.66,.66);
      const brake=control('brake'),using=!brake&&control('boost')&&boost>.1;
      boost=T.MathUtils.clamp(boost+(using?-34:13)*step,0,100);
      const desired=brake ? .52 : using ? 5.15 : 4.05;
      speed=T.MathUtils.damp(speed,desired,3.4,step);
      const gate=checkpoint<graphSegments.length?bridgeStart+GRAPH_LENGTH*graphSegments[checkpoint].lo/24:Infinity;
      distance=Math.min(gate,finish,distance+speed*step);
      for(const r of rivals){
        const wasAhead=r.gap>.03;
        const rhythm=Math.sin(distance*.43+r.phase)*.67;
        const target=(r.lane<0?1.72:-1.02)+rhythm+(4-speed)*1.7;
        if(r.finished)r.gap=Math.max(.05,finish+.45-distance);
        else{
          r.gap=T.MathUtils.damp(r.gap,T.MathUtils.clamp(target,-1.78,2.28),1.6,step);
          // A rival alongside moves away from the player rather than clipping through.
          const passing=1-T.MathUtils.smoothstep(Math.abs(r.gap),.48,1.35);
          const away=offset>.04?-1:offset<-.04?1:r.lane;
          r.offset=T.MathUtils.damp(r.offset,(passing>.2?away:r.lane)*(.73+.17*passing),4,step);
          if(distance+r.gap>=finish&&(distance<finish||wasAhead||r.gap>.03))r.finished=true;
        }
      }
      if(distance>=gate){speed=0;showQuestion();}
      else if(distance>=finish)showFinish();
    }
    updateGrid(dt);
    drawCar(player,distance,offset);
    for(const rival of rivals)drawCar(rival.car,distance+rival.gap,rival.offset);
    const bounce=Math.min(1,speed/4.05);
    carShell.position.y=(.006*Math.sin(distance*16)+.008*Math.sin(distance*9))*bounce;
    carShell.rotation.z=.012*Math.sin(distance*7)*bounce;
    const aspect=renderer.domElement.clientWidth/Math.max(1,renderer.domElement.clientHeight);
    const portrait=aspect<.9;
    pose(distance-(portrait?3.7:3.1),offset*.25);
    wanted.set(sample.x,sample.y+(portrait?2.65:2.17),sample.z);
    look.set(player.position.x*.70,player.position.y+.63,player.position.z*.70);
    for(const rival of rivals){look.x+=rival.car.position.x*.15;look.z+=rival.car.position.z*.15;}
    const fov=Math.max(66,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(26))/Math.max(.4,aspect))));
    if(camera.aspect!==aspect||camera.fov!==fov){camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix();}
    if(!dt)camera.position.copy(wanted);else camera.position.lerp(wanted,1-Math.exp(-13*dt));
    camera.lookAt(look);
    if(now-previousHud>100){speedLabel.textContent=Math.round(speed*3.6)+' km/h';
      const rank=placementText(place(),total);if(positionLabel.textContent!==rank)positionLabel.textContent=rank;
      const bridgePiece=distance<finish?bridgeAt(distance%lap).piece:null;
      bridgeLabel.hidden=!bridgePiece||!running;
      if(bridgePiece)bridgeLabel.textContent='Piece '+bridgePiece.id+' / 6 · '+bridgePiece.equation+' · '+bridgePiece.lo+' ≤ x ≤ '+bridgePiece.hi;
      meter.value=boost;previousHud=now;
      const [x,y]=minimap.xy(player.position);mapCar.setAttribute('cx',x.toFixed(1));mapCar.setAttribute('cy',y.toFixed(1));
      for(const dot of mapPanel.querySelectorAll<SVGCircleElement>('[data-map-check]')){
        const i=Number(dot.dataset.mapCheck);dot.classList.toggle('is-complete',i<checkpoint);
      }
    }
    if(!document.hidden){prepareFrame?.(camera);renderer.render(scene,camera);}
    frame=requestAnimationFrame(tick);
  }
  ui.querySelector<HTMLButtonElement>('[data-start]')!.onclick=startGrid;
  ui.querySelector<HTMLButtonElement>('[data-exit]')!.onclick=close;
  for(const button of controls.querySelectorAll<HTMLButtonElement>('button')){
    button.onpointerdown=e=>{e.preventDefault();pressed.set(e.pointerId,button.dataset.control!);button.setPointerCapture(e.pointerId);};
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{pressed.delete(e.pointerId);};
  }
  ui.addEventListener('cancel',event=>{event.preventDefault();close();});
  mount.append(ui);
  try{ui.showModal();}catch(error){
    ui.remove();marks.dispose();disposeStadium();ownedGeometry.forEach(g=>g.dispose());ownedMaterials.forEach(m=>m.dispose());throw error;
  }
  setPaused(true);reserveStartGrid();scene.add(root);document.body.classList.add('v79-race-active');
  document.addEventListener('visibilitychange',visibilityChanged);
  window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);window.addEventListener('blur',clear);
  ui.querySelector<HTMLButtonElement>('[data-start]')!.focus();
  frame=requestAnimationFrame(tick);
  return {close};
}
