/** Keep projected hotspot buttons apart, preferring focus and then nearer objects. */
/** Keep plaza labels on the plaza side of the wall separating it from Spirit Street.
 * Projection alone cannot tell that the wall hides the stage from the shop interiors. */
export function hotspotInViewingArea(id, exploringAfterlife, cameraX){
 if(!exploringAfterlife)return true;
 if(id==='concert-afterlife'||id==='underworld-concert'||id==='afterlife-alebrije')return cameraX<70;
 return true;
}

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

/** Place visible labels near their projected objects without covering controls or each other.
 * Positions are viewport-relative. Prefer nearby slots, then edges of protected content. */
export function placeHotspots(candidates, viewport, obstacles=[], gap=8, reposition=true){
 const placements=new Map(),accepted=[];
 const ordered=candidates.map((value,index)=>({...value,index})).filter(c=>c.eligible)
  .sort((a,b)=>Number(!!b.focused)-Number(!!a.focused)||a.distance-b.distance||a.index-b.index);
 const collides=(a,b)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
 for(const c of ordered){
  const w=c.width,h=c.height||44,margin=gap;
  // Whole-label steps prevent adjacent slots from overlapping even for larger touch targets.
  const offsets=[[0,0],[0,-(h+gap)],[0,h+gap],[-(w+gap),0],[w+gap,0],
   [0,-2*(h+gap)],[0,2*(h+gap)],[-(w+gap),-(h+gap)],[w+gap,-(h+gap)],[-(w+gap),h+gap],[w+gap,h+gap]];
  if(!reposition)offsets.length=1;
  else for(const r of obstacles){
   // A performance can be taller than two label rows on a portrait screen.
   // Offer its actual edges instead of hiding a focused button for lack of a slot.
   offsets.push([0,r.top-gap-1-h/2-c.y],[0,r.bottom+gap+1+h/2-c.y],
    [r.left-gap-1-w/2-c.x,0],[r.right+gap+1+w/2-c.x,0]);
  }
  if(w+2*margin>viewport.width||h+2*margin>viewport.height)continue;
  for(const [dx,dy] of offsets){
   const x=Math.max(margin+w/2,Math.min(viewport.width-margin-w/2,c.x+dx));
   const y=Math.max(margin+h/2,Math.min(viewport.height-margin-h/2,c.y+dy));
   const rect={left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2};
   if([...accepted,...obstacles].some(r=>collides(rect,r)))continue;
   accepted.push(rect);placements.set(c.index,{x,y});break;
  }
 }
 return placements;
}
