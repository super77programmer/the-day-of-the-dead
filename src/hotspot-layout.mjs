/** Keep projected hotspot buttons apart, preferring focus and then nearer objects. */
export function visibleHotspotIndices(candidates, gap=8){
 const accepted=[],visible=new Set();
 const ordered=candidates.map((value,index)=>({...value,index})).filter(c=>c.eligible)
  .sort((a,b)=>Number(!!b.focused)-Number(!!a.focused)||a.distance-b.distance||a.index-b.index);
 for(const c of ordered){
  const rect={left:c.x-c.width/2,right:c.x+c.width/2,top:c.y-20,bottom:c.y+20};
  if(accepted.some(r=>rect.left<r.right+gap&&rect.right>r.left-gap&&rect.top<r.bottom+gap&&rect.bottom>r.top-gap))continue;
  accepted.push(rect);visible.add(c.index);
 }
 return visible;
}
