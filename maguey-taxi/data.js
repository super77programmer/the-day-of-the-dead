export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const random = (seed) => () => {
  seed |= 0;
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

export const XS = [-264, -198, -132, -66, 0, 66, 132, 198, 264];
export const ZS = [-310, -248, -186, -124, -62, 0, 62, 124, 186, 248];
export const CITY_BOUNDS = { minX:XS[0]-7, maxX:XS.at(-1)+7, minZ:ZS[0]-7, maxZ:ZS.at(-1)+7 };
export const DISTRICTS = [
  {id:'centro', name:'San Cempasúchil', short:'Centro', type:'Festival streets', tint:'#ffbf58', spawn:{x:3.9,z:84,yaw:0}, focus:{x:0,z:10}},
  {id:'puerto', name:'Puerto La Perla', short:'Puerto', type:'Seafront and fishing piers', tint:'#76d8da', spawn:{x:260.1,z:101,yaw:Math.PI}, focus:{x:231,z:98}},
  {id:'valle', name:'Valle del Maguey', short:'Valle', type:'Agave fields and farm lanes', tint:'#b0d385', spawn:{x:-194.1,z:100,yaw:0}, focus:{x:-213,z:82}},
  {id:'sierra', name:'Sierra del Viento', short:'Sierra', type:'Ridge roads and observatory', tint:'#c5a8ff', spawn:{x:3.9,z:-205,yaw:0}, focus:{x:40,z:-272}},
];
export function districtAt(x,z) {
  if(x>=154&&z>=-193)return DISTRICTS[1];
  if(x< -145&&z>=-195)return DISTRICTS[2];
  if(z< -194)return DISTRICTS[3];
  return DISTRICTS[0];
}
export const nodeKey = (x, z) => x + ',' + z;
export const nodes = new Map();
export const roads = [];
export const roadWidth = (axis, v) => axis === 'z' && v === 0 ? 8.2 : 6.4;
export const closedEdge = '0,-124|0,-62';
export const edgeKey = (a, b) => [a.id, b.id].sort().join('|');
for (const x of XS) for (const z of ZS) {
  const id = nodeKey(x, z);
  nodes.set(id, { x, z, id, edges: [] });
}
function join(a, b, axis, width, limit) {
  const len = dist(a, b);
  const edge = { a, b, axis, width, limit, len, id: edgeKey(a, b) };
  a.edges.push({ node: b, edge });
  b.edges.push({ node: a, edge });
  roads.push(edge);
}
XS.forEach((x, i) => ZS.forEach((z, j) => {
  const a = nodes.get(nodeKey(x, z));
  if (i) join(nodes.get(nodeKey(XS[i - 1], z)), a, 'x', 6.4, z === -186 ? 30 : 40);
  if (j) join(nodes.get(nodeKey(x, ZS[j - 1])), a, 'z', roadWidth('z', x), x === 0 ? 50 : 40);
}));

export const SPAWN = DISTRICTS[0].spawn;
export const HIGHWAY_SPAWN = { x: 0, z: 0, yaw: 0 };
export const FUEL = { x: -72.1, z: 24, name: 'Gasolinera La Luna' };
export const FUEL_STOPS = [
  FUEL,
  {x:258.8,z:157,name:'Combustible La Perla'},
  {x:-192.8,z:154,name:'Gasolinera del Valle'},
  {x:137.2,z:-277,name:'Estación del Viento'},
];
export const LANDMARKS = [
  { x: 28, z: 32, name: 'Plaza de las Flores', color: '#ffbe56' },
  { x: 28, z: -30, name: 'Mercado Nochebuena', color: '#f49dac' },
  { x: 37, z: -97, name: 'Patio de las Ánimas', color: '#d3aaff' },
  { x: 25, z: -171, name: 'Mirador de la Luna', color: '#9ed8f6' },
  {x:250,z:35,name:'Faro de la Perla',short:'Faro',color:'#76d8da'},
  {x:247,z:154,name:'Lonja del Pacífico',short:'Lonja',color:'#76d8da'},
  {x:-229,z:32,name:'Vivero del Maguey',short:'Vivero',color:'#b0d385'},
  {x:-223,z:149,name:'Hacienda Los Hornos',short:'Hacienda',color:'#b0d385'},
  {x:29,z:-272,name:'Observatorio del Viento',short:'Observatorio',color:'#c5a8ff'},
  {x:161,z:-276,name:'Refugio del Pinar',short:'Refugio',color:'#c5a8ff'},
  ...FUEL_STOPS,
];
export const JOBS = [
  {
    name: 'The Flower Seller', person: 'Lupita', appearance: [0xb95265, 0x663627, 0xf3a234],
    pickup: { x: 6.6, z: 41, name: 'Plaza de las Flores' }, drop: { x: 44, z: 5.1, name: 'Mercado Nochebuena' },
    board: 'The market asked for six more bundles. My back asked for a taxi.',
    midway: 'That blue stall makes the best atole in town.',
    goodbye: 'Here, a marigold for your dashboard. Gracias.',
    questions: [
      { text: 'Six bundles with four flowers each. How many flowers?', options: [10, 24, 28], correct: 1 },
      { text: 'A dozen flowers minus five leaves how many?', options: [7, 6, 8], correct: 0 },
      { text: 'Three bunches at 8 pesos each. What’s the total?', options: [11, 21, 24], correct: 2 },
    ],
  },
  {
    name: 'Candles for the Courtyard', person: 'Mateo', appearance: [0x647ca0, 0x9a603f, 0x8f5ca8],
    pickup: { x: 45, z: -5.1, name: 'Mercado Nochebuena' }, drop: { x: 60.8, z: -100, name: 'Patio de las Ánimas' },
    board: 'My aunt set out her good plates. These candles are all we’re missing.',
    midway: 'Easy on the brakes, por favor. I stacked the candles in a hurry.',
    goodbye: 'You can see the courtyard from here. They’ll be waiting.',
    questions: [
      { text: 'I have 18 candles in three equal boxes. How many per box?', options: [9, 6, 3], correct: 1 },
      { text: 'Four tables with five candles each. How many candles?', options: [20, 15, 18], correct: 0 },
      { text: 'We light 9 of 21 candles. How many are left?', options: [11, 13, 12], correct: 2 },
    ],
  },
  {
    name: 'Last Seat at the Lookout', person: 'Inés', appearance: [0x925eaf, 0x764131, 0x65a482],
    pickup: { x: 71.2, z: -103, name: 'Patio de las Ánimas' }, drop: { x: 6.6, z: -163, name: 'Mirador de la Luna' },
    board: 'My father and I used to watch the lanterns from the hill. Take me up there?',
    midway: 'They’re closing the avenue for the procession. We can go around the block.',
    goodbye: 'There’s the whole town. Stay a moment if you like.',
    questions: [
      { text: 'Four lanterns burn for 15 minutes each. How many total lantern-minutes?', options: [45, 60, 75], correct: 1 },
      { text: 'Half of 26 people are already at the lookout. How many is that?', options: [13, 12, 16], correct: 0 },
      { text: 'Two steps up at each of seven landings. How many steps?', options: [9, 12, 14], correct: 2 },
    ],
  },
];
function localFare(name, person, pickup, drop, board, midway, goodbye, math, appearance) {
  const point=([x,z,name])=>({x,z,name});
  return {
    name,person,pickup:point(pickup),drop:point(drop),board,midway,goodbye,appearance,
    questions:math.map(([text,options,correct])=>({text,options,correct})),
  };
}
const coastLook=[0x4f8490,0xba7b5b,0x36465b], farmLook=[0xa27b5b,0xa2614d,0x4c504a], ridgeLook=[0x8a6d9a,0xc58b68,0x433950];
export const FARES = {
  centro:JOBS,
  puerto:[
    localFare('The Last Ferry','Maribel',[258.8,147,'Lonja del Pacífico'],[258.8,27,'Faro de la Perla'],
      'The last ferry left my father at the lighthouse. Mind the carts by the quay.',
      'That old light can still be seen from the outer islands.','There he is, waving his jacket.',[
        ['A round trip takes 18 minutes each way. How long altogether?',[36,32,28],0],
        ['Seven boats are tied up and three leave. How many stay?',[5,4,3],1],
        ['Four tickets at 12 pesos each. What’s the total?',[38,42,48],2],
      ],coastLook),
    localFare('A Crate of Limes','Gabriel',[203.2,35,'Paseo de la Sal'],[203.2,155,'Bodega del Puerto'],
      'I promised a crate of limes to the fish market. Can we keep them in the crate this time?',
      'Leave the loading bays clear. The fish trucks finish late.','Perfect. Nobody wants lime juice on the seats.',[
        ['Five bags with six limes each. How many limes?',[24,30,36],1],
        ['There were 24 limes. Eight rolled away. How many remain?',[16,14,18],0],
        ['Split 21 pesos among three people. How much each?',[6,8,7],2],
      ],farmLook),
    localFare('The Night Watch','Alma',[193,165,'Aduana Vieja'],[258.8,210,'Muelle Sur'],
      'Time to take over at the south pier. My brother is probably asleep at the gate.',
      'The water is smooth this far inside the harbor.','Thanks. I’ll put the kettle on for him.',[
        ['A watch lasts six hours. Half has passed. How many hours are left?',[2,3,4],1],
        ['There are 12 lights along each of two piers. How many lights?',[24,20,26],0],
        ['The clock reads 22:40. How many minutes until 23:00?',[10,15,20],2],
      ],ridgeLook),
  ],
  valle:[
    localFare('Blue Agave','Elena',[-192.8,152,'Hacienda Los Hornos'],[-192.8,37,'Vivero del Maguey'],
      'The nursery has three little agaves for our front step. I’ll carry them on my lap.',
      'Those blue leaves take years to grow that tall.','Gracias. Keep the change for the ride back.',[
        ['Three rows have eight plants each. How many plants?',[21,24,28],1],
        ['I planted 11 yesterday and nine today. How many total?',[20,19,21],0],
        ['Four planters cost 15 pesos each. What is the total?',[45,55,60],2],
      ],farmLook),
    localFare('Flour for the Oven','Julián',[-203.2,26,'Vivero del Maguey'],[-258.8,95,'Molino Viejo'],
      'The bakery ran out of flour. I can get a sack at the old mill.',
      'The mill still opens early, even this week.','I’ll be back with something warm for the dispatch office.',[
        ['Two sacks weigh 9 kilos each. What do they weigh together?',[18,16,21],0],
        ['Take seven kilos from a 23-kilo sack. How many remain?',[15,16,17],1],
        ['Six loaves divided equally between two tables. How many per table?',[2,4,3],2],
      ],coastLook),
    localFare('Closing the Gate','Celia',[-258.8,99,'Molino Viejo'],[-203.2,215,'Camino de las Norias'],
      'My dog won’t sleep until I close the gate. He’s better at keeping time than I am.',
      'Out here you can tell who’s coming from their headlights.','There he is. You’ll hear him in a second.',[
        ['There are four gates, with three hinges each. How many hinges?',[8,12,16],1],
        ['A water tank holds 45 litres and uses 15. How many are left?',[30,25,35],0],
        ['Two dogs each get seven biscuits. How many biscuits?',[12,16,14],2],
      ],ridgeLook),
  ],
  sierra:[
    localFare('The Evening Telescope','Irene',[5.2,-221,'Camino del Viento'],[5.2,-276,'Observatorio del Viento'],
      'I left my notebook at the observatory. The ridge is the quickest way.',
      'The moon is too bright for faint stars tonight.','I can see the caretaker’s light. Thank you.',[
        ['Three groups of nine visitors. How many altogether?',[24,27,30],1],
        ['Take six from a dozen. How many remain?',[6,7,8],0],
        ['Twice 17 degrees equals how many degrees?',[28,37,34],2],
      ],ridgeLook),
    localFare('Hot Chocolate','Damián',[-5.2,-289,'Observatorio del Viento'],[137.2,-274,'Refugio del Pinar'],
      'I have a thermos for the lookout crew. I’d love to deliver it with the lid still on.',
      'They used to walk all the way up from town.','Gracias. They’ll be glad it’s still hot.',[
        ['Four cups use 2 scoops each. How many scoops?',[6,8,12],1],
        ['A flask has 900 mL. Pour out 300 mL. How much remains?',[600,500,700],0],
        ['Five guests share 20 biscuits. How many does each get?',[3,5,4],2],
      ],farmLook),
    localFare('Pine Ridge Mail','Nadia',[126.8,-267,'Refugio del Pinar'],[60.8,-212,'Caseta del Bosque'],
      'I’ve got the mail to drop at the forest station. They leave the porch light on.',
      'After that bend we should see the lights over town.','That’s the spot. Have a good night down below.',[
        ['Six bundles of three letters each. How many letters?',[18,16,21],0],
        ['Ten letters and fourteen postcards. How many pieces?',[22,24,26],1],
        ['I delivered seven of 19 envelopes. How many are left?',[10,11,12],2],
      ],coastLook),
  ],
};
export const COURSES = {
  centro:{name:'Festival Loop',par:54, gates:[[3,-0],[66,3],[63,62],[0,59],[3,45]]},
  puerto:{name:'Malecón Sprint',par:52,gates:[[261,124],[261,186],[198,183],[201,124],[201,62]]},
  valle:{name:'Agave Run',par:53,gates:[[-195,62],[-195,0],[-264,3],[-261,62],[-261,124]]},
  sierra:{name:'Ridge Climb',par:55,gates:[[3,-248],[3,-310],[66,-307],[63,-248],[132,-251],[129,-193]]},
};
export const SPEED_BUMPS = [{ x:66,z:-77,width:5.7 },{ x:66,z:-91,width:5.7 }];
export const CAMERAS = [
  { x: 0, z: 14, axis: 'z', limit: 50, dir: -1 },
  { x: 66, z: -36, axis: 'z', limit: 40, dir: -1 },
  { x: -31, z: -124, axis: 'x', limit: 40, dir: 1 },
  { x: 0, z: -154, axis: 'z', limit: 50, dir: -1 },
  { x: 264, z: 162, axis: 'z', limit: 40, dir: 1 },
  { x: -198, z: 85, axis: 'z', limit: 40, dir: -1 },
  { x: 66, z: -271, axis: 'z', limit: 40, dir: 1 },
];
export const HIGH_CHUNK = 120;
export const HIGH_LANES = [-6.8, 0, 6.8];
export const HIGH_BOUND = 12;
export const HIGH_FUEL = 6.8;
export const LIMIT_HIGH = 110;
export const highwayToll = (index) => index > 0 && index % 5 === 0;
export const highwayCamera = (index) => index > 0 && index % 5 === 3;
export const highwayBooths = (index) => index % 2 ? [-10.3, 3.4] : [-3.4, 10.3];
export const terrainY = (z) => 12 * smooth(clamp((-z - 110) / 91, 0, 1)) + 20 * smooth(clamp((-z - 192) / 122, 0, 1));
export const groundY = (z, mode) => mode === 'city' ? terrainY(z) : 0;
export const trafficLight = (node, time, axis) => {
  const phase = ((time + (node.x === 0 ? Math.abs(node.z) / 25 : 10 + Math.abs(node.x + node.z) / 17)) % 22 + 22) % 22;
  return axis === 'z' ? phase < 10 : phase >= 11 && phase < 21;
};
export const hasSignal = (node) => node.edges.length === 4 || (node.x === 0 && node.edges.length > 2);
export function projectRoad(p, skip = '') {
  let nearest;
  let best = Infinity;
  for (const edge of roads) {
    if (edge.id === skip) continue;
    const x = clamp(p.x, Math.min(edge.a.x, edge.b.x), Math.max(edge.a.x, edge.b.x));
    const z = clamp(p.z, Math.min(edge.a.z, edge.b.z), Math.max(edge.a.z, edge.b.z));
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) {
      best = d;
      nearest = { x, z, edge, d: Math.sqrt(d) };
    }
  }
  return nearest;
}
export function routeBetween(from, to, skip = '') {
  const start = projectRoad(from, skip);
  const end = projectRoad(to, skip);
  const cost = (edge, length) => length * (edge.limit === 50 ? .93 : 1);
  const options = new Map();
  const previous = new Map();
  const score = new Map();
  if (start.edge === end.edge) return [{ x: from.x, z: from.z }, to];
  for (const node of [start.edge.a, start.edge.b]) {
    const g = cost(start.edge, dist(start, node));
    options.set(node.id, g + dist(node, end) * .93);
    score.set(node.id, g);
  }
  let goal;
  let total = Infinity;
  while (options.size) {
    let id;
    let min = Infinity;
    for (const [candidate, f] of options) {
      if (f < min) { min = f; id = candidate; }
    }
    if (min >= total) break;
    options.delete(id);
    const current = nodes.get(id);
    const g = score.get(id);
    if (current === end.edge.a || current === end.edge.b) {
      const arrival = g + cost(end.edge, dist(current, end));
      if (arrival < total) { total = arrival; goal = current; }
    }
    for (const { node, edge } of current.edges) {
      if (edge.id === skip) continue;
      const next = g + cost(edge, edge.len);
      if (next >= (score.get(node.id) ?? Infinity)) continue;
      score.set(node.id, next);
      previous.set(node.id, current);
      options.set(node.id, next + dist(node, end) * .93);
    }
  }
  const path = [];
  for (let node = goal; node; node = previous.get(node.id)) path.unshift(node);
  const centers=[start,...path,end].filter((p,i,points)=>!i||dist(p,points[i-1])>.12);
  const segment=(a,b)=>{
    const len=dist(a,b);
    return {x:(b.x-a.x)/len,z:(b.z-a.z)/len};
  };
  const lane=centers.map((point,i)=>{
    const inbound=i?segment(centers[i-1],point):null;
    const outbound=i+1<centers.length?segment(point,centers[i+1]):null;
    const a=inbound||outbound,b=outbound||inbound;
    if(!a||!b)return point;
    const miter=2.7/Math.max(1,1+a.x*b.x+a.z*b.z);
    return {x:point.x-(a.z+b.z)*miter,z:point.z+(a.x+b.x)*miter};
  });
  return [from,...lane,to].filter((p,i,points)=>!i||dist(p,points[i-1])>.12);
}
export const routeLength = (path) => path.reduce((length, p, i) => i ? length + dist(p, path[i - 1]) : length, 0);
export const crosswalks = [
  { x: 0, z: 49, along: 'x', width: 9, node: nodes.get('0,62') },
  { x: 14, z: 0, along: 'z', width: 7.2, node: nodes.get('0,0') },
  { x: 66, z: -50, along: 'x', width: 7.2, node: nodes.get('66,-62') },
  { x: 66, z: -111, along: 'x', width: 7.2, node: nodes.get('66,-124') },
];
