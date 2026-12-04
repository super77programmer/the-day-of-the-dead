export const CITY_SPEED_FACTOR = 1.17;
export const CITY_ACCEL_FACTOR = 1.48;

export const VEHICLES = [
  { id:'cempasuchil', name:'Cempasúchil', type:'Classic sedan', shape:'sedan', color:0xffba37, trim:0x714452, scale:[1,1,1], accel:7.7, speed:32, steer:1, grip:7.8, brake:11.4, rough:.87, fuel:1, tank:100, badge:'031', note:'Balanced steering and predictable braking.' },
  { id:'chile', name:'Chile GT', type:'Sport coupé', shape:'coupe', color:0xee5963, trim:0x612d45, scale:[1.05,.91,1.04], accel:10.4, speed:40, steer:1.06, grip:8.4, brake:13.5, rough:.72, fuel:1.34, tank:96, badge:'072', note:'Fastest on the straight. Uses more fuel.' },
  { id:'colibri', name:'Colibrí', type:'City hatchback', shape:'hatch', color:0x67d8c3, trim:0x316b67, scale:[.90,.99,.86], accel:8.9, speed:30, steer:1.21, grip:8.8, brake:12.2, rough:.81, fuel:.72, tank:91, badge:'016', note:'A tight turning circle for pickup bays.' },
  { id:'maguey', name:'Maguey 4×4', type:'Off-road wagon', shape:'wagon', color:0x9cbd77, trim:0x4b514b, scale:[1.12,1.12,1.08], accel:7, speed:30, steer:.87, grip:8.6, brake:10.7, rough:1, fuel:1.12, tank:126, badge:'084', note:'Steady over bumps and loose shoulders.' },
  { id:'luna', name:'Luna 82', type:'Vintage saloon', shape:'retro', color:0xc9a3f2, trim:0x624b81, scale:[1,1.03,1.11], accel:7.3, speed:33, steer:.96, grip:6.45, brake:10.5, rough:.78, fuel:1.03, tank:108, badge:'082', note:'A long wheelbase and a looser rear end.' },
  { id:'marea', name:'Marea', type:'Beach utility', shape:'pickup', color:0x62a6ea, trim:0x2e567c, scale:[1.06,1.02,1.12], accel:8.2, speed:34, steer:.92, grip:7.2, brake:11.2, rough:.94, fuel:1.08, tank:120, badge:'014', note:'A roomy tank for long highway runs.' },
  { id:'combi', name:'Combi del Sol', type:'Shuttle van', shape:'van', color:0xf6d7a1, trim:0xb66152, scale:[1.12,1.16,1.15], accel:6.5, speed:27, steer:.88, grip:8, brake:10, rough:.83, fuel:1.15, tank:132, badge:'055', note:'The biggest tank in the fleet, with relaxed steering.' },
  { id:'nopal', name:'Nopal R', type:'Rally hatch', shape:'rally', color:0x92c84f, trim:0x434829, scale:[.98,1.02,.92], accel:9.6, speed:36, steer:1.16, grip:9.45, brake:13, rough:.97, fuel:1.07, tank:102, badge:'107', note:'Quick steering and extra grip through corners.' },
];

export const DRIVERS = [
  { id:'imani', name:'Imani Vega', home:'Centro', note:'Knows which market stalls stay open after midnight.', skin:0xb77554, hair:0x2d2032, shirt:0x9b507a, pants:0x3c3456, style:'curls' },
  { id:'luis', name:'Luis Ortega', home:'Puerto La Perla', note:'Drove the dawn ferry route before taking the night shift.', skin:0xdeaa77, hair:0x332934, shirt:0x507c9b, pants:0x38405a, style:'cap' },
  { id:'paz', name:'Paz Luna', home:'Sierra del Viento', note:'Keeps a spare thermos for chilly trips up the ridge.', skin:0x945c51, hair:0x241e32, shirt:0x8969ae, pants:0x40364d, style:'braid' },
  { id:'teo', name:'Teo Reyes', home:'Valle del Maguey', note:'Can spot a change in the wind across the agave rows.', skin:0xc8835d, hair:0x553133, shirt:0x6a986c, pants:0x414548, style:'short' },
  { id:'xochitl', name:'Xóchitl Cruz', home:'Centro', note:'Cuts papel picado between trips at the taxi rank.', skin:0xd79870, hair:0x2f273d, shirt:0xbe775d, pants:0x543b49, style:'bun' },
  { id:'mara', name:'Mara Solís', home:'Puerto La Perla', note:'Quiets the radio whenever the fishing boats come in.', skin:0x9b5741, hair:0x392b36, shirt:0x56a8a3, pants:0x365055, style:'band' },
  { id:'noe', name:'Noé Ríos', home:'Valle del Maguey', note:'Spent summers keeping the farm trucks running.', skin:0xe1aa8a, hair:0x503533, shirt:0x8e6478, pants:0x463950, style:'hat' },
  { id:'ren', name:'Ren Medina', home:'Sierra del Viento', note:'Always takes the scenic route home over the ridge.', skin:0xbf805f, hair:0x553445, shirt:0xc0905b, pants:0x4d435e, style:'swept' },
];
