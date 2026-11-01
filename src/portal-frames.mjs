const clamp = n => Math.max(0,Math.min(1,n));
const smooth = (start,end,n) => {const t=clamp((n-start)/(end-start));return t*t*(3-2*t);};
export function portalFrame(value,aspect=1.6){
  const p=clamp(Number.isFinite(value)?value:0);
  const alignment=smooth(.08,.62,p);
  const travel=smooth(.14,1,p);
  const distance=aspect<.8?14.2:10.4;
  return {
    progress:p,
    camera:{x:-.78*alignment,y:.5*alignment,z:distance+(-.65-distance)*travel},
    target:{x:-.78*alignment,y:.5*alignment,z:-3},
    yaw:-.22*(1-alignment),
    opacity:1-smooth(.89,1,p),
    hintOpacity:1-smooth(.02,.2,p),
    phase:p<.14?'arrive':p<.65?'approach':p<.89?'enter':'reveal',
  };
}
