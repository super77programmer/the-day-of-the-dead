// Conservative projection of a world-space bounding sphere onto the opaque
// opening mask. Rectangular eye bounds deliberately overestimate its holes.
export function hiddenByThreshold(sphere,camera,opacity) {
  if(opacity!==1||camera.z<=-.65)return false;
  const depth=camera.z-sphere.center.z,r=sphere.radius,plane=camera.z+.65;
  if(!Number.isFinite(depth+r)||r<0||depth-r<=plane)return false;
  const dx=sphere.center.x-camera.x,dy=sphere.center.y-camera.y;
  const x=camera.x+dx*plane/depth,y=camera.y+dy*plane/depth;
  const radius=plane*r/(depth-r)*(1+Math.hypot(dx,dy)/depth);
  if(x-radius<=-50||x+radius>=50||y-radius<=-30||y+radius>=30)return false;
  return [-.58,.58].every(eye=>x+radius<eye-.54||x-radius>eye+.54||y+radius<2.78-.62||y-radius>2.78+.62);
}
