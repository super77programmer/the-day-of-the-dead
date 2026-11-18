/** Shared local coordinates relative to the theatre's plaza origin [58, 82, -126]. */
export const operaOrigin=[58,82,-126];
/** South Royal Entrance Foyer connecting the marigold promenade (z=+11.5) & court (x=-14) to the main hall (z=-36). */
export const operaFoyer=[-14,10.2,-36,11.5];
/** Colossal Symmetric Main Auditorium: 80.0 m × 106.0 m = 8,480 m² (>10× the previous 822.8 m² hall). */
export const operaFloor=[-40,40,-142,-36];
/** Elevated 64 m × 37 m grand concert stage at the north end of the auditorium (y = 2.0 m). */
export const operaStage=[-32,32,-139,-102];
export const operaCompanion=[-1.8,0.98,-62.0];
export const operaVisitor=[0,2.25,-62.0];
export const operaCourt=[-39,-14,-8,8];
export const operaWorldRect=rect=>[rect[0]+58,rect[1]+58,rect[2]-126,rect[3]-126];
export function operaParterreFloorAt(worldX,worldZ){
 const lx=worldX-58,lz=worldZ+126;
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
// Continuous walkable support across Foyer, Central Archway, 10x Auditorium, Outdoor Procession Court, and west side doorway.
export const operaSupportWorld=[operaFoyerWorld,operaWorldRect([-9,9,-37,-35]),operaFloorWorld,operaCourtWorld,[43.4,44.6,-120.4,-118.4]];
export const operaCourtSolids=[[-39,-14,-7.92,-7.68],[-39,-14,7.68,7.92],[-38.92,-38.68,-8,8]];

/** Ground-level wall rectangles; south door (x±2.2), west court door (z5.4..7.8), and foyer-to-hall arch (x±9.0, z=-36) stay open. */
export const operaWallSolids=[
 // Foyer exterior walls
 [-14.16,-13.84,-36,5.4],[-14.16,-13.84,7.8,11.5],
 [10.04,10.36,-36,11.5],
 [-14,-2.2,11.18,11.5],[2.2,10.2,11.18,11.5],
 // Foyer-to-Auditorium partition walls flanking the 18 m central arch (x = -9..+9)
 [-40,-9.0,-36.24,-35.76],[9.0,40,-36.24,-35.76],
 // Main 80 m × 106 m Auditorium exterior walls
 [-40.24,-39.76,-142,-36],[39.76,40.24,-142,-36],
 [-40,40,-142.24,-141.76],
];
