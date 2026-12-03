import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { sourceURL } from './helpers/source-loader.mjs';

const { mountUi2Shell } = await import(await sourceURL(new URL('../src/ui2/shell.ts', import.meta.url).pathname));

function fixture(hooks = {}) {
  const dom = new JSDOM('<!doctype html><html lang="en"><body><div id="host"><p>replace this content</p></div></body></html>', {
    pretendToBeVisual: true,
    url: 'http://localhost/ui2-preview.html',
  });
  const document = dom.window.document;
  const host = document.querySelector('#host');
  const controller = mountUi2Shell(host, hooks);
  function click(selector) {
    const element = document.querySelector(selector);
    assert.ok(element, `expected an element for ${selector}`);
    element.focus?.();
    element.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
    return element;
  }
  function keydown(key, options = {}) {
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    }));
  }
  return { dom, document, host, controller, click, keydown };
}

test('R35 mounts an English chooser and Data / Files archive with live local filtering', () => {
  const modeEvents = [];
  const queryEvents = [];
  const itemEvents = [];
  const { dom, document, host, controller, click } = fixture({
    onModeSelect: mode => modeEvents.push(mode),
    onArchiveQuery: (query, subject) => queryEvents.push([query, subject]),
    onArchiveItem: id => itemEvents.push(id),
  });

  assert.equal(host.querySelectorAll('.r35-mode-card').length, 3);
  assert.match(host.querySelector('#r35-chooser-title').textContent, /Every story.*finds its way home/s);
  assert.equal(host.querySelectorAll('.r35-paper-flag').length, 12);
  assert.equal(host.querySelector('.r35-screen--chooser').hidden, false);
  assert.equal(host.querySelector('.r35-screen--archive').hidden, true);

  click('[data-action="choose-mode"][data-mode="data-files"]');
  assert.equal(modeEvents.at(-1), 'data-files');
  assert.equal(host.querySelector('.r35-mode-card[data-mode="data-files"]').getAttribute('aria-pressed'), 'true');
  assert.equal(host.querySelector('.r35-chooser-actions [data-action="choose-mode"]').hasAttribute('aria-pressed'), false);
  assert.equal(controller.root.dataset.screen, 'archive');
  assert.equal(host.querySelectorAll('.r35-file-card').length, 8);
  assert.equal(document.activeElement.id, 'r35-archive-search');

  click('[data-action="filter-archive"][data-subject="Mathematics"]');
  assert.equal(host.querySelectorAll('.r35-file-card').length, 1);
  assert.match(host.querySelector('#r35-results-label').textContent, /Mathematics/);
  assert.equal(host.querySelector('[data-subject="Mathematics"]').getAttribute('aria-pressed'), 'true');

  const search = host.querySelector('#r35-archive-search');
  search.value = 'route';
  search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.equal(host.querySelectorAll('.r35-file-card').length, 1);
  assert.match(host.querySelector('.r35-file-card').textContent, /Route maps/);
  click('[data-action="open-archive-item"][data-file-id="route-maps"]');
  assert.deepEqual(itemEvents, ['route-maps']);
  assert.match(host.querySelector('#r35-archive-announcer').textContent, /Selected Route maps/);

  search.value = 'nothing matches this';
  search.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.equal(host.querySelectorAll('.r35-file-card').length, 0);
  assert.match(host.querySelector('.r35-empty-state').textContent, /No matching files/);
  assert.ok(queryEvents.some(([query, subject]) => query === 'route' && subject === 'Mathematics'));

  click('[data-action="back-chooser"]');
  assert.equal(controller.root.dataset.screen, 'chooser');
  assert.equal(document.activeElement.id, 'r35-chooser-title');
  controller.dispose();
  dom.window.close();
});

test('R35 menu isolates the shell, traps focus, and restores focus on Escape or close', () => {
  const { dom, document, host, click, keydown } = fixture();
  const appContent = host.querySelector('#r35-app-content');
  const menu = host.querySelector('#r35-site-menu');
  const trigger = host.querySelector('[data-action="toggle-menu"]');

  click('[data-action="toggle-menu"]');
  assert.equal(menu.hidden, false);
  assert.equal(menu.getAttribute('role'), 'dialog');
  assert.equal(menu.getAttribute('aria-modal'), 'true');
  assert.equal(trigger.getAttribute('aria-expanded'), 'true');
  assert.equal(appContent.inert, true);
  assert.equal(appContent.getAttribute('aria-hidden'), 'true');
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Close menu');

  const quality = host.querySelector('#r35-quality');
  quality.focus();
  keydown('Tab');
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Close menu');
  keydown('Tab', { shiftKey: true });
  assert.equal(document.activeElement, quality);

  keydown('Escape');
  assert.equal(menu.hidden, true);
  assert.equal(trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(appContent.inert, false);
  assert.equal(appContent.hasAttribute('aria-hidden'), false);
  assert.equal(document.activeElement, trigger);

  click('[data-action="toggle-menu"]');
  click('.r35-menu-close');
  assert.equal(menu.hidden, true);
  assert.equal(document.activeElement, trigger);
  host.querySelector('.r35-shell').remove();
  dom.window.close();
});

test('loading progress, HUD route state, preferences, and integration hooks stay synchronized', () => {
  const modes = [];
  const actions = [];
  const screens = [];
  const { dom, host, controller, click } = fixture({
    onModeSelect: mode => modes.push(mode),
    onHudAction: action => actions.push(action),
    onScreenChange: screen => screens.push(screen),
  });

  click('[data-action="choose-mode"][data-mode="academic-tour"]');
  assert.equal(controller.root.dataset.screen, 'loading');
  assert.equal(host.querySelector('#r35-loading').getAttribute('aria-busy'), 'true');
  assert.equal(host.querySelector('#r35-loading-title').ownerDocument.activeElement, host.querySelector('#r35-loading-title'));
  controller.setLoadingProgress(57, 'Preparing the neighborhood map.');
  assert.equal(host.querySelector('#r35-progress-bar').style.width, '57%');
  assert.equal(host.querySelector('#r35-progress-text').textContent, '57%');
  assert.equal(host.querySelector('#r35-progress-semantics').getAttribute('aria-valuenow'), '57');
  assert.match(host.querySelector('#r35-progress-semantics').getAttribute('aria-valuetext'), /Preparing the neighborhood map/);
  controller.setLoadingProgress(140);
  assert.equal(host.querySelector('#r35-progress-text').textContent, '100%');
  assert.equal(host.querySelector('#r35-loading').getAttribute('aria-busy'), 'false');

  click('[data-action="enter-hud"]');
  assert.equal(controller.root.dataset.screen, 'hud');
  assert.equal(host.querySelector('#r35-hud-mode').textContent, 'ACADEMIC TOUR');
  assert.equal(host.querySelector('#r35-hud-title').textContent, 'The first light');
  controller.setHudPlace(2);
  assert.equal(host.querySelector('#r35-hud-title').textContent, 'The marigold crossing');
  assert.equal(host.querySelector('#r35-hud-step').textContent.trim(), '03 / 04');
  assert.equal(host.querySelector('#r35-route-progress').style.width, '75%');
  click('[data-action="next"]');
  assert.equal(host.querySelector('#r35-hud-title').textContent, 'The neighborhood remembers');
  click('[data-action="next"]');
  assert.equal(host.querySelector('#r35-hud-title').textContent, 'The first light');
  click('[data-action="previous"]');
  assert.equal(host.querySelector('#r35-hud-title').textContent, 'The neighborhood remembers');

  click('[data-action="toggle-guide"]');
  click('[data-action="toggle-music"]');
  click('[data-action="toggle-motion"]');
  assert.equal(host.querySelector('[data-action="toggle-guide"]').getAttribute('aria-pressed'), 'true');
  assert.equal(host.querySelector('[data-action="toggle-music"]').getAttribute('aria-pressed'), 'true');
  assert.equal(host.querySelector('[data-action="toggle-motion"]').getAttribute('aria-pressed'), 'false');
  assert.equal(controller.root.dataset.motion, 'off');

  click('[data-action="toggle-menu"]');
  const quality = host.querySelector('#r35-quality');
  quality.value = 'warm';
  quality.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.ok(actions.some(action => action.type === 'quality' && action.value === 'warm'));
  assert.ok(actions.some(action => action.type === 'next'));
  assert.ok(actions.some(action => action.type === 'previous'));
  assert.ok(actions.some(action => action.type === 'guide' && action.value === true));
  assert.ok(actions.some(action => action.type === 'music' && action.value === true));
  assert.ok(actions.some(action => action.type === 'motion' && action.value === false));
  assert.deepEqual(modes, ['academic-tour']);
  assert.ok(screens.includes('loading') && screens.includes('hud'));

  controller.dispose();
  dom.window.close();
});

test('R35 assets stay isolated, responsive, reduced-motion aware, and independently previewable', async () => {
  const [css, preview, entry, integration] = await Promise.all([
    readFile('src/ui2/shell.css', 'utf8'),
    readFile('ui2-preview.html', 'utf8'),
    readFile('src/main.ts', 'utf8'),
    readFile('src/ui2/INTEGRATION.md', 'utf8'),
  ]);

  assert.match(css, /--r35-marigold:#efa83e/);
  assert.match(css, /\.r35-paper-flag/);
  assert.match(css, /\.r35-flower-petals/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.doesNotMatch(css, /@import\s+url\(['"]https?:\/\//i);
  assert.match(preview, /<html lang="en">/);
  assert.match(preview, /src="\/src\/ui2\/demo\.ts"/);
  assert.match(entry, /Paths of Remembrance/);
  assert.doesNotMatch(entry, /ui2-preview|ui2\/shell|ui2\/index/);
  assert.match(integration, /onModeSelect/);
  assert.match(integration, /onArchiveItem/);
  assert.match(integration, /onHudAction/);
  assert.match(integration, /Do not automatically load the 3D world|does not automatically load the 3D world/i);
});

test('dispose removes the shell DOM and document-level keyboard handler', () => {
  let screenChanges = 0;
  const { dom, document, host, controller, keydown } = fixture({ onScreenChange: () => screenChanges++ });
  const root = controller.root;
  const before = screenChanges;
  controller.dispose();
  assert.equal(host.childElementCount, 0);
  keydown('Escape');
  assert.equal(screenChanges, before);
  assert.equal(root.isConnected, false);
  dom.window.close();
});
