import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMusicScore,musicTracks,scheduleScoreWindow} from '../src/music-scores.mjs';
const score=[{time:0,note:60},{time:.25,note:61},{time:.5,note:62},{time:.75,note:63}];
function collect(now,cursor={index:0,cycle:0},start=0){
  const played=[];
  const result=scheduleScoreWindow({score,period:1,start,...cursor,now},(event,at)=>played.push([event.note,Number(at.toFixed(3))]));
  return {played,result};
}
test('ordinary lookahead retains note time and advances the cursor once',()=>{
  const a=collect(1,undefined,1.035);
  assert.deepEqual(a.played,[[60,1.035]]);
  assert.deepEqual(collect(1.06,a.result,1.035).played,[]);
  assert.deepEqual(collect(1.12,a.result,1.035).played,[[61,1.285]]);
});
test('an in-cycle render stall cannot play all overdue notes in one burst',()=>{
  assert.deepEqual(collect(.72).played,[[63,.75]]);
});
test('a large clock gap jumps empty cycles without replaying old notes',()=>{
  const a=collect(43200.73);
  assert.deepEqual(a.played,[[63,43200.75]]);
  assert.deepEqual(a.result,{index:0,cycle:43201});
});
test('keeps a slightly late note without shifting the beat',()=>{
  const a=collect(.52);
  assert.deepEqual(a.played,[[62,.526]]);
  assert.deepEqual(collect(.61,a.result).played,[[63,.75]]);
});
test('every authored track is sorted and fits its advertised positive period',()=>{
  for(const {id} of musicTracks){
    const {score,period}=buildMusicScore(id);
    assert.ok(period>0&&score.length>0,id);
    assert.ok(score.every(({time},index)=>time>=0&&time<period&&(!index||time>=score[index-1].time)),id);
  }
});
