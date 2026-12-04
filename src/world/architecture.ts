import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Palette} from './materials';
import {box,cylinder,mesh} from './objects';
import {createTownMaterials} from './town-materials';

/**
 * Shared Mexican-colonial building parts for both worlds: lime-plastered walls, cantera stone
 * surrounds, arched openings, wrought-iron balconies, barrel-tile eaves, domes and street lamps.
 * Every part is a plain mesh on a shared material, so callers can merge a whole block with batchRigid.
 */

// ---- Procedural painted façade for far and mid-distance towers ------------------------------
const facadeVertex=`
varying vec3 vTint;varying vec3 vSize;varying vec3 vLocal;varying vec3 vN;
#include <common>
#include <fog_pars_vertex>
void main(){
  vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vLocal=position*s;vSize=s;vN=normal;vTint=instanceColor;
  vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const facadeFragment=`
uniform float glow;uniform float time;uniform vec3 haze;uniform float hazeAmount;
varying vec3 vTint;varying vec3 vSize;varying vec3 vLocal;varying vec3 vN;
#include <common>
#include <fog_pars_fragment>
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
  float H=vSize.y,v=vLocal.y+H*.5;
  float rise=smoothstep(0.,max(H,1.),v);
  vec3 col;
  if(abs(vN.y)>.5)col=vTint*.7;
  else if(H<2.4)col=vTint*(abs(vN.x)>.5?.8:1.);
  else{
    bool sideX=abs(vN.x)>.5;
    float W=sideX?vSize.z:vSize.x,u=(sideX?vLocal.z:vLocal.x)+W*.5,shade=sideX?.72:1.;
    float bays=max(1.,floor(W/2.7)),bw=W/bays,fh=3.5;
    vec2 cell=vec2(u/bw,v/fh),id=floor(cell),f=fract(cell);
    float dx=(f.x-.5)*bw,dy=f.y*fh,seed=dot(vTint,vec3(37.,91.,53.))+(sideX?7.:0.),r=hash(id+seed);
    float sill=1.05,spring=2.05,hw=.42,arc=length(vec2(dx,dy-spring));
    float win=max(step(abs(dx),hw)*step(sill,dy)*step(dy,spring),step(arc,hw)*step(spring,dy));
    float surround=max(step(abs(dx),hw+.15)*step(sill-.15,dy)*step(dy,spring),step(arc,hw+.15)*step(spring,dy))-win;
    float keep=step(v,H-.7);win*=keep;surround*=keep;
    vec3 wall=vTint*(.46+.54*rise)*shade*(.9+.1*hash(floor(vec2(u,v)*2.5)));
    wall=mix(wall,wall*1.45+.02,step(f.y,.055));                                   // floor cornice
    wall=mix(wall,wall*.62,step(v,1.1));                                           // darker dado
    float balcony=step(.6,hash(id*2.3+seed))*step(abs(dx),hw+.42)*step(sill-.42,dy)*step(dy,sill-.2)*keep;
    wall=mix(wall,vec3(.05,.04,.07),balcony);
    wall=mix(wall,vec3(.62,.54,.44)*shade*(.3+.7*rise),surround);
    vec3 warm=mix(vec3(1.,.42,.08),vec3(1.,.62,.2),hash(id*1.7+seed));
    warm=mix(warm,vec3(1.,.22,.42),step(.9,hash(id*3.1+seed)));
    warm=mix(warm,vec3(.16,.75,.7),step(.94,hash(id*5.3+seed)));
    float lit=step(.5,r),flick=.9+.1*sin(time*(1.+r*2.)+r*40.);
    float bars=min(1.,step(abs(dx),.035)+step(abs(dy-1.6),.035));
    vec3 pane=mix(vec3(.025,.025,.07),warm*glow*flick,lit)*(1.-.65*bars);
    vec3 fine=mix(wall,pane,win);
    // Past the point where a window is smaller than a pixel, settle to the average so nothing shimmers.
    vec3 coarse=vTint*(.46+.54*rise)*shade+vec3(1.,.66,.3)*glow*.085;
    col=mix(coarse,fine,1.-smoothstep(.35,1.1,fwidth(u)+fwidth(v)));
  }
  col=mix(col,haze,hazeAmount*(1.-rise*.6));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
/** Material for instanced unit boxes (with instance colours): each box becomes a storeyed, windowed house front. */
export function createFacadeMaterial(options:{fog?:boolean;glow?:number;haze?:string;hazeAmount?:number}={}){
  const fog=options.fog!==false;
  return new T.ShaderMaterial({fog,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{glow:{value:options.glow??1},time:{value:0},haze:{value:new T.Color(options.haze??'#000000')},hazeAmount:{value:options.hazeAmount??0}}]),vertexShader:facadeVertex,fragmentShader:facadeFragment});
}

// ---- Cached part geometries -------------------------------------------------------------------
const cache=new Map<string,T.BufferGeometry>();
const cached=(key:string,make:()=>T.BufferGeometry)=>{let geo=cache.get(key);if(!geo){geo=make();cache.set(key,geo);}return geo;};
const q=(n:number)=>Math.round(n*100)/100;

/** A course of clay barrel tiles on a sloping board. Origin: the wall line; tiles run out toward +z. */
export function tileEaveGeo(width:number,depth=.6,pitch=.42){
  return cached(`eave|${q(width)}|${q(depth)}|${q(pitch)}`,()=>{
    const count=Math.max(2,Math.round(width/.26)),step=width/count,parts:T.BufferGeometry[]=[];
    for(let i=0;i<count;i++){
      const tile=new T.CylinderGeometry(step*.56,step*.47,depth,5,1,true,-Math.PI/2,Math.PI);
      tile.rotateX(-Math.PI/2);tile.translate(-width/2+(i+.5)*step,.03,depth/2);parts.push(tile);
    }
    const board=new T.BoxGeometry(width,.05,depth);board.translate(0,0,depth/2);parts.push(board);
    const geo=mergeGeometries(parts.map(part=>part.index?part.toNonIndexed():part),false)!;parts.forEach(part=>part.dispose());
    geo.rotateX(pitch);return geo;
  });
}
const archOutline=(shape:T.Shape|T.Path,w:number,h:number)=>{const r=w/2,s=Math.max(0,h-r);shape.moveTo(-r,0);shape.lineTo(-r,s);shape.absarc(0,s,r,Math.PI,0,true);shape.lineTo(r,0);shape.lineTo(-r,0);};
/** A flat round-headed panel (glass, door leaf). Origin: bottom centre. */
export function archPanelGeo(w:number,h:number){return cached(`panel|${q(w)}|${q(h)}`,()=>{const shape=new T.Shape();archOutline(shape,w,h);return new T.ShapeGeometry(shape,8);});}
/** A round-headed stone surround of thickness t standing proud of the wall. Origin: bottom centre. */
export function archFrameGeo(w:number,h:number,t=.14,depth=.14){
  return cached(`frame|${q(w)}|${q(h)}|${q(t)}|${q(depth)}`,()=>{
    const shape=new T.Shape();archOutline(shape,w+t*2,h+t);const hole=new T.Path();archOutline(hole,w,h);shape.holes.push(hole);
    return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:8});
  });
}
/** A wall W×H pierced by one round-headed opening w×h. Origin: bottom centre, front face at z=depth. */
export function archWallGeo(W:number,H:number,w:number,h:number,depth=.28){
  return cached(`wall|${q(W)}|${q(H)}|${q(w)}|${q(h)}|${q(depth)}`,()=>{
     const shape=new T.Shape(),r=w/2,s=Math.max(0,h-r);
     shape.moveTo(-W/2,W===w?s:0);
     shape.lineTo(-W/2,H);shape.lineTo(W/2,H);
     if(W>w){shape.lineTo(W/2,0);shape.lineTo(r,0);}
     shape.lineTo(r,s);shape.absarc(0,s,r,0,Math.PI,false);
     if(W>w)shape.lineTo(-r,0);
     shape.closePath();
    return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:14});
  });
}
export const ringGeo=new T.TorusGeometry(1,.16,4,10);
const domeGeo=new T.SphereGeometry(1,18,9,0,Math.PI*2,0,Math.PI/2),columnGeo=new T.CylinderGeometry(.86,1,1,12),ribGeo=new T.TorusGeometry(1,.028,4,14,Math.PI),budGeo=new T.SphereGeometry(1,6,4),lowSphere=new T.SphereGeometry(1,8,6),lampGlassGeo=new T.CylinderGeometry(.8,.55,1,6);

/** Move every mesh under `child` into `parent` with its placement baked in, so one batch can merge a whole street. */
export function absorb(parent:T.Object3D,child:T.Object3D){
  parent.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(parent.matrixWorld).invert(),meshes:T.Mesh[]=[];
  child.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
  for(const m of meshes){const local=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld);m.removeFromParent();local.decompose(m.position,m.quaternion,m.scale);parent.add(m);}
  child.removeFromParent();
}
export type ArchitectureKit=ReturnType<typeof createArchitectureKit>;
export function createArchitectureKit(p:Palette){
  const town=createTownMaterials(p),paints=new Map<string,T.MeshStandardMaterial>();
  /** Lime plaster in a house colour, with the town's plaster relief and wear. */
  const plaster=(color:string)=>{let wall=paints.get(color);if(!wall){wall=town.plaster.clone();wall.color.set(color);wall.normalScale.set(.7,.7);wall.roughness=.94;paints.set(color,wall);}return wall;};
  const stone=town.limestone,roof=town.roof,wood=town.wood,iron=town.iron,glass=p.window;
  function eave(parent:T.Object3D,x:number,y:number,z:number,width:number,rotation=0,depth=.6){const tiles=mesh(parent,tileEaveGeo(width,depth),roof,x,y,z);tiles.rotation.y=rotation;return tiles;}
  /** Tile eaves on all four sides of a rectangular roof whose centre is (x,z). */
  function eaveRing(parent:T.Object3D,x:number,y:number,z:number,width:number,depth:number){
    eave(parent,x,y,z+depth/2,width+.9);eave(parent,x,y,z-depth/2,width+.9,Math.PI);eave(parent,x+width/2,y,z,depth+.9,Math.PI/2);eave(parent,x-width/2,y,z,depth+.9,-Math.PI/2);
  }
  function rail(parent:T.Object3D,x:number,y:number,z:number,width:number,height=.82,alongZ=false){
    const bar=(offset:number,by:number,length:number,h:number)=>alongZ?box(parent,iron,x,y+by,z+offset,.04,h,length):box(parent,iron,x+offset,y+by,z,length,h,.04);
    bar(0,height,width,.045);bar(0,.08,width,.035);
    const count=Math.max(2,Math.round(width/.22));for(let i=0;i<=count;i++)bar(-width/2+i*width/count,height/2,.022,height);
    // A scroll under the handrail in every other gap gives the ironwork its silhouette.
    for(let i=0;i<count;i+=2){const offset=-width/2+(i+.5)*width/count,ring=mesh(parent,ringGeo,iron,alongZ?x:x+offset,y+height-.13,alongZ?z+offset:z,.06,.06,.03);if(alongZ)ring.rotation.y=Math.PI/2;}
  }
  function pots(parent:T.Object3D,x:number,y:number,z:number,width:number){
    const count=Math.max(1,Math.round(width/.55));
    for(let i=0;i<count;i++){const px=x-width/2+(i+.5)*width/count;cylinder(parent,p.terra,px,y+.1,z,.11,.2);mesh(parent,lowSphere,p.green,px,y+.24,z,.15,.1,.15);for(let k=0;k<3;k++)mesh(parent,budGeo,(i+k)%3===0?p.pink:k%2?p.yellow:p.orange,px+Math.cos(k*2.1)*.08,y+.31+k*.012,z+Math.sin(k*2.1)*.08,.085,.085,.085);}
  }
  /** Round-headed lit window in a stone surround. z is the wall face; options add shutters, a grille or a balcony. */
  function window(parent:T.Object3D,x:number,y:number,z:number,w=.9,h=1.5,options:{balcony?:boolean;shutters?:boolean;grille?:boolean;dark?:boolean}={}){
    mesh(parent,archFrameGeo(w,h),stone,x,y,z);
    mesh(parent,archPanelGeo(w,h),options.dark?p.dark:glass,x,y,z+.035);
    box(parent,wood,x,y+h*.5,z+.06,.05,h-.05,.03);box(parent,wood,x,y+h-w*.5,z+.06,w,.045,.03);box(parent,wood,x,y+(h-w*.5)*.5,z+.06,w,.035,.03);
    box(parent,stone,x,y-.07,z+.12,w+.5,.12,.3);
    if(options.shutters)for(const side of [-1,1]){const leaf=box(parent,wood,x+side*(w*.5+.2),y+(h-w*.3)*.5,z+.1,.36,h-w*.3,.05);leaf.rotation.y=side*.32;for(let k=1;k<5;k++)box(parent,p.woodLight,x+side*(w*.5+.2),y+k*(h-w*.3)/5,z+.14,.3,.02,.02).rotation.y=side*.32;}
    if(options.grille){for(let k=-2;k<=2;k++)box(parent,iron,x+k*w*.2,y+h*.42,z+.2,.022,h*.84,.022);for(const gy of [.12,.76])box(parent,iron,x,y+h*gy,z+.2,w+.06,.03,.03);}
    if(options.balcony){
      box(parent,stone,x,y-.16,z+.42,w+.9,.12,.84);for(const side of [-1,1])box(parent,stone,x+side*(w*.5+.3),y-.34,z+.3,.12,.3,.5).rotation.x=.35;
      rail(parent,x,y-.1,z+.8,w+.86);for(const side of [-1,1])rail(parent,x+side*(w*.5+.43),y-.1,z+.42,.76,.82,true);
      pots(parent,x,y-.1,z+.62,w+.5);
    }
  }
  /** Panelled timber door under a round stone arch with a keystone. */
  function door(parent:T.Object3D,x:number,y:number,z:number,w=1.3,h=2.6){
    mesh(parent,archFrameGeo(w,h,.2,.2),stone,x,y,z);box(parent,stone,x,y+h+.12,z+.12,.24,.34,.2);
    mesh(parent,archPanelGeo(w,h),wood,x,y,z+.05);box(parent,p.dark,x,y+(h-w*.5)*.5,z+.07,.03,h-w*.5,.02);
    for(const side of [-1,1])for(const [py,ph] of [[.18,.7],[1.0,.85]] as [number,number][])box(parent,p.woodLight,x+side*w*.25,y+py+ph/2,z+.075,w*.32,ph,.02);
    for(const side of [-1,1])mesh(parent,ringGeo,p.gold,x+side*.09,y+1.12,z+.11,.045,.045,.03);
    box(parent,stone,x,y+.06,z+.3,w+.6,.12,.5);
  }
  /** Wall-mounted wrought-iron lantern on a scrolled bracket; the flame uses the shared flame material. */
  function wallLamp(parent:T.Object3D,x:number,y:number,z:number,reach=.5){
    box(parent,iron,x,y+.34,z+reach/2,.035,.035,reach);mesh(parent,ringGeo,iron,x,y+.2,z+reach*.45,.13,.13,.03).rotation.y=Math.PI/2;
    lantern(parent,x,y,z+reach);
  }
  function lantern(parent:T.Object3D,x:number,y:number,z:number,size=.2){
    mesh(parent,lampGlassGeo,p.window,x,y,z,size,size*1.5,size);mesh(parent,lowSphere,p.flame,x,y-size*.1,z,size*.34,size*.5,size*.34);
    cylinder(parent,iron,x,y+size*.86,z,size*.95,size*.16);mesh(parent,domeGeo,iron,x,y+size*.93,z,size*.7,size*.55,size*.7);cylinder(parent,iron,x,y-size*.82,z,size*.62,size*.14);
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2+Math.PI/6;const bar=box(parent,iron,x+Math.cos(a)*size*.7,y,z+Math.sin(a)*size*.7,.02,size*1.6,.02);bar.rotation.y=-a;}
    mesh(parent,ringGeo,iron,x,y+size*1.36,z,size*.2,size*.2,size*.2);
  }
  /** Street lamp: stone footing, fluted iron post, two scrolled arms and hanging lanterns. */
  function streetLamp(parent:T.Object3D,x:number,y:number,z:number,height=3.1,arms:number[]=[-1,1]){
    cylinder(parent,stone,x,y+.14,z,.24,.28);cylinder(parent,iron,x,y+.4,z,.13,.26);cylinder(parent,iron,x,y+height/2+.2,z,.055,height-.3);
    for(const ring of [.9,height-.5])cylinder(parent,iron,x,y+ring,z,.085,.07);
    mesh(parent,lowSphere,iron,x,y+height+.12,z,.09,.13,.09);
    for(const side of arms){box(parent,iron,x+side*.3,y+height-.12,z,.6,.035,.035);mesh(parent,ringGeo,iron,x+side*.2,y+height-.3,z,.16,.16,.03);lantern(parent,x+side*.6,y+height-.5,z,.19);}
  }
  /** Tuscan cantera column with base and capital. */
  function column(parent:T.Object3D,x:number,y:number,z:number,height:number,radius=.24,material:T.Material=stone){
    box(parent,material,x,y+.11,z,radius*2.7,.22,radius*2.7);cylinder(parent,material,x,y+.29,z,radius*1.22,.14);
    mesh(parent,columnGeo,material,x,y+height/2+.1,z,radius,height-.72,radius);
    cylinder(parent,material,x,y+height-.3,z,radius*1.12,.12);box(parent,material,x,y+height-.12,z,radius*2.7,.24,radius*2.7);
  }
  /** Tiled dome on a drum with a lantern and cross-less finial. */
  function dome(parent:T.Object3D,x:number,y:number,z:number,radius:number,shell:T.Material,trim:T.Material=stone){
    cylinder(parent,trim,x,y+radius*.16,z,radius*1.02,radius*.32);cylinder(parent,trim,x,y+radius*.34,z,radius*1.09,.1);
    mesh(parent,domeGeo,shell,x,y+radius*.36,z,radius,radius*.92,radius);
    for(let k=0;k<4;k++){const rib=mesh(parent,ribGeo,trim,x,y+radius*.36,z,radius*1.01,radius*.93,radius*1.01);rib.rotation.y=k/4*Math.PI;}
    cylinder(parent,trim,x,y+radius*1.36,z,radius*.2,radius*.3);mesh(parent,domeGeo,shell,x,y+radius*1.5,z,radius*.22,radius*.24,radius*.22);mesh(parent,lowSphere,p.gold,x,y+radius*1.8,z,radius*.07);
  }
  /**
   * A complete street-front house: plastered body, stone dado, arched door, grilled ground-floor windows,
   * balconied upper windows, cornice and a barrel-tile eave. Local +z is the street side; origin at the pavement.
   */
  function rowHouse(parent:T.Object3D,o:{x:number;y:number;z:number;width:number;height:number;depth?:number;color:string;rotation?:number;variant?:number}){
    const g=new T.Group();g.position.set(o.x,o.y,o.z);g.rotation.y=o.rotation??0;parent.add(g);
    const w=o.width,h=o.height,d=o.depth??5,v=o.variant??0,wall=plaster(o.color),floors=h>8.4?3:2,storey=(h-.5)/floors;
    box(g,wall,0,h/2,-d/2,w,h,d);
    box(g,stone,0,.5,.04,w+.06,1,.1);box(g,stone,0,1.03,.06,w+.1,.07,.14);
    for(let f=1;f<floors;f++)box(g,stone,0,f*storey+.02,.07,w+.12,.14,.18);
    box(g,stone,0,h-.16,.1,w+.2,.2,.26);box(g,stone,0,h-.36,.06,w+.1,.1,.16);
    box(g,roof,0,h+.04,-d/2,w+.3,.1,d+.3);box(g,roof,0,h+.02,.02,w+.34,.05,d+.34);
    const bays=Math.max(2,Math.round(w/2.5)),bay=w/bays,doorBay=v%bays;
    for(let b=0;b<bays;b++){
      const bx=-w/2+(b+.5)*bay;
      if(b===doorBay){door(g,bx,0,.02,Math.min(1.35,bay*.55),2.7);wallLamp(g,bx+Math.min(1.35,bay*.55)/2+.42,2.5,.04,.45);}
      else window(g,bx,1.25,.02,Math.min(1,bay*.42),1.55,{});
      for(let f=1;f<floors;f++)window(g,bx,f*storey+.75,.02,Math.min(1,bay*.42),Math.min(1.7,storey-1.3),{shutters:(b+f+v)%2===1});
    }
    // The back is seen from neighbouring terraces: a plain wall keeps the budget for the street-facing elevation.
    box(g,wall,0,h/2,-d/2-.01,w,h,.02);
    absorb(parent,g);
  }
  return {plaster,stone,roof,wood,iron,glass,eave,eaveRing,rail,pots,window,door,wallLamp,lantern,streetLamp,column,dome,rowHouse};
}
