import * as T from 'three';
import {HALO_NEAR_PROTECT} from './lighting';

/**
 * Painted-candle glow. Finds every piece of flame-coloured geometry under `root`
 * (single meshes, merged batches and instances alike), and gives each flame a soft
 * additive halo that flickers. All halos in a realm are one draw call.
 */
export function createFlameHalos(root:T.Object3D,flame:T.Material,options:{max?:number;size?:number}={}){
  const max=options.max??2600,cell=.3,seen=new Map<string,{x:number;y:number;z:number;n:number;top:number}>();
  const v=new T.Vector3(),m=new T.Matrix4();
  const bounds=new T.Box3(),size=new T.Vector3(),center=new T.Vector3();
  // A small individual flame should have one halo at its transformed center,
  // even when its vertices happen to straddle the spatial deduplication grid.
  const takeSmall=(geo:T.BufferGeometry,matrix:T.Matrix4)=>{
    if(!geo.boundingBox)geo.computeBoundingBox();if(!geo.boundingBox)return false;
    bounds.copy(geo.boundingBox).applyMatrix4(matrix);bounds.getSize(size);
    const top=Math.max(size.x,size.y,size.z);if(top>.55)return false;
    bounds.getCenter(center);const key=`${Math.round(center.x/cell)},${Math.round(center.y/cell)},${Math.round(center.z/cell)}`;
    if(!seen.has(key))seen.set(key,{x:center.x,y:center.y,z:center.z,n:1,top});
    return true;
  };
  const shown=(o:T.Object3D)=>{for(let n:T.Object3D|null=o;n&&n!==root.parent;n=n.parent)if(!n.visible)return false;return true;};
  const take=(geo:T.BufferGeometry,matrix:T.Matrix4,start=0,count=Infinity)=>{
    const pos=geo.getAttribute('position');if(!pos)return;const index=geo.getIndex();
    const total=index?index.count:pos.count,end=Math.min(total,start+count),local=new Map<string,{x:number;y:number;z:number;n:number;lo:T.Vector3;hi:T.Vector3}>();
    for(let i=start;i<end;i++){
      v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(matrix);
      const key=`${Math.round(v.x/cell)},${Math.round(v.y/cell)},${Math.round(v.z/cell)}`;
      const c=local.get(key);if(c){c.x+=v.x;c.y+=v.y;c.z+=v.z;c.n++;c.lo.min(v);c.hi.max(v);}else local.set(key,{x:v.x,y:v.y,z:v.z,n:1,lo:v.clone(),hi:v.clone()});
    }
    for(const [key,c] of local){if(seen.has(key))continue;seen.set(key,{x:c.x/c.n,y:c.y/c.n,z:c.z/c.n,n:1,top:Math.max(c.hi.x-c.lo.x,c.hi.y-c.lo.y,c.hi.z-c.lo.z)});}
  };
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!shown(o))return;
    // Decorative glowing rings share the flame material but are not flames.
    if(o.geometry.type==='RingGeometry')return;
    const mats=Array.isArray(o.material)?o.material:[o.material];if(!mats.includes(flame))return;
    const geometry=o.geometry as T.BufferGeometry,ranges:[number,number][]=Array.isArray(o.material)?geometry.groups.filter(g=>mats[g.materialIndex??0]===flame).map(g=>[g.start,g.count]):[[0,Infinity]];
    if(o instanceof T.InstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);if(Array.isArray(o.material)||!takeSmall(o.geometry,m))ranges.forEach(([s,c])=>take(o.geometry,m,s,c));}}
    else if(Array.isArray(o.material)||!takeSmall(o.geometry,o.matrixWorld))ranges.forEach(([s,c])=>take(o.geometry,o.matrixWorld,s,c));
  });
  const flames=[...seen.values()].slice(0,max),positions=new Float32Array(flames.length*3),seeds=new Float32Array(flames.length),sizes=new Float32Array(flames.length);
  flames.forEach((f,i)=>{positions.set([f.x,f.y,f.z],i*3);seeds[i]=(i*12.9898)%6.283;sizes[i]=(options.size??1)*T.MathUtils.clamp(.55+f.top*2.2,.6,1.9);});
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('seed',new T.BufferAttribute(seeds,1));geo.setAttribute('size',new T.BufferAttribute(sizes,1));
  // Lane 09 — near-field protection (HALO_NEAR_PROTECT): at touching distance the
  // halo eases down to `floor` strength so close candle banks keep their glow but
  // no longer wash out the detail behind them. Mid- and far-field are untouched.
  const nearProtect=`mix(${HALO_NEAR_PROTECT.floor.toFixed(2)},1.0,smoothstep(${HALO_NEAR_PROTECT.start.toFixed(2)},${HALO_NEAR_PROTECT.end.toFixed(2)},d))`;
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0},scale:{value:600},strength:{value:1}},
    vertexShader:`attribute float seed;attribute float size;uniform float time;uniform float scale;varying float flick;varying float near;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;float d=max(.6,-mv.z);gl_PointSize=clamp(size*1.5*scale/d,3.0,190.0);flick=.82+.12*sin(time*7.3+seed*5.0)+.06*sin(time*13.7+seed*9.0);near=smoothstep(.5,2.2,d)*${nearProtect}*mix(1.0,.5,smoothstep(40.0,160.0,d));}`,
    fragmentShader:'uniform float strength;varying float flick;varying float near;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p)*4.0;float core=exp(-r*38.0);float halo=exp(-r*4.2)*.52+exp(-r*1.6)*.10;float a=(core+halo)*flick*near*strength;if(a<.004)discard;gl_FragColor=vec4(mix(vec3(1.0,.50,.12),vec3(1.0,.86,.56),core)*a,a);}'});
  const points=new T.Points(geo,material);points.name='Candle and lantern halos';points.frustumCulled=false;points.renderOrder=6;
  // A hidden or never-warmed pass costs nothing: shader warm-up compiles a halo
  // batch deliberately hidden, and it must not take over the visible realm's uniforms.
  let warm=false;
  return {points,count:flames.length,
    resize(height:number,fov:number){if(!points.visible)return;material.uniforms.scale.value=height/(2*Math.tan(T.MathUtils.degToRad(fov)/2))*.85;warm=true;},
    update(time:number,motion:boolean){if(!points.visible&&warm)return;material.uniforms.time.value=motion?time:0;},
    setStrength(value:number){material.uniforms.strength.value=value;},
    dispose(){points.removeFromParent();geo.dispose();material.dispose();}};
}

let dot:T.CanvasTexture|undefined;
/** Shared soft round sprite so point particles read as embers and petals, never as squares. */
export function softDot(){
  if(dot)return dot;const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d');
  if(c&&typeof c.createRadialGradient==='function'){const g=c.createRadialGradient(32,32,0,32,32,32);if(g){g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);}}
  dot=new T.CanvasTexture(canvas);return dot;
}
