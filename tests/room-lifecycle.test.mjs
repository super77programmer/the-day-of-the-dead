import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomLifecycle} from '../src/world/room-lifecycle.mjs';

test('registering a room that already exists throws',()=>{
 const lc=createRoomLifecycle();
 lc.register('a',{update:()=>{}});
 assert.throws(()=>lc.register('a',{update:()=>{}}),/already registered/);
});

test('only active rooms are ticked; inactive rooms receive zero updates',()=>{
 const lc=createRoomLifecycle();
 const calls={a:0,b:0};
 lc.register('a',{update:()=>calls.a++});
 lc.register('b',{update:()=>calls.b++});
 lc.setActive('a',true);lc.setActive('b',false);
 lc.updateActive(1,0.016);lc.updateActive(2,0.016);
 assert.equal(calls.a,2);
 assert.equal(calls.b,0);
 assert.equal(lc.isActive('a'),true);
 assert.equal(lc.isActive('b'),false);
});

test('activating an already-active room is a no-op and does not double-register activate',()=>{
 let activates=0,deactivates=0;
 const lc=createRoomLifecycle();
 lc.register('a',{activate:()=>activates++,deactivate:()=>deactivates++});
 lc.setActive('a',true);lc.setActive('a',true);lc.setActive('a',false);lc.setActive('a',false);
 assert.equal(activates,1);
 assert.equal(deactivates,1);
});

test('updateActive returns the number of rooms actually ticked',()=>{
 const lc=createRoomLifecycle();
 lc.register('a',{update:()=>{}});lc.register('b',{update:()=>{}});lc.register('c',{update:()=>{}});
 lc.setActive('a',true);lc.setActive('b',true);lc.setActive('c',false);
 assert.equal(lc.updateActive(0,0.016),2);
});

test('updateRoom returns false and skips an inactive or unknown room',()=>{
 const lc=createRoomLifecycle();
 lc.register('a',{update:()=>{}});
 assert.equal(lc.updateRoom('a',0,0.016),false);
 lc.setActive('a',true);
 assert.equal(lc.updateRoom('a',0,0.016),true);
 assert.equal(lc.updateRoom('missing',0,0.016),false);
});

test('disposeAll disposes every room and clears the registry',()=>{
 let disposed=0;
 const lc=createRoomLifecycle();
 lc.register('a',{dispose:()=>disposed++});
 lc.register('b',{dispose:()=>disposed++});
 lc.setActive('a',true);lc.setActive('b',true);
 assert.equal(lc.disposeAll(),2);
 assert.equal(disposed,2);
 assert.equal(lc.census().registered,0);
 assert.equal(lc.census().active,0);
});

test('census reports registrations, active rooms, disposals and update calls',()=>{
 const lc=createRoomLifecycle();
 lc.register('a',{update:()=>{}});lc.register('b',{update:()=>{}});
 lc.setActive('a',true);
 lc.updateActive(0,0.016);lc.updateActive(0,0.016);
 const c=lc.census();
 assert.equal(c.registered,2);
 assert.equal(c.active,1);
 assert.equal(c.rooms.find(r=>r.id==='a').updateCalls,2);
 assert.equal(c.rooms.find(r=>r.id==='b').updateCalls,0);
});
