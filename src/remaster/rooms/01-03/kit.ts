import * as T from 'three';

export type RoomSpec={id:'01-family-room'|'02-bedroom'|'03-ofrenda-room';label:string;purpose:string;size:[number,number,number];camera:{position:[number,number,number];target:[number,number,number];fov:number;near:number};focal:[number,number,number];quality:{high:{maxDrawCalls:number;maxTriangles:number;maxDpr:number};low:{maxDrawCalls:number;maxTriangles:number;maxDpr:number}}};
export const ROOM_SPECS:RoomSpec[]=[
 {id:'01-family-room',label:'Family Room',purpose:'A shared evening room centered on conversation, family photographs and a small candlelit ofrenda.',size:[8.4,7.4,3.1],camera:{position:[0,1.66,3.05],target:[-.9,1.42,-1.55],fov:58,near:.06},focal:[-.9,1.55,-2.75],quality:{high:{maxDrawCalls:220,maxTriangles:250000,maxDpr:1.5},low:{maxDrawCalls:75,maxTriangles:60000,maxDpr:1}}},
 {id:'02-bedroom',label:'Upstairs Bedroom',purpose:'A quiet bedroom with a low bed, woven textiles and a window seat; tall storage stays along the side wall.',size:[7.8,6.8,3.05],camera:{position:[0,1.66,2.8],target:[-.7,1.34,-1.55],fov:58,near:.06},focal:[-.7,1.1,-1.65],quality:{high:{maxDrawCalls:220,maxTriangles:250000,maxDpr:1.5},low:{maxDrawCalls:75,maxTriangles:60000,maxDpr:1}}},
 {id:'03-ofrenda-room',label:'Room of Remembrance',purpose:'A personal remembrance room whose candlelit family altar and photograph are the focal point.',size:[7.8,7,3.1],camera:{position:[0,1.66,2.9],target:[0,1.5,-1.65],fov:58,near:.06},focal:[0,1.55,-2.55],quality:{high:{maxDrawCalls:220,maxTriangles:250000,maxDpr:1.5},low:{maxDrawCalls:75,maxTriangles:60000,maxDpr:1}}},
];
const C={amber:'#d79a48',terracotta:'#a84f3a',turquoise:'#4c9990',indigo:'#24213a',marigold:'#f2a322',cream:'#f0e2c7',skin:'#b67b57',hair:'#392b2b',wood:'#68452f',iron:'#3b3438',glass:'#f0b96d',rose:'#ae5268'};
function noiseTexture(base:string,accent:string,seed:number,kind:'plaster'|'wood'|'tile'|'fabric'){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');
 if(ctx){ctx.fillStyle=base;ctx.fillRect(0,0,256,256);let s=seed>>>0;const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  if(kind==='wood'){for(let i=0;i<36;i++){ctx.globalAlpha=.025+rand()*.07;ctx.strokeStyle=accent;ctx.lineWidth=1+rand()*2;ctx.beginPath();const y=rand()*256;ctx.moveTo(0,y);ctx.bezierCurveTo(70,y-5+rand()*10,180,y-5+rand()*10,256,y);ctx.stroke();}}
  else if(kind==='tile'){for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){ctx.globalAlpha=.10;ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.strokeRect(x+2,y+2,28,28);ctx.globalAlpha=.11;ctx.fillStyle=accent;ctx.beginPath();ctx.arc(x+16,y+16,2,0,Math.PI*2);ctx.fill();}}
  else if(kind==='fabric'){for(let i=0;i<24;i++){ctx.globalAlpha=.07;ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,i*12);ctx.lineTo(256,i*12);ctx.stroke();}}
  else for(let i=0;i<950;i++){ctx.globalAlpha=.025+rand()*.08;ctx.fillStyle=rand()>.5?accent:'#fff4dc';ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2);}
  ctx.globalAlpha=1;
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(kind==='wood'?2:1,kind==='tile'?3:2);tex.needsUpdate=true;return tex;
}
const materials:Record<string,T.MeshStandardMaterial>={},detailMaps:Record<string,T.CanvasTexture>={};
function detailMap(key:string){if(detailMaps[key])return detailMaps[key];const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='#fffaf1';ctx.fillRect(0,0,256,256);let seed=[...key].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),2166136261)>>>0;for(let i=0;i<180;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(seed>>>8)%256;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=(seed>>>8)%256;ctx.globalAlpha=.025+(seed%100)/2500;ctx.fillStyle=i%3?'#674b3b':'#fff1cf';ctx.fillRect(x,y,1+(seed%3),1+(seed%2));}ctx.globalAlpha=1;}const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(1.2,1.2);texture.needsUpdate=true;detailMaps[key]=texture;return texture;}
function mat(key:string,color:string,roughness=.78,emissive?:string,intensity=0){if(!materials[key])materials[key]=new T.MeshStandardMaterial({name:key,color,map:detailMap(key),roughness,emissive:emissive??'#000000',emissiveIntensity:intensity});return materials[key];}
function textured(key:string,color:string,accent:string,roughness:number,kind:'plaster'|'wood'|'tile'|'fabric',seed:number){return new T.MeshStandardMaterial({name:key,color:'#ffffff',map:noiseTexture(color,accent,seed,kind),roughness});}
function mesh(parent:T.Object3D,name:string,geo:T.BufferGeometry,material:T.Material,pos:[number,number,number],scale?:[number,number,number],semantic=name){const o=new T.Mesh(geo,material);o.name=name;o.userData.semanticId=semantic;o.position.set(...pos);if(scale)o.scale.set(...scale);o.castShadow=false;o.receiveShadow=true;parent.add(o);return o;}
function box(parent:T.Object3D,name:string,material:T.Material,pos:[number,number,number],size:[number,number,number],semantic=name){return mesh(parent,name,new T.BoxGeometry(...size),material,pos,undefined,semantic);}
function cylinder(parent:T.Object3D,name:string,material:T.Material,pos:[number,number,number],radius:number,height:number,semantic=name){return mesh(parent,name,new T.CylinderGeometry(radius*.88,radius,height,12),material,pos,undefined,semantic);}
function actor(parent:T.Group,x:number,z:number,shirt:string,style:'adult'|'elder'|'child'='adult'){
 const scale=style==='child'?.82:style==='elder'?.96:1,root=new T.Group();root.name=`${style} family member`;root.userData.semanticId='featured-character';root.position.set(x,0,z);parent.add(root);
 const clothes=mat(`character-cloth-${shirt}`,shirt,.92),skin=mat('warm-skin',C.skin,.82),hair=mat('dark-hair',C.hair,.9),face=mat('calavera-ivory',C.cream,.75),dark=mat('face-paint',C.indigo,.55),nose=mat('nose-warm',C.terracotta,.65),accent=mat('flower-accent',C.marigold,.6);
 // Small but articulated silhouette: tapered torso, neck, lower body, arms, palms and shoes.
 mesh(root,'clothed torso',new T.CapsuleGeometry(.19,.42,3,8),clothes,[0,.94*scale,0],[1,1,1],'featured-character');
 mesh(root,'neck',new T.CylinderGeometry(.07,.09,.13,8),skin,[0,1.27*scale,0]);
 mesh(root,'shaped face',new T.SphereGeometry(.145,12,10),style==='elder'?face:skin,[0,1.47*scale,.018],[.92,1.05,.82]);
 mesh(root,'hair cap',new T.SphereGeometry(.15,12,8,0,Math.PI*2,0,Math.PI*.56),hair,[0,1.55*scale,-.012],[1.04,.72,1]);
 for(const side of [-1,1]){
  mesh(root,'ear',new T.SphereGeometry(.027,8,6),skin,[side*.145,1.46*scale,.012]);
  mesh(root,'eye white',new T.SphereGeometry(.025,8,6),face,[side*.053,1.49*scale,.132]);
  mesh(root,'pupil',new T.SphereGeometry(.011,7,5),dark,[side*.053,1.49*scale,.151]);
  const brow=mesh(root,'eyebrow',new T.BoxGeometry(.052,.009,.012),hair,[side*.053,1.525*scale,.133]);brow.rotation.z=side*-.08;
  mesh(root,'arm sleeve',new T.CapsuleGeometry(.052,.23,2,6),clothes,[side*.22,.99*scale,.015],[1,1,1]);
  mesh(root,'hand',new T.SphereGeometry(.052,8,6),skin,[side*.25,.77*scale,.025],[1,.82,.7]);
  mesh(root,'shoe',new T.CapsuleGeometry(.06,.10,2,6),mat('shoe-leather',C.wood,.88),[side*.09,.06*scale,.03],[1,1,.9]);
 }
 mesh(root,'nose silhouette',new T.ConeGeometry(.025,.075,6),nose,[0,1.445*scale,.151],[.76,1,.75]);
 mesh(root,'mouth',new T.TorusGeometry(.026,.006,4,12,Math.PI),dark,[0,1.416*scale,.139]);
 if(style==='elder')mesh(root,'silver hair bun',new T.SphereGeometry(.075,9,7),mat('silver-hair','#aaa39a',.9),[0,1.55*scale,-.12]);
 if(style==='child')mesh(root,'marigold hair clip',new T.SphereGeometry(.035,8,6),accent,[-.12,1.54*scale,.02]);
 return root;
}
function roomShell(root:T.Group,spec:RoomSpec,seed:number){const [w,d,h]=spec.size;
 const floor=textured(`${spec.id}-saltillo-floor`,'#a45e43','#edc98c',.8,'tile',seed),plaster=textured(`${spec.id}-lime-plaster`,'#d9c7a7','#846d55',.94,'plaster',seed+1),wainscot=textured(`${spec.id}-painted-wood-wainscot`,'#514057','#d28c52',.78,'wood',seed+2),wood=textured(`${spec.id}-aged-timber`,'#68452f','#d19b57',.68,'wood',seed+3),rug=textured(`${spec.id}-woven-rug`,'#3c4657','#e5a83e',.9,'fabric',seed+4);
 box(root,'plaster room shell',plaster,[0,h/2,-d/2],[w,h,.14],'architectural-rear-wall');
 box(root,'left plaster wall',plaster,[-w/2,h/2,0],[.14,h,d],'architectural-side-wall');box(root,'right plaster wall',plaster,[w/2,h/2,0],[.14,h,d],'architectural-side-wall');
 box(root,'limewashed ceiling',plaster,[0,h+.02,0],[w,.08,d],'architectural-ceiling');
 box(root,'saltillo tile floor',floor,[0,-.07,0],[w,.14,d],'architectural-floor');
 box(root,'rear wainscot',wainscot,[0,.46,-d/2+.085],[w,.86,.025],'architectural-wainscot');
 for(const x of [-w/2+.3,w/2-.3])box(root,'timber ceiling beam',wood,[x,h-.15,0],[.10,.18,d],'architectural-beam');
 box(root,'woven patterned rug',rug,[0,.012,.05],[w*.54,.018,d*.40],'woven-rug');
 // Framed window with exterior view proxy, sill and two patterned curtains.
 const wx=w*.30,wz=-d/2+.12,winMat=new T.MeshStandardMaterial({name:'warm exterior window view',color:'#ffffff',map:noiseTexture('#6a6683','#ffd080',seed+5,'plaster'),emissive:'#f8b65c',emissiveIntensity:.22,roughness:.42});
 box(root,'deep timber window surround',wood,[wx,1.78,wz],[1.62,1.52,.18],'window-frame');box(root,'glowing twilight window view',winMat,[wx,1.80,wz+.105],[1.30,1.20,.035],'window-glazing');
 for(const x of [wx-.83,wx+.83])box(root,'carved window jamb',wood,[x,1.78,wz+.11],[.10,1.62,.15],'window-frame');
 box(root,'window sill',wood,[wx,1.0,wz+.17],[1.82,.11,.32],'window-sill');
 const fabric=textured(`${spec.id}-window-curtain`,'#76506b','#e1ac69',.92,'fabric',seed+6);
 for(const x of [wx-.58,wx+.58])box(root,'draped curtain panel',fabric,[x,1.78,wz+.25],[.34,1.42,.08],'curtain');
 const light=new T.PointLight('#ffd19a',4.2,8,2);light.name='warm window and hearth bounce';light.position.set(wx-.2,1.9,-d/2+1.2);root.add(light);
 for(const side of [-1,1]){
  const sconce=mesh(root,'wall candle sconce',new T.TorusGeometry(.13,.024,5,12),mat('forged-iron',C.iron,.7),[side*(w/2-.22),2.15,-1.2]);sconce.rotation.x=Math.PI/2;
 }
 return {wood,wainscot,rug,floor,plaster};
}
function table(parent:T.Group,wood:T.Material,cloth:T.Material,x:number,z:number){const g=new T.Group();g.name='carved dining table with cloth';g.userData.semanticId='dining-table';g.position.set(x,0,z);parent.add(g);
 cylinder(g,'turned table pedestal',wood,[0,.39,0],.14,.68,'dining-table');cylinder(g,'turned foot',wood,[0,.08,0],.34,.12,'dining-table');cylinder(g,'rounded hardwood table top',wood,[0,.76,0],.66,.09,'dining-table');cylinder(g,'embroidered table runner',cloth,[0,.812,0],.40,.014,'dining-table');return g;}
function bed(parent:T.Group,wood:T.Material,fabric:T.Material){const g=new T.Group();g.name='low carved bed';g.userData.semanticId='bed';g.position.set(-.9,0,-1.45);parent.add(g);
 const p=[-.4,.4];for(const x of p)for(const z of [-.72,.72])cylinder(g,'turned bed leg',wood,[x,.20,z],.055,.38,'bed');
 box(g,'carved bed rails',wood,[0,.40,0],[1.0,.18,1.8],'bed');box(g,'woven mattress',fabric,[0,.54,0],[.98,.20,1.72],'bed');
 for(let i=0;i<2;i++){const pillow=mesh(g,'embroidered pillow',new T.BoxGeometry(.34,.10,.36),fabric,[i?-.22:.22,.70,-.56],[1,1,1],'bedding');pillow.rotation.y=(i?1:-1)*.10;}
 box(g,'folded marigold coverlet',fabric,[0,.66,.30],[.99,.055,.58],'bedding');return g;}
function altar(parent:T.Group,wood:T.Material,clay:T.Material){const g=new T.Group();g.name='family ofrenda with framed photograph and candles';g.userData.semanticId='ofrenda';g.position.set(-.9,0,-3.05);parent.add(g);
 box(g,'carved altar chest',wood,[0,.53,0],[1.5,.95,.42],'ofrenda');box(g,'woven altar runner',mat('ofrenda-cloth',C.turquoise,.88),[0,1.03,.01],[1.62,.06,.50],'ofrenda');
 box(g,'framed remembrance portrait',mat('portrait-frame',C.amber,.55),[0,1.70,-.12],[.63,.76,.09],'portrait');
 mesh(g,'portrait painted silhouette',new T.SphereGeometry(.17,10,8),mat('portrait-art',C.rose,.9),[0,1.7,-.065],[.75,1.3,.12],'portrait');
 for(const x of [-.53,.53]){cylinder(g,'ceramic candle cup',clay,[x,1.15,.05],.09,.13,'candle');cylinder(g,'ivory candle',mat('candle-wax',C.cream,.85),[x,1.31,.05],.045,.25,'candle');mesh(g,'small flame',new T.SphereGeometry(.035,8,6),mat('candle-flame','#ffd17a',.4,'#ffae31',.8),[x,1.46,.05],[.7,1.5,.7],'candle');}
 for(let i=0;i<5;i++){const x=-.56+i*.28;mesh(g,'marigold pom',new T.SphereGeometry(.09,8,6),mat(`marigold-${i}`,i%2?C.marigold:C.amber,.78,'#ec8217',.12),[x,1.13,.22],[1,.78,1],'flowers');}
 return g;}
export function buildRoom(spec:RoomSpec,quality:'high'|'low'='high'){
 const root=new T.Group();root.name=spec.label;root.userData={roomId:spec.id,quality,scenePurpose:spec.purpose,units:'meters'};const shell=roomShell(root,spec,351+Number(spec.id.slice(0,2)));
 if(spec.id==='01-family-room'){
  // Living-room seating frames an altar. No object is placed on the entry-camera axis.
  const sofa=new T.Group();sofa.name='low family sofa with stitched cushions';sofa.userData.semanticId='sofa';sofa.position.set(1.45,0,-1.0);root.add(sofa);
  box(sofa,'carved sofa plinth',shell.wood,[0,.25,0],[1.65,.32,.70],'sofa');box(sofa,'woven sofa seat',shell.rug,[0,.47,.06],[1.55,.16,.56],'sofa');box(sofa,'curved sofa back',shell.wood,[0,.73,-.27],[1.62,.62,.16],'sofa');
  const cushionGeometry=new T.SphereGeometry(.22,10,8),cushionMaterial=mat('embroidered sofa cushions',C.rose,.88),cushions=new T.InstancedMesh(cushionGeometry,cushionMaterial,3),cushionPose=new T.Object3D();cushions.name='instanced embroidered cushions';cushions.userData.semanticId='sofa-cushion';for(let i=0;i<3;i++){cushionPose.position.set(-.49+i*.49,.57,.08);cushionPose.scale.set(1,.72,.35);cushionPose.updateMatrix();cushions.setMatrixAt(i,cushionPose.matrix);cushions.setColorAt(i,new T.Color(i===1?C.marigold:C.rose));}cushions.instanceMatrix.needsUpdate=true;sofa.add(cushions);
  table(root,shell.wood,shell.rug,-.9,-.65);altar(root,shell.wood,mat('terracotta-ceramic',C.terracotta,.72));
  for(const [x,z] of [[-3.25,-1.2],[3.1,-1.55]]){const chair=new T.Group();chair.name='woven equipal armchair';chair.userData.semanticId='armchair';chair.position.set(x,0,z);root.add(chair);cylinder(chair,'woven seat',mat('chair-wicker',C.terracotta,.86),[0,.48,0],.40,.14,'armchair');box(chair,'curved back support',shell.wood,[0,.85,-.28],[.65,.78,.13],'armchair');for(const side of [-1,1])cylinder(chair,'turned chair leg',shell.wood,[side*.24,.22,0],.035,.44,'armchair');}
  actor(root,-2.2,-.4,C.turquoise,'adult');
 }else if(spec.id==='02-bedroom'){
  bed(root,shell.wood,shell.rug);
  // Side-wall wardrobe, scaled to 1.92m and kept clear of the camera and bed foot.
  const ward=new T.Group();ward.name='side-wall wardrobe';ward.userData.semanticId='wardrobe';ward.position.set(3.45,0,-1.2);root.add(ward);
  box(ward,'wardrobe carcass',shell.wood,[0,.96,0],[.52,1.92,.82],'wardrobe');
  for(const x of [-.13,.13]){box(ward,'raised wardrobe door panel',mat('wardrobe-inset',C.wood,.75),[x,.96,.418],[.22,1.72,.025],'wardrobe');mesh(ward,'brass pull',new T.SphereGeometry(.025,8,6),mat('brass',C.amber,.45),[x*.25,.96,.45],[1,1,1],'wardrobe-hardware');}
  box(root,'bedside table',shell.wood,[-2.15,.42,-1.6],[.52,.84,.50],'bedside-table');
  for(const x of [-2.4,2.5]){box(root,'framed family photograph',mat('photo-wood',C.amber,.5),[x,1.65,-3.60],[.46,.56,.08],'portrait');mesh(root,'painted portrait inset',new T.SphereGeometry(.11,8,6),mat('portrait-color',C.rose,.9),[x,1.65,-3.54],[1,1.4,.2],'portrait');}
  actor(root,1.8,.15,C.rose,'elder');
 }else{
  const ofr=altar(root,shell.wood,mat('altar-ceramic',C.terracotta,.72));ofr.position.x=0;
  table(root,shell.wood,shell.rug,0,-.55);
  for(const x of [-2.7,2.7]){const chair=new T.Group();chair.name='quiet remembrance chair';chair.userData.semanticId='remembrance-chair';chair.position.set(x,0,-.3);root.add(chair);cylinder(chair,'turned chair seat',shell.wood,[0,.45,0],.30,.10,'remembrance-chair');box(chair,'carved chair back',shell.wood,[0,.85,-.22],[.50,.78,.1],'remembrance-chair');}
  actor(root,-2.1,-.2,C.turquoise,'elder');
 }
 // Distinct primary/supplemental bounce without shadow-map cost; contact shadows via received AO-like dark discs.
 const hemi=new T.HemisphereLight('#aaa1c7','#503b36',1.2);hemi.name='cool ambient and warm floor fill';root.add(hemi);
 const key=new T.DirectionalLight('#ffd39b',1.65);key.name='warm window key';key.position.set(-3,4,3);key.castShadow=quality==='high';key.shadow.mapSize.set(1024,1024);key.shadow.camera.near=.1;key.shadow.camera.far=15;root.add(key);
 const contactMat=new T.MeshBasicMaterial({color:'#392b35',transparent:true,opacity:.16,depthWrite:false});
 const shadowGeo=new T.CircleGeometry(.3,16);
 root.traverse(o=>{if(o instanceof T.Group&&['sofa','bed','wardrobe','armchair','dining-table','bedside-table','featured-character','ofrenda','remembrance-chair'].includes(o.userData.semanticId)){const shadow=new T.Mesh(shadowGeo,contactMat);shadow.name=`contact shadow · ${o.userData.semanticId}`;shadow.userData.semanticId=`shadow-${o.userData.semanticId}`;shadow.rotation.x=-Math.PI/2;shadow.position.set(o.position.x,.008,o.position.z);shadow.scale.set(1.8,.8,1);shadow.castShadow=false;shadow.receiveShadow=false;root.add(shadow);}});
 return {root,spec,camera:new T.PerspectiveCamera(spec.camera.fov,1366/768,spec.camera.near,40),interactionTargets:[{id:`${spec.id}-focal`,position:spec.focal,radius:.42}],dispose(){root.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){m.dispose();if(m instanceof T.MeshStandardMaterial)m.map?.dispose();}}});}};
}
export function buildLaneRooms(quality:'high'|'low'='high'){return ROOM_SPECS.map(spec=>buildRoom(spec,quality));}
