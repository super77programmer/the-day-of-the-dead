// Coordinates are world metres. Adjacent surfaces touch; only marked ramps change the eye height.
const level=(x0,x1,z0,z1,y=0,rise=0)=>({x0,x1,z0,z1,y,rise});
const northRamp=(x0,x1,z0,z1,y,rise)=>level(x0,x1,z0,z1,y,rise);
const canalSurfaces=(x0,z0,zBridge=false)=>[
 level(x0-14,x0+14,z0-18,z0-4),level(x0-14,x0+14,z0+4,z0+18),
 level(x0-14,x0-4,z0-4,z0+4),level(x0+4,x0+14,z0-4,z0+4),
 zBridge?level(x0-1.9,x0+1.9,z0-4,z0+4,.04):level(x0-4,x0+4,z0-1.9,z0+1.9,.04),
];
const worlds={
 original:{id:'original',name:'Original town',description:'The existing town and Grand Opera.',living:null,afterlife:null,atmosphere:null},
 canals:{
  id:'canals',name:'Canals & Courtyards',description:'Cobalt canals, tiled courtyards and lantern-lit crossings.',
  atmosphere:{dusk:'#16354a',midnight:'#102b42',afterlife:'#142741',towers:['#377499','#577c98','#c97c4d','#287b87','#665fa1','#e59a65']},
  living:{id:'edition-living',name:'Patio del Canal',description:'Cross the tiled bridge or follow the water around the courtyard to the covered market stalls.',
   position:[-71,1.75,25],look:[-71,1.1,39],origin:[-71,35],theme:'canals',
   surfaces:[level(-69,-49,16,19),level(-74,-66,16,23),...canalSurfaces(-71,35,true).map(s=>({...s,z1:Math.min(s.z1,48)}))],
   walk:[[-49.7,17.5],[-71,17.5],[-71,25],[-71,35],[-71,41.6],[-79,41.6],[-79,25.5],[-71,25.5]]},
  afterlife:{id:'edition-afterlife',name:'Canales de Luz',description:'Follow the broad bridge from Lantern Court into a canal promenade with illuminated arches and reflected windows.',
   position:[132,83.805,-122.5],look:[150,83.25,-122.5],origin:[150,-122.5],theme:'canals',checkpoint:'lantern-court',
   surfaces:[level(120.7,136,-124.4,-120.6),...canalSurfaces(150,-122.5)],
   walk:[[117,-122.5],[132,-122.5],[140,-122.5],[150,-122.5],[159,-122.5],[159,-133.7],[141,-133.7],[141,-122.5]]},
 },
 heights:{
  id:'heights',name:'Terraces & Towers',description:'Broad stone terraces, rising garden walks and a layered skyline.',
  atmosphere:{dusk:'#3a2546',midnight:'#251d43',afterlife:'#251c3c',towers:['#765285','#b76370','#bf794c','#635b8d','#9f5e91','#d69b62']},
  living:{id:'edition-living',name:'Jardines del Mirador',description:'Climb the garden ramp to the stone belvedere, then look down across the orchard and artisan district.',
   position:[53,1.75,-91],look:[61,3.4,-103],origin:[62,-94],theme:'heights',
   surfaces:[level(43.2,44.7,-94,-61),level(43.5,79,-96,-89),northRamp(57,66,-104,-96,0,2.4),level(48,79,-110,-104,2.4)],
   walk:[[44,-62],[44,-92],[61.5,-92],[61.5,-96],[61.5,-104],[61.5,-107],[68,-107]]},
  afterlife:{id:'edition-afterlife',name:'Jardines de las Torres',description:'Walk through Lantern Court and follow the viaduct to an observatory with a view back toward the opera.',
   position:[126,83.805,-162],look:[142,87,-191],origin:[142,-169],theme:'heights',checkpoint:'lantern-court',
   surfaces:[level(120.7,127.5,-124.4,-120.6),level(125,130,-157,-121.7),level(123,161,-176,-157),northRamp(136,148,-192,-176,0,4),level(123,161,-208,-192,4)],
   walk:[[117,-122.5],[126,-122.5],[126,-166],[142,-166],[142,-176],[142,-192],[142,-197],[153,-197]]},
 },
};
export function worldEdition(value){return value==='canals'?worlds.canals:value==='heights'?worlds.heights:worlds.original;}
export const worldEditions=Object.values(worlds);
export function editionFloor(x,z,surfaces){
 const surface=surfaces.find(s=>x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1);
 return surface?surface.y+(surface.rise??0)*(surface.z1-z)/(surface.z1-surface.z0):null;
}
