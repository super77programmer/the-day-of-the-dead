/** Shared local coordinates relative to the theatre's plaza origin. */
export const operaOrigin=[58,82,-126];
export const operaFloor=[-14,10.2,-22.5,11.5];
export const operaStage=[-9.6,8.6,-19.5,-4.4];
export const operaCompanion=[-1.8,.06,6.6];
export const operaVisitor=[0,1.35,6.6];
export const operaCourt=[-39,-14,-8,8];
export const operaWorldRect=rect=>[rect[0]+58,rect[1]+58,rect[2]-126,rect[3]-126];
export const operaFloorWorld=operaWorldRect(operaFloor);
export const operaCourtWorld=operaWorldRect(operaCourt);
// A doorway crossing is supported across both floor rectangles before edge clearance.
export const operaSupportWorld=[operaFloorWorld,operaCourtWorld,[43.4,44.6,-120.4,-118.4]];
export const operaCourtSolids=[[-39,-14,-7.92,-7.68],[-39,-14,7.68,7.92],[-38.92,-38.68,-8,8]];

/** Ground-level wall rectangles; entrance opening x±2.2 and west side door z5.4..7.8 stay clear. */
export const operaWallSolids=[
 [-14.16,-13.84,-22.5,5.4],[-14.16,-13.84,7.8,11.5],
 [10.04,10.36,-22.5,11.5],[-14,10.2,-22.66,-22.34],
 [-14,-2.2,11.18,11.5],[2.2,10.2,11.18,11.5],
];

/**
 * Exterior of the Gran Teatro, in the same local coordinates. The front (north) wall is at z 11.5.
 * `marqueeLantern` is the fixture that carries the warm light over the approach; `maxHeight` is the
 * ceiling for everything built on the roof, which the companion flight passes over.
 */
export const operaExterior={front:11.5,halfWidth:10,wallTop:9.6,maxHeight:12.5,columns:[-6.7,-3.7,3.7,6.7],columnZ:12.0,marqueeLantern:[0,5.15,12.35]};
