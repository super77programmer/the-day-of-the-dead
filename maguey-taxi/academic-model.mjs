const format = number => String(number).replace('-', '−');
const signed = number => (number < 0 ? ' − ' : ' + ') + Math.abs(number);
const difference = (a,b) => '('+format(a)+' − '+format(b)+')';

function line(start,end) {
  const [x0,y0]=start,[x1,y1]=end;
  const slope=(y1-y0)/(x1-x0), intercept=y0-slope*x0;
  return {
    x0,x1,type:'Line',slope,intercept,
    text:'y = '+format(slope)+'x'+(intercept?signed(intercept):''),
    detail:'m = '+difference(y1,y0)+' ÷ '+difference(x1,x0)+' = '+format(slope)+
      '. b = '+format(y0)+' − ('+format(slope)+') × '+x0+' = '+format(intercept)+'.',
    f:x=>slope*x+intercept,
  };
}
function parabola(start, vertex, x1) {
  const [x0,y0]=start,[h,k]=vertex;
  const a=(y0-k)/(x0-h)**2;
  return {
    x0,x1,type:'Parabola',a,h,k,
    text:'y = '+format(a)+'(x'+signed(-h)+')²'+signed(k),
    detail:'Vertex ('+h+', '+k+'). a = '+difference(y0,k)+' ÷ '+difference(x0,h)+'² = '+format(a)+'.',
    f:x=>a*(x-h)**2+k,
  };
}
export const segments = [
  line([0,0],[4,2]),
  parabola([4,2],[6,4],8),
  line([8,2],[12,1]),
  parabola([12,1],[14,3],16),
  line([16,1],[20,2]),
  parabola([20,2],[22,4],24),
];
export const segmentAt=x=>Math.min(segments.length-1,Math.max(0,Math.floor(x/4)));
export const heightAt=x=>segments[segmentAt(x)].f(x);
export const pieceLabel=index=>'Piece '+(index+1)+' of '+segments.length;
export const domainLabel=segment=>segment.x0+' ≤ x ≤ '+segment.x1;

export const RECORDING_SECONDS = 27;
export const recordingX = elapsed => Math.min(24,Math.max(0,elapsed)*24/RECORDING_SECONDS);
