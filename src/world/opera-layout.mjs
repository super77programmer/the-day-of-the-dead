/** Shared local coordinates relative to the theatre's plaza origin. */
export const operaOrigin=[58,82,-126];
export const operaFloor=[-10,10,-11.5,11.5];
export const operaStage=[-7,7,-10,-4.4];
export const operaCompanion=[-1.8,.06,6.6];
export const operaVisitor=[0,1.35,6.6];
export const operaCourt=[-35,-10,-8,8];
export const operaWorldRect=rect=>[rect[0]+58,rect[1]+58,rect[2]-126,rect[3]-126];
export const operaFloorWorld=operaWorldRect(operaFloor);
export const operaCourtWorld=operaWorldRect(operaCourt);
// A doorway crossing is supported across both floor rectangles before edge clearance.
export const operaSupportWorld=[operaFloorWorld,operaCourtWorld,[47.4,48.6,-120.4,-118.4]];

/** Ground-level wall rectangles; entrance opening x±2.2 and west side door z5.4..7.8 stay clear. */
export const operaWallSolids=[
 [-10.16,-9.84,-11.5,5.4],[-10.16,-9.84,7.8,11.5],
 [9.84,10.16,-11.5,11.5],[-10,10,-11.66,-11.34],
 [-10,-2.2,11.18,11.5],[2.2,10,11.18,11.5],
];

/**
 * Exterior of the Gran Teatro, in the same local coordinates. The front (north) wall is at z 11.5.
 * `marqueeLantern` is the fixture that carries the warm light over the approach; `maxHeight` is the
 * ceiling for everything built on the roof, which the companion flight passes over.
 */
export const operaExterior={front:11.5,halfWidth:10,wallTop:9.6,maxHeight:12.5,columns:[-6.7,-3.7,3.7,6.7],columnZ:12.0,marqueeLantern:[0,5.15,12.35]};
