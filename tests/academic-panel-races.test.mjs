import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLatestRequest } from '../src/academics/latest-request.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('only the newest panel request may paint, and closing cancels every outstanding request', () => {
  const requests = createLatestRequest();
  const first = requests.begin();
  const second = requests.begin();
  assert.equal(requests.isCurrent(first), false, 'a slow earlier open is superseded');
  assert.equal(requests.isCurrent(second), true);
  requests.cancel();
  assert.equal(requests.isCurrent(second), false, 'closing the panel cancels the open that is still loading');
  const third = requests.begin();
  assert.equal(requests.isCurrent(third), true, 'a new open after closing works normally');
});

test('the site menu checks its request ticket after the panel chunk loads and cancels on close', async () => {
  const menu = await readFile(path.join(root, 'src/academics/site-menu.ts'), 'utf8');
  assert.ok(menu.includes("import {createLatestRequest} from './latest-request.mjs';"));
  const open = menu.match(/async function openPanel[\s\S]*?\n {1,2}\}/)?.[0] ?? menu.slice(menu.indexOf('async function openPanel'), menu.indexOf('function closePanel'));
  const afterLoad = open.indexOf('await loadPanels()');
  assert.ok(afterLoad > 0);
  assert.ok(open.indexOf('if(!panelRequests.isCurrent(ticket))return;') > afterLoad, 'a superseded or closed open returns before showing the panel');
  assert.ok(menu.includes('function closePanel(){panelRequests.cancel();'), 'closing cancels pending opens even when no panel is visible yet');
});

test('the team guide only renders into the panel that asked for it, after a late import', async () => {
  const panels = await readFile(path.join(root, 'src/academics/panels.ts'), 'utf8');
  assert.ok(panels.includes('export function disposePanel(_root:HTMLElement){renderTicket++;'), 'tearing down a panel invalidates any pending render');
  assert.ok(panels.includes("then(m=>{if(ticket!==renderTicket)return;disposer=m.renderTeamGuide(root,api);})"), 'a stale guide import is ignored');
});
