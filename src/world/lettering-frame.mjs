export function letteringFrame(seconds,reduced=false){
  if(reduced)return {english:0,spanish:1,offset:0};
  const t=Math.max(0,Math.min(1,(seconds-3.5)/1.6));
  const mix=t*t*(3-2*t);
  return {english:1-mix,spanish:mix,offset:t===0||t===1?0:Math.sin(mix*Math.PI)*.065};
}
