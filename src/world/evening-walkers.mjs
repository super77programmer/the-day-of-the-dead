/** Additional short errands on clear real paving; walls, stalls, and the guided route stay clear. */
/** @type {[string,string,number,number,number][]} */
const routes=[
 ['court-west','z',-50,10,2.8],['court-east','z',-42,10,2.7],
 ['approach','z',-47.3,-4,4.7],['court-family','x',-46,17.5,2.5],
 ['market-west','z',30.65,-46,2.4],['market-east','z',38.60,-48.5,2.6],
 ['market-south','x',34.5,-58.6,2.4],['market-north','x',35.0,-39.6,2.6],
 ['avenue-west','z',31.45,-23.5,2.6],['avenue-east','z',36.8,-27.0,2.2],
 ['square-west','x',33.2,-17.5,2.2],['square-east','x',40,-9,2.2],
 ['cemetery-vigil','x',59.3,-24.6,1.6],['cemetery-family','x',54.5,-5.4,2.5],
 ['avenue-stroll-west','z',33.05,-25.5,1.1],['avenue-stroll-east','x',38.1,-28.5,1.1],
 ['west-lane','z',-47.6,-25.5,2.4],['west-court','x',-38.8,-23.7,2.0],
 ['workshop-lane','x',-13,-31.65,1.8],['kitchen-lane','z',10.7,-55,2.5],
];
export const eveningWalkers=routes.map(([id,axis,x,z,reach],i)=>({id,corridor:'evening',axis,x,z,reach,period:22+i%7*2.9,phase:i*1.37,height:i%6===0?1.25:1.61+i%5*.045,variant:i%10,sidewalk:[x-(axis==='x'?reach:0)-.4,x+(axis==='x'?reach:0)+.4,z-(axis==='z'?reach:0)-.4,z+(axis==='z'?reach:0)+.4]}));
