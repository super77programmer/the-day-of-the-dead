import {concertPosition,concertLook,processionPosition,processionLook,skyCrownPosition,skyCrownLook,cascadesPosition,cascadesLook,clerestoryPosition,clerestoryLook} from './afterlife-concert.mjs';

export const afterlifePlaces=[
 {id:'terrace',name:'Arrival Terrace · Loved One Reception',position:[58,83.75,-99.6],look:[58,83.4,-103.2],dwellMs:6500},
 {id:'sky-overlook',name:'El Mirador · Memory Window',position:[39.0,83.805,-98.8],look:[39.0,82.9,-93.0],dwellMs:6500},
 {id:'customs',name:'Pabellón de los Recuerdos',position:[81.5,83.805,-105.0],look:[81.5,84.4,-99.0],dwellMs:6500},
 {id:'spirit-street',name:'Calle de los Espíritus',position:[78.5,83.805,-119.4],look:[86.0,85.2,-132.0],dwellMs:6000},
 {id:'bakery',name:'Panadería de los Recuerdos',position:[95.5,83.805,-115.0],look:[101.5,84.5,-115.0],dwellMs:6500},
 {id:'flower-shop',name:'Florería del Cempasúchil',position:[95.5,83.805,-130.0],look:[101.5,84.5,-130.0],dwellMs:6500},
 {id:'alebrije-gallery',name:'Galería de Alebrijes',position:[95.5,83.805,-145.0],look:[101.5,84.5,-145.0],dwellMs:6500},
 {id:'cafe',name:'Café del Reencuentro',position:[79.5,83.805,-155.5],look:[79.5,84.5,-161.0],dwellMs:6500},
 {id:'lantern-court',name:'Patio de los Faroles · Lantern Court',position:[111.5,83.805,-122.5],look:[116.7,84.7,-122.5],dwellMs:6000},
 {id:'panteon-hill',name:'Panteón de las Flores · Marigold Cemetery Hill',position:[111.5,83.805,-155.0],look:[114.5,84.2,-149.5],dwellMs:7000},
 {id:'foyer',name:'Grand Opera · Royal Marble Foyer',position:[58.0,83.75,-119.4],look:[58.0,86.2,-162.0],dwellMs:6000},
 {id:'court',name:'Grand Opera · Procession Court & Parade',position:processionPosition,look:processionLook,dwellMs:7000},
 {id:'waterfalls',name:'Cascadas de Cempasúchil Overlook',position:cascadesPosition,look:cascadesLook,dwellMs:7000},
 {id:'concert',name:'Teatro de los Recuerdos · Parterre',position:concertPosition,look:concertLook,dwellMs:10000},
 {id:'upper-galleries',name:'Grand Opera · Highest Clerestory Gallery',position:clerestoryPosition,look:clerestoryLook,dwellMs:8000},
 {id:'sky-crown',name:'Teatro de los Recuerdos · Sky Crown Belvedere',position:skyCrownPosition,look:skyCrownLook,dwellMs:10000},
];
