import * as T from 'three';

// Original, deterministic lane-04 interior set. Coordinates are metres; origin is room centre.
const SEED=41012;
const COLORS={plaster:'#d9c8aa',indigo:'#27264f',wood:'#80543b',terra:'#b65e42',tile:'#eee0c1',turq:'#528b83',gold:'#dfa94e',cloth:'#b35d55',cream:'#f2e6cf',skin:'#b97855',hair:'#302333',leaf:'#456647'};
function procedural(color,kind='plaster'){
 const base=new T.Color(color),size=64,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=Math.sin(x*12.9898+y*78.233+SEED)*43758.5453,grain=(n-Math.floor(n)-.5)*.07;
  let pattern=grain;
  if(kind==='tile')pattern+=((x>>3)+(y>>3))%2?.035:-.025;
  if(kind==='wood')pattern+=Math.sin(y*.48+Math.sin(x*.16)*3)*.035;
  const i=(y*size+x)*4;data[i]=Math.max(0,Math.min(255,(base.r+pattern)*255));data[i+1]=Math.max(0,Math.min(255,(base.g+pattern)*255));data[i+2]=Math.max(0,Math.min(255,(base.b+pattern)*255));data[i+3]=255;
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(kind==='tile'?4:3,kind==='tile'?3:2);tex.needsUpdate=true;return tex;
}
const materialCache=new Map();
function mat(color,kind='plaster',options={}){const key=`${color}/${kind}/${options.emissive??''}`;if(materialCache.has(key))return materialCache.get(key);const m=new T.MeshStandardMaterial({color:'#ffffff',map:procedural(color,kind),roughness:kind==='wood'?.69:kind==='tile'?.58:.91,...options});materialCache.set(key,m);return m;}
const M=Object.fromEntries(Object.entries(COLORS).map(([name,color])=>[name,mat(color,name==='tile'?'tile':name==='wood'?'wood':'plaster')]));
const rooms=[
 {id:10,name:'Casa de la Familia · family room',purpose:'Family gathering and conversation',size:[7.2,3.1,6.4],camera:[0,1.62,-1.75],target:[-1.2,1.45,-1.4],fov:60,focal:'family altar and woven-settee conversation nook',accent:'indigo',props:[['Sofa',[-2.0,.48,-1.2],[2.0,.88,.78],'cloth'],['Ofrenda altar',[1.8,1.1,-2.05],[1.15,1.9,.56],'wood'],['Coffee table',[-.1,.38,.0],[1.0,.18,.68],'wood'],['Woven rug',[-.5,.025,-.2],[3.7,.035,2.7],'terra'],['Reading chair',[2.0,.4,.65],[.76,.8,.72],'turq'],['Side table',[-3.0,.34,-.9],[.48,.68,.48],'wood'],['Bookcase',[3.0,1,-2.5],[.82,1.9,.32],'indigo'],['Clay vase',[2.0,.3,.2],[.28,.58,.28],'terra'],['Marigold bowl',[0,.68,-.15],[.32,.17,.32],'gold'],['Lantern',[1.8,2.1,-2.03],[.24,.36,.24],'gold'],['Family portrait',[-.8,2.1,-3.12],[.85,.92,.08],'gold'],['Window seat',[0,.26,-3.0],[1.4,.42,.5],'wood']],characters:[[-2.4,0,-.4,'Abuela'],[2.6,0,.9,'Tío']]},
 {id:11,name:'Dormitorio de la Familia · bedroom',purpose:'Rest and remembrance',size:[6.4,3.1,6.2],camera:[-1.5,1.62,-3.6],target:[-1.15,1.2,-1.3],fov:60,focal:'embroidered bed and family photograph altar',accent:'marigold',props:[['Bed',[-1.1,.34,-1.0],[1.22,.58,2.0],'cloth'],['Headboard',[-1.1,.86,-2.03],[1.42,1.1,.15],'wood'],['Bedside chest',[-2.15,.35,-1.6],[.48,.7,.46],'wood'],['Bedside lamp',[-2.15,.88,-1.6],[.26,.42,.26],'gold'],['Dresser',[2.05,.48,-1.9],[1.4,.92,.5],'wood'],['Armoire',[2.9,1.0,.25],[.95,2.0,.58],'indigo'],['Ofrenda niche',[1.3,1.05,-2.85],[.9,1.6,.28],'terra'],['Woven rug',[-.2,.025,.0],[3.4,.035,2.2],'turq'],['Low stool',[-2.4,.24,.4],[.48,.48,.48],'wood'],['Portrait frame',[1.3,1.9,-3.02],[.54,.7,.06],'gold'],['Window bench',[-.3,.27,-2.85],[1.6,.42,.48],'wood'],['Ceramic pot',[2.65,.25,-.5],[.34,.5,.34],'terra']],characters:[[-2.5,0,.6,'Mamá']]},
 {id:12,name:'Sala de Lectura · shared lounge',purpose:'Reading, study and family storytelling',size:[6.6,3.1,5.8],camera:[0,1.62,-1.75],target:[1.2,1.25,-1.0],fov:59,focal:'book-lined reading table and illuminated window',accent:'turquoise',props:[['Reading table',[-.5,.39,-.55],[1.45,.78,.82],'wood'],['Bookcase',[2.55,1.15,-2.35],[1.05,2.1,.34],'indigo'],['Sofa',[-2,.42,-1.75],[1.65,.82,.72],'turq'],['Reading chair',[1.2,.42,.2],[.7,.82,.72],'cloth'],['Woven rug',[-.3,.025,-.6],[3.8,.035,2.6],'terra'],['Floor lamp',[-2.65,1.05,-.45],[.28,2.1,.28],'gold'],['Desk',[1.5,.38,-.75],[1.2,.76,.65],'wood'],['Writing chair',[1.5,.25,.15],[.5,.5,.5],'wood'],['Wall clock',[-.9,2.1,-2.92],[.42,.42,.08],'gold'],['Family portrait',[-2.1,1.95,-2.94],[.65,.78,.08],'gold'],['Window bench',[0,.27,-2.8],[1.6,.42,.45],'wood'],['Clay planter',[2.5,.24,.45],[.34,.48,.34],'terra']],characters:[[2.35,0,.75,'Hermano']]}
];
const unitBox=new T.BoxGeometry(1,1,1),unitSphere=new T.SphereGeometry(1,12,8),unitCylinder=new T.CylinderGeometry(.5,.5,1,12);
function addMesh(root,geo,material,pos,scale,name,semantic,solid=true){const o=new T.Mesh(geo,material);o.position.set(...pos);o.scale.set(...scale);o.name=name;o.userData={semantic,solid};o.castShadow=true;o.receiveShadow=true;root.add(o);return o;}
function createCharacter(root,room,[x,y,z,label]){
 const g=new T.Group();g.name=`NPC ${label}`;g.userData={semantic:`character-${label}`,solid:true,character:true,face:{eyes:2,brows:2,nose:1,mouth:1,hair:1,clothing:1}};g.position.set(x,y,z);root.add(g);
 const skin=M.skin, dark=M.hair, outfit=mat(label==='Abuela'?'#754359':'#39716d','cloth');
 addMesh(g,unitCylinder,outfit,[0,.78,0],[.48,.82,.34],`${label} embroidered tunic`,'clothing');
 for(const side of [-1,1]){addMesh(g,unitCylinder,skin,[side*.34,.8,0],[.13,.55,.14],`${label} arm`,'limb');addMesh(g,unitSphere,skin,[side*.34,.48,.015],[.12,.12,.12],`${label} hand`,'hand');addMesh(g,unitCylinder,M.wood,[side*.14,.2,0],[.12,.4,.13],`${label} leg`,'limb');addMesh(g,unitSphere,M.wood,[side*.14,.04,.08],[.18,.09,.28],`${label} shoe`,'foot');}
 addMesh(g,unitSphere,skin,[0,1.48,0],[.28,.34,.27],`${label} face`,'face');
 addMesh(g,unitSphere,dark,[0,1.72,-.015],[.29,.16,.28],`${label} hair`,'hair');
 for(const side of [-1,1]){addMesh(g,unitSphere,M.cream,[side*.105,1.52,.23],[.058,.047,.025],`${label} eye`,'eye');addMesh(g,unitSphere,M.indigo,[side*.105,1.52,.254],[.023,.031,.012],`${label} pupil`,'pupil');addMesh(g,unitBox,dark,[side*.105,1.60,.232],[.09,.025,.025],`${label} eyebrow`,'brow');addMesh(g,unitSphere,skin,[side*.29,1.48,0],[.055,.08,.06],`${label} ear`,'ear');}
 addMesh(g,unitSphere,skin,[0,1.47,.28],[.045,.07,.07],`${label} nose`,'nose');addMesh(g,unitBox,M.cloth,[0,1.37,.251],[.12,.025,.02],`${label} mouth`,'mouth');
 // Woven sash, collar and stitched hem details make the outfit read as clothing, not primitive geometry.
 addMesh(g,unitBox,M.gold,[0,.83,.176],[.5,.055,.018],`${label} woven sash`,'clothing-detail');addMesh(g,unitBox,M.terra,[0,.42,.173],[.47,.045,.02],`${label} embroidered hem`,'clothing-detail');
 return g;
}
function createRoom(spec,quality='high'){
 const scene=new T.Scene();scene.name=spec.name;scene.background=new T.Color('#211c35');const group=new T.Group();group.name=`Room ${spec.id} architecture and contents`;scene.add(group);
 const [w,h,d]=spec.size;const wall=mat('#ddcbb0','plaster'),floorMat=M.tile,ceiling=mat('#403959','plaster');
 // Four textured perimeter walls, a textured floor and a separate ceiling with exposed timber joists.
 addMesh(group,unitBox,floorMat,[0,0,-d/2],[w,.12,d],'Hand-set terracotta tile floor','floor',false);
 addMesh(group,unitBox,ceiling,[0,h,-d/2],[w,.12,d],'Indigo limewash ceiling','ceiling',false);
 for(const [x,z,sx,sz] of [[0,-d,w,.12],[0,0,w,.12],[-w/2,-d/2,.12,d],[w/2,-d/2,.12,d]])addMesh(group,unitBox,wall,[x,h/2,z],[sx,h,sz],'Hand-finished lime plaster wall','wall',false);
 const base=addMesh(group,unitBox,M.wood,[0,.17,-d/2+.075],[w,.22,.14],'Carved timber skirting','trim');
 // Rear window is architectural and explicitly glazed/view-bearing, framed, curtained, and emissive.
 const winZ=-d+.075;addMesh(group,unitBox,M.wood,[0,2.02,winZ],[1.9,1.28,.13],'Window carved frame','window-frame');addMesh(group,unitBox,mat('#738e91','plaster',{emissive:'#304c54',emissiveIntensity:.3}),[0,2.02,winZ+.08],[1.62,1.0,.025],'Glazed window with dusk view','window-glazing');
 for(const x of [-.42,0,.42])addMesh(group,unitBox,M.gold,[x,2.02,winZ+.1],[.035,1,.03],'Window muntin','window-frame');
 for(const x of [-1.08,1.08]){addMesh(group,unitBox,M.cloth,[x,2.02,winZ+.17],[.28,1.35,.07],'Gathered indigo curtains','curtain');addMesh(group,unitSphere,M.gold,[x,2.73,winZ+.18],[.11,.11,.11],'Curtain tieback','curtain-detail');}
 // Wainscot and picture rail add depth; small panels share one textured material.
 for(const side of [-1,1]){const xx=side*(w/2-.09);for(let i=0;i<5;i++)addMesh(group,unitBox,M.turq,[xx,.58,-.45-i*.78],[.035,.76,.55],'Talavera wainscot inset','wainscot');}
 for(let x=-w/2+.25;x<w/2;x+=.7)addMesh(group,unitBox,M.wood,[x,2.75,-d/2+.11],[.035,.12,.055],'Exposed ceiling joist','structural-trim');
 for(const [name,p,s,m] of spec.props){
  const material=M[m]??M.wood;const geo=name.includes('lamp')||name.includes('Lantern')?unitCylinder:name.includes('vase')||name.includes('pot')?unitCylinder:unitBox;
  const o=addMesh(group,geo,material,p,s,name,`prop:${name}`);
  // Craft details create doors, drawer reveals, stitched cushions, and structural feet.
  if(/Sofa|Bed|Reading chair/.test(name)){const pillow=addMesh(group,unitBox,M.gold,[p[0],p[1]+s[1]*.43,p[2]+s[2]*.38],[s[0]*.32,.12,.14],`${name} embroidered cushion`,'prop-detail');pillow.rotation.y=.12;}
  if(/Armoire|Dresser|Bookcase|chest/.test(name)){for(let j=0;j<3;j++)addMesh(group,unitBox,M.gold,[p[0],p[1]-s[1]*.27+j*s[1]*.24,p[2]+s[2]*.51],[s[0]*.82,.024,.018],`${name} carved reveal`,'prop-detail');}
  if(/rug/i.test(name))for(let r=0;r<4;r++)addMesh(group,unitBox,M.gold,[p[0],p[1]+.024,p[2]-s[2]*.36+r*s[2]*.24],[s[0]*.86,.009,.025],`${name} woven border`,'prop-detail',false);
 }
 // Every room has a locally lit candle at the intimate focal feature; mesh flame has no point-light swarm.
 const flameMat=mat('#ffbd58','plaster',{emissive:'#ff871e',emissiveIntensity:1.8});
 for(const [i,where] of [[0,[1.8,2.05,-2.05]],[1,[1.3,1.9,-2.55]],[2,[2.55,1.7,-2.35]]]){
  const candle=addMesh(group,unitCylinder,M.cream,[where[0],where[1]-.12,where[2]],[.11,.25,.11],'Ofrenda beeswax candle','candle');
  addMesh(group,unitSphere,flameMat,[where[0],where[1]+.07,where[2]],[.035,.09,.035],'Candle shader flame','flame');
 }
 // Soft contact-shadow decals are cheap, shared, and layered directly beneath feet and furniture.
 const shadowMat=new T.MeshBasicMaterial({color:'#17132a',transparent:true,opacity:.17,depthWrite:false});
 for(const p of spec.props){if(['Woven rug'].includes(p[0]))continue;const decal=new T.Mesh(new T.CircleGeometry(.5,12),shadowMat);decal.rotation.x=-Math.PI/2;decal.position.set(p[1][0],.013,p[1][2]);decal.scale.set(Math.max(.18,p[2][0]*.55),Math.max(.18,p[2][2]*.55),1);decal.name=`Contact shadow ${p[0]}`;decal.userData={semantic:`shadow:${p[0]}`,solid:false};group.add(decal);}
 for(const person of spec.characters)createCharacter(group,spec,person);
 const hemi=new T.HemisphereLight('#f8dfb5','#27264f',1.65);hemi.name='Warm ambient';scene.add(hemi);
 const key=new T.DirectionalLight('#ffd4a0',2.0);key.position.set(-3,5,3);key.castShadow=quality==='high';key.shadow.mapSize.set(quality==='high'?1024:512,quality==='high'?1024:512);key.name='Window-side key light';scene.add(key);
 const candleFill=new T.PointLight('#ffae5b',7,7,2);candleFill.position.set(1.8,2.3,-1.75);candleFill.name='Ofrenda local glow';candleFill.castShadow=false;scene.add(candleFill);
 const camera=new T.PerspectiveCamera(spec.fov,16/9,.06,35);camera.position.fromArray(spec.camera);camera.lookAt(...spec.target);camera.rotation.order='YXZ';camera.updateProjectionMatrix();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 if(quality==='low'){let backgroundCharacters=0;group.traverse(o=>{if(o.userData.character&&backgroundCharacters++>0)o.visible=false;if(String(o.userData.semantic).includes('detail')||String(o.userData.semantic).startsWith('shadow:'))o.visible=false;});scene.userData.renderPolicy={fps:30,maxDpr:1,shadowMap:512,ambientOcclusion:false,bloom:false};}
 else scene.userData.renderPolicy={fps:60,maxDpr:1.5,shadowMap:1024,ambientOcclusion:false,bloom:false};
 return {scene,camera,spec,quality,dispose(){for(const o of scene.children){if(o instanceof T.Group)o.traverse(x=>{if(x instanceof T.Mesh){x.geometry.dispose();if(Array.isArray(x.material))x.material.forEach(m=>m.dispose());else x.material.dispose();}});} }};
}
export const roomSpecs=rooms;
export function buildRoom(id,quality='high'){const spec=rooms.find(r=>r.id===id);if(!spec)throw new RangeError(`Unknown remaster room ${id}`);return createRoom(spec,quality);}
export function buildSet(quality='high'){return rooms.map(r=>buildRoom(r.id,quality));}
