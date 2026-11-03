const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** The inhabited basin stays level; surrounding hills rise continuously in metres. */
export function terrainHeight(x,z){
 const r=Math.hypot((x-12)*.90,z+34),edge=smooth(r,125,260);
 const ridge=31+14*Math.sin(x*.016+z*.006)+11*Math.cos(z*.019-x*.008)+7*Math.sin((x+z)*.035);
 return -.22+edge*Math.max(10,ridge);
}
