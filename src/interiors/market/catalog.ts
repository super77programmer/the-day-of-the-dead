export type MarketInteriorId='lantern-shop'|'panaderia'|'flower-stall'|'sugar-skull-workshop'|'fonda-kitchen';

export type MarketInteriorSite={
  id:MarketInteriorId;
  houseVariant:2|3|4|7|8;
  title:string;
  subtitle:string;
  exteriorSign:string;
  x:number;
  z:number;
  yaw:number;
  width:number;
  /** Room depth from the open storefront threshold toward its back wall. */
  depth:number;
  trigger:{minX:number;maxX:number;minZ:number;maxZ:number};
  trade:'lanterns'|'bread'|'flowers'|'calaveras'|'fonda';
};

/** Five original Lantern Quarter storefronts; the first three face west, the last two south. */
export const MARKET_INTERIOR_SITES:readonly MarketInteriorSite[]=[
  {id:'sugar-skull-workshop',houseVariant:2,title:'TALLER DE CALAVERAS',subtitle:'Sugar-skull workshop',exteriorSign:'CALAVERAS DE AZÚCAR',x:42.35,z:-57.3,yaw:-Math.PI/2,width:5.0,depth:5.05,trigger:{minX:42.0,maxX:47.65,minZ:-59.8,maxZ:-54.8},trade:'calaveras'},
  {id:'lantern-shop',houseVariant:3,title:'TIENDA DE FAROLES',subtitle:'Lantern maker',exteriorSign:'FAROLES DE PAPEL',x:42.35,z:-50.9,yaw:-Math.PI/2,width:5.1,depth:5.0,trigger:{minX:42.0,maxX:47.55,minZ:-53.45,maxZ:-48.35},trade:'lanterns'},
  {id:'panaderia',houseVariant:4,title:'PANADERÍA DEL MERCADO',subtitle:'Pan de muerto',exteriorSign:'PAN DE MUERTO',x:42.35,z:-44.3,yaw:-Math.PI/2,width:5.0,depth:5.05,trigger:{minX:42.0,maxX:47.65,minZ:-46.8,maxZ:-41.8},trade:'bread'},
  {id:'fonda-kitchen',houseVariant:7,title:'FONDA DEL MERCADO',subtitle:'Kitchen and atole',exteriorSign:'FONDA · COCINA CASERA',x:34.0,z:-60.9,yaw:0,width:5.5,depth:2.75,trigger:{minX:31.25,maxX:36.75,minZ:-63.75,maxZ:-60.55},trade:'fonda'},
  {id:'flower-stall',houseVariant:8,title:'FLORERÍA DE CEMPASÚCHIL',subtitle:'Marigold flower stall',exteriorSign:'FLORES Y RAMILLETES',x:40.1,z:-60.9,yaw:0,width:5.6,depth:2.75,trigger:{minX:37.3,maxX:42.9,minZ:-63.75,maxZ:-60.55},trade:'flowers'},
];

export const MARKET_INTERIOR_BY_HOUSE_VARIANT:Readonly<Partial<Record<number,MarketInteriorId>>>=Object.freeze(
  Object.fromEntries(MARKET_INTERIOR_SITES.map(site=>[site.houseVariant,site.id])) as Partial<Record<number,MarketInteriorId>>,
);

export function marketInteriorSite(id:MarketInteriorId){return MARKET_INTERIOR_SITES.find(site=>site.id===id)!;}

export function marketInteriorAt(position:{x:number;y:number;z:number}):MarketInteriorSite|undefined{
  if(position.y<-.2||position.y>4.25)return undefined;
  return MARKET_INTERIOR_SITES.find(site=>{
    if(position.x<site.trigger.minX||position.x>site.trigger.maxX||position.z<site.trigger.minZ||position.z>site.trigger.maxZ)return false;
    const dx=position.x-site.x,dz=position.z-site.z,c=Math.cos(site.yaw),s=Math.sin(site.yaw);
    const localX=c*dx-s*dz,localZ=s*dx+c*dz;
    const atDoor=localZ>=-.18&&localZ<=.44&&Math.abs(localX)<=.98;
    const inRoom=localZ<-.12&&localZ>=-site.depth-.2&&Math.abs(localX)<=site.width/2-.14;
    return atDoor||inRoom;
  });
}

export type MarketInteriorCollider={minX:number;maxX:number;minZ:number;maxZ:number;minY:number;maxY:number;name:string};

function worldBounds(site:MarketInteriorSite,x:number,z:number,width:number,depth:number){
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw),worldX=site.x+c*x+s*z,worldZ=site.z-s*x+c*z;
  const halfX=Math.abs(c)*width/2+Math.abs(s)*depth/2,halfZ=Math.abs(s)*width/2+Math.abs(c)*depth/2;
  return {minX:worldX-halfX,maxX:worldX+halfX,minZ:worldZ-halfZ,maxZ:worldZ+halfZ};
}

/** Static walk collision for the lazily drawn rear shelves and side service counter. */
export function marketInteriorColliders():MarketInteriorCollider[]{
  return MARKET_INTERIOR_SITES.flatMap(site=>[
    {...worldBounds(site,0,-site.depth+.42,site.width-1.55,.38),minY:0,maxY:2.48,name:`market interior shelves · ${site.id}`},
    {...worldBounds(site,site.width/2-.52,-site.depth/2,.82,Math.max(.82,site.depth-1.36)),minY:0,maxY:1.04,name:`market interior service counter · ${site.id}`},
  ]);
}
