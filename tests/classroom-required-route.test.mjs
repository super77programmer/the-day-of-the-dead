import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classroomRoute,requiredClassroomRoute,createClassroomProgress} from '../src/academics/classroom-route.mjs';
const IDs=route=>route.map(item=>item.id);
function memory(entries=[]){
  const data=new Map(entries);
  return {getItem(key){return data.get(key)??null;},setItem(key,value){data.set(key,value);}};
}
test('the guided classroom path does not require the archived English exercises',()=>{
  assert.deepEqual(IDs(requiredClassroomRoute),['culture','design','math','production','chemistry','anatomy','reflection']);
  assert.ok(IDs(classroomRoute).includes('story'));
  assert.ok(IDs(classroomRoute).includes('rhetoric'));
});
test('old visitors do not skip an unfinished required station or repeat ones they completed',()=>{
  const storage=memory([['dia-classroom-route-v1','2']]);
  const first=createClassroomProgress(storage,{requiredOnly:true});
  assert.equal(first.completed,1);
  assert.equal(first.next.id,'design');
  assert.equal(first.finish('rhetoric'),false);
  assert.equal(first.finish('design'),true);
  const second=createClassroomProgress(storage,{requiredOnly:true});
  assert.equal(second.next.id,'math');
  second.restart();
  assert.equal(createClassroomProgress(storage,{requiredOnly:true}).next.id,'culture');
});
test('production progress uses the required route; the main tour does not auto-open the archive',()=>{
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8');
  assert.match(main,/createClassroomProgress\(storage,\{requiredOnly:true\}\)/);
  assert.match(main,/threshold:'culture',graves:'anatomy',garden:'reflection'/);
  assert.doesNotMatch(main,/home:'story',kitchen:'rhetoric'/);
  assert.match(main,/function openGroupVideoPlaceholder\(/);
});
