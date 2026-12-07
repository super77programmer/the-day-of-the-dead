/** Begin and end on the authored frame; no first-frame jump into the animation. */
export function scenicHomePhotoOffset(amount){
 const t=Math.max(0,Math.min(1,amount));
 const arc=4*t*(1-t);
 return {y:arc*.065,z:arc*.08};
}
