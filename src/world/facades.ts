import * as T from 'three';
import {InstancedProps} from './prop-instancing';
import {placeBalcony,placeBanner,placeLanternBracket,placePlaque,placePoster,placeWindowAltar} from './facade-ornament';
import {placeAwning,placeCobblePatch,placeHangingCloth,placeShopSign,placeTileMural} from './surface-dressing';

/**
 * Per-district facade ornament.
 *
 * Nothing in this file decides where a wall is; each district builder hands over the
 * frontage groups it already created and ornament is placed in that frontage's own
 * local space (local +x across the wall, +z out of the wall), so ornament lands on
 * real plaster at the authored height of every opening.
 *
 * District strategy:
 *   artisan-quarter  balconies on upper openings, merchant banners between doors,
 *                    window altars on the ground-floor openings facing the courtyard
 *   lantern-quarter  balcony band on the east storefronts, banners on the landing
 *                    houses, poster boards beside the doors
 *   plazuela         paved-street balconies above the arcade, hanging banners in the
 *                    arcade bays, plaques on the stone piers
 *   family avenue    window altars and banners on the avenue houses, printed notices
 *   crossing         corner plaques and banner pairs on the approach
 *   memorial market  a notice board and printed plaque by the entrance
 */

export type FacadeOpening={
  x:number;bottom:number;top:number;width:number;kind:string;
  /** The district's own builder already hung a balcony on this opening. */
  balcony?:boolean;
};

export type DistrictFacade={
  /** Frontage group whose local space the ornament uses. */
  group:T.Object3D;
  /** Openings already cut into that frontage, in the group's local coordinates. */
  openings:FacadeOpening[];
  /**
   * Distance from the frontage group's origin out to the finished plaster face, in the
   * group's local +z. The town's walls are 26 cm thick, so this defaults to 13 cm.
   */
  faceZ?:number;
  /** Only dress openings on this side of `centre` (courtyard-facing walls). */
  side?:'east'|'west';
  /** Local x of the frontage centre, when it is not 0. */
  centre?:number;
};

type District='artisan'|'lantern'|'plazuela'|'avenue'|'crossing'|'market';

const BANNER_WIDTH=1.35;

/** True when an opening leaves enough unbroken plaster beside it for a banner. */
function clearGap(openings:FacadeOpening[],x:number,halfWidth:number){
  return openings.every(o=>Math.abs(o.x-x)>=o.width/2+halfWidth-.001);
}

/** Applies a frontage's optional public-way side restriction to one opening. */
function onPublicSide(front:DistrictFacade,opening:FacadeOpening){
  if(!front.side)return true;
  const offset=opening.x-(front.centre??0);
  if(front.side==='east')return offset>=0;
  if(front.side==='west')return offset<=0;
  return true;
}
/**
 * Clearance for each family, measured from the frontage group's origin (the middle of
 * the 26 cm wall). Flat printed matter sits on the plaster face; a window altar is
 * recessed into it; a balcony's slab starts exactly at the face and cantilevers out.
 */
const FACE=.13;
const COVER={
  balcony:0,
  banner:.02,
  altar:-.075,
  poster:.005,
  plaque:.005,
  bracket:.005,
};

function upperOpenings(front:DistrictFacade,lowest=3.9){
  return front.openings.filter(o=>o.bottom>=lowest&&o.kind==='window'&&!o.balcony&&onPublicSide(front,o));
}
function groundOpenings(front:DistrictFacade,highest=3.0){
  return front.openings.filter(o=>o.bottom<highest&&o.kind==='window'&&onPublicSide(front,o));
}

/**
 * Balconies: one on every upper window, up to three per frontage, so a row of houses
 * reads as a street of small balconies without turning into a wall of ironwork.
 */
function dressBalconies(props:InstancedProps,fronts:DistrictFacade[],limit=3){
  let placed=0;
  for(const front of fronts){
    for(const opening of upperOpenings(front)){
      if(placed>=limit)return placed;
      placeBalcony(props,{parent:front.group,x:opening.x,y:opening.bottom-.10,z:(front.faceZ??FACE)+COVER.balcony,ry:0},placed%2===1);
      placed++;
    }
  }
  return placed;
}

/**
 * Hanging merchant banners. The town's elevations are tight: a narrow street house has
 * piers only ~32 cm wide, which is exactly enough for a 22 cm banner card. So a banner
 * goes on the widest free pier below the first tall opening, and a frontage with no free
 * pier at all hangs it from the band above the door head instead.
 */
function dressBanners(props:InstancedProps,fronts:DistrictFacade[],limit=4){
  let placed=0;
  for(const front of fronts){
    const width=front.group.userData.frontageWidth as number|undefined;
    if(!width)continue;
    const openings=front.openings.filter(o=>onPublicSide(front,o)).sort((a,b)=>a.x-b.x);
    const span=front.side?width/2:width,origin=front.side==='east'?0:-width/2;
    // Openings that reach banner height split the plaster into horizontal spans.
    const blockers=openings.filter(o=>o.top>=2.00&&o.bottom<=3.05).map(o=>({from:o.x-o.width/2,to:o.x+o.width/2}));
    const bounds=[origin,origin+span,...blockers.flatMap(b=>[b.from,b.to])].sort((a,b)=>a-b);
    const gaps:{x:number;room:number}[]=[];
    for(let i=0;i<bounds.length-1;i++){
      const lo=bounds[i],hi=bounds[i+1];
      if(hi-lo<.06)continue;
      const middle=(lo+hi)/2;
      if(blockers.some(b=>middle>b.from&&middle<b.to))continue;
      gaps.push({x:middle,room:(hi-lo)/2});
    }
    let local=0;
    for(const gap of gaps.sort((a,b)=>b.room-a.room)){
      if(local>=2)break;
      if(gap.room<.10)continue;
      if(placed>=limit)return placed;
      placeBanner(props,{parent:front.group,x:gap.x,y:2.10,z:(front.faceZ??FACE)+COVER.banner,ry:0,width:BANNER_WIDTH});
      placed++;local++;
    }
    if(local===0){
      const doors=openings.filter(o=>o.kind==='door');
      const uppers=openings.filter(o=>o.bottom>=3.35);
      for(const door of doors){
        if(placed>=limit)return placed;
        if(!clearGap(uppers,door.x,.55))continue;
        placeBanner(props,{parent:front.group,x:door.x,y:Math.max(2.10,door.top+.24),z:(front.faceZ??FACE)+COVER.banner,ry:0,width:BANNER_WIDTH});
        placed++;break;
      }
    }
  }
  return placed;
}

/** Window altars on the ground-floor openings that face the public way. */
function dressWindowAltars(props:InstancedProps,fronts:DistrictFacade[],limit=4){
  let placed=0;
  for(const front of fronts){
    for(const opening of groundOpenings(front)){
      if(opening.width<.66)continue;
      if(placed>=limit)return placed;
      placeWindowAltar(props,{parent:front.group,x:opening.x,y:opening.bottom-.14,z:(front.faceZ??FACE)+COVER.altar,ry:0,width:opening.width});
      placed++;
    }
  }
  return placed;
}

/** Printed notices on blank plaster piers, one per frontage at most. */
function dressPosters(props:InstancedProps,fronts:DistrictFacade[],limit=3){
  let placed=0;
  for(const front of fronts){
    const width=(front.group.userData.frontageWidth as number|undefined)??0;
    if(!width)continue;
    const free=front.openings.filter(o=>onPublicSide(front,o));
    const candidates=(front.side==='east'?[width*.10,width*.34,width*.22]:front.side==='west'?[-width*.10,-width*.34,-width*.22]:[-width*.34,width*.34,0]);
    for(const x of candidates){
      if(!clearGap(free,x,.34))continue;
      if(placed>=limit)return placed;
      placePoster(props,{parent:front.group,x,y:1.52,z:(front.faceZ??FACE)+COVER.poster,ry:0,width:.46});
      placed++;break;
    }
  }
  return placed;
}

/** Iron brackets for the district's own lanterns, hung beside doors. */
function dressLanternBrackets(props:InstancedProps,fronts:DistrictFacade[],limit=4){
  let placed=0;
  for(const front of fronts){
    for(const opening of front.openings){
      if(opening.kind==='window'||opening.kind==='door')continue;
      if(!onPublicSide(front,opening))continue;
      if(placed>=limit)return placed;
      placeLanternBracket(props,{parent:front.group,x:opening.x+opening.width/2+.20,y:2.55,z:(front.faceZ??FACE)+COVER.bracket,ry:0,width:.3});
      placed++;
    }
  }
  return placed;
}

type Budget={balconies:number;banners:number;altars:number;posters:number;plaques:number;brackets:number;signs:number;awnings:number;murals:number;cloths:number};
const budgets:Record<District,Budget>={
  artisan:{balconies:8,banners:8,altars:6,posters:4,plaques:2,brackets:4,signs:5,awnings:3,murals:3,cloths:1},
  lantern:{balconies:5,banners:6,altars:4,posters:3,plaques:2,brackets:3,signs:4,awnings:2,murals:2,cloths:2},
  plazuela:{balconies:4,banners:4,altars:2,posters:3,plaques:3,brackets:2,signs:3,awnings:2,murals:2,cloths:1},
  avenue:{balconies:3,banners:5,altars:5,posters:3,plaques:2,brackets:2,signs:4,awnings:2,murals:2,cloths:2},
  crossing:{balconies:1,banners:2,altars:1,posters:2,plaques:2,brackets:1,signs:2,awnings:1,murals:2,cloths:3},
  market:{balconies:0,banners:2,altars:1,posters:2,plaques:1,brackets:1,signs:3,awnings:2,murals:1,cloths:3},
};

/** Door lintels with clear plaster either side, the natural place for a shopfront. */
function doorHeads(front:DistrictFacade){
  return front.openings
    .filter(o=>o.kind==='door'&&onPublicSide(front,o)&&o.width>=.9)
    .sort((a,b)=>a.x-b.x);
}

/**
 * Shop signs: one per frontage, hung square to the plaster on the pier beside the door,
 * so the board projects over the pavement at 2.6 m - clear of a shoulder at 1.75 m and
 * of the door leaf. A frontage with no door (a blank gable or a party wall) takes none.
 */
function dressShopSigns(props:InstancedProps,fronts:DistrictFacade[],limit=4){
  let placed=0;
  for(const front of fronts){
    const doors=doorHeads(front),width=(front.group.userData.frontageWidth as number|undefined)??0;
    if(!doors.length||placed>=limit)continue;
    const piers=front.openings.filter(o=>onPublicSide(front,o));
    for(const door of doors){
      const x=door.x+door.width/2+.42;
      if(width&&Math.abs(x)>width/2-.34)continue;
      if(!clearGap(piers,x,.30))continue;
      if(placed>=limit)return placed;
      placeShopSign(props,{parent:front.group,x,y:2.60,z:(front.faceZ??FACE)+COVER.poster,ry:0});
      placed++;break;
    }
  }
  return placed;
}

/**
 * Canvas awnings over the wider shop doors. The cloth's front edge is 30 cm below its
 * wall plate, so its lowest point is 2.14 m: above head height, below the sill of the
 * window above it.
 */
function dressAwnings(props:InstancedProps,fronts:DistrictFacade[],limit=3){
  let placed=0;
  for(const front of fronts){
    const doors=doorHeads(front).filter(o=>o.width>=1.05);
    for(const door of doors){
      if(door.top>2.75)continue;
      if(placed>=limit)return placed;
      placeAwning(props,{parent:front.group,x:door.x,y:Math.min(2.72,door.top+.14),z:(front.faceZ??FACE)+COVER.banner,ry:0});
      placed++;break;
    }
  }
  return placed;
}

/**
 * A talavera panel on a blank pier, kept to piers wider than the panel so it never
 * crosses a reveal. One per frontage at the very most.
 */
function dressTileMurals(props:InstancedProps,fronts:DistrictFacade[],limit=3){
  let placed=0;
  for(const front of fronts){
    const width=(front.group.userData.frontageWidth as number|undefined)??0;
    if(width<3.4)continue;
    const openings=front.openings.filter(o=>onPublicSide(front,o));
    const candidates=[-width*.34,width*.34,-width*.16,width*.16];
    for(const x of candidates){
      if(!clearGap(openings,x,.70))continue;
      if(placed>=limit)return placed;
      placeTileMural(props,{parent:front.group,x,y:1.62,z:(front.faceZ??FACE)+COVER.poster,ry:0});
      placed++;break;
    }
  }
  return placed;
}

/**
 * Papel picado and dyed cotton on ropes strung between the buildings over a lane. Drawn
 * from the district centre outward, in the gaps between frontages, at 2.55 m.
 */
export type ClothRun={x:number;y:number;z:number;ry?:number;width:number};
function dressCloths(props:InstancedProps,runs:ClothRun[],limit=3){
  return runs.slice(0,limit).reduce((placed,run)=>{
    placeHangingCloth(props,{parent:props.rootGroup,x:run.x,y:run.y,z:run.z,ry:run.ry??0,width:run.width});
    return placed+1;
  },0);
}

/**
 * Dress one district. `fronts` are the frontage groups the district builder already
 * created, each tagged with its width and openings by `tagFrontage`; `cloths` are the
 * lane crossings the builder measured itself. Returns the count placed per family,
 * for tests and audits.
 */
export function dressDistrict(props:InstancedProps,district:District,fronts:DistrictFacade[],cloths:ClothRun[]=[]){
  const budget=budgets[district];
  const counts={
    balconies:dressBalconies(props,fronts,budget.balconies),
    banners:dressBanners(props,fronts,budget.banners),
    altars:dressWindowAltars(props,fronts,budget.altars),
    posters:dressPosters(props,fronts,budget.posters),
    brackets:dressLanternBrackets(props,fronts,budget.brackets),
    signs:dressShopSigns(props,fronts,budget.signs),
    awnings:dressAwnings(props,fronts,budget.awnings),
    murals:dressTileMurals(props,fronts,budget.murals),
    cloths:dressCloths(props,cloths,budget.cloths),
    plaques:0,
  };
  // Civic plaques celebrate the district rather than a person: no names, no credits.
  for(const front of fronts.slice(0,budget.plaques)){
    const width=(front.group.userData.frontageWidth as number|undefined)??2.2,openings=front.openings.filter(o=>onPublicSide(front,o));
    for(const x of [width*.30,-width*.30]){
      if(!clearGap(openings,x,.36))continue;
      placePlaque(props,{parent:front.group,x,y:2.10,z:(front.faceZ??FACE)+COVER.plaque,ry:0,width:.62});
      counts.plaques++;break;
    }
  }
  return counts;
}

/**
 * Collect frontage groups a district builder already created (every `frontage()` call
 * tags its own group), optionally filtered by group name. Use this when a district's
 * elevations are already assembled and only the open-air ones should be dressed.
 */
export function collectFrontages(root:T.Object3D,near:RegExp,shadowed?:RegExp){
  const fronts:DistrictFacade[]=[];
  root.traverse(object=>{
    const width=object.userData.frontageWidth as number|undefined;
    if(typeof width!=='number'||!Array.isArray(object.userData.openings))return;
    if(shadowed&&shadowed.test(object.name))return;
    // A frontage group is often a small child of the house group that names the
    // elevation, so match the group's own name or any ancestor's.
    let named=false;
    for(let node:T.Object3D|null=object;node&&!named;node=node.parent)named=near.test(node.name);
    if(!named)return;
    fronts.push({group:object,openings:object.userData.openings as FacadeOpening[],faceZ:FACE});
  });
  return fronts;
}

/** Tag a frontage group with its width and cut openings so ornament can be placed on it. */
export function tagFrontage(group:T.Object3D,width:number,openings:FacadeOpening[]):DistrictFacade{
  group.userData.frontageWidth=width;
  group.userData.openings=openings.map(o=>({x:o.x,bottom:o.bottom,top:o.top,width:o.width,kind:o.kind,balcony:!!o.balcony}));
  return {group,openings:group.userData.openings as FacadeOpening[]};
}
