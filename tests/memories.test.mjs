import test from 'node:test';
import assert from 'node:assert/strict';
import { readMemory, saveMemory, clearMemory } from '../src/memories.mjs';

const storage = () => { const values = new Map(); return { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) }; };
test('a dedication persists and can be cleared', () => { const s = storage(); assert.equal(saveMemory(s, '  For my grandmother  ').saved, true); assert.equal(readMemory(s).dedication, 'For my grandmother'); assert.equal(clearMemory(s), true); assert.equal(readMemory(s), null); });
test('malformed or untrusted saved records do not become dedications', () => { const s = storage(); s.setItem('dia-memory-v1', '{'); assert.equal(readMemory(s), null); s.setItem('dia-memory-v1', JSON.stringify({dedication:42})); assert.equal(readMemory(s), null); });
test('unavailable storage preserves the immediate candle experience', () => { const s = {getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}}; assert.equal(readMemory(s), null); const result = saveMemory(s, 'A loved one'); assert.equal(result.saved, false); assert.equal(result.memory.dedication, 'A loved one'); assert.equal(clearMemory(s), false); });
test('dedications are bounded and an empty dedication still lights a candle', () => { const s=storage(); assert.equal(saveMemory(s,'x'.repeat(200)).memory.dedication.length,120); assert.equal(saveMemory(s,' ').memory.dedication,'Someone I remember'); });
