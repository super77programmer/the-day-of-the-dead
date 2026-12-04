import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {padEdges} from '../src/controls/gamepad-bridge.mjs';
import {wayfindingHint,RALLY_KEY_GROUPS} from '../src/controls/key-map.mjs';
import {controlForKey} from '../src/input-lifecycle.mjs';
import {sourceURL} from './helpers/source-loader.mjs';

const src=path=>readFile(new URL(path,import.meta.url),'utf8');
function contrast(a,b){const lum=hex=>{const c=hex.match(/[\da-f]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}

test('shared control map keeps wayfinding text and rally keyboard lookup aligned',()=>{
 assert.equal(wayfindingHint('night','explore'),'Drag to look around · Esc to leave this lantern · J districts · Home / End first / last · Esc close');
 assert.equal(wayfindingHint('living','explore'),'W A S D walk · Shift to run · ↑ ↓ to travel · J districts · Home / End first / last · Esc close');
 assert.deepEqual(RALLY_KEY_GROUPS.map(x=>x.control),['left','right','gas','brake']);
 assert.ok(RALLY_KEY_GROUPS.every(group=>group.keys.length===3));
 for(const {keys,control} of RALLY_KEY_GROUPS)for(const key of keys)assert.equal(controlForKey(key),control);
});

test('gamepad edge mapping covers world and rally buttons, stick hysteresis, and releases',()=>{
 let state=new Set();let edge=padEdges('world',{buttons:[true,false,false,true,false,false,false,false,false,true],axes:[.6,0]},state);
 assert.deepEqual(new Set(edge.down),new Set(['e','h','p','ArrowRight']));state=edge.held;
 edge=padEdges('world',{buttons:[],axes:[.42,0]},state);assert.deepEqual(edge.down,[]);assert.ok(edge.held.has('ArrowRight'),'stick uses hysteresis while held');
 edge=padEdges('world',{buttons:[],axes:[.2,0]},state);assert.deepEqual(edge.up,['e','h','p','ArrowRight']);
 edge=padEdges('rally',{buttons:[false,true,false,false,false,false,true,false,false,true],axes:[0,-.8]},new Set());
 assert.deepEqual(new Set(edge.down),new Set(['ArrowDown','ArrowUp','p']));
});

test('H opens accessible help, Escape restores focus, and modal/menu/typing guards win',async()=>{
 const dom=new JSDOM('<main id="experience" data-mode="explore"></main><button id="dock-motion"></button>',{pretendToBeVisual:true,url:'https://example.test'});const {window}=dom;const old={window:globalThis.window,document:globalThis.document,getComputedStyle:globalThis.getComputedStyle};
 Object.assign(globalThis,{window,document:window.document,getComputedStyle:window.getComputedStyle.bind(window)});
 try{
  const {mountHelpOverlay}=await import(await sourceURL(new URL('../src/controls/help-overlay.ts',import.meta.url).pathname));
  const mount=window.document.querySelector('main');const handle=mountHelpOverlay(mount);mount.append(handle.button);
  const key=(name,extra={})=>window.document.dispatchEvent(new window.KeyboardEvent('keydown',{key:name,bubbles:true,cancelable:true,...extra}));
  key('h');const dialog=window.document.getElementById('help-overlay');assert.equal(dialog.hidden,false);assert.equal(dialog.getAttribute('role'),'dialog');assert.equal(window.document.activeElement.textContent,'×');
  key('Escape');assert.equal(dialog.hidden,true);assert.equal(window.document.activeElement.id,'help-button');
  const input=window.document.createElement('input');window.document.body.append(input);input.focus();key('h');assert.equal(dialog.hidden,true,'typing target is not hijacked');
  input.blur();window.document.body.classList.add('site-menu-open');key('h');assert.equal(dialog.hidden,true,'site menu owns keyboard while open');window.document.body.classList.remove('site-menu-open');
  const night=window.document.createElement('div');night.id='night-of-memories-root';window.document.body.append(night);key('h');assert.equal(dialog.hidden,true,'night experience retains its own H shortcut');night.hidden=true;key('h');assert.equal(dialog.hidden,false,'hidden night root does not block the shared shortcut');key('Escape');
  handle.dispose();assert.equal(window.document.getElementById('help-overlay'),null);assert.equal(window.document.getElementById('help-button'),null);
 }finally{Object.assign(globalThis,{window:old.window,document:old.document,getComputedStyle:old.getComputedStyle});window.close();}
});

test('reduced motion waits for world readiness, overrides motion-on, and UI scale persists',async()=>{
 const dom=new JSDOM('<main id="experience" aria-busy="true"><button id="dock-motion" aria-pressed="true">Motion: On</button></main>',{pretendToBeVisual:true,url:'https://example.test'});const {window}=dom;const old={window:globalThis.window,document:globalThis.document,MutationObserver:globalThis.MutationObserver};
 Object.assign(globalThis,{window,document:window.document,MutationObserver:window.MutationObserver});
 try{
  window.localStorage.setItem('dde:reduced-motion','true');window.localStorage.setItem('dde:ui-scale','1.1');
  const button=window.document.getElementById('dock-motion');button.addEventListener('click',()=>button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true')));
  const {mountVisitSettings}=await import(await sourceURL(new URL('../src/controls/settings.ts',import.meta.url).pathname));
  const mount=window.document.querySelector('main');const settings=mountVisitSettings(mount);mount.append(settings.element);
  assert.equal(window.document.documentElement.dataset.reducedMotion,undefined,'saved motion choice waits for ready state');
  assert.equal(window.document.documentElement.dataset.uiScale,'1.1');assert.equal(window.localStorage.getItem('dde:ui-scale'),'1.1');
  mount.setAttribute('aria-busy','false');await new Promise(resolve=>window.setTimeout(resolve,0));
  assert.equal(window.document.documentElement.dataset.reducedMotion,'true');assert.equal(button.getAttribute('aria-pressed'),'false','reduced-motion enforces ambient motion off');
  button.click();assert.equal(window.document.documentElement.dataset.reducedMotion,undefined,'manual motion-on clears the reduced-motion override');
  assert.equal(window.localStorage.getItem('dde:reduced-motion'),'false');settings.dispose();
 }finally{Object.assign(globalThis,{window:old.window,document:old.document,MutationObserver:old.MutationObserver});window.close();}
});

test('controls CSS provides high-contrast focus and scaled UI without scaling the renderer',async()=>{
 const css=await src('../src/controls/controls.css');
 assert.match(css,/\.controls-help-overlay :focus-visible/);assert.ok(contrast('#ffd685','#17111c')>=3,'focus indicator contrast meets 3:1');
 assert.match(css,/html\[data-ui-scale\].*\.mr-header/);assert.doesNotMatch(css,/\.mr-world\s*\{[^}]*zoom/);
 assert.match(css,/data-reduced-motion/);assert.match(css,/animation-duration:\.01ms/);
 const world=await src('../src/visit-controls.ts');assert.match(world,/mountHelpOverlay\(mount\)/);assert.match(world,/mountVisitSettings\(mount\)/);assert.match(world,/gamepad\.dispose\(\)/);
 const rally=await src('../src/mathsrally/main.ts');assert.match(rally,/function onKeyDown[\s\S]*?controlForKey\(e\.key\)/);assert.match(rally,/function onKeyUp[^{]*\{[^}]*controlForKey\(e\.key\)/);assert.match(rally,/gamepadBridge\.dispose\(\)/);assert.match(rally,/dataset\.reducedMotion==='true'/);
});
