import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {graphSegments} from '../src/learning-trail.mjs';
import {
  SPAN_TARGETS, SPAN_COUNT, PIERS, TOTAL_SPAN, START, GOAL, STUMBLE_HEIGHT,
  createBridge, buildSpan, checkSpan, bridgeReport, crossBridge, fmt,
  serializeBridge, hydrateBridge, apexCandidate, fitDistance, WIDTHS, APEX_OFFSETS,
} from '../src/maths3d/path.mjs';

/** Task Sheet 2, written out by hand so the game cannot quietly change it. */
const TASK_SHEET=[
  {equation:'y = 0.5x',domain:'0 ≤ x ≤ 4',range:'0 ≤ y ≤ 2',kind:'line',ports:[0,2]},
  {equation:'y = −0.5(x − 6)² + 4',domain:'4 ≤ x ≤ 8',range:'2 ≤ y ≤ 4',kind:'parabola',ports:[2,2]},
  {equation:'y = −0.25x + 4',domain:'8 ≤ x ≤ 12',range:'1 ≤ y ≤ 2',kind:'line',ports:[2,1]},
  {equation:'y = −0.5(x − 14)² + 3',domain:'12 ≤ x ≤ 16',range:'1 ≤ y ≤ 3',kind:'parabola',ports:[1,1]},
  {equation:'y = 0.25x − 3',domain:'16 ≤ x ≤ 20',range:'1 ≤ y ≤ 2',kind:'line',ports:[1,2]},
  {equation:'y = −0.5(x − 22)² + 4',domain:'20 ≤ x ≤ 24',range:'2 ≤ y ≤ 4',kind:'parabola',ports:[2,2]},
];

function solvedBridge(){
  const bridge=createBridge();
  for(const span of bridge.spans){
    const target=SPAN_TARGETS[span.index];
    span.shape=target.shape;
    span.width=target.width;
    if(target.shape==='line') span.slope=target.slope;
    else { span.apexOffset=target.apex.offset; span.curve=target.apex.a; }
    span.sealed=true;
  }
  return bridge;
}

const samples=(at,lo,hi,count=41)=>Array.from({length:count},(_,i)=>lo+(hi-lo)*i/(count-1)).map(x=>[x,at(x)]);
const near=(a,b,tolerance=1e-9)=>Math.abs(a-b)<=tolerance;

test('Task Sheet 2: six functions with the exact equations, domains and ranges',()=>{
  assert.equal(SPAN_COUNT,6);
  assert.equal(SPAN_TARGETS.length,TASK_SHEET.length);
  SPAN_TARGETS.forEach((target,index)=>{
    const sheet=TASK_SHEET[index];
    assert.equal(target.equation,sheet.equation,`span ${index+1} equation`);
    assert.equal(target.domain,sheet.domain,`span ${index+1} domain`);
    assert.equal(target.range,sheet.range,`span ${index+1} range`);
    assert.equal(target.kind,sheet.kind);
    assert.equal(target.shape,sheet.kind==='parabola'?'arch':'line');
    assert.equal(target.portLeft,sheet.ports[0]);
    assert.equal(target.portRight,sheet.ports[1]);
    assert.equal(target.width,4);
    assert.equal(target.id,index+1);
  });
});

test('the domains tile 0 to 24 without gaps or overlaps, from (0,0) to (24,2)',()=>{
  assert.deepEqual(START,[0,0]);
  assert.deepEqual(GOAL,[24,2]);
  assert.equal(SPAN_TARGETS[0].lo,0);
  assert.equal(SPAN_TARGETS.at(-1).hi,TOTAL_SPAN);
  SPAN_TARGETS.forEach((target,index)=>{
    assert.equal(target.hi-target.lo,target.width);
    if(index>0) assert.equal(target.lo,SPAN_TARGETS[index-1].hi,`span ${index+1} starts where span ${index} ends`);
  });
  assert.equal(SPAN_TARGETS[0].at(0),0);
  assert.equal(SPAN_TARGETS.at(-1).at(24),2);
});

test('every shared pier carries one height, which is the height the survey marks',()=>{
  PIERS.forEach((pier,index)=>{
    assert.equal(pier.x,index*4);
    assert.equal(pier.y,[0,2,2,1,1,2,2][index]);
    if(index>0&&index<SPAN_COUNT){
      const left=SPAN_TARGETS[index-1];
      const right=SPAN_TARGETS[index];
      assert.ok(near(left.at(pier.x),right.at(pier.x),1e-12),`heights meet at x = ${pier.x}`);
      assert.ok(near(left.at(pier.x),pier.y,1e-12));
    }
  });
});

test('the game reads the same functions the academic route walks',()=>{
  SPAN_TARGETS.forEach((target,index)=>{
    const segment=graphSegments[index];
    assert.equal(segment.id,target.id);
    assert.equal(segment.lo,target.lo);
    assert.equal(segment.hi,target.hi);
    for(const [x,y] of samples(segment.at,target.lo,target.hi,9)){
      assert.equal(target.at(x),y);
    }
  });
});

test('each span reduces to the slope or the apex the sheet works out',()=>{
  assert.deepEqual(SPAN_TARGETS.map(target=>target.slope),[0.5,null,-0.25,null,0.25,null]);
  assert.deepEqual(SPAN_TARGETS.filter(target=>target.shape==='line').map(target=>target.intercept),[0,4,-3]);
  assert.deepEqual(SPAN_TARGETS.filter(target=>target.shape==='arch').map(target=>[target.apex.h,target.apex.k,target.apex.a]),[[6,4,-0.5],[14,3,-0.5],[22,4,-0.5]]);
  SPAN_TARGETS.forEach((target,index)=>{
    const span=createBridge().spans[index];
    span.shape=target.shape;
    span.width=target.width;
    if(target.shape==='line') span.slope=target.slope;
    else { span.apexOffset=target.apex.offset; span.curve=target.apex.a; }
    const curve=buildSpan(span);
    for(const [x,y] of samples(target.at,target.lo,target.hi,17)){
      assert.ok(near(curve.at(x),y,1e-9),`span ${index+1} reproduces the function at x = ${x}`);
    }
    assert.equal(curve.equation,target.equation);
    assert.equal(curve.domain,target.domain);
  });
});

test('the range printed on the sheet is the real minimum and maximum of the span',()=>{
  const parse=text=>{
    const match=text.match(/([−-]?\d+(?:\.\d+)?)\s*≤\s*y\s*≤\s*([−-]?\d+(?:\.\d+)?)/);
    assert.ok(match,`range "${text}" is written as an inequality`);
    return [Number(match[1].replace('−','-')),Number(match[2].replace('−','-'))];
  };
  SPAN_TARGETS.forEach(target=>{
    const [low,high]=parse(target.range);
    const values=samples(target.at,target.lo,target.hi,2001).map(([,y])=>y);
    assert.ok(near(Math.min(...values),low,0.01),`${target.id} minimum`);
    assert.ok(near(Math.max(...values),high,0.01),`${target.id} maximum`);
  });
});

test('the wrong shape, reach or number is reported, and every message is usable',()=>{
  const span=createBridge().spans[0];
  span.slope=0.4;
  let check=checkSpan(span);
  assert.equal(check.ok,false);
  assert.equal(check.checks.find(entry=>entry.id==='right').ok,false);
  assert.match(check.checks.find(entry=>entry.id==='right').detail,/1\.6 m/);

  span.slope=0.5;
  span.width=3;
  check=checkSpan(span);
  assert.equal(check.checks.find(entry=>entry.id==='domain').ok,false);
  assert.match(check.checks.find(entry=>entry.id==='domain').detail,/1 m of the gap is still open/);
  assert.equal(check.ok,false);

  const arch=createBridge().spans[1];
  arch.shape='arch';
  arch.curve=-0.5;
  arch.apexOffset=1.5;
  check=checkSpan(arch);
  assert.equal(check.checks.find(entry=>entry.id==='apex').ok,false);
  assert.equal(check.ok,false);
  assert.match(check.checks.find(entry=>entry.id==='apex').detail,/survey marks \(6, 4\)/);

  const straight=createBridge().spans[1];
  check=checkSpan(straight);
  assert.equal(check.ok,false);
  assert.equal(check.checks.find(entry=>entry.id==='apex').detail,'A straight span has no apex. The survey marks one at (6, 4).');

  for(const entry of check.checks){
    assert.ok(entry.detail.length>8,`${entry.id} explains itself`);
    assert.ok(entry.label.length>3);
    assert.doesNotMatch(entry.detail,/undefined|NaN/);
  }
});

test('exactly one combination of shape, reach and numbers satisfies each span',()=>{
  const slopes=[]; for(let step=-20;step<=20;step++) slopes.push(+(step*0.05).toFixed(2));
  const curves=[]; for(let step=-24;step<=2;step++) curves.push(+(step*0.05).toFixed(2));
  SPAN_TARGETS.forEach(target=>{
    const span=createBridge().spans[target.index];
    const winners=[];
    for(const shape of ['line','arch']){
      for(const width of WIDTHS){
        if(shape==='line'){
          for(const slope of slopes) winners.push({shape,width,slope,ok:checkSpan({...span,shape,width,slope}).ok});
        }else{
          for(const apexOffset of APEX_OFFSETS){
            for(const curve of curves) winners.push({shape,width,apexOffset,curve,ok:checkSpan({...span,shape,width,apexOffset,curve}).ok});
          }
        }
      }
    }
    const passing=winners.filter(entry=>entry.ok);
    assert.equal(passing.length,1,`span ${target.index+1} has a single solution`);
    assert.equal(passing[0].width,target.width);
    assert.equal(passing[0].shape,target.shape);
  });
});

test('a correct build crosses from (0,0) to (24,2) along the Task Sheet functions',()=>{
  const bridge=solvedBridge();
  const report=bridgeReport(bridge);
  assert.equal(report.solved,true);
  assert.equal(report.valid,6);
  assert.equal(report.sealed,6);
  assert.ok(report.joins.every(join=>join.ok&&join.gap===0));

  const crossing=crossBridge(bridge);
  assert.equal(crossing.ok,true);
  assert.equal(crossing.stopX,24);
  assert.deepEqual(crossing.path[0],[0,0]);
  assert.deepEqual(crossing.path.at(-1),[24,2]);
  assert.match(crossing.reason,/crossed/);

  for(let i=1;i<crossing.path.length;i++){
    const [x,y]=crossing.path[i];
    const [previousX,previousY]=crossing.path[i-1];
    assert.ok(x>previousX,'the procession always moves forward');
    assert.ok(Math.abs(y-previousY)<=STUMBLE_HEIGHT,'the deck never jumps');
    const target=SPAN_TARGETS.find(entry=>x>=entry.lo-1e-9&&x<=entry.hi+1e-9);
    assert.ok(near(target.at(x),y,1e-6),`the deck follows the function at x = ${x}`);
  }
});

test('an unfinished or wrong bridge is refused, at the place it fails',()=>{
  const open=createBridge();
  const stopped=crossBridge(open);
  assert.equal(stopped.ok,false);
  assert.equal(stopped.stopX,0);
  assert.match(stopped.reason,/runs out/);

  const partial=createBridge();
  Object.assign(partial.spans[0],{slope:0.5,sealed:true});
  Object.assign(partial.spans[1],{shape:'arch',apexOffset:2,curve:-0.5,sealed:true});
  const atGap=crossBridge(partial);
  assert.equal(atGap.ok,false);
  assert.ok(Math.abs(atGap.stopX-8.05)<1e-9,'the procession halts one step past the last pier');
  assert.match(atGap.reason,/runs out at x = 8/);

  const wrongSlope=solvedBridge();
  wrongSlope.spans[0].slope=0.4;
  const jump=crossBridge(wrongSlope);
  assert.equal(jump.ok,false);
  assert.equal(jump.spanIndex,1);
  assert.match(jump.reason,/jumps 0\.5 m at x = 4/);

  const overshoot=solvedBridge();
  overshoot.spans[2].width=5;
  const beyond=crossBridge(overshoot);
  assert.equal(beyond.ok,false);
  assert.match(beyond.reason,/jumps/);
});

test('progress survives a reload, and nonsense in storage is ignored',()=>{
  const bridge=solvedBridge();
  bridge.won=true;
  const saved=serializeBridge(bridge);
  const restored=hydrateBridge(saved);
  assert.equal(bridgeReport(restored).solved,true);
  assert.equal(restored.won,true);

  const partial=createBridge();
  partial.spans[0].sealed=true;
  const half=hydrateBridge({...serializeBridge(partial),won:true});
  assert.equal(half.won,false,'a half-built bridge is not a completed Task Sheet');

  const junk=hydrateBridge({version:1,spans:[{i:0,shape:'spiral',width:99,slope:12,curve:-9,apexOffset:7,sealed:true}]});
  assert.equal(junk.spans[0].shape,'line');
  assert.equal(junk.spans[0].width,4);
  assert.ok(junk.spans[0].slope<=1);
  assert.ok(junk.spans[0].curve>=-1.2);
  assert.equal(junk.spans[0].apexOffset,2);
  assert.equal(hydrateBridge(null).spans.length,6);
  assert.equal(hydrateBridge('nonsense').spans.length,6);
});

test('numbers are written the way the Task Sheet writes them',()=>{
  assert.equal(fmt(0),'0');
  assert.equal(fmt(0.5),'0.5');
  assert.equal(fmt(-0.25),'−0.25');
  assert.equal(fmt(2),'2');
  assert.equal(fmt(-3),'−3');
  assert.equal(fmt(1.005),'1');
  assert.equal(fmt(-0.0000001),'0');
  const apex=apexCandidate(SPAN_TARGETS[1],2);
  assert.deepEqual(apex,{h:6,k:4});
});

test('the page is wired to the 3D game, with the 2D view only as a fallback',()=>{
  const html=readFileSync(new URL('../maths-3d.html',import.meta.url),'utf8');
  assert.match(html,/src="\/src\/maths3d\/main\.ts"/);
  assert.match(html,/id="mg-canvas"/);
  assert.match(html,/id="mg-panel-body"/);
  assert.match(html,/id="mg-live" role="status" aria-live="polite"/);
  assert.match(html,/class="mg-skip" href="#mg-workbench"/);
  assert.match(html,/id="mg-crossing-status"/);
  assert.match(html,/id="mg-fallback-host"[^>]*hidden/);
  assert.match(html,/<\/noscript>/);
  assert.doesNotMatch(html,/<iframe/i,'the standalone 2D bridge is not embedded in the game page');

  const vite=readFileSync(new URL('../vite.config.ts',import.meta.url),'utf8');
  assert.match(vite,/maths3d:resolve\(__dirname,'maths-3d\.html'\)/);

  const game=readFileSync(new URL('../src/maths3d/game.ts',import.meta.url),'utf8');
  assert.match(game,/createBridgeFallback/);
  assert.match(game,/if \(!view\) \{\s*\n\s*view = createBridgeFallback\(fallbackHost\);/,'the 2D view only mounts when the 3D scene cannot start');
  assert.match(game,/aria-pressed/);
});

test('the whole game can be played: choose, seal, cross, and read the Task Sheet back',async()=>{
  const {JSDOM}=await import('jsdom');
  const {sourceURL}=await import('./helpers/source-loader.mjs');
  const html=readFileSync(new URL('../maths-3d.html',import.meta.url),'utf8');
  const dom=new JSDOM(html,{url:'https://school.test/maths-3d.html',pretendToBeVisual:true});
  const {window}=dom;
  window.localStorage.setItem('dde.maths3d.settings.v1',JSON.stringify({view:'2d',motion:false,sound:false,plan:true}));
  const descriptors=Object.getOwnPropertyDescriptors(globalThis);
  for(const [key,value] of Object.entries({
    window, document:window.document, localStorage:window.localStorage,
    HTMLElement:window.HTMLElement, Event:window.Event, Node:window.Node,
  })) Object.defineProperty(globalThis,key,{configurable:true,value});

  try{
    const url=await sourceURL(fileURLToPath(new URL('../src/maths3d/game.ts',import.meta.url)));
    const {mountBridgeGame}=await import(url);
    mountBridgeGame(window.document.getElementById('maths-app'));

    const query=selector=>window.document.querySelector(selector);
    const queryAll=selector=>window.document.querySelectorAll(selector);
    const click=selector=>{const node=query(selector);assert.ok(node,`missing ${selector}`);node.click();};
    const setRange=(id,value)=>{const input=window.document.getElementById(id);assert.ok(input,`missing #${id}`);input.value=String(value);input.dispatchEvent(new window.Event('input',{bubbles:true}));};

    assert.ok(query('.bridge-fallback__svg'),'the fallback view drew a bridge');
    assert.match(query('#mg-view-pill').textContent,/2D fallback/);
    assert.equal(queryAll('.mg-chip').length,6);

    // The story is on screen for a first visit, and can be dismissed.
    assert.equal(window.document.getElementById('mg-intro').hidden,false);
    click('#mg-begin');
    assert.equal(window.document.getElementById('mg-intro').hidden,true);

    // Nothing is built: the crossing is refused at the first step.
    assert.equal(window.document.getElementById('mg-seal').disabled,true);
    click('#mg-cross');
    assert.equal(window.document.getElementById('mg-crossing').hidden,false);
    assert.match(window.document.getElementById('mg-crossing-status').textContent,/cannot step on/);
    click('#mg-crossing-again');
    assert.equal(window.document.getElementById('mg-crossing').hidden,true);

    // Build the six spans exactly as the sheet describes.
    for(let index=0;index<6;index++){
      click(`[data-action="select"][data-value="${index}"]`);
      const target=SPAN_TARGETS[index];
      assert.match(query('.mg-card__title').textContent,new RegExp(`(${target.portLeft}|${target.portRight}) m`));
      if(target.shape==='arch'){
        click('[data-action="shape"][data-value="arch"]');
        click(`[data-action="apex"][data-value="${target.apex.offset}"]`);
        setRange('mg-curve',target.apex.a);
      }else{
        setRange('mg-slope',target.slope);
      }
      assert.equal(queryAll('.mg-check.is-todo').length,0,`span ${index+1} meets every mark`);
      const seal=window.document.getElementById('mg-seal');
      assert.equal(seal.disabled,false,`span ${index+1} can be sealed`);
      seal.click();
    }

    // All six sealed: cross.
    assert.match(query('.mg-strip').textContent,/1/);
    assert.equal(queryAll('.mg-chip--sealed').length,6);
    click('#mg-cross');
    const deadline=Date.now()+15000;
    while(!query('.mg-cert')){
      assert.ok(Date.now()<deadline,'the procession finishes crossing');
      await new Promise(resolve=>setTimeout(resolve,40));
    }

    const certificate=query('.mg-cert');
    assert.match(certificate.textContent,/The procession crossed/);
    assert.equal(certificate.querySelectorAll('.mg-cert__table tbody tr').length,6);
    assert.equal(certificate.querySelectorAll('.mg-cert__joins li').length,5);
    for(const sheet of TASK_SHEET){
      assert.ok(certificate.textContent.includes(sheet.equation),`the certificate repeats ${sheet.equation}`);
      assert.ok(certificate.textContent.includes(sheet.domain),`the certificate repeats the domain ${sheet.domain}`);
    }
    assert.ok(certificate.querySelector('.route-graph'),'the Task Sheet graph is drawn');
    assert.ok(window.localStorage.getItem('dde.maths3d.bridge.v1'),'progress is saved');

    // Reopening a span puts the workbench back, with the sealed deck kept.
    click('[data-action="inspect"]');
    assert.ok(query('.mg-card'),'the workbench returns');
    click('[data-action="select"][data-value="5"]');
    click('#mg-seal');
    assert.match(window.document.getElementById('mg-seal').textContent,/Reopen|Seal/);
  }finally{
    for(const key of ['window','document','localStorage','HTMLElement','Event','Node']){
      if(descriptors[key]) Object.defineProperty(globalThis,key,descriptors[key]);
      else delete globalThis[key];
    }
    dom.window.close();
  }
});

// ---------------------------------------------------------------- desktop-first
// The site is built for laptops and desktops. These three tests pin the two
// target screens (1366x768 and 1920x1080): the camera framing, the text
// contrast of every surface, and the desktop layout itself.

test('the 3D camera frames the whole bridge on a 1366x768 laptop and a 1920x1080 screen', () => {
  const fov = 42;
  const vFov = (fov * Math.PI) / 180;
  const visible = (distance, aspect) => {
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    return {width: 2 * distance * Math.tan(hFov / 2), height: 2 * distance * Math.tan(vFov / 2)};
  };
  // Stage sizes produced by the CSS at the two target screens, plus a narrow window.
  const stages = [
    {name: '1366x768 laptop', width: 850, height: 558},
    {name: '1920x1080 screen', width: 1059, height: 780},
    {name: 'narrow 1100x800 window', width: 700, height: 590},
  ];
  for (const stage of stages) {
    const aspect = stage.width / stage.height;
    const distance = fitDistance({fov, aspect, halfWidth: 13.4, halfHeight: 5, margin: 1.14});
    const shot = visible(distance, aspect);
    assert.ok(shot.width >= 24 * 1.08, `${stage.name}: all 24 m of deck is in shot (${shot.width.toFixed(1)} m)`);
    assert.ok(shot.height >= 10, `${stage.name}: the 4 m arches fit vertically (${shot.height.toFixed(1)} m)`);
  }

  // A narrower stage pulls the camera back instead of cropping the ends.
  const wide = fitDistance({fov, aspect: 1.9, halfWidth: 13.4, halfHeight: 5});
  const narrow = fitDistance({fov, aspect: 1.1, halfWidth: 13.4, halfHeight: 5});
  assert.ok(narrow > wide, 'narrower frames sit further away');

  // A single 4 m span still fills a usable part of the frame when focused.
  const focus = fitDistance({fov, aspect: 850 / 558, halfWidth: 3, halfHeight: 2.6, margin: 1.06});
  const focusShot = visible(focus, 850 / 558);
  assert.ok(focusShot.width >= 6 && focusShot.width < 12, `focus shot is tight but not cropped (${focusShot.width.toFixed(1)} m)`);

  // The scene actually asks for the fitted distance.
  const scene = readFileSync(new URL('../src/maths3d/scene.ts', import.meta.url), 'utf8');
  assert.match(scene, /fitDistance\(/);
  assert.match(scene, /camera\.aspect = width \/ height/);
});

test('text on every surface clears WCAG AA against the shipped palette', () => {
  const css = readFileSync(new URL('../src/maths3d/game.css', import.meta.url), 'utf8');
  const vars = {};
  for (const match of css.matchAll(/--(mg-[a-z0-9-]+):\s*([^;]+);/g)) vars[match[1]] = match[2].trim();

  const hex = (value) => {
    const clean = value.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  };
  const rgba = (value) => {
    const parts = value.match(/rgba?\(([^)]+)\)/)[1].split(',').map((part) => Number(part.trim()));
    return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
  };
  const toRgba = (value) => (Array.isArray(value) ? (value.length === 4 ? value : [...value, 1]) : value.startsWith('#') ? [...hex(value), 1] : rgba(value));
  const over = (fg, bg) => {
    const [r, g, b, a] = toRgba(fg);
    const [br, bg_, bb] = toRgba(bg);
    return [r * a + br * (1 - a), g * a + bg_ * (1 - a), b * a + bb * (1 - a)];
  };
  const luminance = (color) => {
    const [r, g, b] = toRgba(color).map((channel) => {
      const value = channel / 255;
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const page = over(vars['mg-bg'], [0, 0, 0, 1]);
  const panel = over(vars['mg-panel'], page);
  const stage = over([21, 15, 31, 1], page);
  const readout = over([18, 13, 26, 0.55], panel);
  const hud = over([16, 11, 23, 0.86], stage);

  const surfaces = [
    ['body text on the panel', vars['mg-ink'], panel, 7],
    ['quiet text on the panel', vars['mg-muted'], panel, 4.5],
    ['gold labels on the panel', vars['mg-gold'], panel, 4.5],
    ['primary button label on gold', '#2b1706', '#f4b353', 4.5],
    ['sealed span label', '#c9f2d5', panel, 4.5],
    ['span needing work label', '#ffc9c1', panel, 4.5],
    ['met-mark label on the readout', '#d8ffe4', readout, 4.5],
    ['check explanation on the readout', vars['mg-muted'], readout, 4.5],
    ['HUD span label over the scene', vars['mg-ink'], hud, 4.5],
    ['HUD goal over the scene', vars['mg-muted'], over([16, 11, 23, 0.82], stage), 4.5],
    ['fallback note over the scene', '#ffd9a6', over([60, 38, 18, 0.72], stage), 4.5],
  ];
  for (const [name, fg, bg, minimum] of surfaces) {
    const ratio = contrast(fg, bg);
    assert.ok(ratio >= minimum, `${name} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`);
  }
});

test('the page is laid out for desktop, with only a basic single-column fallback', () => {
  const css = readFileSync(new URL('../src/maths3d/game.css', import.meta.url), 'utf8');
  // Desktop: stage and workbench side by side, stage sized from the viewport.
  assert.match(css, /grid-template-columns:\s*minmax\(0,\s*1\.8fr\)\s*minmax\(360px,\s*0\.9fr\)/);
  assert.match(css, /min-height:\s*clamp\(360px,\s*calc\(100vh - 210px\),\s*780px\)/);
  assert.match(css, /@media \(min-width: 1041px\) \{\s*\.mg-stage \{ position: sticky; top: 14px; \}/);
  // Short laptop screens get a denser workbench rather than a scroll trap.
  assert.match(css, /@media \(min-width: 1041px\) and \(max-height: 880px\)/);
  // Below 1040px: one column, still reachable, explicitly not the target.
  assert.match(css, /@media \(max-width: 1040px\)[\s\S]{0,240}grid-template-columns: 1fr/);
});
