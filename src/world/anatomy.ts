import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {coloredParts} from '../characters/procedural-people';

/**
 * Shared sculpted body parts for every resident of both worlds.
 * Heads are stylised (large eyes, shaped jaw, real hairlines) in the manner of an animated film,
 * limbs taper through shoulder, elbow, wrist, knee and ankle, and hands and shoes are modelled.
 * Every part is a cached geometry, so a crowd shares the same few buffers.
 */

/** Recomputes normals and welds them across UV seams so sculpted parts shade as one smooth surface. */
export function smoothNormals(geo:T.BufferGeometry){
  geo.computeVertexNormals();
  const pos=geo.getAttribute('position'),nor=geo.getAttribute('normal'),sums=new Map<string,[number,number,number]>(),keys:string[]=[];
  for(let i=0;i<pos.count;i++){const k=`${Math.round(pos.getX(i)*4000)},${Math.round(pos.getY(i)*4000)},${Math.round(pos.getZ(i)*4000)}`;keys.push(k);const s=sums.get(k)??[0,0,0];s[0]+=nor.getX(i);s[1]+=nor.getY(i);s[2]+=nor.getZ(i);sums.set(k,s);}
  for(let i=0;i<pos.count;i++){const s=sums.get(keys[i])!,l=Math.hypot(s[0],s[1],s[2])||1;nor.setXYZ(i,s[0]/l,s[1]/l,s[2]/l);}
  return geo;
}
function lathe(profile:[number,number][],segments=10,sx=1,sz=1){
  const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);geo.scale(sx,1,sz);return smoothNormals(geo);
}
const round=new T.SphereGeometry(1,10,7),fine=new T.SphereGeometry(1,6,4);
function blob(sx:number,sy:number,sz:number,x=0,y=0,z=0,rx=0,rz=0,source:T.BufferGeometry=round){
  const g=source.clone();g.scale(sx,sy,sz);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g;
}
function join(parts:T.BufferGeometry[]){const merged=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());return merged;}

// ---- Head ---------------------------------------------------------------------------------
const HEAD={w:.128,h:.175,d:.128};
const gauss=(v:number,width:number)=>Math.exp(-(v*v)/(width*width));
function headPoint(x:number,y:number,z:number,out:T.Vector3){
  if(y<0){const t=-y;x*=1-.34*Math.pow(t,1.5);if(z>0)z*=1-.10*t*t;else z*=1-.22*Math.pow(t,1.4);}
  else x*=1.02;
  if(z<0)z*=1.06;
  if(z>0){
    z+=.06*gauss(y+.80,.22)*gauss(x,.34);                       // chin
    z+=.035*gauss(y+.22,.26)*gauss(Math.abs(x)-.50,.26);         // cheeks
    z-=.055*gauss(y-.08,.17)*gauss(Math.abs(x)-.36,.20);         // eye sockets
    z+=.03*gauss(y-.30,.14)*gauss(x,.6);                         // brow
  }
  return out.set(x*HEAD.w,y*HEAD.h,z*HEAD.d);
}
function sculptHead(){
  const geo=new T.SphereGeometry(1,20,16),pos=geo.getAttribute('position'),v=new T.Vector3();
  for(let i=0;i<pos.count;i++){headPoint(pos.getX(i),pos.getY(i),pos.getZ(i),v);pos.setXYZ(i,v.x,v.y,v.z);}
  return smoothNormals(geo);
}
const headGeo=sculptHead();
/** The painted part of a calavera face: a smooth-edged oval lifted a hair above the skin. */
const paintGeo=(()=>{
  const geo=new T.SphereGeometry(1,20,10,0,Math.PI*2,0,1.02);geo.rotateX(Math.PI/2);
  const pos=geo.getAttribute('position'),v=new T.Vector3();
  for(let i=0;i<pos.count;i++){v.set(pos.getX(i)*.93,pos.getY(i)*1.22-.10,pos.getZ(i)).normalize();headPoint(v.x,v.y,v.z,v);pos.setXYZ(i,v.x*1.012,v.y*1.012,v.z*1.02+.0008);}
  return smoothNormals(geo);
})();
function sculptHair(){
  const geo=new T.SphereGeometry(1,18,14),pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    // Hairline: an arc across the forehead that sweeps down past the temples to the nape, with no step at the ears.
    const front=T.MathUtils.smoothstep(z,-.45,.12),line=.34+.42*x*x-.16*Math.abs(x),limit=T.MathUtils.lerp(-.62,line,front);
    if(y<limit){y=limit;const r=Math.sqrt(Math.max(1e-6,x*x+z*z)),want=Math.sqrt(Math.max(0,1-y*y));x*=want/r;z*=want/r;}
    pos.setXYZ(i,x*(HEAD.w+.008),y*(HEAD.h-.012)+.022,z*(HEAD.d+.012)-.012);
  }
  return smoothNormals(geo);
}
const hairCap=sculptHair();
const hairExtras:Record<string,T.BufferGeometry>={
  bun:blob(.072,.066,.062,0,.075,-.15),
  long:join([blob(.12,.20,.055,0,-.10,-.095),blob(.05,.15,.05,-.105,-.07,-.03),blob(.05,.15,.05,.105,-.07,-.03)]),
  braids:join([-1,1].flatMap(side=>Array.from({length:7},(_,k)=>blob(.034-k*.002,.036,.032,side*(.122-k*.004),-.05-k*.052,-.03+k*.016)))),
  crop:join([blob(.010,.034,.020,-.124,.012,.030),blob(.010,.034,.020,.124,.012,.030)]),
  bob:join([blob(.062,.135,.085,-.098,-.045,-.03),blob(.062,.135,.085,.098,-.045,-.03),blob(.11,.13,.05,0,-.05,-.10)]),
};
const earGeo=join([blob(.016,.036,.022,-.128,-.002,-.008,0,.12),blob(.016,.036,.022,.128,-.002,-.008,0,-.12)]);
const noseGeo=join([blob(.015,.040,.016,0,.006,.122,-.22),blob(.022,.018,.021,0,-.030,.136),blob(.011,.010,.011,-.018,-.036,.126),blob(.011,.010,.011,.018,-.036,.126)]);
const lidGeo=join([-1,1].map(side=>blob(.030,.0065,.010,side*.046,.0385,.108,0,-side*.08,fine)));

function tinted(geo:T.BufferGeometry,color:T.ColorRepresentation){
  const c=new T.Color(color),n=geo.getAttribute('position').count,data=new Float32Array(n*3);for(let i=0;i<n;i++)data.set([c.r,c.g,c.b],i*3);
  geo.setAttribute('color',new T.BufferAttribute(data,3));return geo;
}
/** One vertex-coloured material draws every eye, lash, brow and lip, so a face costs a single extra draw. */
export const detailMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.42});detailMaterial.name='Character fine detail';
type FaceLook={iris:string;lip:string;brow:string;smile:number;lashes:boolean;moustache?:boolean;paint?:boolean;elder?:boolean};
const faceCache=new Map<string,T.BufferGeometry>();
function faceGeo(look:FaceLook){
  const key=JSON.stringify(look);let geo=faceCache.get(key);if(geo)return geo;
  const parts:T.BufferGeometry[]=[];
  for(const side of [-1,1]){
    const ex=side*.046,ey=.014,ez=.108;
    if(look.paint)parts.push(tinted(blob(.043,.040,.010,ex,ey+.002,ez-.004,0,0,fine),'#1c1322'));
    parts.push(tinted(blob(.027,.021,.011,ex,ey,ez,0,0,fine),'#fbf6ee'));
    parts.push(tinted(blob(.0135,.0145,.006,ex+side*.001,ey-.001,ez+.0075,0,0,fine),look.iris));
    parts.push(tinted(blob(.0068,.0075,.004,ex+side*.001,ey-.001,ez+.0115,0,0,fine),'#120c0c'));
    parts.push(tinted(blob(.0032,.0032,.002,ex+side*.001-.004,ey+.005,ez+.014,0,0,fine),'#ffffff'));
    parts.push(tinted(blob(.030,.0045,.008,ex,ey+.0175,ez+.004,0,-side*.10,fine),look.lashes?'#1a1012':look.brow));
    const brow=blob(.031,look.elder?.0075:.0065,.008,ex+side*.002,ey+.050,ez+.008,0,-side*(.16+look.smile*.10),fine);parts.push(tinted(brow,look.brow));
  }
  // Mouth: upper lip, fuller lower lip, and corners lifted by the smile amount.
  parts.push(tinted(blob(.030,.0065,.009,0,-.079,.117,0,0,fine),look.lip));
  parts.push(tinted(blob(.026,.0085,.010,0,-.090,.115,0,0,fine),look.lip));
  parts.push(tinted(blob(.024,.0028,.006,0,-.0842,.122,0,0,fine),'#4a1d1f'));
  for(const side of [-1,1])parts.push(tinted(blob(.008,.0055,.006,side*.031,-.081+look.smile*.012,.111,0,side*.5,fine),look.lip));
  if(look.moustache)for(const side of [-1,1])parts.push(tinted(blob(.024,.009,.010,side*.019,-.066,.122,0,-side*.28,fine),look.brow));
  if(look.paint){
    parts.push(tinted(blob(.016,.020,.012,0,-.030,.146,0,0,fine),'#1c1322'));
    for(let i=-3;i<=3;i++)parts.push(tinted(blob(.0022,.013,.004,i*.0125,-.0842,.123-Math.abs(i)*.0022,0,0,fine),'#1c1322'));
    for(const side of [-1,1])parts.push(tinted(blob(.020,.0022,.004,side*.047,-.080,.106,0,side*.25,fine),'#1c1322'));
  }
  geo=join(parts);faceCache.set(key,geo);return geo;
}

const crowdHeads=new Map<boolean,T.BufferGeometry>();
export function crowdHeadGeometry(child=false){
  const cached=crowdHeads.get(child);if(cached)return cached;
  const details=faceGeo({iris:'#5a3420',lip:'#a65150',brow:'#302023',smile:.68,lashes:false});
  const skin=child?'#d3a079':'#b77a54',neck=new T.CylinderGeometry(.040,.046,.105,8).translate(0,-.157,0);
  const result=coloredParts([[headGeo,skin],[earGeo,skin],[noseGeo,skin],[neck,skin],
    [hairCap,'#302023'],[hairExtras[child?'bob':'crop'],'#302023'],[details,'#ffffff']]);
  neck.dispose();crowdHeads.set(child,result);
  return result;
}

export type HeadMaterials={skin:T.Material;hair:T.Material;paint?:T.Material};
export type HeadOptions={style?:'crop'|'bun'|'long'|'braids'|'bob'|'none';variant?:number;feminine?:boolean;moustache?:boolean;elder?:boolean;smile?:number};
const lives:{node:T.Object3D;seed:number;blink?:T.Object3D}[]=[];
const blinkGeo=join([-1,1].map(side=>blob(.0285,.0225,.0125,side*.046,.0145,.1095,0,0,fine)));
/**
 * Builds a head inside `head` and returns the inner group that carries the sculpt.
 * The inner group is what the idle "life" motion turns, so authored head animation on `head` is never overwritten.
 */
export function addHead(head:T.Object3D,m:HeadMaterials,options:HeadOptions={}){
  const face=new T.Group();face.name='face';head.add(face);
  const variant=options.variant??0,feminine=options.feminine??false;
  const put=(geo:T.BufferGeometry,mat:T.Material)=>{const o=new T.Mesh(geo,mat);face.add(o);return o;};
  put(headGeo,m.skin);put(earGeo,m.skin);
  if(m.paint){put(paintGeo,m.paint);put(noseGeo,m.paint);}else{put(noseGeo,m.skin);put(lidGeo,m.skin);}
  const style=options.style??(feminine?(['bun','braids','long','bob'] as const)[variant%4]:'crop');
  if(style!=='none'){put(hairCap,m.hair);put(hairExtras[style],m.hair);}
  put(faceGeo({iris:['#5a3420','#3d2416','#6b4a2a','#2f2218'][variant%4],lip:m.paint?'#b23a55':feminine?['#b4525a','#a8463f','#c0616a'][variant%3]:'#9a5a4c',brow:options.elder?'#bdb7b0':'#2a1a18',smile:options.smile??.6,lashes:feminine,moustache:options.moustache,paint:!!m.paint,elder:options.elder}),detailMaterial);
  // Closed lids live in their own group so batching leaves them alone; they are shown only for the length of a blink.
  const blink=new T.Group();blink.name='blink';blink.visible=false;blink.add(new T.Mesh(blinkGeo,m.paint??m.skin));face.add(blink);
  lives.push({node:face,seed:lives.length*1.618+variant,blink});
  return face;
}
/** Small, never-synchronised glances and nods so a standing crowd reads as alive. */
function belongsTo(node:T.Object3D,root:T.Object3D){for(let p:T.Object3D|null=node;p;p=p.parent)if(p===root)return true;return false;}
/** Release registrations before a realm is detached, so cached heads do not retain a disposed world. */
export function releaseCharacterLife(root:T.Object3D){let removed=0;for(let i=lives.length-1;i>=0;i--)if(belongsTo(lives[i].node,root)){lives.splice(i,1);removed++;}return removed;}
export function updateCharacterLife(time:number,motion=true,activeRoot?:T.Object3D){
  if(!motion)return 0;let updated=0;
  for(let i=lives.length-1;i>=0;i--){
    const {node,seed,blink}=lives[i];if(!node.parent){lives.splice(i,1);continue;}
    if(activeRoot&&!belongsTo(node,activeRoot))continue;let visible=true;for(let p:T.Object3D|null=node;p;p=p.parent)if(!p.visible){visible=false;break;}if(!visible)continue;updated++;
    // Blinks come every few seconds at each person's own pace, with an occasional double blink.
    if(blink){const beat=(time*(.21+(seed%1)*.09)+seed*.37)%1;blink.visible=beat<.028||(beat>.06&&beat<.08&&seed%3<1);}
    const glance=Math.sin(time*.23+seed*3.1)+.6*Math.sin(time*.61+seed*1.7);
    node.rotation.y=glance*.11;node.rotation.x=Math.sin(time*.37+seed*2.3)*.035+Math.max(0,Math.sin(time*.9+seed*5.0)-.93)*.5;node.rotation.z=Math.sin(time*.19+seed)*.025;
  }
  return updated;
}

// ---- Body ---------------------------------------------------------------------------------
const torsoCache=new Map<string,T.BufferGeometry>();
/** Chest, waist and hips as one lathe. `shoulder` is the height of the shoulder joints. */
export function torsoGeo(shoulder:number,feminine=false){
  const key=`${shoulder}|${feminine}`;let geo=torsoCache.get(key);if(geo)return geo;
  const s=shoulder,hip=feminine?.158:.146,waist=feminine?.112:.130,chest=feminine?.146:.158,top=feminine?.160:.176;
  geo=lathe([[.001,s-.40],[hip*.9,s-.395],[hip,s-.37],[waist,s-.27],[chest,s-.13],[top,s-.035],[top*.93,s+.03],[.088,s+.068],[.052,s+.086],[.001,s+.09]],14,1,.64);
  if(feminine){const pos=geo.getAttribute('position');for(let i=0;i<pos.count;i++){const z=pos.getZ(i),y=pos.getY(i);if(z>0)pos.setZ(i,z+.028*gauss(y-(s-.12),.07)*(1-gauss(pos.getX(i),.035)*.35));}smoothNormals(geo);}
  torsoCache.set(key,geo);return geo;
}
export const neckGeo=lathe([[.001,-.02],[.046,-.015],[.040,.06],[.043,.13],[.001,.135]],10,1,.92);
export const upperArmGeo=lathe([[.001,-.262],[.042,-.255],[.047,-.16],[.057,-.055],[.052,.005],[.001,.03]],9);
export const sleeveGeo=lathe([[.001,-.272],[.052,-.265],[.058,-.16],[.066,-.055],[.060,.01],[.001,.038]],9);
export const shortSleeveGeo=lathe([[.058,-.135],[.064,-.13],[.068,-.055],[.061,.01],[.001,.038]],9);
export const forearmGeo=lathe([[.001,-.242],[.027,-.236],[.031,-.18],[.042,-.07],[.041,0],[.001,.014]],9);
export const cuffSleeveGeo=lathe([[.001,-.226],[.040,-.220],[.043,-.17],[.050,-.07],[.049,0],[.001,.016]],9);
export const thighGeo=lathe([[.001,-.40],[.053,-.392],[.061,-.24],[.079,-.08],[.072,0],[.001,.03]],10);
export const shinGeo=lathe([[.001,-.368],[.034,-.362],[.037,-.28],[.055,-.125],[.051,0],[.001,.016]],10);
export const trouserThighGeo=lathe([[.001,-.41],[.066,-.402],[.072,-.24],[.088,-.08],[.080,0],[.001,.03]],10);
export const trouserShinGeo=lathe([[.058,-.352],[.060,-.345],[.063,-.2],[.066,0],[.001,.02]],10);
function hand(side:number){return join([blob(.031,.043,.015,0,-.040,0),blob(.028,.036,.012,0,-.094,.008,.32),blob(.011,.027,.011,side*.032,-.038,.014,0,side*.55,fine)]);}
export const handGeo={left:hand(-1),right:hand(1)};
export const boneHandGeo={left:boneHand(-1),right:boneHand(1)};
function boneHand(side:number){
  const parts=[blob(.026,.030,.011,0,-.030,0)];
  for(let f=0;f<4;f++){const x=(f-1.5)*.014;parts.push(blob(.0058,.026,.0058,x,-.078,.004,.18,0,fine),blob(.0050,.020,.0050,x*1.05,-.118,.014,.42,0,fine));}
  parts.push(blob(.0058,.022,.0058,side*.030,-.040,.010,0,side*.7,fine));return join(parts);
}
/** Radius and ulna, with a wrist knuckle, for the dressed calaveras. */
export const boneForearmGeo=join([blob(.013,.118,.013,-.014,-.12,0,0,0,fine),blob(.011,.118,.011,.014,-.12,.004,0,0,fine),blob(.024,.016,.02,0,-.005,0),blob(.022,.014,.016,0,-.236,0)]);
export const shoeGeo=(()=>{
  const g=new T.SphereGeometry(1,12,8),pos=g.getAttribute('position');
  for(let i=0;i<pos.count;i++){let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const toe=z>0?1-.25*z*z:1;if(z<0)y*=1+.25*-z;y=Math.max(-.45,y);pos.setXYZ(i,x*.052*toe,y*.05+.0225,z*.118+.038);}
  return smoothNormals(g);
})();
const skirtCache=new Map<string,T.BufferGeometry>();
/** A pleated skirt whose folds deepen toward the hem. Origin is the waist. */
export function skirtGeo(length:number,hem:number,waist=.15,folds=9){
  const key=`${length}|${hem}|${waist}|${folds}`;let geo=skirtCache.get(key);if(geo)return geo;
  const rows:[number,number][]=[];for(let i=0;i<=7;i++){const t=1-i/7;rows.push([waist+(hem-waist)*Math.pow(t,.8),-length*t]);}
  geo=new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),folds*4);
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),t=Math.pow(-y/length,1.4),a=Math.atan2(z,x),k=1+.085*t*Math.sin(a*folds);pos.setXYZ(i,x*k,y,z*k*.84);}
  smoothNormals(geo);skirtCache.set(key,geo);return geo;
}
/** A band that follows the skirt's pleats, for hems and embroidery. */
export function skirtBandGeo(length:number,hem:number,from:number,to:number,waist=.15,folds=9){
  const key=`band|${length}|${hem}|${from}|${to}|${waist}|${folds}`;let geo=skirtCache.get(key);if(geo)return geo;
  const radius=(t:number)=>waist+(hem-waist)*Math.pow(t,.8);
  geo=new T.LatheGeometry([new T.Vector2(radius(to)+.008,-length*to),new T.Vector2(radius(from)+.006,-length*from)],folds*4);
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),t=Math.pow(-y/length,1.4),a=Math.atan2(z,x),k=1+.085*t*Math.sin(a*folds);pos.setXYZ(i,x*k,y,z*k*.84);}
  smoothNormals(geo);
  skirtCache.set(key,geo);return geo;
}
/** A shawl (rebozo) draped over both shoulders and crossed at the chest. */
export function shawlGeo(shoulder:number){
  const key=`shawl|${shoulder}`;let geo=skirtCache.get(key);if(geo)return geo;
  geo=lathe([[.150,shoulder-.20],[.172,shoulder-.15],[.186,shoulder-.04],[.170,shoulder+.035],[.10,shoulder+.07],[.066,shoulder+.082]],16,1.06,.74);
  skirtCache.set(key,geo);return geo;
}
export const sombreroGeo=lathe([[.001,.0],[.33,.0],[.345,.03],[.33,.045],[.16,.03],[.15,.07],[.135,.20],[.09,.25],[.001,.26]],20);
export const hatBandGeo=lathe([[.158,.045],[.156,.085]],20);

// ---- Calavera skull -----------------------------------------------------------------------
const skullGeo=(()=>{
  const geo=new T.SphereGeometry(1,20,16),pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(y<0){const t=-y;x*=1-.46*Math.pow(t,1.15);z*=z>0?1-.20*t:1-.34*t;}
    if(z>0){z+=.05*gauss(y+.16,.13)*gauss(Math.abs(x)-.60,.2);z-=.10*gauss(y-.10,.2)*gauss(Math.abs(x)-.38,.24);z+=.035*gauss(y-.36,.12);z+=.06*gauss(y+.62,.2)*gauss(x,.4);}
    x*=1+.05*gauss(y-.25,.4);
    pos.setXYZ(i,x*.126,y*.158,z*.130);
  }
  return smoothNormals(geo);
})();
const skullFaceGeo=(()=>{
  const dark='#191124',bone='#fff7e6',parts:T.BufferGeometry[]=[];
  for(const side of [-1,1]){
    parts.push(tinted(blob(.037,.038,.016,side*.047,.022,.098,0,side*.18,fine),dark));
    parts.push(tinted(blob(.010,.021,.010,side*.0085,-.030,.117,0,-side*.32,fine),dark));
    parts.push(tinted(blob(.030,.010,.012,side*.070,-.045,.078,0,side*.5,fine),'#3a2a44'));
    // Painted decoration: petals around each socket and a curl on the cheek.
    for(let k=0;k<10;k++){const a=k/10*Math.PI*2;parts.push(tinted(blob(.0085,.0125,.004,side*.047+Math.cos(a)*.047,.022+Math.sin(a)*.047,.103-Math.abs(Math.cos(a))*.012,0,a-Math.PI/2,fine),k%2?'#ff5fa2':'#2fd0c0'));}
    for(let k=0;k<4;k++)parts.push(tinted(blob(.0055,.0055,.003,side*(.074+k*.006),-.065-k*.013,.074-k*.006,0,0,fine),'#ffb23a'));
  }
  for(let k=0;k<7;k++){const a=k/7*Math.PI*2;parts.push(tinted(blob(.008,.014,.004,Math.cos(a)*.019,.105+Math.sin(a)*.019,.110,0,a-Math.PI/2,fine),'#ff9a1f'));}
  parts.push(tinted(blob(.008,.008,.005,0,.105,.114,0,0,fine),'#ffe27a'));
  parts.push(tinted(blob(.050,.019,.010,0,-.092,.094,0,0,fine),dark));
  for(let i=-3;i<=3;i++){const x=i*.0128,z=.101-Math.abs(i)*.0035;parts.push(tinted(blob(.0058,.0095,.006,x,-.083,z,0,0,fine),bone));parts.push(tinted(blob(.0055,.0085,.006,x,-.101,z-.002,0,0,fine),bone));}
  for(const y of [-.135,-.148])parts.push(tinted(blob(.0045,.0045,.003,0,y,.085+(y+.135)*.5,0,0,fine),'#2fd0c0'));
  return join(parts);
})();
const jawGeo=blob(.074,.034,.070,0,-.112,.022);
const eyeGlowGeo=join([-1,1].map(side=>blob(.012,.012,.006,side*.047,.022,.108,0,0,fine)));
/** A sculpted, painted sugar-skull head for the residents of the World of the Dead. */
export function addSkull(head:T.Object3D,bone:T.Material,glow?:T.Material){
  const face=new T.Group();face.name='face';head.add(face);
  face.add(new T.Mesh(skullGeo,bone),new T.Mesh(jawGeo,bone),new T.Mesh(skullFaceGeo,detailMaterial));
  if(glow)face.add(new T.Mesh(eyeGlowGeo,glow));
  lives.push({node:face,seed:lives.length*1.618});
  return face;
}

/** Hips and seat in the colour of the trousers, so shirts end at the belt. */
export const pelvisGeo=blob(.150,.085,.100,0,-.035,0);

const crowdTunics=new Map<boolean,T.BufferGeometry>();
export function crowdTunicGeometry(child=false){
  const cached=crowdTunics.get(child);if(cached)return cached;
  const collar=new T.TorusGeometry(.056,.009,4,10).rotateX(Math.PI/2).scale(1,1,.75).translate(0,1.315,.006);
  const belt=new T.CylinderGeometry(.146,.145,.035,12).scale(1,1,.70).translate(0,.875,0);
  const embroidery=[-2,-1,0,1,2].map(i=>new T.OctahedronGeometry(.012).scale(.8,1.2,.45).translate(i*.031,1.225-Math.abs(i)*.012,.10));
  const seat=pelvisGeo.clone().translate(0,.875,0);
  const trim=embroidery.map((g):[T.BufferGeometry,string]=>[g,'#ffe5aa']);
  const result=coloredParts([[torsoGeo(1.25,child),'#ffffff'],[collar,'#fff7d8'],[belt,'#675954'],[seat,'#685963'],...trim]);
  [collar,belt,seat,...embroidery].forEach(g=>g.dispose());crowdTunics.set(child,result);
  return result;
}
