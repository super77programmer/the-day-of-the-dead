import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

test('the direct project game route opens DDE 6 Mathematics without a town visit', async () => {
  const main=await readFile(new URL('../src/main.ts',import.meta.url),'utf8');
  const game=await readFile(new URL('../src/game-page.ts',import.meta.url),'utf8');
  assert.match(game,/href="\.\/\?dde=math">Open the DDE 6 bridge/);
  assert.match(game,/project\/car-road-math\.pdf/);
  assert.match(main,/entryParams\.get\('dde'\)==='math'[^\n]*openPs5Game\([^\n]*,true\)/);
  assert.doesNotMatch(game,/id="math-canvas"|Add Bonus Cubic Bridge/);
});
