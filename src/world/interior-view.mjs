/** Shorten depth only when the whole horizontal view faces away from an open door. */
export function interiorViewDistance(position,direction,aspect,fov){
 const [x,y,z]=position;if(y<.9||y>2.6)return 950;
 const margin=Math.sin(Math.atan(Math.tan(fov*Math.PI/360)*aspect)+.12);
 if(z>7.3&&z<14.7){
  if(x>-60.7&&x<-53.3&&direction[0]<-margin)return 22;
  if(x>-38.7&&x<-31.3&&direction[0]>margin)return 22;
 }
 if(x>-50.5&&x<-41.5&&z>19.4&&z<30.6&&direction[2]>margin)return 24;
 return 950;
}
