import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {allSetHashes} from '../../../scripts/remaster/lane-13/checks.ts';

// Golden hashes pin the exact pixel output. A change to any pattern, palette or seed fails here until the
// golden file is regenerated on purpose: node --experimental-strip-types scripts/remaster/audit-lane-13.ts --update-golden
const golden = JSON.parse(readFileSync(fileURLToPath(new URL('./golden-hashes.json', import.meta.url)), 'utf8')) as Record<string, string>;

test('every texture set matches its golden hash', () => {
  const now = allSetHashes();
  assert.deepEqual(Object.keys(now).sort(), Object.keys(golden).sort(), 'set list changed');
  const mismatched = Object.keys(now).filter(k => now[k] !== golden[k]);
  assert.deepEqual(mismatched, [], 'golden hash mismatch');
});
