import test from 'node:test';
import assert from 'node:assert/strict';
import { readMemory, saveMemory, clearMemory, createMemorySession } from '../src/memories.mjs';

const storage = () => { const values = new Map(); return { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) }; };
test('a dedication persists and can be cleared', () => { const s = storage(); assert.equal(saveMemory(s, '  For my grandmother  ',{persist:true}).saved, true); assert.equal(readMemory(s).dedication, 'For my grandmother'); assert.equal(clearMemory(s), true); assert.equal(readMemory(s), null); });
test('malformed or untrusted saved records do not become dedications', () => { const s = storage(); s.setItem('dia-memory-v1', '{'); assert.equal(readMemory(s), null); s.setItem('dia-memory-v1', JSON.stringify({dedication:42})); assert.equal(readMemory(s), null); });
test('unavailable storage preserves the immediate candle experience', () => { const s = {getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}}; assert.equal(readMemory(s), null); const result = saveMemory(s, 'A loved one',{persist:true}); assert.equal(result.saved, false); assert.equal(result.memory.dedication, 'A loved one'); assert.equal(clearMemory(s), false); });
test('dedications are bounded and an empty dedication still lights a candle', () => { const s=storage(); assert.equal(saveMemory(s,'x'.repeat(200)).memory.dedication.length,120); assert.equal(saveMemory(s,' ').memory.dedication,'Someone I remember'); });


test('private visits never persist newly entered words and only explicit consent saves them',()=>{
 const s=storage(),session=createMemorySession(s);
 assert.equal(session.current,null);assert.equal(session.hasSaved,false);
 const result=session.save('Private name');
 assert.equal(result.private,true);assert.equal(result.saved,false);assert.equal(session.current.dedication,'Private name');
 assert.equal(readMemory(s),null);assert.equal(createMemorySession(s).current,null);
 assert.equal(session.save('Remembered name',true).saved,true);assert.equal(session.remembers,true);
 const next=createMemorySession(s);assert.equal(next.current,null);assert.equal(next.hasSaved,true);
 assert.equal(next.restore().dedication,'Remembered name');assert.equal(next.remembers,false,'restore does not preselect future persistence');
});

test('forgetting a dedication scrubs both story generations while preserving completed activities',()=>{
 const s=storage();saveMemory(s,'Old name',{persist:true});
 for(const key of ['dia-afterlife-journey-v1','dia-afterlife-journey-v2'])s.setItem(key,JSON.stringify({version:1,completed:['terrace','concert'],activities:{terrace:{given:true,name:'Old name'},concert:{beats:1}}}));
 const session=createMemorySession(s);assert.equal(session.hasSaved,true);session.restore();assert.equal(session.clear(),true);
 assert.equal(session.current,null);assert.equal(session.hasSaved,false);assert.equal(readMemory(s),null);
 for(const key of ['dia-afterlife-journey-v1','dia-afterlife-journey-v2']){
  const progress=JSON.parse(s.getItem(key));assert.equal(progress.activities.terrace.name,'');assert.deepEqual(progress.completed,['terrace','concert']);
 }
});

test('legacy story-only names require explicit restoration and private submission removes saved copies',()=>{
 const s=storage();s.setItem('dia-afterlife-journey-v1',JSON.stringify({version:1,completed:['terrace'],activities:{terrace:{given:true,name:'Legacy name'}}}));
 const session=createMemorySession(s);assert.equal(session.current,null);assert.equal(session.hasSaved,true);
 assert.equal(session.restore().dedication,'Legacy name');session.save('Only this visit',false);
 assert.equal(readMemory(s),null);assert.equal(session.hasSaved,false);
 assert.equal(JSON.parse(s.getItem('dia-afterlife-journey-v1')).activities.terrace.name,'');
});
