import {journeyPose,stops as journeyStops} from '../world/journey.mjs';
import type {Tour2Caption} from './arrival';

/**
 * R35 TOUR STOPS — the guided tour as a sequence of clear objectives.
 *
 * Twelve stops from the calavera gate to the final lantern. Each stop lands on the
 * existing guided-route camera pose (`journeyPose(progress)`), so the host can drive
 * them with the machinery it already has — guided playback, walking, or jump-to-place —
 * and the arrival handoff flows into stop 1 without a new camera path.
 *
 * Copy rules: objectives and guide lines are invitation copy in English and Spanish
 * only; cultural facts stay in the existing sourced checkpoint copy referenced by
 * `checkpointId`, which the host shows through its own checkpoint panel.
 */

export type Tour2Stop={
  /** Stable id, also used by the host for events and dataset attributes. */
  id:string;
  /** 1-based display number. */
  number:number;
  /** Journey stop this stop rides on, when one exists. */
  journeyStopId?:string;
  /** Guided-route progress this stop's pose comes from. */
  progress:number;
  title:Tour2Caption;
  /** The single objective the visitor completes here. */
  objective:Tour2Caption;
  /** What the guide says when the stop is reached. */
  guideLine:Tour2Caption;
  /** Existing sourced checkpoint copy id (checkpoints.ts), shown by the host panel. */
  checkpointId?:string;
  /** Horizontal distance that counts as "arrived" while walking or touring. */
  radius:number;
  /** Verified-clear roadside/room spot for the guide character, tested against world colliders. */
  guideAt:[number,number];
  /** The last stop completes the tour. */
  finish?:boolean;
};

const journeyProgress=(id:string)=>{
  const stop=journeyStops.find(s=>s.id===id);
  if(!stop)throw new Error(`tour2 references unknown journey stop ${id}`);
  return stop.progress;
};

let cached:Tour2Stop[]|undefined;
function build():Tour2Stop[]{
  if(cached)return cached;
  cached=[
    {
      id:'gate',number:1,progress:.188,radius:1.6,
      title:{en:'The calavera gate',es:'La puerta de los calaveras'},
      objective:{en:'Pass beneath the town gate and its sugar-skull crown.',es:'Pasa bajo la puerta del pueblo y su corona de calaverita.'},
      guideLine:{en:'Welcome home. This gate remembers every name that comes back.',es:'Bienvenida, bienvenido. Esta puerta recuerda cada nombre que vuelve.'},
      guideAt:[2.03,-1.4],
    },
    {
      id:'bridge',number:2,progress:.215,radius:1.6,
      title:{en:'The bridge of flowers',es:'El puente de flores'},
      objective:{en:'Walk under the flower bridge that spans the street.',es:'Cruza bajo el puente de flores que cruza la calle.'},
      guideLine:{en:'Petals mark the way home — follow them and the town opens.',es:'Los pétalos marcan el camino a casa: sígelos y el pueblo se abre.'},
      guideAt:[1.95,-3.56],
    },
    {
      id:'street',number:3,journeyStopId:'street',progress:journeyProgress('street'),radius:3.6,
      title:{en:'Calle de las Flores',es:'Calle de las Flores'},
      objective:{en:'Follow the petal path down the main street.',es:'Recorre el camino de pétalos por la calle principal.'},
      guideLine:{en:'Tonight every door on this street stands open.',es:'Esta noche, todas las puertas de esta calle están abiertas.'},
      checkpointId:'street',guideAt:[1.45,-9.5],
    },
    {
      id:'home',number:4,journeyStopId:'home',progress:journeyProgress('home'),radius:2.8,
      title:{en:'An open home',es:'Una casa abierta'},
      objective:{en:'Step inside the family home and meet the ofrenda.',es:'Entra a la casa familiar y conoce la ofrenda.'},
      guideLine:{en:'Water, bread, and portraits — the ofrenda waits every year.',es:'Agua, pan y retratos: la ofrenda espera cada año.'},
      checkpointId:'home',guideAt:[-7.1,-22.45],
    },
    {
      id:'family',number:5,journeyStopId:'family',progress:journeyProgress('family'),radius:2.8,
      title:{en:'At the family table',es:'En la mesa familiar'},
      objective:{en:'Join the family at the table and hear a story.',es:'Únete a la familia en la mesa y escucha una historia.'},
      guideLine:{en:'Stories keep this table full long after supper ends.',es:'Las historias mantienen la mesa llena mucho después de la cena.'},
      checkpointId:'family',guideAt:[-11.95,-13.8],
    },
    {
      id:'celebration',number:6,journeyStopId:'celebration',progress:journeyProgress('celebration'),radius:3.2,
      title:{en:'The courtyard band',es:'La banda del patio'},
      objective:{en:'Hear the five-piece band play in the courtyard.',es:'Escucha a la banda tocar en el patio.'},
      guideLine:{en:'They play until the lanterns are ready to climb.',es:'Tocan hasta que los faroles estén listos para subir.'},
      checkpointId:'celebration',guideAt:[-13.88,-27.35],
    },
    {
      id:'plazuela',number:7,journeyStopId:'plazuela',progress:journeyProgress('plazuela'),radius:3.6,
      title:{en:'Plazuela de las Flores',es:'Plazuela de las Flores'},
      objective:{en:'Visit the little square and its shaded arcades.',es:'Visita la plazuela y sus portales con sombra.'},
      guideLine:{en:'Bread, flowers, and shade — this square keeps everyone.',es:'Pan, flores y sombra: esta plazuela guarda a todos.'},
      checkpointId:'plazuela',guideAt:[-33.05,-30.43],
    },
    {
      id:'plaza',number:8,journeyStopId:'plaza',progress:journeyProgress('plaza'),radius:3.8,
      title:{en:'The procession',es:'La procesión'},
      objective:{en:'Walk with the procession around the bandstand.',es:'Camina con la procesión alrededor del quiosco.'},
      guideLine:{en:'The whole neighborhood circles the plaza together.',es:'Todo el barrio rodea la plaza juntos.'},
      checkpointId:'plaza',guideAt:[1.85,-36.66],
    },
    {
      id:'market',number:9,journeyStopId:'market',progress:journeyProgress('market'),radius:3.4,
      title:{en:'The lantern market',es:'El mercado de faroles'},
      objective:{en:'Browse the lantern stalls at the market.',es:'Mira los puestos de faroles del mercado.'},
      guideLine:{en:'Every lantern here is bound for a rooftop tonight.',es:'Cada farol de aquí va camino a un techo esta noche.'},
      checkpointId:'market',guideAt:[33.55,-47.6],
    },
    {
      id:'artisan-courtyard',number:10,journeyStopId:'artisan-courtyard',progress:journeyProgress('artisan-courtyard'),radius:3.4,
      title:{en:'Barrio de los Artesanos',es:'Barrio de los Artesanos'},
      objective:{en:'Watch the artisans shape paper flowers.',es:'Observa a los artesanos formar flores de papel.'},
      guideLine:{en:'Beauty here is made of paper and patience.',es:'Aquí la belleza se hace de papel y paciencia.'},
      checkpointId:'artisan-courtyard',guideAt:[51.53,-46.49],
    },
    {
      id:'cemetery',number:11,journeyStopId:'cemetery',progress:journeyProgress('cemetery'),radius:3.4,
      title:{en:'The cemetery of light',es:'El camposanto de luz'},
      objective:{en:'Walk the candlelit paths among the graves.',es:'Recorre los senderos iluminados entre las tumbas.'},
      guideLine:{en:'Families keep quiet company here until dawn.',es:'Las familias acompañan aquí en silencio hasta el alba.'},
      checkpointId:'cemetery',guideAt:[49.5,-19.55],
    },
    {
      id:'garden',number:12,journeyStopId:'garden',progress:journeyProgress('garden'),radius:3.4,
      title:{en:'A final light',es:'Una última luz'},
      objective:{en:'Send a named lantern into the night sky.',es:'Envía un farol con nombre al cielo nocturno.'},
      guideLine:{en:'One light, one name — send it well.',es:'Una luz, un nombre: despídela bien.'},
      checkpointId:'garden',guideAt:[53.19,-7.47],finish:true,
    },
  ];
  return cached;
}

/** The tour2 stop plan, ordered by guided-route progress. */
export function tour2Stops():readonly Tour2Stop[]{return build();}

/** The camera pose a stop lands on — the same data the host's tour machinery uses. */
export function tour2StopPose(stop:Tour2Stop){return journeyPose(stop.progress);}

export function tour2StopById(id:string){return build().find(s=>s.id===id);}

/** Where the guide stands during the arrival, before the first stop. */
export {ARRIVAL_GUIDE_SPOT} from './arrival';
