import * as T from 'three';
import {InstancedProps} from './prop-instancing';
import {GOOD,candleTrayAt} from './market-goods';

/**
 * Where the goods go.
 *
 * Stall counter and shelf heights are taken from the two stall builders that own
 * them, so nothing floats and nothing sinks:
 *   objects.ts `marketStall`  counter board top 1.025 m, back shelves 1.275 / 1.725 m,
 *                             front beam 2.34 m (labels hang below it)
 *   lantern-quarter `stall`   counter board top 1.300 m
 * Local +z is the customer side in both.
 */

export type StallPlacement={
  name:string;
  parent:T.Object3D;
  width:number;
  counterTop:number;
  /** Local z of the counter line. */
  counterZ?:number;
  shelfZ?:number;
  shelfTops?:[number,number];
  /** Local y of the front awning beam, for hanging labels. */
  beamY?:number;
  beamZ?:number;
  /** How crowded the hand-placed stall already is: 0 leaves the counter alone. */
  counterRoom?:number;
  groundZ?:number;
  /** Local +z offset of a stall whose counter is not centred on its own origin. */
  zShift?:number;
};

const CANDLE_TRAY_WIDTH=.58;

/** Hanging price placards under a stall's front beam. Origin is the hook. */
function hangLabels(props:InstancedProps,stall:StallPlacement,count=2){
  const y=stall.beamY??2.34,z=(stall.beamZ??.76)-(stall.zShift??0);
  for(let i=0;i<count;i++){
    const t=count===1?0.5:(i+.5)/count;
    const x=-(stall.width*.40)+t*stall.width*.80;
    props.addOn(stall.parent,GOOD.hangingLabel,{x,y:y-.06,z,ry:0,s:.9});
  }
}

/** A produce basket, bread tray or candle board on the counter, kept clear of the aisle line. */
export function dressBreadStall(props:InstancedProps,stall:StallPlacement){
  const z=stall.counterZ??.42,y=stall.counterTop,groundZ=stall.groundZ??-.62;
  hangLabels(props,stall,3);
  // Warm candle boards at the serving corner: the chocolate stall sold candles too.
  candleTrayAt(props,stall.parent,stall.width*.30,y,z);
  candleTrayAt(props,stall.parent,-stall.width*.05,y,z+.16);
  // Fruit pyramids for the market trade, and a posy tied at each post.
  props.addOn(stall.parent,GOOD.fruitPile,{x:-stall.width*.30,y,z,s:.92});
  props.addOn(stall.parent,GOOD.skullCluster,{x:stall.width*.06,y,z:z+.12,s:.92,ry:.35});
  for(const side of [-1,1])props.addOn(stall.parent,GOOD.marigoldBunch,{x:side*(stall.width*.46),y:y+.10,z:z+.12,s:.9});
  // Ground stock behind the counter, out of the customer's side.
  props.addOn(stall.parent,GOOD.fruitCrate,{x:stall.width*.18,y:.02,z:groundZ,s:.95});
  props.addOn(stall.parent,GOOD.clayJars,{x:-stall.width*.22,y:.02,z:groundZ,s:.9,ry:.5});
  // A second course of loaves and a bread tray on the shelves behind the keeper.
  if(stall.shelfTops){
    props.addOn(stall.parent,GOOD.breadTray,{x:stall.width*.28,y:stall.shelfTops[1],z:stall.shelfZ??-.65,s:.9});
    props.addOn(stall.parent,GOOD.breadTray,{x:-stall.width*.28,y:stall.shelfTops[0],z:stall.shelfZ??-.65,s:.82,ry:.12});
  }
}

export function dressSkullStall(props:InstancedProps,stall:StallPlacement){
  const z=stall.counterZ??.42,y=stall.counterTop,groundZ=stall.groundZ??-.62;
  hangLabels(props,stall,2);
  // Skulls stay the headliner; the add-on goods are the candles and flowers that go with them.
  props.addOn(stall.parent,GOOD.candleCluster,{x:-stall.width*.36,y,z,s:1});
  props.addOn(stall.parent,GOOD.candleCluster,{x:stall.width*.36,y,z,s:1});
  props.addOn(stall.parent,GOOD.candleTray,{x:0,y,z:z+.16,s:.9});
  for(const side of [-1,1])props.addOn(stall.parent,GOOD.marigoldBunch,{x:side*(stall.width*.46),y:y+.02,z:z+.14,s:1});
  props.addOn(stall.parent,GOOD.fruitCrate,{x:stall.width*.24,y:.02,z:groundZ,s:.9});
  props.addOn(stall.parent,GOOD.clayJars,{x:-stall.width*.26,y:.02,z:groundZ,s:.85});
  if(stall.shelfTops){
    props.addOn(stall.parent,GOOD.skullRiser,{x:-stall.width*.28,y:stall.shelfTops[0],z:stall.shelfZ??-.65,s:.86});
    props.addOn(stall.parent,GOOD.skullRiser,{x:stall.width*.26,y:stall.shelfTops[1],z:stall.shelfZ??-.65,s:.72,ry:.25});
  }
}

export function dressPotteryStall(props:InstancedProps,stall:StallPlacement){
  const z=stall.counterZ??.42,y=stall.counterTop,groundZ=stall.groundZ??-.55;
  hangLabels(props,stall,2);
  props.addOn(stall.parent,GOOD.plateStack,{x:stall.width*.30,y,z,s:.9});
  props.addOn(stall.parent,GOOD.potteryGroup,{x:-stall.width*.30,y,z,s:1});
  props.addOn(stall.parent,GOOD.potteryGroup,{x:stall.width*.02,y,z:z+.16,s:.78,ry:.6});
  for(const side of [-1,1])props.addOn(stall.parent,GOOD.clayJars,{x:side*(stall.width*.52),y:.02,z:groundZ,s:.95});
  props.addOn(stall.parent,GOOD.fruitCrate,{x:0,y:.02,z:groundZ-.04,s:.85});
  props.addOn(stall.parent,GOOD.candleCluster,{x:0,y,z,s:.9});
  props.addOn(stall.parent,GOOD.marigoldBunch,{x:stall.width*.44,y:y+.02,z:z+.14,s:1});
}

/** The three open-air stalls of the Barrio de los Artesanos courtyard. */
export function dressArtisanStalls(props:InstancedProps,stalls:{
  bread:T.Object3D;skull:T.Object3D;pottery:T.Object3D;
}){
  dressBreadStall(props,{name:'Pan de muerto stall',parent:stalls.bread,width:2.6,counterTop:1.025,shelfTops:[1.275,1.725]});
  dressSkullStall(props,{name:'Calaveras stall',parent:stalls.skull,width:2.6,counterTop:1.025,shelfTops:[1.275,1.725]});
  dressPotteryStall(props,{name:'Barro y talavera stall',parent:stalls.pottery,width:2.6,counterTop:1.025,groundZ:-.60});
}

/**
 * The three lantern-market stalls hand-placed in lantern-quarter.ts. Their counter
 * board top is 1.300 m; the awning edge beam sits at 2.34 m, local z .84.
 */
export function dressLanternStalls(props:InstancedProps,stalls:T.Object3D[]){
  // Counter board top in lantern-quarter's own stall: y 1.300, board half-depth .52.
  // The centre line is kept for the stall's six existing pots and loaves; the new goods
  // use the two free ends and the clear front strip.
  const widths=[3.25,2.8,2.3];
  stalls.forEach((parent,index)=>{
    const width=widths[index]??2.6,y=1.300;
    const stall:StallPlacement={name:`Lantern market stall ${index+1}`,parent,width,counterTop:y,counterZ:0,beamY:2.30,beamZ:.80,zShift:.36,groundZ:-.36};
    hangLabels(props,stall,2);
    // Fruit pyramids, bread trays and candle boards on the free counter ends.
    props.addOn(parent,GOOD.fruitPile,{x:-width*.40,y,z:.36,s:.92});
    props.addOn(parent,GOOD.fruitPile,{x:width*.40,y,z:.36,s:.88});
    props.addOn(parent,GOOD.breadTray,{x:-width*.40,y,z:-.30,s:.9});
    props.addOn(parent,GOOD.breadTray,{x:width*.40,y,z:-.30,s:.86,ry:.1});
    props.addOn(parent,GOOD.candleCluster,{x:width*.22,y,z:.36,s:.92});
    props.addOn(parent,GOOD.candleCluster,{x:-width*.22,y,z:.36,s:.92});
    // Ground stock at the back of the stall, behind the keeper's legs.
    props.addOn(parent,GOOD.fruitCrate,{x:-width*.36,y:.02,z:-.62,s:.9});
    props.addOn(parent,GOOD.clayJars,{x:width*.38,y:.02,z:-.64,s:.85});
    props.addOn(parent,GOOD.clayJars,{x:0,y:.02,z:-.70,s:.8,ry:.6});
  });
}

/** A serving table dressed with fruit, bread and candles. Built for the plazuela food court. */
export function dressServingTable(props:InstancedProps,parent:T.Object3D,top:number,width:number,spots:number[]){
  spots.forEach((x,index)=>{
    const key=[GOOD.fruitPile,GOOD.breadTray,GOOD.candleTray,GOOD.plateStack][index%4];
    props.addOn(parent,key,{x,y:top,z:0,s:.95,ry:index*.7});
  });
  props.addOn(parent,GOOD.hangingLabel,{x:-width*.30,y:top+1.05,z:.42,s:.9});
  props.addOn(parent,GOOD.hangingLabel,{x:width*.30,y:top+1.05,z:.42,s:.9});
}

/**
 * A shop counter inside a superstore: goods laid out ready for sale along its length.
 * `span` is the counter width and `rows` how many items deep; `z` is the local centre
 * line of the free part of the counter board.
 */
export function dressShopCounter(props:InstancedProps,parent:T.Object3D,top:number,span:number,kind:'pottery'|'alebrije'|'luthier',depth=1,rows=1,z=0,centreX=0){
  const items=kind==='pottery'?[GOOD.potteryGroup,GOOD.plateStack,GOOD.candleCluster,GOOD.candleTray]
    :kind==='alebrije'?[GOOD.candleCluster,GOOD.plateStack,GOOD.marigoldBunch]
      :[GOOD.candleTray,GOOD.plateStack,GOOD.candleCluster];
  let index=0;
  for(let row=0;row<rows;row++)for(let slot=0;slot<depth;slot++){
    const key=items[index%items.length];
    const t=depth===1?0.5:(slot+.5)/depth;
    const rowZ=rows===1?z:z+(row-(rows-1)/2)*.19;
    props.addOn(parent,key,{x:centreX-span/2+t*span,y:top,z:rowZ,s:.86,ry:index*1.1});
    index++;
  }
}

export function finishGoods(props:InstancedProps){
  return props.flush();
}

export type GoodsSummary={instances:number;batches:number};
export function summariseGoods(props:InstancedProps):GoodsSummary{
  return {instances:props.instanceCount,batches:props.templateCount};
}
