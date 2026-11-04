const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** The inhabited basin stays level; surrounding hills rise continuously in metres. */
export function terrainHeight(x,z){
 const r=Math.hypot((x-12)*.90,z+34),edge=smooth(r,145,285);
 const ridge=43+19*Math.sin(x*.013+z*.006)+14*Math.cos(z*.016-x*.009)+8*Math.sin((x+z)*.031);
 // Rounded foothills lead to a second, broken ridge rather than a single
 // sinusoidal wall. The inhabited basin, canal and fence remain exactly level.
 const distant=smooth(r,250,420)*(18+22*Math.pow(.5+.5*Math.sin(x*.009-z*.011),2));
 return -.22+edge*Math.max(15,ridge)+distant;
}
