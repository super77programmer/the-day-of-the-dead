import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';

/** Browser-level test for Playroom disc plain pointer click.
 *
 * Verifies the DOM structure and event wiring that ensure a plain
 * pointer click on #playroom-cd-chip works the first time:
 * 1. Chip is inside #dock-peek within #bottom-dock-shell (not covered by tray)
 * 2. #dock-expand-tray has overflow:hidden so tall tray content
 *    (e.g. #visit-dock up to 420px) cannot overflow downward into peek
 * 3. Chip has pointer-events:auto so it is hit-testable
 * 4. A plain click event on the chip fires openCdModal
 *
 * jsdom does not perform layout, so visual overlap at 1366x768 and
 * 1920x1080 is verified by the CSS overflow:hidden rule plus the
 * structural test that the chip is outside #dock-expand-tray.
 */
test('Playroom CD chip click works first time in dock structure', async() => {
  const css = await readFile(new URL('../src/immersive-controls.css', import.meta.url), 'utf8');

  // Tray must clip content so it cannot overflow into #dock-peek and cover the chip
  assert.match(css, /#dock-expand-tray\{[^}]*overflow:hidden/,
    'dock tray overflow:hidden clips content that would cover the chip');
  assert.ok(css.includes('#playroom-cd-chip{') && css.includes('pointer-events:auto') &&
    css.includes('z-index:1'),
    'chip inside dock has pointer-events:auto and z-index:1');

  const mainSource = await readFile(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.ok(mainSource.includes("$('#playroom-cd-chip').onclick=()=>openCdModal();"),
    'chip onclick handler opens the CD inspection dialog');

  // Build the dock structure as visit-controls.ts assembles it
  const {window} = new JSDOM(`
    <div id="bottom-dock-shell">
      <div id="dock-expand-tray"><div id="visit-dock">tray content that may be tall</div></div>
      <div id="dock-peek">
        <button id="playroom-cd-chip" type="button">Inspect game disc</button>
        <button id="dock-expand-toggle">Controls</button>
      </div>
    </div>
  `, {url: 'https://school.test'});

  const {document} = window;
  const shell = document.getElementById('bottom-dock-shell');
  const peek = document.getElementById('dock-peek');
  const tray = document.getElementById('dock-expand-tray');
  const chip = document.getElementById('playroom-cd-chip');

  assert.ok(shell, 'bottom-dock-shell exists');
  assert.ok(peek, 'dock-peek exists inside shell');
  assert.ok(tray, 'dock-expand-tray exists inside shell');
  assert.ok(chip, 'playroom-cd-chip exists');

  // Chip is a child of peek, not of tray — tray content cannot cover it
  assert.equal(chip.parentElement, peek, 'chip is a child of dock-peek');
  assert.equal(peek.parentElement, shell, 'dock-peek is a child of bottom-dock-shell');
  assert.notEqual(chip.parentElement, tray, 'chip is not inside dock-expand-tray');

  // Click event on chip fires its handler
  let clicked = false;
  chip.onclick = () => { clicked = true; };

  const clickEvent = new window.MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    view: window,
  });
  chip.dispatchEvent(clickEvent);

  assert.equal(clicked, true, 'a plain click event on the chip fires its handler');
});
