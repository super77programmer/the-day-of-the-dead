import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {
  captureStudyPose,
  restoreStudyPose,
  forwardFromQuaternion,
  yawPitchFromForward,
  restoreStudyPoseWithHeading,
} from '../src/camera/study-pose.mjs';
import {createTourSession,TOUR_PHASE} from '../src/tour2/session.mjs';
import {CAMERA_RESET_REASONS,TOUR_CAMERA_OWNER,createTourCameraArbiter,createPointerIntent,damp,dampAngle,approach} from '../src/camera/tour-camera.mjs';
import {CELEBRATION,framingFor,framingScale,celebrationTransition,revealFrame,STOP_FRAMING} from '../src/tour2/choreography.mjs';
import {LETTERING_COPY,letteringCopy} from '../src/world/lettering-copy.mjs';
import {stops,journeyPose} from '../src/world/journey.mjs';

/* ───────────────────────── the study hand-back ───────────────────────── */

const fakeCamera=(position=[1,2,3],fov=55)=>{
  const camera=new T.PerspectiveCamera(fov,1.5,.1,100);
  camera.position.set(...position);
  camera.lookAt(0,0,-10);
  return camera;
};

test('a study hands the camera back exactly as it found it',()=>{
  const camera=fakeCamera([4.5,1.75,-12.25],58);
  camera.lookAt(2,2.5,-30);
  const before={position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov};
  // Opening the study captures the pose, then the study takes the camera for
  // its own framing.
  const captured=captureStudyPose(camera);
  camera.position.set(0,1.2,-3);
  camera.quaternion.set(0,0,0,1);
  camera.fov=50;
  assert.deepEqual(captured.position,before.position);
  assert.deepEqual(captured.quaternion,before.quaternion);
  assert.equal(captured.fov,before.fov);
  // Closing the study puts it back.
  assert.equal(restoreStudyPose(camera,captured),true);
  assert.deepEqual(camera.position.toArray(),before.position);
  assert.deepEqual(camera.quaternion.toArray(),before.quaternion);
  assert.equal(camera.fov,before.fov);
});

test('the restored pose is exact, not approximate',()=>{
  const camera=fakeCamera();
  const captured=captureStudyPose(camera);
  camera.position.set(99,-99,99);camera.quaternion.set(0.5,0.5,0.5,0.5);camera.fov=12;
  restoreStudyPose(camera,captured);
  // A component-wise comparison: nothing may drift by even a rounding step.
  for(let i=0;i<3;i++)assert.equal(camera.position.getComponent(i),captured.position[i]);
  for(const [i,v] of [camera.quaternion.x,camera.quaternion.y,camera.quaternion.z,camera.quaternion.w].entries())assert.equal(v,captured.quaternion[i]);
});

test('restoring without a captured pose reports that nothing was restored',()=>{
  const camera=fakeCamera();
  assert.equal(restoreStudyPose(camera,undefined),false);
  assert.equal(restoreStudyPose(camera,null),false);
});

test('the heading is recovered from the restored orientation, not from the study',()=>{
  const camera=fakeCamera();
  camera.lookAt(3,1,-7);
  const captured=captureStudyPose(camera);
  const expected={...yawPitchFromForward(forwardFromQuaternion(captured.quaternion))};
  // The study points the camera somewhere else entirely.
  camera.lookAt(-5,4,9);
  const heading=restoreStudyPoseWithHeading(camera,captured);
  assert.ok(Math.abs(heading.yaw-expected.yaw)<1e-9);
  assert.ok(Math.abs(heading.pitch-expected.pitch)<1e-9);
});

test('the forward vector agrees with the camera it came from',()=>{
  for(const target of [[0,0,-10],[5,0,-5],[-3,2,4],[0,5,0]]){
    const camera=fakeCamera();
    camera.lookAt(...target);
    const captured=captureStudyPose(camera);
    const expected=new T.Vector3();camera.getWorldDirection(expected);
    const got=forwardFromQuaternion(captured.quaternion);
    assert.ok(Math.abs(got[0]-expected.x)<1e-9,`x ${got[0]} vs ${expected.x}`);
    assert.ok(Math.abs(got[1]-expected.y)<1e-9,`y ${got[1]} vs ${expected.y}`);
    assert.ok(Math.abs(got[2]-expected.z)<1e-9,`z ${got[2]} vs ${expected.z}`);
  }
});

test('the pitch is clamped to the hemisphere, so a restored camera cannot look upside down',()=>{
  const {pitch}=yawPitchFromForward([0,5,0]);
  assert.equal(pitch,Math.PI/2);
  const down=yawPitchFromForward([0,-5,0]);
  assert.equal(down.pitch,-Math.PI/2);
});

/* ───────────────────────── the camera arbiter ───────────────────────── */

test('the arbiter hands the camera to the highest-standing owner',()=>{
  const arbiter=createTourCameraArbiter();
  arbiter.claim(TOUR_CAMERA_OWNER.LANE,'lane');
  assert.equal(arbiter.owner,TOUR_CAMERA_OWNER.LANE);
  arbiter.claim(TOUR_CAMERA_OWNER.VISTA,'vista');
  assert.equal(arbiter.owner,TOUR_CAMERA_OWNER.VISTA);
  // A lower-standing system cannot take the camera back.
  assert.equal(arbiter.claim(TOUR_CAMERA_OWNER.LANE,'lane'),false);
  assert.equal(arbiter.owner,TOUR_CAMERA_OWNER.VISTA);
});

test('a reset with a known reason is not counted as unintended',()=>{
  const arbiter=createTourCameraArbiter();
  arbiter.reset(CAMERA_RESET_REASONS.NAVIGATE);
  arbiter.reset(CAMERA_RESET_REASONS.MODE);
  assert.equal(arbiter.unintendedResets,0);
  assert.equal(arbiter.resets.length,2);
});

test('a reset with no reason is counted as unintended',()=>{
  const arbiter=createTourCameraArbiter();
  arbiter.reset('');
  arbiter.reset('because-i-felt-like-it');
  assert.equal(arbiter.unintendedResets,2);
});

test('the pointer tracker does not raise a hold when the pointer crosses a control boundary',()=>{
  let clock=0;
  const pointer=createPointerIntent({minDistance:1.5,holdMs:1000,staleMs:400,now:()=>clock});
  pointer.move(100,100,false);
  clock+=16;
  // The pointer enters the "Continue tour" button: the baseline moves with it.
  pointer.move(100,100,true);
  clock+=16;
  // The pointer leaves the button. The movement is one pixel, but the baseline
  // was the sample from *before* the pointer entered it, so a naive tracker
  // would read this as a large jump and raise a hold.
  assert.equal(pointer.move(101,100,false),false,'leaving a control is not a gesture');
  assert.equal(pointer.holds,0);
});

test('a real movement away from a control does raise a hold',()=>{
  let clock=0;
  const pointer=createPointerIntent({minDistance:1.5,holdMs:1000,staleMs:400,now:()=>clock});
  pointer.move(100,100,false);
  clock+=16;
  assert.equal(pointer.move(140,120,false),true);
  assert.equal(pointer.holds,1);
});

test('a stale baseline cannot manufacture a hold',()=>{
  let clock=0;
  const pointer=createPointerIntent({minDistance:1.5,holdMs:1000,staleMs:400,now:()=>clock});
  pointer.move(100,100,false);
  clock+=5000; // the pointer was elsewhere for a long time
  assert.equal(pointer.move(400,400,false),false,'an unrelated sample is not a gesture');
});

test('interpolation is frame-rate independent',()=>{
  // The same elapsed time must arrive at the same place at 10fps and 120fps.
  const reach=(steps,dt)=>{
    let v=0;
    for(let i=0;i<steps;i++)v=damp(v,1,4,dt);
    return v;
  };
  assert.ok(Math.abs(reach(10,.1)-reach(120,1/120))<1e-9,'10fps and 120fps must agree');
  // And it must actually converge: one second of a lambda-4 approach.
  assert.ok(reach(120,1/120)>.98,`only reached ${reach(120,1/120)}`);
});

test('angle interpolation always takes the short way round',()=>{
  // From 3.0 to -3.0 radians the short way is forwards, not the long way back.
  let a=3.0;
  for(let i=0;i<200;i++)a=dampAngle(a,-3.0,4,1/60);
  const wrapped=((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  assert.ok(Math.abs(wrapped+3.0)<.01,`took the long way round: ${wrapped}`);
  // The long way round would have passed through zero; the short way must not.
  assert.ok(a>3.0,`the angle must keep moving forwards past 3.0, not unwind: ${a}`);
});

test('a fixed-rate approach never overshoots its target',()=>{
  let v=0;
  for(let i=0;i<200;i++){
    const before=v;
    v=approach(v,1,.5,1/60);
    assert.ok(v>=before,'it must never move backwards');
    assert.ok(v<=1,'it must never overshoot');
  }
  assert.equal(v,1,'it must land exactly on the target');
});

/* ───────────────────────── the tour session ───────────────────────── */

test('the session tracks the tour identity',()=>{
  const session=createTourSession();
  assert.equal(session.stopId,'');
  assert.equal(session.phase,TOUR_PHASE.IDLE);
  session.setStop('home',.42,TOUR_PHASE.TOUR);
  assert.equal(session.stopId,'home');
  assert.equal(session.progress,.42);
  assert.equal(session.phase,TOUR_PHASE.TOUR);
  assert.equal(session.identityChanges,1);
});

test('moving along a known stop is progress, not a new identity',()=>{
  const session=createTourSession();
  session.setStop('home',.42,TOUR_PHASE.TOUR);
  const changes=session.identityChanges;
  session.setProgress(.45);
  assert.equal(session.progress,.45);
  assert.equal(session.identityChanges,changes,'travelling within a stop is not an identity change');
});

test('only the stop or the phase changes the identity',()=>{
  const session=createTourSession();
  session.setStop('home',.42,TOUR_PHASE.TOUR);
  const changes=session.identityChanges;
  session.setStop('home',.42,TOUR_PHASE.TOUR);
  assert.equal(session.identityChanges,changes);
  session.setPhase(TOUR_PHASE.PAUSED);
  assert.equal(session.identityChanges,changes+1);
  assert.equal(session.phase,TOUR_PHASE.PAUSED);
});

test('the session counts the pointer crossing a control boundary',()=>{
  const session=createTourSession({now:()=>0});
  session.pointerMove(100,100,false);
  session.pointerMove(100,100,true);
  assert.equal(session.boundaryCrossings,1);
  assert.equal(session.pointerHolds,0);
});

test('the session observes the camera rather than keeping its own opinion',()=>{
  const arbiter=createTourCameraArbiter();
  const session=createTourSession();
  // Before the world exists the session reports the neutral rail state.
  assert.equal(session.owner,TOUR_CAMERA_OWNER.RAIL);
  assert.equal(session.unintendedResets,0);
  session.bindCamera({
    ownership:()=>({owner:arbiter.owner,resets:arbiter.resets.length,unintended:arbiter.unintendedResets}),
    recordReset:reason=>arbiter.reset(reason),
  });
  arbiter.force(TOUR_CAMERA_OWNER.STUDY,'study');
  assert.equal(session.owner,TOUR_CAMERA_OWNER.STUDY);
  arbiter.reset('');
  assert.equal(session.unintendedResets,1);
});

test('a reset the session records reaches the world ledger with its reason',()=>{
  const arbiter=createTourCameraArbiter();
  const session=createTourSession();
  session.bindCamera({
    ownership:()=>({owner:arbiter.owner,resets:arbiter.resets.length,unintended:arbiter.unintendedResets}),
    recordReset:reason=>arbiter.reset(reason),
  });
  session.recordReset(CAMERA_RESET_REASONS.RESTORE);
  assert.equal(session.resets,1);
  assert.equal(arbiter.unintendedResets,0,'a known reason is never unintended');
  assert.equal(arbiter.resets.at(-1).reason,CAMERA_RESET_REASONS.RESTORE);
});

/* ───────────────────────── framing and lettering ───────────────────────── */

test('an interior place allows a fraction of the exterior camera move',()=>{
  assert.equal(framingFor('home'),'interior');
  assert.ok(framingScale('home')<framingScale('street'));
  assert.equal(framingScale('street'),1);
  assert.ok(framingScale('home')>0,'an interior still gets a move, just a smaller one');
});

test('an unknown place is treated as an exterior, which is the safe default',()=>{
  assert.equal(framingFor('no-such-place'),'exterior');
  assert.equal(framingScale('no-such-place'),1);
});

test('every stop on the guided route has a known framing',()=>{
  for(const stop of stops)assert.ok(STOP_FRAMING[stop.id],`${stop.id} has no framing`);
});

test('the town signs and the tour read the same lines',()=>{
  for(const [id,copy] of Object.entries(LETTERING_COPY)){
    assert.deepEqual(letteringCopy(id),copy);
    assert.ok(copy.english.length>0,`${id} has no English line`);
  }
  assert.deepEqual(letteringCopy('nowhere'),{english:'',spanish:''});
});

test('the Share an Evening stop names itself in both languages',()=>{
  assert.equal(CELEBRATION.lettering.english,LETTERING_COPY['celebration'].english);
  assert.equal(CELEBRATION.lettering.spanish,LETTERING_COPY['celebration'].spanish);
});

test('the Share an Evening transition has an authored duration for each phase',()=>{
  assert.equal(celebrationTransition('approach',0).duration,CELEBRATION.approachSeconds);
  assert.equal(celebrationTransition('hold',0).duration,CELEBRATION.holdSeconds);
  assert.equal(celebrationTransition('depart',0).duration,CELEBRATION.departSeconds);
  for(const phase of ['approach','hold','depart']){
    const frame=celebrationTransition(phase,0);
    assert.equal(frame.progress,0);
    assert.equal(celebrationTransition(phase,frame.duration).progress,1);
  }
});

test('the reveal envelope rises, turns and settles onto the authored pose',()=>{
  const start=revealFrame(0);
  assert.ok(start.rise>0,'the rig starts below its pose');
  assert.ok(start.turn>0,'the rig starts turned away');
  assert.ok(start.scale<1,'the rig starts slightly small');
  const end=revealFrame(CELEBRATION.approachSeconds+1);
  assert.equal(end.rise,0);
  assert.equal(end.turn,0);
  assert.equal(end.scale,1);
});

test('the tour session exposes the framing and the lettering of its stop',()=>{
  const session=createTourSession();
  session.setStop('home',.42,TOUR_PHASE.TOUR);
  assert.equal(session.framing().kind,'interior');
  assert.equal(session.arrivalScale(),framingScale('home'));
  assert.equal(session.lettering().english,LETTERING_COPY['home'].english);
});
