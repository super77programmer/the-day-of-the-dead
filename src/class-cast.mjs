import {CAST} from './academics/cast.mjs';

export const classPlayer={name:CAST.ahmad,role:'Tourist'};

// Scripted character lines, not quotations or voice recordings of the students.
export const classCast=[
 {id:'class-guide',name:CAST.karimMokhless,role:'Tour guide',look:'brochure',
  greeting:'Welcome! I’m your guide. This brochure maps the stops and explains how traditions came together.',
  saludo:'¡Bienvenidos! Soy su guía. Este folleto muestra las paradas y cómo se encontraron distintas tradiciones.',
  topics:[{label:'What is Día de Muertos?',en:'It’s a celebration of remembrance. Offerings, photographs, and family stories help people remember loved ones.',es:'Es una celebración de recuerdo. Las ofrendas, las fotos y los relatos familiares ayudan a recordar a los seres queridos.'},
   {label:'What’s on the brochure?',en:'Turn it over for the timeline and the cause-and-effect diagram. At the ICT stop, look for the separate game cover and disc.',es:'Dale la vuelta para ver la cronología y el diagrama de causa y efecto. En la parada de informática, busca la portada y el disco del juego.'}]},
 {id:'class-decorator',name:CAST.maya,role:'Decorator',look:'poster',
  greeting:'I’m hanging the last poster. I want the photos and frames to have a place of their own.',
  saludo:'Estoy colocando el último cartel. Quiero que las fotos y los marcos tengan su propio lugar.',
  topics:[{label:'What goes on the ofrenda?',en:'Photographs, candles, flowers, and sometimes a favourite food. They help make the remembrance personal.',es:'Fotos, velas, flores y, a veces, la comida favorita. Así el recuerdo se vuelve personal.'}]},
 {id:'class-developer',name:CAST.karimHazem,role:'Game developer',look:'controller',
  greeting:'The disc is right here. When you’re ready, try the drive and watch the equation change at each gate.',
  saludo:'El disco está aquí. Cuando quieras, prueba el recorrido y mira cómo cambia la ecuación en cada puerta.',
  topics:[{label:'How did you make the bridge?',en:'Three straight sections and three parabolas join at the same heights. I used the straight sections for slopes and the curves for arches.',es:'Tres tramos rectos y tres parábolas se unen a la misma altura. Usé las rectas para las pendientes y las curvas para los arcos.'}]},
 {id:'class-science',name:CAST.omar,role:'Skeleton and chemistry guide',look:'skeleton',
  greeting:'Look here before we go to the tombs. The skeleton can move because its bones meet at joints.',
  saludo:'Mira esto antes de ir a las tumbas. El esqueleto se mueve porque los huesos se unen en articulaciones.',
  topics:[{label:'What is bone made of?',en:'The mineral in bone gives it hardness. Collagen helps it flex instead of simply cracking.',es:'Los minerales dan dureza al hueso. El colágeno ayuda a que se flexione en lugar de romperse.'},
   {label:'Why do bone counts change?',en:'A baby has more separate bones than an adult. Some fuse together as the body grows.',es:'Un bebé tiene más huesos separados que un adulto. Algunos se fusionan al crecer.'}]},
 {id:'class-afterlife',name:CAST.malek,role:'Guide to the World of the Dead',look:'lantern',
  greeting:'You made it across. Follow the lanterns from Arrival Terrace toward the city and the Grand Opera.',
  saludo:'Ya cruzaste. Sigue los faroles desde la terraza de llegada hacia la ciudad y la Gran Ópera.',
  topics:[{label:'Where should I go next?',en:'Start with the view from El Mirador. Then take the promenade toward the opera to see where the lantern route ends.',es:'Empieza por la vista desde El Mirador. Luego sigue el paseo hacia la ópera para ver dónde acaba la ruta de los faroles.'}]},
 {id:'class-journalist',name:CAST.sara,role:'French journalist',look:'microphone',
  greeting:'Bonjour! I’m here to interview a visitor. The screen is ready for the French interview and the German comic film.',
  saludo:'¡Bonjour! Estoy aquí para entrevistar a un visitante. En la pantalla están la entrevista en francés y el cómic en alemán.',
  topics:[{label:'Ask me in French',en:'Vous venez au Mexique pour le Jour des morts. Qu’espérez-vous découvrir ?',es:'Vienes a México para el Día de Muertos. ¿Qué esperas descubrir?'}]},
];

// Coordinates are world metres, with the character's shoes at the local floor.
export const classCastPlacements=[
 {id:'class-guide:gate',actor:'class-guide',realm:'living',chapter:'street',position:[-.73,0,-13.65],yaw:.15},
 {id:'class-guide:ict',actor:'class-guide',realm:'living',chapter:'playroom',position:[-20.98,3.30,-12.94],yaw:.55},
 {id:'class-decorator:home',actor:'class-decorator',realm:'living',chapter:'home',position:[-9.70,0,-21.60],yaw:1.30},
 {id:'class-decorator:family',actor:'class-decorator',realm:'living',chapter:'avenue',position:[37.15,0,-23.20],yaw:2.98},
 {id:'class-developer:console',actor:'class-developer',realm:'living',chapter:'playroom',position:[-21.65,3.30,-11.94],yaw:.80},
 {id:'class-science:workshop',actor:'class-science',realm:'living',chapter:'workshop',position:[22.60,0,-27.55],yaw:1.80},
 {id:'class-science:cemetery',actor:'class-science',realm:'living',chapter:'cemetery',position:[53.50,0,-20.10],yaw:-1.80},
 {id:'class-journalist:cinema',actor:'class-journalist',realm:'living',chapter:'celebration',position:[-17.16,0,-28.02],yaw:1.78},
 {id:'class-afterlife:terrace',actor:'class-afterlife',realm:'dead',chapter:'underworld',position:[59.03,82.095,-104.10],yaw:-.23},
 {id:'class-afterlife:promenade',actor:'class-afterlife',realm:'dead',chapter:'underworld',position:[59.18,82.088,-118.30],yaw:-.23},
];

export function classCastById(id){return classCast.find(actor=>actor.id===id);}
export function classCastAt(id){return classCastPlacements.find(placement=>placement.id===id);}

// Authored mark query for fixtures and staging; the rendered actor does not
// follow the camera. The promenade mark is the end of one continuous walk.
export function closestAfterlifeCastMark(camera){
 let nearest, distance=Infinity;
 for(const post of classCastPlacements){
  if(post.realm!=='dead')continue;
  const [x,y,z]=post.position;
  const squared=(camera.x-x)**2+(camera.y-y)**2+(camera.z-z)**2;
  if(squared<distance){distance=squared;nearest=post;}
 }
 return nearest;
}

/** The guide approaches from the side of the street, never from the camera's path. */
export function classGuideApproach(progress,motion=true){
 const end=classCastAt('class-guide:gate');
 const u=motion?Math.min(1,Math.max(0,(progress-.206)/.062)):1;
 if(u===1)return {position:end.position,yaw:end.yaw,stride:0};
 const ease=u*u*(3-2*u);
 const phase=u*Math.PI*6,envelope=Math.sin(u*Math.PI);
 return {position:[-2.35+(end.position[0]+2.35)*ease,.024*Math.abs(Math.sin(phase))*envelope,-14.53+(end.position[2]+14.53)*ease],
  yaw:.73+(end.yaw-.73)*ease,stride:Math.sin(phase)*envelope*.14};
}

const malekStart=classCastAt('class-afterlife:terrace');
const malekEnd=classCastAt('class-afterlife:promenade');
const malekLength=Math.hypot(malekEnd.position[0]-malekStart.position[0],malekEnd.position[2]-malekStart.position[2]);
const malekSpeed=1.30,malekRamp=.8;
export const MALEK_WALK_SECONDS=malekLength/malekSpeed+malekRamp;
const clamp01=u=>Math.max(0,Math.min(1,u));
const ease=u=>{const t=clamp01(u);return t*t*(3-2*t);};
const gaitTurn=Math.atan2(malekStart.position[0]-malekEnd.position[0],malekStart.position[2]-malekEnd.position[2]);

/** The shoe plane follows the visible terrace trim and the Opera entrance treads. */
function malekFootHeight(z){
 const depth=-z;
 // Rising tread transitions lead the foot to the stair; falling ones keep
 // the shoe above the edge until it clears. All offsets are relative to y=82.
 return 82+.095+
  .043*ease((depth-110.62)/.18)+.06*ease((depth-111.07)/.18)-
  .08*ease((depth-114.5)/.24)-.03*ease((depth-115.4)/.25);
}

/** One pose is used for both the instance and its live nameplate anchor. */
export function sampleMalekWalk(seconds){
 const t=Math.max(0,Math.min(Number.isFinite(seconds)?seconds:0,MALEK_WALK_SECONDS));
 const remaining=MALEK_WALK_SECONDS-t;
 const length=t<malekRamp?malekSpeed*t*t/(2*malekRamp):
  remaining<malekRamp?malekLength-malekSpeed*remaining*remaining/(2*malekRamp):malekSpeed*(t-malekRamp/2);
 const u=length/malekLength;
 const [ax,,az]=malekStart.position,[bx,,bz]=malekEnd.position;
 const x=ax+(bx-ax)*u,z=az+(bz-az)*u;
 const turn=Math.min(ease(t/.46),ease(remaining/.54));
 // Face -Z while walking; return to the original, slightly off-centre greeting yaw at rest.
 const travelYaw=gaitTurn-Math.PI;
 const yaw=malekStart.yaw+(travelYaw-malekStart.yaw)*turn;
 const stride=Math.sin(length*Math.PI/.66)*.155*Math.min(ease(t/.6),ease(remaining/.6));
 const y=malekFootHeight(z);
 return {position:[x,y,z],nameplate:[x,y+1.98,z],yaw,stride};
}

/** Advances only while visible motion is running; a clock reset or tab stall cannot teleport the actor. */
export function createMalekWalk(){
 let elapsed=0,lastTime,started=false,pose=sampleMalekWalk(0);
 return {
  get pose(){return pose;},
  start(){if(!started){started=true;lastTime=undefined;}},
  reset(){started=false;elapsed=0;lastTime=undefined;pose=sampleMalekWalk(0);},
  update(time,motion){
   if(!started||elapsed>=MALEK_WALK_SECONDS||!Number.isFinite(time))return pose;
   const dt=lastTime===undefined?0:Math.max(0,time-lastTime);
   lastTime=time;
   if(!motion||dt===0)return pose;
   elapsed=Math.min(MALEK_WALK_SECONDS,elapsed+Math.min(.10,dt));
   pose=sampleMalekWalk(elapsed);
   return pose;
  },
 };
}
