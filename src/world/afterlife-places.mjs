import {afterlifeStopOrder} from '../afterlife-journey.mjs';
import {afterlifeExtraPlaces} from './afterlife-layout.mjs';
import {concertPosition,concertLook} from './afterlife-concert.mjs';
import {memoryWindowViewPosition,memoryWindowLook} from './memory-window-layout.mjs';
export const afterlifePlaces=[
 {id:'terrace',name:'Arrival Terrace · Loved One Reception',position:[58,83.75,-99.6],look:[58,83.4,-103.2]},
 {id:'overlook',name:'Sky Overlook · Living World Below',position:memoryWindowViewPosition,look:memoryWindowLook},
 {id:'concert',name:'Plaza de los Ancestros · Concert & Band',position:concertPosition,look:concertLook},
 {id:'waterfalls',name:'Marigold Falls & Skyline',position:[51.2,83.75,-124.2],look:[38,91,-160]},
 ...afterlifeExtraPlaces,
];
afterlifePlaces.sort((a,b)=>afterlifeStopOrder.indexOf(a.id)-afterlifeStopOrder.indexOf(b.id));
