import * as T from 'three';
import {InstancedProps,propPiece,propTemplate} from './prop-instancing';
import {GOOD} from './market-goods';

const CART='side-street food cart', STEAM='warm cart steam puff', LIGHT='side-street festoon bulb';
const box=new T.BoxGeometry(1,1,1);
const cylinder=(r:number)=>new T.CylinderGeometry(r,r,1,8);
const sphere=new T.SphereGeometry(1,7,5);

/** Build cached, vertex-coloured cart parts once; placements are all instanced. */
function prepare(){
  propTemplate(CART,()=>{
    const p:T.BufferGeometry[]=[];
    // Hand-built timber pushcart, iron wheels and a shallow copper warmer.
    p.push(propPiece(box,'#70452e',0,.52,0,.92,.12,.58));
    p.push(propPiece(box,'#a87545',0,.695,0,.84,.23,.52));
    p.push(propPiece(box,'#d7ad70',0,.83,0,.90,.045,.58));
    p.push(propPiece(box,'#67422e',0,.35,-.30,.12,.43,.10));
    p.push(propPiece(box,'#67422e',0,.35,.30,.12,.43,.10));
    p.push(propPiece(box,'#67422e',0,.34,0,.12,.26,.10));
    p.push(propPiece(box,'#342d29',0,.21,0,.78,.04,.04));
    for(const x of [-.39,.39]){
      p.push(propPiece(cylinder(.20),'#342d29',x,.21,0,.045,.40,.40,0,0,Math.PI/2));
      p.push(propPiece(cylinder(.07),'#b99865',x,.21,0,.05,.40,.40,0,0,Math.PI/2));
    }
    p.push(propPiece(box,'#7e492b',0,.99625,-.04,.60,.2875,.42));
    p.push(propPiece(box,'#c88b4b',0,1.15,-.04,.64,.04,.46));
    // Metal pan and little stand.
    p.push(propPiece(cylinder(.25),'#4d4137',0,1.255,-.04,.28,.17,.28));
    p.push(propPiece(cylinder(.22),'#b8733e',0,1.37,-.04,.24,.08,.24));
    return p;
  });
  propTemplate(STEAM,()=>[
    propPiece(sphere,'#fff0c9',0,.10,0,.07,.13,.07),
    propPiece(sphere,'#ffe4ae',.045,.23,.01,.052,.10,.052),
    propPiece(sphere,'#fff4d5',-.035,.35,0,.035,.07,.035),
  ]);
  propTemplate(LIGHT,()=>[
    propPiece(sphere,'#ffd678',0,0,0,.075,.075,.075),
    propPiece(cylinder(.015),'#493b31',0,.10,0,.018,.13,.018),
  ]);
}

/** Add a pair of compact pan dulce / tamal carts and a warm festoon run to an alley. */
export function addSideStreetCarts(props:InstancedProps,streetY:number){
  prepare();
  // Carts sit at opposite alley edges, leaving a clear central pedestrian lane.
  const carts=[{x:34.2,z:-54.2,ry:Math.PI/2},{x:36.5,z:-42.5,ry:-Math.PI/2}];
  const cartY=streetY-(.21-.20*.40);
  for(const cart of carts){
    props.addWorld(CART,{...cart,y:cartY,s:1});
    // Pan dulce tray: baked loaves on the near end; the copper pan reads as a tamal steamer.
    props.addWorld(GOOD.breadTray,{x:cart.x,y:cartY+1.41,z:cart.z+.02,ry:cart.ry,s:.82});
    // Three fixed wisps make warm steam visible without a particle system or per-frame updates.
    for(let i=0;i<3;i++)props.addWorld(STEAM,{x:cart.x+Math.sin(i*2)*.09,y:cartY+1.52+i*.16,z:cart.z-.04,ry:i*.8,s:1-i*.12});
    // Vendor spot: a small crate/stool tucked at the handle side, not in the walkway.
    props.addWorld(GOOD.fruitCrate,{x:cart.x+.58,y:streetY,z:cart.z,ry:cart.ry,s:.48});
  }
  // One gently sagging string-light run over the side lane; bulbs are static and batched.
  const start={x:31.3,z:-51.8},end={x:39.3,z:-46.8};
  for(let i=0;i<11;i++){
    const t=i/10;
    props.addWorld(LIGHT,{x:start.x+(end.x-start.x)*t,y:3.65-.48*Math.sin(Math.PI*t),z:start.z+(end.z-start.z)*t,ry:t*2,s:i%2?.82:1});
  }
}
