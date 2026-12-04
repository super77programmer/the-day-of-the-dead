import assert from 'node:assert/strict';
import test from 'node:test';
import { segments, segmentAt, heightAt, pieceLabel, domainLabel, RECORDING_SECONDS, recordingX } from '../academic-model.mjs';

const expected = [
  ['Line','y = 0.5x',x=>0.5*x],
  ['Parabola','y = −0.5(x − 6)² + 4',x=>-0.5*(x-6)**2+4],
  ['Line','y = −0.25x + 4',x=>-0.25*x+4],
  ['Parabola','y = −0.5(x − 14)² + 3',x=>-0.5*(x-14)**2+3],
  ['Line','y = 0.25x − 3',x=>0.25*x-3],
  ['Parabola','y = −0.5(x − 22)² + 4',x=>-0.5*(x-22)**2+4],
];

test('six functions match the assignment and the equations shown on screen', () => {
  assert.equal(segments.length,6);
  expected.forEach(([type,equation,reference],i)=>{
    const piece=segments[i], start=i*4, end=start+4;
    assert.deepEqual([piece.x0,piece.x1],[start,end]);
    assert.equal(piece.type,type);
    assert.equal(piece.text,equation);
    assert.equal(pieceLabel(i),'Piece '+(i+1)+' of 6');
    assert.equal(domainLabel(piece),start+' ≤ x ≤ '+end);
    for(let x=start;x<=end;x+=0.125) {
      assert.equal(piece.f(x),reference(x));
      assert.equal(heightAt(x),reference(x));
      assert.ok(piece.f(x)>=0&&piece.f(x)<=35&&x>=0&&x<=28);
    }
  });
});

test('line coefficients and parabola a values agree with the shown working', () => {
  for(const index of [1,3,5]) {
    const piece=segments[index];
    assert.equal(piece.a,-0.5);
    assert.equal(piece.f(piece.h),piece.k);
    assert.equal((piece.f(piece.x0)-piece.k)/(piece.x0-piece.h)**2,piece.a);
    assert.match(piece.detail,/a = .*÷ .*² = −0\.5\./u);
  }
  for(const [index,m,b] of [[0,0.5,0],[2,-0.25,4],[4,0.25,-3]]) {
    const piece=segments[index];
    assert.deepEqual([piece.slope,piece.intercept],[m,b]);
    assert.match(piece.detail,/m = .*÷ .*\. b = .* × .*/u);
  }
});

test('joins are continuous and the start and altar have the required heights', () => {
  [2,2,1,1,2].forEach((y,i)=>{
    const x=(i+1)*4;
    assert.equal(segments[i].f(x),y);
    assert.equal(segments[i+1].f(x),y);
    assert.equal(segmentAt(x),i+1);
  });
  assert.equal(heightAt(0),0);
  assert.equal(heightAt(24),2);
  assert.equal(segmentAt(24),5);
});

test('recording advances at a constant rate for 27 seconds and clamps at the altar', () => {
  assert.equal(RECORDING_SECONDS,27);
  assert.equal(recordingX(0),0);
  assert.equal(recordingX(6.75),6);
  assert.equal(recordingX(13.5),12);
  assert.equal(recordingX(20.25),18);
  assert.equal(recordingX(27),24);
  assert.equal(recordingX(30),24);
});
