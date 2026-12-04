/** Shared local coordinates relative to the theatre's plaza origin [58, 82, -126]. */
export const operaOrigin=[58,82,-126];
/** South Royal Entrance Foyer connecting the marigold promenade (z=+11.5), court (x=-14), Spirit Street (x=+10.2), and main hall (z=-36). */
export const operaFoyer=[-14,10.2,-36,11.5];
/** Dedicated West Grand Staircase Tower behind the auditorium (x=-23.5..-14, z=-36..-12), clear of Cascadas (x<=34) and auditorium bowl. */
export const operaWestStairHall=[-23.5,-14.0,-36.0,-12.0];
export const operaEastStairHall=[5.0,10.2,-36.0,-14.0];
/** Colossal Symmetric Main Auditorium: 80.0 m × 106.0 m = 8,480 m². */
export const operaFloor=[-40,40,-142,-36];
/** Elevated 64 m × 37 m grand concert stage at the north end of the auditorium (y = 2.0 m). */
export const operaStage=[-32,32,-139,-102];
export const operaCompanion=[-1.8,0.98,-62.0];
export const operaVisitor=[0,2.25,-62.0];
export const operaCourt=[-39,-14,-8,8];
export const operaWorldRect=rect=>[rect[0]+58,rect[1]+58,rect[2]-126,rect[3]-126];

export const operaExterior={
 front:operaFoyer[3],
 wallTop:9.6,
 maxHeight:15.2,
 columns:[-4.05,-2.85,2.85,4.05],
 columnZ:12.15,
 marqueeLantern:[0,11.0,12.6],
};

export const operaEntranceSurfaces=[
 {name:'Opera entrance landing',x0:-4.45,x1:4.45,z0:11.5,z1:14.75,y:.18},
 {name:'Opera entrance upper tread',x0:-4.45,x1:4.45,z0:14.75,z1:15.2,y:.12},
 {name:'Opera entrance lower tread',x0:-4.45,x1:4.45,z0:15.2,z1:15.65,y:.06},
 {name:'Opera entrance flush threshold',x0:-2.2,x1:2.2,z0:10.6,z1:11.5,y:.10},
];

export function operaParterreFloorAt(worldX,worldZ){
 const lx=worldX-58,lz=worldZ+126;
 const entrance=operaEntranceSurfaces.find(r=>inRect(lx,lz,r));
 if(entrance)return entrance.y;
 if(Math.abs(lx)>22.4||lz<-95.0||lz>-38.0)return 0;
 if(lz>=-95.0&&lz<=-52.4){
  const row=Math.max(0,Math.min(26,Math.round((lz+94.0)/1.6)));
  return row*.045;
 }
 if(Math.abs(lx)<1.4&&lz>-52.4&&lz<=-38.0){
  const t=(lz+38.0)/(-52.4+38.0);
  return t*(26*.045);
 }
 return 0;
}

export const operaFoyerWorld=operaWorldRect(operaFoyer);
export const operaFloorWorld=operaWorldRect(operaFloor);
export const operaCourtWorld=operaWorldRect(operaCourt);

// Continuous walkable ground support across Foyer, Central Archway, Auditorium, Twin Grand Staircase Wings, Procession Court, and District Gateways.
export const operaSupportWorld=[
 operaFoyerWorld,
 ...operaEntranceSurfaces.map(({x0,x1,z0,z1})=>operaWorldRect([x0,x1,z0,z1])),
 operaWorldRect([-9,9,-37,-35]),
 operaFloorWorld,
 operaWorldRect(operaWestStairHall),
 operaWorldRect([-14.6,-13.4,-26.0,-21.6]),
 operaWorldRect([-23.0,-17.95,-34.2,-33.0]), // gallery stair flights (west wing)
 operaCourtWorld,
 [43.4,44.6,-120.4,-118.4],
 [67.4,69.0,-120.4,-118.4],
 [22.0,32.0,-135.0,-133.2],
];

// North court parapet leaves lx = -36..-26 (world x = 22..32) open into Mirador de las Cascadas.
export const operaCourtSolids=[
 [-39,-36,-7.92,-7.68],
 [-26,-14,-7.92,-7.68],
 [-39,-14,7.68,7.92],
 [-38.92,-38.68,-8,8],
];

/** Ground-level wall rectangles; south door (x±2.2), west court door (z5.4..7.8), east Spirit Street door (z5.4..7.8), west stair-tower arch (z-26..-21.6), and foyer-to-hall arch (x±9.0, z=-36) stay open. */
export const operaFoyerWallSolids=[
 // Foyer exterior walls (with open west stair-tower arch at z=-26.0..-21.6 and open court/street doors at z=5.4..7.8)
 [-14.16,-13.84,-36,-26.0],[-14.16,-13.84,-21.6,5.4],[-14.16,-13.84,7.8,11.5],
 [10.04,10.36,-36,5.4],[10.04,10.36,7.8,11.5],
 [-14,-2.2,11.18,11.5],[2.2,10.2,11.18,11.5],
];
export const operaWallSolids=[
 ...operaFoyerWallSolids,
 // West Grand Staircase Tower outer enclosure walls (clear of Cascadas x <= 34 & Court z >= -134)
 [-23.74,-23.42,-36,-12.0],[-23.74,-14.0,-12.24,-11.76],
 // Foyer-to-Auditorium partition walls flanking the 18 m central arch (x = -9..+9)
 [-40,-9.0,-36.24,-35.76],[9.0,40,-36.24,-35.76],
 // Main 80 m × 106 m Auditorium exterior walls
 [-40.24,-39.76,-142,-36],[39.76,40.24,-142,-36],
 [-40,40,-142.24,-141.76],
];

/**
 * Six non-overlapping Grand Imperial Staircase flights placed completely OUTSIDE the main auditorium seating bowl,
 * inside the West Staircase Tower & Rear Foyer Stair Bays (z = -36.5..-15),
 * ensuring zero audience seats ever sit in front of or collide with stairs.
 */
export const operaStairFlights=[
 {id:'flight-1',x0:-23.0,x1:-19.4,z0:-34.2,z1:-18.0,y0:0.0,y1:8.0,riseDir:-1},
 {id:'flight-2',x0:-13.4,x1:-9.8,z0:-34.2,z1:-18.0,y0:8.0,y1:16.0,riseDir:1},
 {id:'flight-3',x0:-18.2,x1:-14.6,z0:-34.2,z1:-18.0,y0:16.0,y1:24.0,riseDir:-1},
 {id:'flight-4',x0:5.6,x1:9.4,z0:-34.2,z1:-18.0,y0:24.0,y1:32.0,riseDir:1},
 {id:'flight-5',x0:0.6,x1:4.2,z0:-34.2,z1:-18.0,y0:32.0,y1:37.8,riseDir:-1},
 {id:'flight-6',x0:-2.2,x1:2.2,z0:-36.5,z1:-29.5,y0:37.8,y1:40.5,riseDir:1},
];

/** Horizontal landing bridges linking the exterior staircase wings into the rear balcony promenades through arched portals. */
export const operaUpperBridges=[
 {id:'bridge-1',x0:-23.4,x1:-19.0,z0:-37.2,z1:-34.0,y:8.0},
 {id:'bridge-2a',x0:-13.8,x1:-9.4,z0:-37.2,z1:-34.0,y:8.0},
 {id:'bridge-2b',x0:-18.6,x1:-9.6,z0:-18.4,z1:-15.2,y:16.0},
 {id:'bridge-3',x0:-18.6,x1:-14.2,z0:-37.2,z1:-34.0,y:24.0},
 {id:'bridge-4a',x0:5.2,x1:9.8,z0:-37.2,z1:-34.0,y:24.0},
 {id:'bridge-4b',x0:0.4,x1:9.6,z0:-18.4,z1:-15.2,y:32.0},
 {id:'bridge-5',x0:0.2,x1:4.6,z0:-37.2,z1:-34.0,y:37.8},
];

/** Roof Belvedere behind the open auditorium ceiling sky vent (z = -54..-46 remains open sky for spirit exit). */
export const operaSkyCrownRect=[-20.0,20.0,-44.0,-28.0];

export const operaRowHouses=[
 {x:-28.5,z:14.2,color:'#c45a82',variant:1},
 {x:-19.5,z:14.2,color:'#c45a82',variant:2},
 {x:15.7,z:-2.5,color:'#d97a4a',variant:0},
 {x:24.7,z:-2.5,color:'#d97a4a',variant:3},
].map(h=>({...h,width:8.6,depth:5,height:7.4,y:0}));

export const operaExteriorSolids=[
 ...operaRowHouses.map(({x,z,width,depth})=>[x-width/2,x+width/2,z-depth-.02,z]),
 ...operaExterior.columns.map(x=>[x-.324,x+.324,operaExterior.columnZ-.324,operaExterior.columnZ+.324]),
 ...[-4.05,4.05].map(x=>[x-.34,x+.34,14.06,14.74]),
 ...[-2.45,2.45].map(x=>[x-.16,x+.16,11.74,14.56]),
];


/** Local-space balcony decks at y = 8, 16, 24, 32, 37.8 and the Sky Crown Roof Belvedere at y = 40.5. */
export const operaUpperDecks=[
 // Tiers 1..4 (y = 8, 16, 24, 32)
 ...[8,16,24,32].flatMap(y=>[
  {x0:-39.6,x1:-31.4,z0:-115.5,z1:-36.5,y},
  {x0:31.4,x1:39.6,z0:-115.5,z1:-36.5,y},
  {x0:-31.4,x1:31.4,z0:-46.0,z1:-36.5,y},
 ]),
 // Tier 5 Clerestory Sky Gallery (y = 37.8)
 {x0:-39.6,x1:-32.4,z0:-115.5,z1:-36.5,y:37.8},
 {x0:32.4,x1:39.6,z0:-115.5,z1:-36.5,y:37.8},
 {x0:-32.4,x1:32.4,z0:-44.4,z1:-36.5,y:37.8},
 // Sky Crown Roof Belvedere (y = 40.5), clear of Flight 6 stairwell opening [-2.4..2.4, -36.5..-29.5]
 {x0:-20.0,x1:-2.4,z0:-44.0,z1:-28.0,y:40.5},
 {x0:2.4,x1:20.0,z0:-44.0,z1:-28.0,y:40.5},
 {x0:-2.4,x1:2.4,z0:-44.0,z1:-36.5,y:40.5},
 {x0:-2.4,x1:2.4,z0:-29.5,z1:-28.0,y:40.5},
];

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const inRect=(x,z,r,pad=0)=>x>=r.x0-pad&&x<=r.x1+pad&&z>=r.z0-pad&&z<=r.z1+pad;

/**
 * Returns local height (relative to UNDERWORLD_Y = 82) for the Grand Opera across ground parterre,
 * stair wings, all 6 staircase flights, all 4 balcony tiers, the 5th clerestory gallery (37.8 m), and Sky Crown (40.5 m).
 */
export function operaLocalFloorAt(worldX,worldZ,prevLocalY=0){
 const lx=worldX-58,lz=worldZ+126;
 for(const f of operaStairFlights){
  // Let z overlap at the landing, but keep side bridges off the adjacent flight.
  if(lx>=f.x0-.12&&lx<=f.x1+.12&&lz>=f.z0-.22&&lz<=f.z1+.22){
   const span=f.z1-f.z0;
   const t=f.riseDir>0?(lz-f.z0)/span:(f.z1-lz)/span;
   const y=f.y0+(f.y1-f.y0)*clamp(t,0,1);
   if(Math.abs(y-prevLocalY)<=3.8||prevLocalY>=f.y0-1.2&&prevLocalY<=f.y1+1.2)return y;
  }
 }
 const candidates=[];
 for(const b of operaUpperBridges)if(inRect(lx,lz,b,0.18))candidates.push(b.y);
 for(const d of operaUpperDecks)if(inRect(lx,lz,d,0.18))candidates.push(d.y);
 if(lx>=-40&&lx<=40&&lz>=-142&&lz<=-36)candidates.push(operaParterreFloorAt(worldX,worldZ));
 if(operaEntranceSurfaces.some(r=>inRect(lx,lz,r))||lx>=-14&&lx<=10.2&&lz>=-36&&lz<=11.5)candidates.push(operaParterreFloorAt(worldX,worldZ));
 if(lx>=-23.5&&lx<=-14&&lz>=-36&&lz<=-12)candidates.push(0);
 if(lx>=-39&&lx<=-14&&lz>=-8&&lz<=8)candidates.push(0);
 if(!candidates.length)return null;
 let best=candidates[0],bestDiff=Math.abs(best-prevLocalY);
 for(const c of candidates){const diff=Math.abs(c-prevLocalY);if(diff<bestDiff){best=c;bestDiff=diff;}}
 return best;
}

/** True when (worldX, worldZ) is standable on an elevated Opera staircase, bridge, gallery, or Sky Crown near prevLocalY. */
export function operaUpperWalkable(worldX,worldZ,prevLocalY){
 const lx=worldX-58,lz=worldZ+126;
 for(const f of operaStairFlights){
  if(inRect(lx,lz,f,0.12)){
   const span=f.z1-f.z0,t=f.riseDir>0?(lz-f.z0)/span:(f.z1-lz)/span;
   const y=f.y0+(f.y1-f.y0)*clamp(t,0,1);
   if(Math.abs(y-prevLocalY)<=2.4)return true;
  }
 }
 for(const b of operaUpperBridges)if(inRect(lx,lz,b,0.08)&&Math.abs(b.y-prevLocalY)<=1.8)return true;
 for(const d of operaUpperDecks)if(inRect(lx,lz,d,0.08)&&Math.abs(d.y-prevLocalY)<=1.8)return true;
 return false;
}
