import {afterlifeDistricts} from './afterlife-layout.mjs';
/** Only the visitor inside a shop can start its character conversation. */
export function nearbyShopkeeper(camera){return afterlifeDistricts.find(d=>Math.abs(camera.y-83.75)<1.6&&camera.x>d.x-3.8&&camera.x<d.x+3.8&&camera.z>d.z-3.8&&camera.z<d.z+4.3&&Math.hypot(camera.x-(d.x-2.95),camera.z-(d.z-2.85))<4.5)?.id;}
