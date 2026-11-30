/**
 * The bridge model behind "The Night the Bridge Forgot" (Task Sheet 2).
 *
 * The six functions are NOT restated here. They are read from
 * `graphSegments` (src/learning-trail.mjs) and `routeFunctions`
 * (src/academics/route-graph.mjs), the same data the academic route, the
 * printable Task Sheet and the tests use. This module only adds what a game
 * needs on top of the maths: a surveyed plan (piers, apexes), the player's
 * editable spans, and checks that compare the two.
 *
 * Everything here is pure: no DOM, no three.js, no time. `tests/maths3d-game.test.mjs`
 * exercises it directly.
 */
import {graphSegments} from '../learning-trail.mjs';
import {routeFunctions,routePoints} from '../academics/route-graph.mjs';

export const TOTAL_SPAN=24;
export const START=[0,0];
export const GOAL=[24,2];
export const TOLERANCE=1e-6;
export const SHAPES=['line','arch'];
export const WIDTHS=[3,4,5];
export const SLOPE_STEP=0.05;
export const SLOPE_MIN=-1;
export const SLOPE_MAX=1;
export const CURVE_STEP=0.05;
export const CURVE_MIN=-1.2;
export const CURVE_MAX=0.1;
/** How far an apex may sit from the start of its span, in metres. */
export const APEX_OFFSETS=[1.5,2,2.5];
/** A step in deck height bigger than this, between 5 cm of walking, is a stumble. */
export const STUMBLE_HEIGHT=0.25;
export const CROSSING_STEP=0.05;

/** The six surveyed piers: x and the height the plan gives them. */
export const PIERS=routePoints.map(([x,y],index)=>({index,x,y}));

const round=(n,digits=6)=>Number(n.toFixed(digits));

function lineFit(segment){
  const rise=segment.at(segment.hi)-segment.at(segment.lo);
  const run=segment.hi-segment.lo;
  const m=rise/run;
  return {m:round(m),b:round(segment.at(segment.lo)-m*segment.lo)};
}

function archFit(segment){
  // Every arch on the Task Sheet has its apex at the middle of its span.
  const h=(segment.lo+segment.hi)/2;
  const k=segment.at(h);
  const a=(segment.at(segment.lo)-k)/((segment.lo-h)**2);
  return {h:round(h),k:round(k),a:round(a)};
}

/**
 * What the survey asks for, per span. `at` is the Task Sheet function itself,
 * so the game and the sheet cannot disagree.
 */
export const SPAN_TARGETS=graphSegments.map((segment,index)=>{
  const sheet=routeFunctions[index];
  if(!sheet) throw new Error(`No Task Sheet entry for span ${index+1}`);
  const shape=segment.kind==='parabola'?'arch':'line';
  const fit=shape==='line'?lineFit(segment):archFit(segment);
  return Object.freeze({
    index,
    id:segment.id,
    shape,
    lo:segment.lo,
    hi:segment.hi,
    width:segment.hi-segment.lo,
    at:segment.at,
    equation:sheet.equation,
    domain:sheet.domain,
    range:sheet.range,
    work:sheet.work,
    kind:segment.kind,
    portLeft:round(segment.at(segment.lo)),
    portRight:round(segment.at(segment.hi)),
    slope:shape==='line'?fit.m:null,
    intercept:shape==='line'?fit.b:null,
    apex:shape==='arch'?{h:fit.h,k:fit.k,offset:fit.h-segment.lo,a:fit.a}:null,
  });
});

export const SPAN_COUNT=SPAN_TARGETS.length;

/**
 * How far a perspective camera must sit from its target for a box of the given
 * half-size to fit inside the frustum. The 3D view uses this so the whole
 * bridge is framed on a 1366×768 laptop and a 1920×1080 screen alike, and so a
 * narrower window or panel widens the shot instead of cropping the ends.
 */
export function fitDistance({fov,aspect,halfWidth,halfHeight,margin=1.1}){
  if(!(fov>0)||!Number.isFinite(aspect)||aspect<=0) return 0;
  const vFov=fov*Math.PI/180;
  const hFov=2*Math.atan(Math.tan(vFov/2)*Math.max(aspect,0.2));
  const byWidth=halfWidth/Math.tan(hFov/2);
  const byHeight=halfHeight/Math.tan(vFov/2);
  return Math.max(byWidth,byHeight)*margin;
}

/** Number formatting shared by the UI, the 3D labels and the tests. */
export function fmt(value,digits=2){
  const rounded=Math.abs(value)<1e-9?0:Number(value.toFixed(digits));
  const sign=rounded<0?'\u2212':'';
  const body=Math.abs(rounded).toFixed(digits).replace(/\.?0+$/,'');
  return `${sign}${body===''?'0':body}`;
}

export function equationOf(shape,{slope,intercept,apex,curve}={}){
  if(shape==='line'){
    const b=intercept??0;
    if(Math.abs(b)<1e-9) return `y = ${fmt(slope)}x`;
    return `y = ${fmt(slope)}x ${b>0?'+':'\u2212'} ${fmt(Math.abs(b))}`;
  }
  // The sheet writes arches as y = a(x - h)^2 + k, so the game writes them that way too.
  const a=curve??0;
  const k=apex?.k??0;
  const h=apex?.h??0;
  if(Math.abs(a)<1e-9) return `y = ${fmt(k)}`;
  const aTerm=`${a<0?'\u2212':'+'}${fmt(Math.abs(a))}(x \u2212 ${fmt(h)})\u00b2`.replace(/^\+/,'');
  const kTerm=Math.abs(k)<1e-9?'':k>0?` + ${fmt(k)}`:` \u2212 ${fmt(Math.abs(k))}`;
  return `y = ${aTerm}${kTerm}`;
}

/** The apex candidate heights are facts of the plan, read from the Task Sheet curve. */
export function apexCandidate(target,offset){
  const h=target.lo+offset;
  return {h:round(h),k:round(target.at(h))};
}

/** A fresh, unsealed span with deliberately wrong starting numbers. */
export function createSpan(index){
  const target=SPAN_TARGETS[index];
  if(!target) throw new Error(`Unknown span ${index}`);
  return {
    index,
    shape: 'line',
    width: 4,
    slope: 0.25,
    curve: -0.25,
    apexOffset: 2,
    sealed: false,
  };
}

export function createBridge(){
  return {
    spans: SPAN_TARGETS.map(target=>createSpan(target.index)),
    active: 0,
    won: false,
    attempts: 0,
    crossings: 0,
  };
}

/** Geometry of the player's current span. Lines always start on the left pier. */
export function buildSpan(span){
  const target=SPAN_TARGETS[span.index];
  const lo=target.lo;
  const hi=round(lo+span.width);
  const pierY=PIERS[span.index].y;
  if(span.shape==='line'){
    const m=span.slope;
    const b=round(pierY-m*lo);
    return {
      shape:'line',lo,hi,width:span.width,slope:m,intercept:b,pierY,
      apex:null,
      at:(x)=>m*x+b,
      equation:equationOf('line',{slope:m,intercept:b}),
      domain:`${fmt(lo)} \u2264 x \u2264 ${fmt(hi)}`,
    };
  }
  const candidate=apexCandidate(target,span.apexOffset);
  const a=span.curve;
  return {
    shape:'arch',lo,hi,width:span.width,slope:null,intercept:null,pierY,
    apex:{...candidate,offset:span.apexOffset,a},
    at:(x)=>candidate.k+a*(x-candidate.h)**2,
    equation:equationOf('arch',{apex:candidate,curve:a}),
    domain:`${fmt(lo)} \u2264 x \u2264 ${fmt(hi)}`,
  };
}

/**
 * Does this span answer the survey? Checks are framed as landmarks the
 * player can see, not as an opaque "wrong".
 */
export function checkSpan(span){
  const target=SPAN_TARGETS[span.index];
  const curve=buildSpan(span);
  const checks=[];
  const add=(id,ok,label,detail)=>checks.push({id,ok,label,detail});

  add('shape',curve.shape===target.shape,
    target.shape==='line'?'A straight span':'A hanging arch',
    curve.shape===target.shape
      ?(target.shape==='line'?'The plan draws a straight line here.':'The plan draws a hanging arch here.')
      :(target.shape==='line'
        ?`The plan draws a straight line here, not an arch.`
        :`The plan draws a hanging arch here, not a straight line.`));

  add('domain',span.width===target.width,
    `Reaches ${fmt(target.width)} m across`,
    span.width===target.width
      ?`The gap between these piers is ${fmt(target.width)} m.`
      :`The piers are ${fmt(target.width)} m apart; this span covers ${fmt(span.width)} m, so ${fmt(Math.abs(target.width-span.width))} m of the gap is still open.`);

  add('left',Math.abs(curve.at(target.lo)-target.portLeft)<=TOLERANCE,
    `Left end at ${fmt(target.portLeft)} m`,
    `Your span meets the left pier at ${fmt(curve.at(target.lo))} m. The plan marks ${fmt(target.portLeft)} m.`);

  if(span.width===target.width){
    add('right',Math.abs(curve.at(target.hi)-target.portRight)<=TOLERANCE,
      `Right end at ${fmt(target.portRight)} m`,
      `Your span reaches the right pier at ${fmt(curve.at(target.hi))} m. The plan marks ${fmt(target.portRight)} m.`);
  }else{
    add('right',false,`Right end at ${fmt(target.portRight)} m`,
      `Your span ends in mid-air at x = ${fmt(target.lo+span.width)}, ${fmt(Math.abs(target.width-span.width))} m before the right pier.`);
  }

  if(target.shape==='arch'){
    const apex=curve.apex;
    const ok=!!apex
      &&Math.abs(apex.h-target.apex.h)<=TOLERANCE
      &&Math.abs(apex.k-target.apex.k)<=TOLERANCE;
    add('apex',ok,
      `Apex at (${fmt(target.apex.h)}, ${fmt(target.apex.k)})`,
      ok
        ?'The apex sits on the surveyed mark.'
        :apex
          ?`Your apex sits at (${fmt(apex.h)}, ${fmt(apex.k)}). The survey marks (${fmt(target.apex.h)}, ${fmt(target.apex.k)}).`
          :`A straight span has no apex. The survey marks one at (${fmt(target.apex.h)}, ${fmt(target.apex.k)}).`);
  }

  const ok=checks.every(check=>check.ok);
  return {
    index:span.index,
    ok,
    checks,
    curve,
    target,
    message: ok
      ?`Span ${span.index+1} answers the survey: ${curve.equation} on ${curve.domain}.`
      :checks.filter(check=>!check.ok).map(check=>check.detail).join(' '),
  };
}

/** Check every span, then the joins where the deck meets a pier. */
export function bridgeReport(bridge){
  const spans=bridge.spans.map(checkSpan);
  const joins=[];
  for(let i=0;i<SPAN_COUNT-1;i++){
    const left=bridge.spans[i];
    const right=bridge.spans[i+1];
    const x=PIERS[i+1].x;
    const leftCurve=buildSpan(left);
    const rightCurve=buildSpan(right);
    const leftY=Math.abs(leftCurve.hi-x)<1e-9?leftCurve.at(x):null;
    const rightY=rightCurve.at(rightCurve.lo);
    joins.push({
      index:i,
      x,
      leftY,
      rightY,
      gap:leftY===null?null:round(rightY-leftY),
      ok:leftY!==null&&Math.abs(rightY-leftY)<=TOLERANCE,
      leftSealed:left.sealed,
      rightSealed:right.sealed,
    });
  }
  const sealed=bridge.spans.filter(span=>span.sealed).length;
  const valid=spans.filter(span=>span.ok).length;
  return {
    spans,joins,sealed,valid,
    totalSealed:sealed===SPAN_COUNT,
    allValid:valid===SPAN_COUNT,
    everySealedValid:bridge.spans.every((span,i)=>span.sealed&&spans[i].ok),
    solved:bridge.spans.every((span,i)=>span.sealed&&spans[i].ok)
      &&joins.every(join=>join.ok),
  };
}

/**
 * Walk the deck that currently exists, from x = 0 to x = 24.
 * Returns the walkable path, where it breaks (if it does) and why.
 */
export function crossBridge(bridge){
  const path=[];
  let stopX=null;
  let reason='';
  let spanIndex=null;
  let last=0;
  for(let x=0;x<=TOTAL_SPAN+1e-9;x=round(x+CROSSING_STEP,6)){
    let found=null;
    for(const span of bridge.spans){
      const curve=buildSpan(span);
      if(x>=curve.lo-1e-9&&x<=curve.hi+1e-9){
        if(!span.sealed){found=null;break;}
        found={span,curve};
        break;
      }
    }
    if(!found){
      stopX=x;
      spanIndex=bridge.spans.findIndex(span=>{
        const curve=buildSpan(span);
        return x>=curve.lo-1e-9&&x<=curve.hi+1e-9;
      });
      reason=`The deck runs out at x = ${fmt(x)}. Seal the span that covers it.`;
      break;
    }
    const y=found.curve.at(x);
    if(!Number.isFinite(y)){
      stopX=x;reason=`There is no deck at x = ${fmt(x)}.`;break;
    }
    if(path.length&&Math.abs(y-path[path.length-1][1])>STUMBLE_HEIGHT){
      stopX=x;
      spanIndex=found.span.index;
      reason=`The deck jumps ${fmt(Math.abs(y-path[path.length-1][1]))} m at x = ${fmt(x)}. Two spans do not meet.`;
      break;
    }
    path.push([round(x,6),round(y,6)]);
    last=x;
  }
  if(stopX===null&&path.length){
    const end=path[path.length-1];
    if(Math.abs(end[0]-TOTAL_SPAN)>1e-6){
      stopX=end[0];reason=`The deck stops at x = ${fmt(end[0])}, short of the far pier.`;
    }else if(Math.abs(end[1]-GOAL[1])>1e-6){
      stopX=end[0];reason=`The deck reaches the far pier at ${fmt(end[1])} m, not ${fmt(GOAL[1])} m.`;
    }
  }
  const ok=stopX===null&&path.length>0&&Math.abs(path[path.length-1][0]-TOTAL_SPAN)<1e-6;
  return {
    ok,
    path,
    stopX:ok?TOTAL_SPAN:stopX,
    reachedX:last,
    reason:ok?`The procession crossed from (0, 0) to (24, 2).`:reason,
    spanIndex,
  };
}

/** Persisted progress: sealed span re-open state, kept out of the maths. */
export function serializeBridge(bridge){
  return {
    version:1,
    won:!!bridge.won,
    spans:bridge.spans.map(span=>({
      i:span.index,shape:span.shape,width:span.width,slope:span.slope,
      curve:span.curve,apexOffset:span.apexOffset,sealed:span.sealed,
    })),
  };
}

export function hydrateBridge(saved){
  const bridge=createBridge();
  if(!saved||saved.version!==1||!Array.isArray(saved.spans)) return bridge;
  for(const entry of saved.spans){
    const span=bridge.spans[entry.i];
    if(!span) continue;
    if(SHAPES.includes(entry.shape)) span.shape=entry.shape;
    if(WIDTHS.includes(entry.width)) span.width=entry.width;
    if(Number.isFinite(entry.slope)) span.slope=Math.min(SLOPE_MAX,Math.max(SLOPE_MIN,entry.slope));
    if(Number.isFinite(entry.curve)) span.curve=Math.min(CURVE_MAX,Math.max(CURVE_MIN,entry.curve));
    if(APEX_OFFSETS.includes(entry.apexOffset)) span.apexOffset=entry.apexOffset;
    span.sealed=!!entry.sealed;
  }
  bridge.won=!!saved.won&&bridge.spans.every(span=>span.sealed);
  return bridge;
}
