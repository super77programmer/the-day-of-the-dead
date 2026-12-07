import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {plazaApplausePose,plazaAudience} from '../src/world/living-plaza.mjs';

test('living plaza has a small child presence without adding audience rigs or blocking the aisle',()=>{
  assert.equal(plazaAudience.length,12);
  const children=plazaAudience.filter(a=>a.childScale);
  assert.equal(children.length,2);
  assert.ok(children.every(a=>a.childScale>=.65&&a.childScale<=.76&&Math.abs(a.x)>.32+1));
});

test('paired festival hands meet and separate at chest height, with staggered rests',()=>{
  const sample=(seat,t)=>{
    const a=plazaApplausePose(t,seat);
    const wrist=new T.Vector3(0,-.232,0).applyEuler(new T.Euler(a.elbow,0,0))
      .add(new T.Vector3(0,-.255,0)).applyEuler(new T.Euler(a.pitch,0,a.inward))
      .add(new T.Vector3(-.21,1.3,0));
    return {gap:2*Math.abs(wrist.x), reached:wrist.z, y:wrist.y, pitch:a.pitch};
  };
  for(let seat=0;seat<12;seat++){
    const frames=Array.from({length:600},(_,i)=>sample(seat,i*.012));
    assert.ok(frames.some(a=>a.gap<.045&&a.reached>.24&&a.y>.98&&a.y<1.42),'hands meet in front of the torso');
    assert.ok(frames.some(a=>a.gap>.26&&a.reached>.24),'hands separate between claps');
    assert.ok(frames.some(a=>a.pitch===-.19),'each onlooker takes rests');
  }
  assert.notDeepEqual(plazaApplausePose(1,0),plazaApplausePose(1,4));
});
