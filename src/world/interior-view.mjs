/** Shorten depth only when the whole horizontal view faces away from an open door. */
export function interiorViewDistance(position,direction,aspect,fov){
 const [x,y,z]=position;if(y<.9||y>6.2)return 950;
 const margin=Math.sin(Math.atan(Math.tan(fov*Math.PI/360)*aspect)+.12);
 if(y<=2.6){
  // Lantern Market's three west-facing shops look out toward -X; the fonda and flower
  // rooms open to +Z. Keep the entire lane when facing an open storefront.
  const westFacingShop=x>42.0&&x<47.8&&(
   z>-60.1&&z<-54.5||z>-53.8&&z<-48.0||z>-47.2&&z<-41.4
  );
  if(westFacingShop&&direction[0]>margin)return 22;
  const southFacingShop=(x>30.9&&x<37.1||x>37.1&&x<43.1)&&z>-64.0&&z<-60.4;
  if(southFacingShop&&direction[2]<-margin)return 22;
  if(z>7.3&&z<14.7){
   if(x>-60.7&&x<-53.3&&direction[0]<-margin)return 22;
   if(x>-38.7&&x<-31.3&&direction[0]>margin)return 22;
  }
  if(x>-50.5&&x<-41.5&&z>19.4&&z<30.6&&direction[2]>margin)return 24;
  if(x>-13.1&&x<-4.6&&z>-24.6&&z<-16.6&&direction[2]<-margin)return 24;
  // Panteon del Cantor mausoleum: open only on west face (x=61.5).
  if(x>62.0&&x<70.5&&z>-23.8&&z<-18.2&&direction[0]>margin)return 22;
 }else if(y>=3.3&&x>-13.0&&x<-7.8&&z>-16.4&&z<-12.6){
  if(direction[2]<-margin||direction[0]>margin)return 22;
 }
 return 950;
}
