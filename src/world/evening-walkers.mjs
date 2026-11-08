/** Additional short errands on real paving; the main learning route stays clear. */
/** @type {[string,string,number,number,number][]} */
const routes=[
 ['court-west','z',-50,10,2.8],['court-east','z',-42,10,2.7],
 ['approach','z',-47.3,-4,4.7],['court-family','x',-46,17.5,2.5],
 ['market-west','z',29,-46,3.1],['market-east','z',46,-47,3.1],
 ['market-south','x',37.5,-59.8,3.5],['market-north','x',37.5,-38,3.5],
 ['avenue-west','z',29.3,-24,2.6],['avenue-east','z',42.5,-28,2.8],
 ['square-west','x',33.2,-17.5,2.2],['square-east','x',40,-9,2.2],
 ['cemetery-vigil','z',64,-23,2.0],['cemetery-family','x',54.5,-5.4,2.5],
 ['west-lane','z',-50,-30,3.5],['west-court','x',-37,-20,2.4],
 ['workshop-lane','x',-13,-32.8,1.8],['kitchen-lane','z',10.7,-55,2.5],
];
export const eveningWalkers=routes.map(([id,axis,x,z,reach],i)=>({id,corridor:'evening',axis,x,z,reach,period:22+i%7*2.9,phase:i*1.37,height:i%6===0?1.25:1.61+i%5*.045,variant:i%10,sidewalk:[x-(axis==='x'?reach:0)-.4,x+(axis==='x'?reach:0)+.4,z-(axis==='z'?reach:0)-.4,z+(axis==='z'?reach:0)+.4]}));
