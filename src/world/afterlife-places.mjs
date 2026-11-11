import {afterlifeStopOrder} from '../afterlife-journey.mjs';
import {afterlifeExtraPlaces} from './afterlife-layout.mjs';
export const afterlifePlaces=[
 {id:'terrace',name:'Arrival Terrace · Loved One Reception',position:[58,83.75,-98.5],look:[58,83.6,-104]},
 {id:'overlook',name:'Sky Overlook · Living World Below',position:[58,83.75,-94.4],look:[58,84,-89]},
 {id:'concert',name:'Plaza de los Ancestros · Concert & Band',position:[58,83.75,-117.5],look:[58,84.5,-133.5]},
 {id:'waterfalls',name:'Marigold Falls & Skyline',position:[51.2,83.75,-124.2],look:[38,91,-160]},
 ...afterlifeExtraPlaces,
];
afterlifePlaces.sort((a,b)=>afterlifeStopOrder.indexOf(a.id)-afterlifeStopOrder.indexOf(b.id));
