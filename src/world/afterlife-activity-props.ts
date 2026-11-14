import * as T from 'three';
import type {Palette} from './materials';
import {ball,box,cylinder,flower,mesh,batchRigid} from './objects';
import {afterlifeDistricts} from './afterlife-layout.mjs';
import {memoryWindowPosition} from './memory-window-layout.mjs';
import {BEATS} from '../afterlife-activities.mjs';

type States=Record<string,Record<string,unknown>>;
const PAPER:{[id:string]:string}={rosa:'#e8407f',naranja:'#f58a1f',turquesa:'#21b8b0',morado:'#8a55d6'};
const STEM_COLOR:{[id:string]:string}={cempasuchil:'#f6961c',terciopelo:'#b01245',nube:'#fbf6ea',alheli:'#9a63d8',gladiola:'#f2707a'};
const DRINK:{[id:string]:string}={chocolate:'#4f2c1d',atole:'#ead7ad',cafe:'#2b1a12'};
const PROMISE:{[id:string]:string}={story:'#f6c453',recipe:'#f58a1f',photo:'#7fd0c8',time:'#f08fb0'};
/** Where each sorted answer's lantern floats beside the falls, in view from the promenade stop. */
export const fallsLanterns=[[44.7,86.4,-133.2],[46.6,85.4,-133.9],[48.5,86.7,-134.6],[50.3,85.9,-135.3]];
/** Visitor's banner strand across Calle de los Espíritus. */
export const bannerLine={z:-122.5,y:85.45,from:82.6,to:89.4,count:7};

function drawPapel(c:CanvasRenderingContext2D,size:number,color:string,design:string){
 c.clearRect(0,0,size,size);c.globalCompositeOperation='source-over';c.fillStyle=color;c.fillRect(0,0,size,size*.86);
 for(let i=0;i<6;i++){c.beginPath();c.arc(size*(i+.5)/6,size*.86,size/12,0,Math.PI);c.fill();}
 c.globalCompositeOperation='destination-out';
 const cut=(draw:()=>void)=>{c.beginPath();draw();c.fill();},m=size/2,n=size*.45,r=size*.2;
 for(let i=0;i<7;i++)for(const y of [.07,.79]){const x=size*(i+.5)/7;cut(()=>{c.moveTo(x,size*y-9);c.lineTo(x+9,size*y);c.lineTo(x,size*y+9);c.lineTo(x-9,size*y);});}
 for(const x of [.07,.93])for(let i=0;i<4;i++)cut(()=>c.arc(size*x,size*(.22+i*.14),6,0,Math.PI*2));
 if(design==='calavera'){cut(()=>c.arc(m,n-r*.2,r,0,Math.PI*2));cut(()=>c.rect(m-r*.55,n+r*.5,r*1.1,r*.6));c.globalCompositeOperation='source-over';c.fillStyle=color;for(const s of [-1,1])cut(()=>c.arc(m+s*r*.4,n-r*.25,r*.24,0,Math.PI*2));cut(()=>{c.moveTo(m,n+r*.1);c.lineTo(m+r*.13,n+r*.38);c.lineTo(m-r*.13,n+r*.38);});for(let i=-1;i<=1;i++)cut(()=>c.rect(m+i*r*.3-2,n+r*.55,4,r*.5));}
 else if(design==='flower'){for(let i=0;i<8;i++){const a=i*Math.PI/4;cut(()=>c.ellipse(m+Math.cos(a)*r*.75,n+Math.sin(a)*r*.75,r*.42,r*.22,a,0,Math.PI*2));}c.globalCompositeOperation='source-over';c.fillStyle=color;cut(()=>c.arc(m,n,r*.26,0,Math.PI*2));}
 else if(design==='dove'){cut(()=>c.ellipse(m,n+r*.15,r*.95,r*.42,-.2,0,Math.PI*2));cut(()=>c.arc(m+r*.9,n-r*.3,r*.27,0,Math.PI*2));cut(()=>{c.moveTo(m-r*.2,n);c.lineTo(m-r*.5,n-r*1.25);c.lineTo(m+r*.5,n-r*.1);});cut(()=>{c.moveTo(m-r*.8,n+r*.2);c.lineTo(m-r*1.6,n+r*.05);c.lineTo(m-r*1.5,n+r*.7);});cut(()=>{c.moveTo(m+r*1.12,n-r*.34);c.lineTo(m+r*1.5,n-r*.24);c.lineTo(m+r*1.12,n-r*.14);});}
 else{cut(()=>c.arc(m,n,r*.62,0,Math.PI*2));for(let i=0;i<12;i++){const a=i*Math.PI/6;cut(()=>{c.moveTo(m+Math.cos(a-.13)*r*.78,n+Math.sin(a-.13)*r*.78);c.lineTo(m+Math.cos(a)*r*1.35,n+Math.sin(a)*r*1.35);c.lineTo(m+Math.cos(a+.13)*r*.78,n+Math.sin(a+.13)*r*.78);});}}
 c.globalCompositeOperation='source-over';
}

/**
 * The objects each stop's activity changes. Everything is built once and hidden; `apply` reveals and recolours
 * from saved state, so a returning visitor finds what they made still in place.
 */
export function createAfterlifeActivityProps(root:T.Object3D,p:Palette){
 const owned:{dispose():void}[]=[],props=new T.Group();props.name='Visitor-made remembrance objects';root.add(props);
 const paint=(color:string,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness:.8,emissive:color,emissiveIntensity:emissive});owned.push(m);return m;};
 const glow=(color:string,opacity=1)=>{const m=new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,toneMapped:false});owned.push(m);return m;};
 const shop=(id:string)=>{const d=afterlifeDistricts.find(d=>d.id===id)!,g=new T.Group();g.position.set(d.x,82,d.z);props.add(g);return g;};
 const part=(parent:T.Object3D,name:string)=>{const g=new T.Group();g.name=name;parent.add(g);return g;};
 // Revealed pieces grow in rather than appearing at once.
 const reveals:{o:T.Object3D;target:number;value:number}[]=[];
 const reveal=(o:T.Object3D)=>{const r={o,target:0,value:0};o.visible=false;o.scale.setScalar(.001);reveals.push(r);return r;};
 const amber=glow('#ffc769'),halo=glow('#ffb347',.32),bareWood=paint('#c9a877'),colors=Object.fromEntries(Object.entries(PAPER).map(([id,c])=>[id,paint(c,.12)])) as {[id:string]:T.MeshStandardMaterial};

 const petalGeo=new T.SphereGeometry(1,7,5);owned.push(petalGeo);
 // Memory window: the three signs of care light up as they are found.
 const windowRoot=part(props,'Memory window · found signs of care');windowRoot.position.fromArray(memoryWindowPosition);windowRoot.rotation.y=Math.PI;
 const photo=part(windowRoot,'Found photograph');for(const [x,y,w,h] of [[0,.29,.56,.05],[0,-.29,.56,.05],[-.255,0,.05,.58],[.255,0,.05,.58]])box(photo,amber,-1.8+x,2.14+y,-.2,w,h,.09);ball(photo,halo,-1.8,2.14,-.1,.5,.55,.06);
 const candles=part(windowRoot,'Found candles');for(const x of [-.6,.6]){ball(candles,amber,-1.8+x,2.15,.08,.075,.14,.075);ball(candles,halo,-1.8+x,2.13,.08,.26);}
 const grave=part(windowRoot,'Found decorated grave');for(let i=0;i<3;i++){const x=1.6-.75+i*.8;for(let k=0;k<4;k++)flower(grave,p,x-.18+k*.12,1.44,.12+(k%2)*.16,.075,k%2?p.orange:p.pink);ball(grave,amber,x,1.72,.24,.06,.12,.06);ball(grave,halo,x,1.6,.15,.42,.3,.4);}
 const foundParts={photo:reveal(photo),candles:reveal(candles),grave:reveal(grave)};
 for(const g of [photo,candles,grave]){const centre=new T.Box3().setFromObject(g).getCenter(new T.Vector3());g.children.forEach(c=>c.position.sub(centre));g.position.copy(centre);}

 // Concert: a strand of eight lanterns, one for each clap.
 const strand=part(props,'Plaza clap lanterns');const paperOff=paint('#6d5a66'),paperOn=new T.MeshStandardMaterial({color:'#ffe2a6',emissive:'#ff9a2e',emissiveIntensity:1.1,roughness:.6});owned.push(paperOn);
 const beatLanterns=Array.from({length:BEATS},(_,i)=>{const g=part(strand,'Clap lantern '+(i+1));g.position.set(58+(i-(BEATS-1)/2)*1.7,86.3+Math.sin(i/(BEATS-1)*Math.PI)*.9,-124.5);const body=cylinder(g,paperOff,0,0,0,.24,.52);for(const y of [.3,-.3])cylinder(strand,p.dark,g.position.x,g.position.y+y,g.position.z,.15,.07);for(let k=0;k<3;k++)ball(strand,p.orange,g.position.x,g.position.y-.42-k*.09,g.position.z,.03,.05,.03);return {g,body};});
 for(let i=0;i<BEATS-1;i++){const a=beatLanterns[i].g.position,b=beatLanterns[i+1].g.position,cord=box(strand,p.dark,(a.x+b.x)/2,(a.y+b.y)/2+.33,a.z,a.distanceTo(b),.018,.018);cord.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);}

 // Marigold Falls: a sky lantern rises for each correctly sorted statement.
 const skyPaper=new T.MeshStandardMaterial({color:'#ffe9bd',emissive:'#ff9d3a',emissiveIntensity:.95,roughness:.6,side:T.DoubleSide});owned.push(skyPaper);
 const skyLanterns=fallsLanterns.map((at,i)=>{const g=part(props,'Sorted-answer sky lantern '+(i+1));g.position.fromArray(at);mesh(g,new T.CylinderGeometry(.42,.28,.8,10,1,true),skyPaper,0,0,0);ball(g,amber,0,-.3,0,.07,.12,.07);ball(g,halo,0,0,0,.75);return {r:reveal(g),at,rise:0};});

 // Pabellón: the chosen keepsake rests on the cloth beside the portrait.
 const pavilion=shop('customs'),keep=(name:string)=>{const g=part(pavilion,name);g.position.set(-.65,.985,-1.7);return g;};
 const rebozo=keep('Keepsake · woven rebozo');box(rebozo,p.rose,0,.05,0,.56,.09,.32);for(const x of [-.18,0,.18])box(rebozo,p.paperTeal,x,.098,0,.035,.012,.325);for(let i=0;i<7;i++)box(rebozo,p.cream,-.3,.03,-.13+i*.043,.07,.015,.012);
 const recipe=keep('Keepsake · handwritten recipe book');recipe.rotation.y=.25;box(recipe,p.cream,0,.035,0,.33,.05,.43);box(recipe,p.ochre,0,.068,0,.36,.02,.46);box(recipe,p.ochre,0,.006,0,.36,.012,.46);box(recipe,p.rose,.1,.082,.05,.03,.008,.5);box(recipe,p.cream,-.02,.081,-.05,.2,.006,.12);
 const guitar=keep('Keepsake · small guitar');guitar.rotation.y=-.5;ball(guitar,p.ochre,-.12,.05,0,.17,.05,.13);ball(guitar,p.ochre,.06,.05,0,.13,.05,.1);cylinder(guitar,p.dark,-.03,.102,0,.045,.006);box(guitar,p.wood,.3,.06,0,.3,.03,.045);box(guitar,p.wood,.47,.06,0,.08,.035,.07);for(const z of [-.012,.012])box(guitar,p.cream,.12,.105,z,.5,.004,.004);
 const toy=keep('Keepsake · painted wooden horse');toy.rotation.y=.4;box(toy,p.wood,0,.02,0,.42,.03,.16);for(const x of [-.15,.15])for(const z of [-.09,.09]){const w=cylinder(toy,p.gold,x,.03,z,.035,.02);w.rotation.x=Math.PI/2;}box(toy,p.pink,0,.2,0,.3,.13,.11);for(const x of [-.11,.11])for(const z of [-.035,.035])box(toy,p.pink,x,.09,z,.035,.13,.035);const neck=box(toy,p.pink,.15,.3,0,.07,.2,.09);neck.rotation.z=-.5;box(toy,p.pink,.24,.38,0,.15,.075,.08);for(let i=0;i<4;i++)box(toy,p.paperTeal,.12+i*.02,.37-i*.045,0,.03,.05,.1);box(toy,p.paperTeal,-.17,.2,0,.035,.16,.03);for(const z of [-.056,.056])for(let i=0;i<3;i++)ball(toy,p.gold,-.07+i*.07,.2,z,.016,.016,.006);
 const keepsakes={rebozo:reveal(rebozo),recipe:reveal(recipe),guitar:reveal(guitar),toy:reveal(toy)};

 // Spirit Street: the visitor's papel picado, drawn to a canvas so the cut design is real.
 const banner=part(props,'Visitor papel picado strand');const bannerReveal=reveal(banner);banner.position.set((bannerLine.from+bannerLine.to)/2,bannerLine.y,bannerLine.z);
 const canvas=typeof document!=='undefined'?document.createElement('canvas'):undefined;let papelTexture:T.CanvasTexture|undefined,papelKey='';
 if(canvas){canvas.width=canvas.height=256;papelTexture=new T.CanvasTexture(canvas);papelTexture.colorSpace=T.SRGBColorSpace;owned.push(papelTexture);}
 const papelMat=new T.MeshBasicMaterial({map:papelTexture,transparent:true,alphaTest:.5,side:T.DoubleSide,toneMapped:false,color:'#e9e2e2'});owned.push(papelMat);const flagGeo=new T.PlaneGeometry(.86,.86);owned.push(flagGeo);
 const span=bannerLine.to-bannerLine.from,flags=Array.from({length:bannerLine.count},(_,i)=>{const t=i/(bannerLine.count-1),f=mesh(banner,flagGeo,papelMat,(t-.5)*span,-Math.sin(t*Math.PI)*.38-.43,0);f.userData.phase=i*1.3;return f;});
 for(let i=0;i<bannerLine.count-1;i++){const a=flags[i].position,b=flags[i+1].position,cord=box(banner,p.dark,(a.x+b.x)/2,(a.y+b.y)/2+.43,0,Math.hypot(b.x-a.x,b.y-a.y)+.02,.02,.02);cord.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);}
 for(const s of [-1,1])box(banner,p.dark,s*(span/2+.75),.0,0,1.3,.02,.02).rotation.z=s*.28;

 // Bakery: one loaf that changes with every step.
 const bakery=shop('bakery'),board=part(bakery,'Visitor loaf of pan de muerto');board.position.set(-.1,.885,-1.42);cylinder(board,p.woodLight,0,.015,0,.28,.03);
 const dough=paint('#ecdcb4'),crust=paint('#c98233'),boneMat=paint('#ecdcb4');
 const loaf=ball(board,dough,0,.12,0,.2,.1,.2),loafReveal=reveal(loaf);
 const bones=part(board,'Crossed dough bones');for(const a of [Math.PI/4,-Math.PI/4]){const b=ball(bones,boneMat,0,.235,0,.2,.032,.042);b.rotation.y=a;}ball(bones,boneMat,0,.265,0,.05,.04,.05);const boneReveal=reveal(bones);
 const sugar=part(board,'Sugar dusting');for(let i=0;i<22;i++){const a=i*2.4,r=.04+Math.sqrt(i/22)*.15;ball(sugar,p.white,Math.cos(a)*r,.262-r*r*2.6,Math.sin(a)*r,.013,.013,.013);}const sugarReveal=reveal(sugar);

 // Florería: a vase that fills, and a petal path from the doorway.
 const florist=shop('flower-shop'),vase=part(florist,'Visitor bouquet');vase.position.set(0,.885,-1.42);cylinder(vase,p.paperTeal,0,.13,0,.1,.26);cylinder(vase,p.gold,0,.265,0,.108,.02);
 const stemMats=Object.fromEntries(Object.entries(STEM_COLOR).map(([id,c])=>[id,paint(c,.3)])) as {[id:string]:T.MeshStandardMaterial};
 const blooms=Object.fromEntries(Object.keys(STEM_COLOR).map((id,i)=>{const g=part(vase,'Bouquet stem · '+id),a=(i-2)*.36,m=stemMats[id];g.position.set(Math.sin(a)*.03,.26,0);g.rotation.z=-a;const s=cylinder(g,p.leaf,0,.2,0,.013,.4);s.name='stem';
  if(id==='cempasuchil'){ball(g,m,0,.43,0,.105,.085,.105);ball(g,p.yellow,0,.49,0,.05,.03,.05);}
  else if(id==='terciopelo'){ball(g,m,0,.45,0,.09,.12,.05);ball(g,m,-.05,.42,0,.06,.08,.045);ball(g,m,.05,.42,0,.06,.08,.045);}
  else if(id==='nube'){for(let k=0;k<7;k++)ball(g,m,Math.cos(k*.9)*.07,.42+Math.sin(k*1.7)*.05,Math.sin(k*.9)*.05,.036);}
  else if(id==='alheli'){for(let k=0;k<4;k++)ball(g,m,(k%2-.5)*.05,.36+k*.055,0,.05,.045,.05);}
  else{s.scale.y=.52;s.position.y=.26;for(let k=0;k<5;k++)ball(g,m,(k%2-.5)*.06,.3+k*.065,0,.05-k*.005,.06,.04);}
  return [id,reveal(g)];})) as {[id:string]:ReturnType<typeof reveal>};
 const dummy=new T.Object3D();
 const petalPaths=Object.fromEntries(Object.keys(STEM_COLOR).map((id,n)=>{const count=46,m=new T.InstancedMesh(petalGeo,stemMats[id],count);m.name='Petal path · '+id;for(let i=0;i<count;i++){const t=(i+n*.2)/count,wobble=Math.sin(i*12.9898+n*4.1)*43758.5453,u=wobble-Math.floor(wobble);dummy.position.set((u-.5)*(.7+t*1.1)+Math.sin(t*5+n)*.12,.05,3.7-t*4.8);dummy.rotation.set(0,u*6.28,0);dummy.scale.set(.1+u*.05,.012,.065);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}m.instanceMatrix.needsUpdate=true;m.visible=false;m.castShadow=m.receiveShadow=false;florist.add(m);owned.push(m);return [id,m];})) as {[id:string]:T.InstancedMesh};

 // Galería: an unpainted carving that takes the visitor's feature, body colour and pattern.
 const gallery=shop('alebrije-gallery'),carving=part(gallery,'Visitor alebrije carving');carving.position.set(-.75,.885,-1.42);carving.rotation.y=.55;cylinder(carving,p.wood,0,.02,0,.3,.04);
 const bodyMat=paint('#c9a877'),patternMat=paint('#c9a877',.1),featureMat=paint('#c9a877',.1),pattern=part(carving,'Alebrije painted pattern');pattern.visible=false;
 ball(carving,bodyMat,0,.3,0,.15,.15,.25);ball(carving,bodyMat,0,.5,.24,.12,.115,.13);ball(carving,bodyMat,0,.46,.36,.06,.05,.07);
 for(const x of [-.1,.1]){for(const z of [-.14,.14])cylinder(carving,bodyMat,x,.13,z,.035,.2);const ear=ball(carving,bodyMat,x*.8,.63,.2,.03,.07,.02);ear.rotation.z=-x*3;ball(carving,p.dark,x*.55,.53,.345,.02,.022,.012);}
 for(let i=0;i<5;i++)for(const s of [-1,1])ball(pattern,patternMat,s*(.135-Math.abs(i-2)*.012),.33+Math.sin(i*1.9)*.04,-.16+i*.08,.02,.028,.028);
 for(let i=0;i<4;i++)ball(pattern,patternMat,0,.445-Math.abs(i-1.5)*.012,-.13+i*.085,.03,.012,.03);
 for(const x of [-.1,.1])for(const z of [-.14,.14])cylinder(pattern,patternMat,x,.1,z,.038,.03);
 const wings=part(carving,'Alebrije wings');for(const s of [-1,1]){const w=ball(wings,featureMat,s*.24,.5,-.02,.17,.03,.12);w.rotation.z=s*.75;const tip=ball(wings,featureMat,s*.36,.63,-.06,.1,.022,.07);tip.rotation.z=s*.95;}
 const antlers=part(carving,'Alebrije antlers');for(const s of [-1,1]){const a=box(antlers,featureMat,s*.09,.72,.2,.022,.24,.022);a.rotation.z=-s*.35;const b=box(antlers,featureMat,s*.16,.78,.2,.02,.12,.02);b.rotation.z=-s*1.05;const c=box(antlers,featureMat,s*.09,.8,.2,.02,.1,.02);c.rotation.z=s*.5;}
 const tail=part(carving,'Alebrije fan tail');for(let i=0;i<5;i++){const a=(i-2)*.38,f=ball(tail,featureMat,Math.sin(a)*.17,.42+Math.cos(a)*.17,-.3,.045,.15,.02);f.rotation.z=-a;f.rotation.x=-.35;}
 const featureReveal={wings:reveal(wings),antlers:reveal(antlers),tail:reveal(tail)};

 // Café: the cup Mateo sets down, and the promise pinned to the memory board.
 const cafe=shop('cafe'),cup=part(cafe,'Visitor cup');cup.position.set(-.5,.885,-1.42);cylinder(cup,p.cream,0,.012,0,.15,.024);cylinder(cup,p.terra,0,.1,0,.085,.15);const handle=mesh(cup,new T.TorusGeometry(.05,.016,5,12),p.terra,.1,.1,0);handle.rotation.y=0;
 const drinkMat=paint('#4f2c1d');cylinder(cup,drinkMat,0,.172,0,.074,.01);const steamMat=glow('#fff3e0',.3),steam=Array.from({length:3},(_,i)=>{const s=mesh(cup,petalGeo,steamMat,(i-1)*.03,.25+i*.09,0,.035+i*.012);s.userData.phase=i*2.1;return s;});const cupReveal=reveal(cup);
 const boardRoot=part(cafe,'Café memory board');boardRoot.position.set(.35,2.82,-3.8);box(boardRoot,p.wood,0,0,0,1.9,1.1,.05);box(boardRoot,p.woodLight,0,0,.02,1.76,.96,.03);
 [[-.62,.2,.1,p.cream],[-.2,.28,-.12,p.icing],[.62,.22,.08,p.cream],[-.55,-.24,-.07,p.icing],[.55,-.22,.14,p.cream]].forEach(([x,y,r,m])=>{const n=box(boardRoot,m as T.Material,x as number,y as number,.045,.3,.24,.012);n.rotation.z=r as number;ball(boardRoot,p.gold,x as number,(y as number)+.09,.06,.018);});
 const note=part(boardRoot,'Visitor promise note');note.position.set(.05,-.02,.05);const noteMat=paint('#f6c453',.35);box(note,noteMat,0,0,0,.44,.36,.014);for(let i=0;i<3;i++)box(note,p.dark,0,.06-i*.07,.01,.3-i*.06,.014,.004);ball(note,p.pink,0,.14,.02,.026);const noteReveal=reveal(note);

 // Market: a gift box that appears when a keepsake is chosen.
 const marketShop=shop('market'),giftBox=part(marketShop,'Visitor market gift');giftBox.position.set(-.5,.9,-1.5);
 box(giftBox,p.wood,0,0,0,.4,.3,.4);box(giftBox,p.rose,0,.15,0,.42,.05,.42);ball(giftBox,p.gold,0,.22,0,.06,.06,.06);
 const giftReveal=reveal(giftBox);

 // Cantina: a cup that appears when a drink is chosen.
 const cantinaShop=shop('cantina'),cantinaCup=part(cantinaShop,'Visitor cantina cup');cantinaCup.position.set(-.5,.9,-1.5);
 cylinder(cantinaCup,p.cream,0,.02,0,.12,.024);cylinder(cantinaCup,p.terra,0,.08,0,.07,.12);
 const cantinaReveal=reveal(cantinaCup);

 // Workshop: a painted mask that appears.
 const workshopShop=shop('workshop'),mask=part(workshopShop,'Visitor painted mask');mask.position.set(-.5,1.2,-1.5);
 ball(mask,p.cream,0,0,0,.25,.3,.2);ball(mask,p.dark,-.08,.05,.2,.03,.03,.03);ball(mask,p.dark,.08,.05,.2,.03,.03,.03);
 const maskReveal=reveal(mask);

 // Music hall: a strand of lanterns, one for each clap.
 const musicStrand=part(props,'Music hall clap lanterns');
 const musicLanterns=Array.from({length:BEATS},(_,i)=>{const g=part(musicStrand,'Music hall lantern '+(i+1));g.position.set(76+(i-(BEATS-1)/2)*1.5,86,-148);const body=cylinder(g,paperOff,0,0,0,.2,.45);return {g,body};});
 for(let i=0;i<BEATS-1;i++){const a=musicLanterns[i].g.position,b=musicLanterns[i+1].g.position,cord=box(musicStrand,p.dark,(a.x+b.x)/2,(a.y+b.y)/2+.3,a.z,a.distanceTo(b),.018,.018);cord.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);}
 let musicBeats=0;

 // Candle maker: a candle that appears.
 const candleShop=shop('candle-maker'),candle=part(candleShop,'Visitor candle');candle.position.set(-.5,1.0,-1.5);
 cylinder(candle,p.cream,0,.3,0,.08,.3);ball(candle,p.flame,0,.5,0,.06,.08,.06);
 const candleReveal=reveal(candle);

 // Each revealed piece is rigid, so its parts merge into one draw per material; only swapped or animated meshes stay separate.
 batchRigid(props,new Set<T.Object3D>([loaf,...flags,...steam,...beatLanterns.map(l=>l.body),...Object.values(petalPaths)]));
 props.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false;}});
 const set=(r:{target:number},on:boolean)=>{r.target=on?1:0;};
 let beats=0,pulse=0,lastTime=0;
 return {
  root:props,
  apply(states:States,instant=false){
   const list=(v:unknown)=>Array.isArray(v)?v as string[]:[];
   const found=list(states.overlook?.found);for(const [id,r] of Object.entries(foundParts))set(r,found.includes(id));
   const nextBeats=Math.max(0,Math.min(BEATS,Number(states.concert?.beats)||0));if(nextBeats>beats)pulse=1;beats=nextBeats;beatLanterns.forEach((l,i)=>{l.body.material=i<beats?paperOn:paperOff;});
   const sorted=list(states.waterfalls?.sorted).length;skyLanterns.forEach((l,i)=>set(l.r,i<sorted));
   for(const [id,r] of Object.entries(keepsakes))set(r,states.customs?.keepsake===id);
   const design=String(states['spirit-street']?.design||''),paper=String(states['spirit-street']?.paper||''),key=design+'/'+paper;set(bannerReveal,!!design&&!!paper);
   if(design&&paper&&key!==papelKey&&canvas&&papelTexture){papelKey=key;drawPapel(canvas.getContext('2d')!,256,PAPER[paper]??PAPER.rosa,design);papelTexture.needsUpdate=true;}
   const step=Number(states.bakery?.step)||0;set(loafReveal,step>=1);loaf.userData.shape=step>=2?[.22,.15,.22]:[.2,.1,.2];loaf.material=step>=4?crust:dough;set(boneReveal,step>=3);boneMat.color.set(step>=4?'#dba052':'#ecdcb4');boneMat.emissive.copy(boneMat.color);set(sugarReveal,step>=5);
   const stems=list(states['flower-shop']?.stems),laid=states['flower-shop']?.laid===true;for(const [id,r] of Object.entries(blooms))set(r,stems.includes(id));for(const [id,m] of Object.entries(petalPaths))m.visible=laid&&stems.includes(id);
   const a=states['alebrije-gallery']??{},body=colors[String(a.body)]??bareWood,patternColor=colors[String(a.pattern)],feature=String(a.feature||'');bodyMat.color.copy(body.color);bodyMat.emissive.copy(body.color);bodyMat.emissiveIntensity=a.body?.12:0;pattern.visible=!!patternColor;const accent=patternColor??body;patternMat.color.copy(accent.color);patternMat.emissive.copy(accent.color);featureMat.color.copy(accent.color);featureMat.emissive.copy(accent.color);for(const [id,r] of Object.entries(featureReveal))set(r,feature===id);
   const drink=String(states.cafe?.drink||''),promise=String(states.cafe?.promise||'');set(cupReveal,!!drink);if(DRINK[drink])drinkMat.color.set(DRINK[drink]);drinkMat.emissive.set('#000000');set(noteReveal,!!promise);if(PROMISE[promise]){noteMat.color.set(PROMISE[promise]);noteMat.emissive.set(PROMISE[promise]);}
   // New districts: market gift, cantina cup, workshop mask, music-hall lanterns, candle-maker candle.
   set(giftReveal,!!states.market?.gift);
   set(cantinaReveal,!!states.cantina?.drink);
   set(maskReveal,!!states.workshop?.pattern);
   const nextMusicBeats=Math.max(0,Math.min(BEATS,Number(states['music-hall']?.beats)||0));musicBeats=nextMusicBeats;musicLanterns.forEach((l,i)=>{l.body.material=i<musicBeats?paperOn:paperOff;});
   set(candleReveal,!!states['candle-maker']?.candle);
   if(instant)this.update(lastTime,false,true);
  },
  /** Counts what is currently shown, for tests and QA. */
  shown(){return reveals.filter(r=>r.target===1).length+beats+musicBeats+Object.values(petalPaths).filter(m=>m.visible).length;},
  update(time:number,motion:boolean,settle=false){
   const dt=settle||!motion?1:Math.min(.1,Math.max(0,time-lastTime));lastTime=time;
   for(const r of reveals){if(r.value===r.target)continue;r.value=settle||!motion?r.target:T.MathUtils.clamp(r.value+Math.sign(r.target-r.value)*dt*2.6,0,1);const s=r.value*r.value*(3-2*r.value);r.o.visible=s>.002;if(r.o===loaf){const shape=loaf.userData.shape as number[];loaf.scale.set(shape[0]*s,shape[1]*s,shape[2]*s);}else r.o.scale.setScalar(Math.max(.001,s));}
   if(loafReveal.value===1){const shape=loaf.userData.shape as number[]|undefined;if(shape){loaf.scale.x+=(shape[0]-loaf.scale.x)*Math.min(1,dt*5);loaf.scale.y+=(shape[1]-loaf.scale.y)*Math.min(1,dt*5);loaf.scale.z+=(shape[2]-loaf.scale.z)*Math.min(1,dt*5);}}
   skyLanterns.forEach((l,i)=>{l.rise=l.r.value;l.r.o.position.set(l.at[0],l.at[1]-(1-l.rise)*2.4+(motion?Math.sin(time*.7+i*1.9)*.16:0),l.at[2]);});
   pulse=Math.max(0,pulse-dt*2.2);beatLanterns.forEach((l,i)=>{const lit=i<beats,bump=i===beats-1?pulse*.35:0,all=beats>=BEATS&&motion?Math.sin(time*3.2+i*.8)*.06:0;l.g.scale.set(1+bump+(lit?all:0),1,1+bump+(lit?all:0));});
   if(motion){flags.forEach(f=>{f.rotation.x=Math.sin(time*1.7+f.userData.phase)*.16;});steam.forEach(s=>{const t=(time*.35+s.userData.phase)%1;s.position.y=.22+t*.3;s.scale.setScalar((.03+t*.035)*(cupReveal.value));});}
  },
  dispose(){owned.forEach(o=>o.dispose());},
 };
}
