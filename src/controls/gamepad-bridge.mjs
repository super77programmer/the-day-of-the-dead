import {CONTROL_PROFILES} from './key-map.mjs';

const codeFor = key => key.length === 1 ? `Key${key.toUpperCase()}` : ({ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight',Escape:'Escape',Enter:'Enter'}[key] || key);
const buttonDown = value => typeof value === 'number' ? value > .5 : typeof value === 'boolean' ? value : !!(value && (value.pressed || value.value > .5));

/** Pure edge detector. Snapshot: {buttons: boolean/number/button[], axes: number[]}. */
export function padEdges(profile, snapshot, previous = new Set()) {
  const map = CONTROL_PROFILES[profile] || CONTROL_PROFILES.world;
  const buttons = snapshot?.buttons || [];
  const axes = snapshot?.axes || [];
  const next = new Set();
  for (const [index, key] of Object.entries(map)) if (buttonDown(buttons[Number(index)])) next.add(key);
  const axis = (index, positive, key) => {
    const value = Number(axes[index]) || 0;
    const held = previous.has(key) ? (positive ? value > .38 : value < -.38) : (positive ? value > .55 : value < -.55);
    if (held) next.add(key);
  };
  axis(0, false, 'ArrowLeft'); axis(0, true, 'ArrowRight');
  axis(1, false, 'ArrowUp'); axis(1, true, 'ArrowDown');
  if (buttonDown(buttons[12])) next.add('ArrowUp');
  if (buttonDown(buttons[13])) next.add('ArrowDown');
  if (buttonDown(buttons[14])) next.add('ArrowLeft');
  if (buttonDown(buttons[15])) next.add('ArrowRight');
  return {
    down: [...next].filter(key => !previous.has(key)),
    up: [...previous].filter(key => !next.has(key)),
    held: next,
  };
}

/** Polls only while a pad is connected; emits normal keyboard events for existing game handlers. */
export function mountGamepadBridge({profile='world', target=window}={}) {
  if (!target?.navigator?.getGamepads) return {dispose(){}};
  let frame=0, active=false, focused=true, previous=new Set();
  const emit = (key, down) => {
    const event = new KeyboardEvent(down ? 'keydown' : 'keyup', {key, code:codeFor(key), bubbles:true, cancelable:true});
    target.document.dispatchEvent(event);
  };
  const release = () => { for (const key of previous) emit(key, false); previous.clear(); };
  const poll = () => {
    frame=0;
    if(!focused){if(active)release();active=false;return;}
    const pads=target.navigator.getGamepads();
    const pad=pads && Array.from(pads).find(item=>item?.connected);
    if (!pad) { if(active)release();active=false;return; }
    active=true;
    const edges=padEdges(profile,pad,previous);
    edges.down.forEach(key=>emit(key,true));edges.up.forEach(key=>emit(key,false));
    previous=edges.held;
    frame=target.requestAnimationFrame(poll);
  };
  const connected = () => {try{return Array.from(target.navigator.getGamepads()||[]).some(item=>item?.connected);}catch{return false;}};
  const start = () => { if (!frame&&connected()&&target.requestAnimationFrame) frame=target.requestAnimationFrame(poll); };
  const onConnect=()=>start();
  const onDisconnect=()=>{if(active)poll();};
  const onBlur=()=>{focused=false;if(frame){target.cancelAnimationFrame?.(frame);frame=0;}if(active)release();active=false;};
  const onFocus=()=>{focused=true;start();};
  target.addEventListener?.('gamepadconnected',onConnect);
  target.addEventListener?.('gamepaddisconnected',onDisconnect);
  target.addEventListener?.('blur',onBlur);
  target.addEventListener?.('focus',onFocus);
  start();
  return {dispose(){if(frame)target.cancelAnimationFrame?.(frame);release();target.removeEventListener?.('gamepadconnected',onConnect);target.removeEventListener?.('gamepaddisconnected',onDisconnect);target.removeEventListener?.('blur',onBlur);target.removeEventListener?.('focus',onFocus);}};
}
