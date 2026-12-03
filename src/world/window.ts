import * as T from 'three';
import type {Palette} from './materials';
import {box, mesh} from './objects';
import {softDot} from './glow';

/**
 * WINDOW MODULE — the shared, image-led window for the whole world.
 *
 * Every window in the town and every room is dressed here. A window is far more
 * than a flat emissive rectangle: it has an OUTSIDE VIEW behind the glass (a
 * sky-gradient glow so every room shows a living exterior), hanging cloth
 * curtains, and a WINDOW LIGHT SHAFT — a soft additive god-ray that pours the
 * outside warmth into the room.
 *
 * The town frontage already cuts the opening and builds the stone frame, glass
 * and mullions; `dressWindowOpening` adds the outside view, curtains and light
 * shaft on top of that existing frame. `buildWindow` builds a complete standalone
 * window for interiors and new construction.
 *
 * Perf: the light shafts of every window are collected into ONE merged shader
 * mesh (the same pattern as the hero god-rays), so a street of a hundred windows
 * still costs a single draw for all of their shafts.
 */

export interface WindowSpec {
  /** Center position in the parent's local space. */
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  /** Yaw of the window's outward face, radians. 0 = outward normal is +z. */
  angle: number;
  /** True when the window is lit from the room side (glowing at night). */
  lit: boolean;
  seed: number;
}

export interface WindowHandle {
  group: T.Group;
  glass: T.Mesh;
  outsideView: T.Mesh;
  curtains: T.Group;
  shaft: T.Mesh;
  /** Drive the flicker and the shaft; `glow` is the 0..1 night/light-up mix. */
  update(time: number, motion: boolean, glow: number): void;
  dispose(): void;
}

/** Cohesive palette: marigold horizon glow, indigo sky, warm candle pane. */
const SKY_TOP='#1a1f44', SKY_MID='#3a2f5e', SKY_HORIZON='#ff8a3c', SKY_GLOW='#ffb066';

let skyTexture:T.CanvasTexture|undefined;
/** A vertical sky-gradient with a warm marigold horizon glow — the outside view. */
function outsideViewTexture():T.CanvasTexture {
  if(skyTexture)return skyTexture;
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=128;
  const c=canvas.getContext('2d')!;
  // Guard against minimal canvas stubs (e.g. in headless tests) that return a
  // non-gradient from createLinearGradient. Fall back to a flat horizon fill.
  const g=c.createLinearGradient?c.createLinearGradient(0,0,0,128):null;
  if(g&&typeof g.addColorStop==='function'){g.addColorStop(0,SKY_TOP);g.addColorStop(.42,SKY_MID);g.addColorStop(.74,SKY_HORIZON);g.addColorStop(1,SKY_GLOW);c.fillStyle=g;}
  else c.fillStyle=SKY_HORIZON;
  c.fillRect(0,0,64,128);
  // A soft warm sun-disc low on the horizon for a lived-in glow.
  if(typeof c.beginPath==='function'&&typeof c.arc==='function'&&typeof c.fill==='function'){
    c.fillStyle='rgba(255,228,170,.55)';c.beginPath();c.arc(32,96,9,0,Math.PI*2);c.fill();
    c.fillStyle='rgba(255,200,130,.18)';c.beginPath();c.arc(32,96,16,0,Math.PI*2);c.fill();
  }
  skyTexture=new T.CanvasTexture(canvas);skyTexture.colorSpace=T.SRGBColorSpace;
  return skyTexture;
}

/** Build the outside-view glow plane behind a glass pane. */
function buildOutsideView(parent:T.Object3D,width:number,height:number,z:number):T.Mesh {
  const mat=new T.MeshBasicMaterial({map:outsideViewTexture(),side:T.DoubleSide,toneMapped:false,fog:false,transparent:true,opacity:.92});
  const m=mesh(parent,new T.PlaneGeometry(width-.04,height-.04),mat,0,0,z);
  m.name='Window outside view';m.userData.windowOutsideView=true;
  m.raycast=()=>{}; // decorative glow plane: never a physical support/collider
  return m;
}

/** Build hanging cloth curtains on both sides of a window opening. */
function buildCurtains(parent:T.Object3D,p:Palette,width:number,height:number,top:number,z:number):T.Group {
  const curtainGroup=new T.Group();curtainGroup.name='Window curtains';parent.add(curtainGroup);
  curtainGroup.raycast=()=>{}; // decorative cloth: never a physical support/collider
  const rodY=top+.10;
  box(curtainGroup,p.wood,0,rodY,z,width+.16,.04,.05); // rod
  const foldW=.16,folds=Math.max(2,Math.round(width*2.4));
  const half=width/2;
  for(const side of [-1,1]){
    const panelW=Math.max(.34,width*.20);
    const px=side*(half+panelW/2+.02);
    for(let i=0;i<folds;i++){
      const fx=px+(i-folds/2)*foldW*.5;
      const panel=box(curtainGroup,p.cloth,fx,(rodY-height*.42),z,Math.max(.05,foldW*.7),height*.84,.04);
      (panel as T.Mesh).raycast=()=>{}; // decorative cloth: never a physical support/collider
    }
  }
  return curtainGroup;
}

/**
 * Build the additive light-shaft god-ray for one window, projected into the room
 * (local -z). Marked with userData.windowShaft so the shaft field can collect it.
 */
function buildShaft(parent:T.Object3D,width:number,height:number,seed:number):T.Mesh {
  const shaftDepth=Math.max(2.2,height*1.8),shaftTopY=height/2,shaftBotY=-height/2-.1;
  const wTop=width*.9,wBot=width*1.7;
  const geo=new T.BufferGeometry();
  const positions=new Float32Array([
    -wTop/2,shaftTopY,0, wTop/2,shaftTopY,0, wBot/2,shaftBotY,-shaftDepth, -wBot/2,shaftBotY,-shaftDepth,
    0,shaftTopY,-wTop/2, 0,shaftTopY,wTop/2, 0,shaftBotY,-shaftDepth-wBot/2, 0,shaftBotY,-shaftDepth+wBot/2,
  ]);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('along',new T.Float32BufferAttribute(new Float32Array([0,0,1,1,0,0,1,1]),1));
  geo.setAttribute('across',new T.Float32BufferAttribute(new Float32Array([-1,1,1,-1,-1,1,1,-1]),1));
  geo.setAttribute('seed',new T.Float32BufferAttribute(new Float32Array([seed,seed,seed,seed,seed+1,seed+1,seed+1,seed+1]),1));
  geo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  geo.computeBoundingSphere();
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{time:{value:0},strength:{value:.32}},
    vertexShader:'attribute float along;attribute float across;attribute float seed;varying float vAlong;varying float vAcross;varying float vSeed;void main(){vAlong=along;vAcross=across;vSeed=seed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float time;uniform float strength;varying float vAlong;varying float vAcross;varying float vSeed;void main(){float body=mix(1.0,.22,vAlong);float edge=1.0-vAcross*vAcross;edge*=edge;float flick=.8+.14*sin(time*2.9+vSeed*9.0)+.06*sin(time*7.1+vSeed*5.0);float a=body*edge*flick*strength;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.72,.38)*a,a);}'});
  const shaft=new T.Mesh(geo,mat);
  shaft.name='Window light shaft';shaft.userData.windowShaft=true;shaft.userData.shaftSeed=seed;
  shaft.raycast=()=>{}; // additive god-ray: never a physical support/collider
  parent.add(shaft);
  return shaft;
}

/**
 * Build one complete standalone window into `parent`. The window faces outward
 * along its local +z after `angle` rotation; the room is on the -z side, so the
 * light shaft projects toward -z.
 */
export function buildWindow(parent:T.Object3D,spec:WindowSpec,p:Palette,opts:{frame?:T.Material;glass?:T.MeshStandardMaterial;curtain?:T.Material}={}):WindowHandle{
  const {x,y,z,width,height,angle,lit,seed}=spec;
  const group=new T.Group();group.position.set(x,y,z);group.rotation.y=angle;parent.add(group);
  const frame=opts.frame??p.wall, glass=(opts.glass??p.window) as T.MeshStandardMaterial, curtain=opts.curtain??p.cloth;
  const half=width/2,top=height/2,bot=-top;
  const jambW=.10,sillD=.34;

  // ---- Frame: limestone jambs, sill and lintel with real depth, timber mullions ----
  box(group,frame,-half-jambW/2,0,sillD*.5,jambW,height+.10,.22);
  box(group,frame, half+jambW/2,0,sillD*.5,jambW,height+.10,.22);
  box(group,frame,0,bot-.06,sillD*.62,width+jambW*2,.14,.40);
  box(group,frame,0,top+.05,sillD*.4,width+jambW*2,.12,.30);
  const mullion=opts.frame??p.woodLight;
  box(group,mullion,0,0,sillD*.46,.045,height-.06,.07);
  box(group,mullion,0,0,sillD*.46,width-.06,.04,.07);
  if(height>1.6)box(group,mullion,0,0,sillD*.46,.04,height-.06,.07);

  // ---- Glass: a warm, slightly translucent, flickering pane (thin box so the
  // light-lane's lit-glass scan still detects it for windowsill veladoras) ----
  const glassMat=glass.clone() as T.MeshStandardMaterial;
  glassMat.transparent=true;glassMat.opacity=.66;glassMat.side=T.DoubleSide;
  glassMat.roughness=.32;glassMat.metalness=.0;
  glassMat.emissiveIntensity=lit?.9:.35;
  const glassMesh=mesh(group,new T.BoxGeometry(width-.10,height-.10,.03),glassMat,0,0,sillD*.44);
  glassMesh.name='Window glass pane';glassMesh.userData.windowGlass=true;

  const outsideView=buildOutsideView(group,width,height,sillD*.50);
  const curtains=buildCurtains(group,p,width,height,top,sillD*.46);
  const shaft=buildShaft(group,width,height,seed);

  const flickPhase=seed*1.7;
  return {
    group,glass:glassMesh,outsideView,curtains,shaft,
    update(time,motion,glow){
      const f=motion?time:0;
      const flick=lit?(.82+.12*Math.sin(f*7.3+flickPhase)+.06*Math.sin(f*13.7+flickPhase*1.7)):1;
      glassMat.emissiveIntensity=(lit?.9:.35)*flick*(.55+.45*glow);
      (outsideView.material as T.MeshBasicMaterial).opacity=.8+.2*glow;
      (shaft.material as T.ShaderMaterial).uniforms.time.value=f;
      (shaft.material as T.ShaderMaterial).uniforms.strength.value=.32*(.5+.5*glow)*(lit?1:.6);
    },
    dispose(){
      group.removeFromParent();
      glassMesh.geometry.dispose();glassMat.dispose();
      (outsideView.material as T.Material).dispose();outsideView.geometry.dispose();
      curtains.traverse(o=>{if(o instanceof T.Mesh){(o.geometry as T.BufferGeometry).dispose();}});
      shaft.geometry.dispose();(shaft.material as T.Material).dispose();
    },
  };
}

/**
 * Dress an existing window opening (the town frontage already cut the opening,
 * built the stone frame, glass and mullions) with the outside view, curtains and
 * light shaft. `opening` is in the facade's local space; the facade carries the
 * outward rotation, so the window faces outward (+z) and the shaft pours in (-z).
 */
export function dressWindowOpening(parent:T.Object3D,o:{x:number;bottom:number;top:number;width:number},p:Palette,seed:number):{outsideView:T.Mesh;curtains:T.Group;shaft:T.Mesh}{
  const h=o.top-o.bottom,width=o.width;
  const z=.12; // just behind the existing glass plane
  const outsideView=buildOutsideView(parent,width,h,z);
  const curtains=buildCurtains(parent,p,width,h,o.top,z);
  const shaft=buildShaft(parent,width,h,seed);
  return {outsideView,curtains,shaft};
}

/**
 * WINDOW SHAFT FIELD — merges the light shafts of every window into ONE shader
 * mesh, exactly like the hero god-rays. A street of windows costs a single draw
 * for all of their shafts, and the field is the only thing that needs a per-frame
 * update.
 */
export interface ShaftEntry{top:T.Vector3;bottom:T.Vector3;wTop:number;wBottom:number;seed:number;lit:boolean}
export interface WindowShaftField{
  group:T.Group;
  add(entry:ShaftEntry):void;
  /** Rebuild the merged mesh from the collected entries (call once after building). */
  build():void;
  update(time:number,motion:boolean,glow:number):void;
  get count():number;
  dispose():void;
}

export function createWindowShaftField():WindowShaftField{
  const group=new T.Group();group.name='Window light shaft field';
  const entries:ShaftEntry[]=[];
  let mesh:T.Mesh|undefined,mat:T.ShaderMaterial|undefined,geo:T.BufferGeometry|undefined;
  let built=false;

  function build(){
    if(built)return;built=true;
    const pos:number[]=[],along:number[]=[],across:number[]=[],seed:number[]=[],litArr:number[]=[];
    const axis=new T.Vector3(),p1=new T.Vector3(),p2=new T.Vector3();
    for(const e of entries){
      axis.copy(e.bottom).sub(e.top).normalize();
      p1.set(0,1,0).cross(axis);if(p1.lengthSq()<.01)p1.set(1,0,0);p1.normalize();
      p2.copy(axis).cross(p1).normalize();
      const n=2; // crossed pair for a soft cone
      for(let q=0;q<n;q++){
        const perp=q===0?p1:p2;
        const corners:[T.Vector3,number,number][]=[
          [e.top.clone().addScaledVector(perp,-e.wTop/2),0,-1],
          [e.top.clone().addScaledVector(perp,e.wTop/2),0,1],
          [e.bottom.clone().addScaledVector(perp,e.wBottom/2),1,1],
          [e.bottom.clone().addScaledVector(perp,-e.wBottom/2),1,-1],
        ];
        for(const [p,a,ac] of corners){pos.push(p.x,p.y,p.z);along.push(a);across.push(ac);seed.push(e.seed);litArr.push(e.lit?1:0);}
      }
    }
    const count=pos.length/3;
    const indices:number[]=[];for(let q=0;q<count/4;q++){const b=q*4;indices.push(b,b+1,b+2,b,b+2,b+3);}
    geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('along',new T.Float32BufferAttribute(along,1));
    geo.setAttribute('across',new T.Float32BufferAttribute(across,1));
    geo.setAttribute('seed',new T.Float32BufferAttribute(seed,1));
    geo.setAttribute('lit',new T.Float32BufferAttribute(litArr,1));
    geo.setIndex(indices);geo.computeBoundingSphere();
    mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{time:{value:0},strength:{value:.32}},
      vertexShader:'attribute float along;attribute float across;attribute float seed;attribute float lit;varying float vAlong;varying float vAcross;varying float vSeed;varying float vLit;void main(){vAlong=along;vAcross=across;vSeed=seed;vLit=lit;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform float time;uniform float strength;varying float vAlong;varying float vAcross;varying float vSeed;varying float vLit;void main(){float body=mix(1.0,.22,vAlong);float edge=1.0-vAcross*vAcross;edge*=edge;float flick=.8+.14*sin(time*2.9+vSeed*9.0)+.06*sin(time*7.1+vSeed*5.0);float a=body*edge*flick*vLit*strength;if(a<.004)discard;gl_FragColor=vec4(vec3(1.0,.72,.38)*a,a);}'});
    mesh=new T.Mesh(geo,mat);mesh.name='Merged window light shafts';mesh.castShadow=false;mesh.renderOrder=6;
    mesh.frustumCulled=entries.length>0;
    group.add(mesh);
  }

  return {
    group,
    add(entry){entries.push(entry);},
    build,
    update(time,motion,glow){
      if(!mesh)return;
      mat!.uniforms.time.value=motion?time:0;
      mat!.uniforms.strength.value=.32*(.5+.5*glow);
    },
    get count(){return entries.length;},
    dispose(){built=false;if(mesh){group.remove(mesh);geo?.dispose();mat?.dispose();mesh=undefined;geo=undefined;mat=undefined;}group.removeFromParent();entries.length=0;},
  };
}

/**
 * Collect the light shafts of every window under `root` into a merged field.
 * Each window shaft mesh (userData.windowShaft) is read for its world-space
 * top/bottom corners and widths, then removed; the field builds one shader mesh.
 * Returns the field (already built) so the caller can add its group and update it.
 */
export function collectWindowShafts(root:T.Object3D,field:WindowShaftField):WindowShaftField{
  root.updateMatrixWorld(true);
  // Collect first: removing a mesh while traversing corrupts the children
  // array, so gather every shaft, then detach them all after the walk.
  const found:T.Mesh[]=[];
  root.traverse(o=>{
    if(o instanceof T.Mesh&&o.userData.windowShaft)found.push(o);
  });
  for(const o of found){
    const g=o.geometry as T.BufferGeometry;
    const p=g.getAttribute('position') as T.BufferAttribute;
    const tp=new T.Vector3().fromBufferAttribute(p,0).applyMatrix4(o.matrixWorld);
    const tp2=new T.Vector3().fromBufferAttribute(p,1).applyMatrix4(o.matrixWorld);
    const bp=new T.Vector3().fromBufferAttribute(p,2).applyMatrix4(o.matrixWorld);
    const bp2=new T.Vector3().fromBufferAttribute(p,3).applyMatrix4(o.matrixWorld);
    const top=tp.clone().add(tp2).multiplyScalar(.5);
    const bot=bp.clone().add(bp2).multiplyScalar(.5);
    field.add({top,bottom:bot,wTop:tp.distanceTo(tp2),wBottom:bp.distanceTo(bp2),seed:o.userData.shaftSeed??0,lit:true});
    o.parent?.remove(o);
  }
  field.build();
  return field;
}

/** Soft round sprite reused for window glow halos (one texture for the whole world). */
export {softDot};
