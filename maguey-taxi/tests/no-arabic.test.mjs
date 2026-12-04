import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const forbidden = /[\u0600-\u06FF\u0750-\u077F]/u;

async function checkTree(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    assert.doesNotMatch(entry.name, forbidden, relative(root, path));
    if (entry.isDirectory()) await checkTree(path);
    else {
      assert.ok(entry.isFile(), 'Unexpected file type: ' + relative(root, path));
      assert.doesNotMatch(await readFile(path, 'utf8'), forbidden, relative(root, path));
    }
  }
}

test('every file in the game tree excludes the two specified Unicode blocks', async () => {
  await checkTree(root);
});
