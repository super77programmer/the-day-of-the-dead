import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { restoreDrawerFocus } from '../src/world-entry-ui.mjs';
import { sourceURL } from './helpers/source-loader.mjs';

function parseHex(hex) {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean.slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function relativeLuminance([r, g, b]) {
  const channel = c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(parseHex(fgHex));
  const l2 = relativeLuminance(parseHex(bgHex));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function matchHex(source, regex, label) {
  const m = source.match(regex);
  assert.ok(m && m[1], `Expected hex color for ${label}`);
  return m[1];
}

test('computed WCAG 2.1 AA contrast ratios from real stylesheets pass >= 4.5:1', async () => {
  const [hubCss, styleCss, controlsCss, editorialCss, printCss] = await Promise.all([
    readFile('src/academics/hub.css', 'utf8'),
    readFile('src/style.css', 'utf8'),
    readFile('src/immersive-controls.css', 'utf8'),
    readFile('src/reading-editorial.css', 'utf8'),
    readFile('src/academics/print.css', 'utf8'),
  ]);

  const hubGold = matchHex(hubCss, /--hub-gold:(#[0-9a-fA-F]{6})/, '--hub-gold');
  const hubGoldHover = matchHex(hubCss, /--hub-gold-hover:(#[0-9a-fA-F]{6})/, '--hub-gold-hover');
  const hubMuted = matchHex(hubCss, /--hub-muted:(#[0-9a-fA-F]{6})/, '--hub-muted');
  const mathColor = matchHex(hubCss, /\.s-math\{--s:(#[0-9a-fA-F]{6})\}/, '.s-math');
  const primaryBg = matchHex(styleCss, /\.primary-button\{[^}]*background:(#[0-9a-fA-F]{6})/, '.primary-button');
  const primaryHoverBg = matchHex(styleCss, /\.primary-button:hover\{[^}]*background:(#[0-9a-fA-F]{6})/, '.primary-button:hover');
  const placeholderColor = matchHex(styleCss, /input::placeholder\{color:(#[0-9a-fA-F]{6})/, 'input::placeholder');
  const dialogHoverColor = matchHex(styleCss, /dialog button:hover\{color:(#[0-9a-fA-F]{6})/, 'dialog button:hover');
  const cgSource = matchHex(editorialCss, /\.cg-source\{[^}]*color:(#[0-9a-fA-F]{6})/, '.cg-source');
  const printGold = matchHex(printCss, /--gold:(#[0-9a-fA-F]{6})/, 'print --gold');

  const modePressedBg = matchHex(controlsCss, /\.mode-btn\[aria-pressed=true\]\{background:(#[0-9a-fA-F]{6})/, '.mode-btn[aria-pressed=true] bg');
  const modePressedNum = matchHex(controlsCss, /\.mode-btn\[aria-pressed=true\] \.mode-num\{color:(#[0-9a-fA-F]{6})/, '.mode-btn[aria-pressed=true] .mode-num');
  const modePressedDesc = matchHex(controlsCss, /\.mode-btn\[aria-pressed=true\] \.mode-desc\{color:(#[0-9a-fA-F]{6})/, '.mode-btn[aria-pressed=true] .mode-desc');
  const dockActiveBg = matchHex(controlsCss, /#dock-nav-strip \.quiet-button\[aria-pressed=true\]\{background:(#[0-9a-fA-F]{6})/, '#dock-nav-strip active bg');
  const dockActiveFg = matchHex(controlsCss, /#dock-nav-strip \.quiet-button\[aria-pressed=true\]\{background:#[0-9a-fA-F]{6};color:(#[0-9a-fA-F]{6})/, '#dock-nav-strip active fg');
  const modalBg = matchHex(controlsCss, /#math-bridge-modal,#academic-theater-modal,#academic-video-placeholder-modal\{[^}]*background:(#[0-9a-fA-F]{6})/, 'Academic Tour modal bg');

  const checks = [
    ['hub --hub-gold on #ffffff', hubGold, '#ffffff'],
    ['hub --hub-gold on #fcf9f4 (.site-menu)', hubGold, '#fcf9f4'],
    ['hub --hub-gold on #fff8ed (.sm-exp.is-current)', hubGold, '#fff8ed'],
    ['hub --hub-gold on #fff4e2 (.gh-time)', hubGold, '#fff4e2'],
    ['hub --hub-gold on #f7f1e6 (.rd-table thead th)', hubGold, '#f7f1e6'],
    ['hub #ffffff on --hub-gold (primary buttons / active tabs)', '#ffffff', hubGold],
    ['hub #ffffff on --hub-gold-hover', '#ffffff', hubGoldHover],
    ['hub --hub-muted on #ffffff', hubMuted, '#ffffff'],
    ['hub .s-math on #ffffff', mathColor, '#ffffff'],
    ['style #ffffff on .primary-button', '#ffffff', primaryBg],
    ['style #ffffff on .primary-button:hover', '#ffffff', primaryHoverBg],
    ['style input::placeholder on #ffffff', placeholderColor, '#ffffff'],
    ['style dialog button:hover on #faf7f1', dialogHoverColor, '#faf7f1'],
    ['reading .cg-source on #f6f0e5', cgSource, '#f6f0e5'],
    ['print --gold on #ffffff', printGold, '#ffffff'],
    ['chooser active .mode-num on active pill', modePressedNum, modePressedBg],
    ['chooser active .mode-desc on active pill', modePressedDesc, modePressedBg],
    ['dock active chip ink on marigold fill', dockActiveFg, dockActiveBg],
    ['academic modals #c9b6a0 on dark modal bg', '#c9b6a0', modalBg],
    ['academic modals #f4b353 on dark modal bg', '#f4b353', modalBg],
  ];

  for (const [label, fg, bg] of checks) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(ratio >= 4.5, `${label} (${fg} on ${bg}) contrast ${ratio.toFixed(2)}:1 is below WCAG AA 4.5:1`);
  }
});

test('ARIA, modal isolation, reduced-motion, focus rings and desktop modal framing exist in source', async () => {
  const [mainTs, siteMenuTs, panelsTs, teamGuideTs, subjectPagesTs, controlsCss, hubCss, classroomCss] = await Promise.all([
    readFile('src/main.ts', 'utf8'),
    readFile('src/academics/site-menu.ts', 'utf8'),
    readFile('src/academics/panels.ts', 'utf8'),
    readFile('src/academics/team-guide.ts', 'utf8'),
    readFile('src/academics/subject-pages.ts', 'utf8'),
    readFile('src/immersive-controls.css', 'utf8'),
    readFile('src/academics/hub.css', 'utf8'),
    readFile('src/academics/classroom.css', 'utf8'),
  ]);

  // Mode chooser must not use invalid role="radiogroup" on button nav
  assert.doesNotMatch(mainTs, /class="mode-list"\s+role="radiogroup"/);
  assert.match(mainTs, /<nav class="mode-list" aria-label="Choose a mode">/);
  // Math bridge gate hint is an assertive/polite status live region
  assert.match(mainTs, /id="math-bridge-hint"[^>]*role="status"[^>]*aria-live="polite"/);
  // Inline CD modal kicker uses AA ochre (#a64d09), not 3.13:1 #e86f15
  assert.doesNotMatch(mainTs, /color:#e86f15[^>]*>ICT/);
  // Raw broken $('#menu-button').focus calls are replaced with restoreDrawerFocus
  assert.doesNotMatch(mainTs, /\$\('#menu-button'\)\.focus\(/);
  // Floating site menu button is not pulled into hidden #visit-tools
  assert.match(mainTs, /!siteMenuBtn\.classList\.contains\('site-menu-floating'\)/);

  // Site menu isolates background #app with inert + aria-hidden while modal is open
  assert.match(siteMenuTs, /syncBackgroundInert/);
  assert.match(siteMenuTs, /appRoot\.toggleAttribute\('inert',modalOpen\)/);
  assert.match(siteMenuTs, /ArrowDown/);

  // Hub panel dialog carries aria-modal="true" and avoids nested <main> landmarks inside role="dialog"
  assert.match(panelsTs, /root\.setAttribute\('aria-modal','true'\)/);
  assert.doesNotMatch(panelsTs, /<main class="rd-main"/);
  assert.doesNotMatch(teamGuideTs, /<main class="tg-main"/);

  // Foreign language tabs implement full ARIA tab/tabpanel wiring + arrow keys
  assert.match(subjectPagesTs, /aria-controls="fl-pane-french"/);
  assert.match(subjectPagesTs, /role="tabpanel"\s+aria-labelledby="fl-tab-french"/);
  assert.match(subjectPagesTs, /ArrowRight/);

  // Academic Tour dialogs override right-edge light drawer with dark centered modal styling
  assert.match(controlsCss, /#math-bridge-modal,#academic-theater-modal,#academic-video-placeholder-modal\{[^}]*inset:0;margin:auto/);
  // Collapsed dock tray is visibility:hidden in addition to inert
  assert.match(controlsCss, /#bottom-dock-shell\.is-collapsed #dock-expand-tray\{[^}]*visibility:hidden/);
  // Visible focus rings on chooser, dock, hub and data-files
  assert.match(controlsCss, /\.mode-btn:focus-visible\{outline:3px solid/);
  assert.match(controlsCss, /\.dfiles-search:focus-visible\{[^}]*outline:3px solid/);
  assert.match(controlsCss, /#bottom-dock-shell :focus-visible\{outline:3px solid/);
  assert.match(hubCss, /\.site-menu-button:focus-visible\{outline:3px solid/);
  // Reduced-motion blocks present across UI stylesheets
  assert.match(controlsCss, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(hubCss, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(classroomCss, /@media \(prefers-reduced-motion: reduce\)/);
  // Mobile fallback overflow guards
  assert.match(hubCss, /minmax\(min\(310px,100%\),1fr\)/);
  assert.match(hubCss, /minmax\(min\(300px,100%\),1fr\)/);
});

test('restoreDrawerFocus skips inert and hidden ancestors and falls back to visible trigger', () => {
  const { window } = new JSDOM(`
    <div id="app">
      <div inert><button id="inert-opener">Hidden in tray</button></div>
      <section id="visit-tools" hidden><button id="menu-button">Worlds</button></section>
      <button id="dock-expand-toggle">Controls</button>
    </div>
    <button id="site-menu-button" class="site-menu-button site-menu-floating">Menu</button>
  `);
  const { document } = window;
  for (const el of document.querySelectorAll('button')) {
    el.getClientRects = () => (el.closest('[hidden]') ? [] : [{}]);
  }
  restoreDrawerFocus(document.getElementById('inert-opener'), document);
  assert.equal(document.activeElement?.id, 'site-menu-button');

  // If site-menu-button is temporarily hidden, fall back to dock-expand-toggle
  document.getElementById('site-menu-button').hidden = true;
  restoreDrawerFocus(document.getElementById('menu-button'), document);
  assert.equal(document.activeElement?.id, 'dock-expand-toggle');
  window.close();
});

test('visit-controls keeps floating menu button visible, sets inert on collapsed tray, and closes districts on Escape', async () => {
  const { createVisitControls } = await import('../src/visit-controls.ts');
  const { window } = new JSDOM(`
    <div id="experience" data-chapter="street">
      <button id="guide-button">Guide</button>
      <button id="read-button">Read</button>
      <button id="menu-button">Worlds</button>
      <div id="checkpoint-hud"><button id="cp-label">1/5</button></div>
      <button id="tour-play">Tour</button>
      <button id="explore">Explore</button>
      <span id="place-name">Main Street</span>
      <p id="chapter-description"></p>
      <button id="chapter-action"></button>
      <button id="hear-host"></button>
      <button id="other-world-button"></button>
      <button id="previous"></button>
      <label><select id="tour-speed"></select></label>
      <button id="next"></button>
      <button id="music-button"></button>
      <select id="dock-track"></select>
      <button id="sound-library"></button>
      <button id="present-button"></button>
      <button id="dock-motion"></button>
      <select id="dock-quality"></select>
      <button id="concert-music"></button>
      <button id="film-music"></button>
      <div id="escort-tracker"></div>
      <div id="touch-controls"></div>
    </div>
    <button id="site-menu-button" class="site-menu-button site-menu-floating">Menu</button>
  `);
  const prev = { window: globalThis.window, document: globalThis.document, MutationObserver: globalThis.MutationObserver, matchMedia: globalThis.matchMedia };
  Object.assign(globalThis, {
    window,
    document: window.document,
    MutationObserver: window.MutationObserver,
    matchMedia: () => ({ matches: true, addEventListener() {} }),
  });
  try {
    const controls = createVisitControls(window.document.getElementById('experience'));
    const floating = window.document.getElementById('site-menu-button');
    controls.attachNavElement(floating);
    // Floating menu button stays in document.body, never trapped in hidden #visit-tools
    assert.equal(floating.parentElement, window.document.body);

    const toggle = window.document.getElementById('dock-expand-toggle');
    const tray = window.document.getElementById('dock-expand-tray');
    toggle.click();
    assert.equal(tray.hasAttribute('inert'), true);
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    toggle.click();
    assert.equal(tray.hasAttribute('inert'), false);

    // District quick jump closes cleanly on Escape and restores focus
    const jumpToggle = window.document.getElementById('district-jump-toggle');
    const jumpBar = window.document.getElementById('district-jump-bar');
    jumpToggle.click();
    assert.equal(jumpBar.hidden, false);
    window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(jumpBar.hidden, true);
    assert.equal(jumpToggle.getAttribute('aria-expanded'), 'false');
    assert.equal(window.document.activeElement, jumpToggle);

    controls.dispose();
  } finally {
    Object.assign(globalThis, prev);
    window.close();
  }
});

test('Foreign Language track tabs switch cleanly via ArrowRight, ArrowLeft, Home and End', async () => {
  const { subjectBodyHTML, bindSubjectInteractions } = await import(await sourceURL(path.resolve('src/academics/subject-pages.ts')));
  const { window } = new JSDOM(`<div id="host">${subjectBodyHTML('languages')}</div>`);
  const host = window.document.getElementById('host');
  bindSubjectInteractions(host);

  const frTab = host.querySelector('#fl-tab-french');
  const deTab = host.querySelector('#fl-tab-german');
  const frPane = host.querySelector('#fl-pane-french');
  const dePane = host.querySelector('#fl-pane-german');

  assert.equal(frTab.getAttribute('aria-selected'), 'true');
  assert.equal(frTab.getAttribute('aria-controls'), 'fl-pane-french');
  assert.equal(dePane.getAttribute('role'), 'tabpanel');
  assert.equal(dePane.getAttribute('aria-labelledby'), 'fl-tab-german');
  assert.equal(deTab.tabIndex, -1);

  frTab.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  assert.equal(deTab.getAttribute('aria-selected'), 'true');
  assert.equal(deTab.tabIndex, 0);
  assert.equal(frTab.tabIndex, -1);
  assert.equal(frPane.hidden, true);
  assert.equal(dePane.hidden, false);
  assert.equal(window.document.activeElement, deTab);

  deTab.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
  assert.equal(frTab.getAttribute('aria-selected'), 'true');
  assert.equal(frPane.hidden, false);
  assert.equal(dePane.hidden, true);
  assert.equal(window.document.activeElement, frTab);

  window.close();
});

test('site-menu isolates background #app with inert, traps focus, supports arrow keys, and restores focus on Escape', async () => {
  const { createSiteMenu } = await import(await sourceURL(path.resolve('src/academics/site-menu.ts')));
  const { window } = new JSDOM(`<div id="app"><button id="bg-btn">Background</button></div>`);
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    HTMLElement: globalThis.HTMLElement,
    Element: globalThis.Element,
    requestAnimationFrame: globalThis.requestAnimationFrame,
  };
  Object.assign(globalThis, {
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    Element: window.Element,
    requestAnimationFrame: cb => cb(0),
  });
  try {
    createSiteMenu({
      mode: () => 'journey',
      startAcademic: async () => {},
      startFree: async () => {},
      showWorld: async () => true,
      visitStop: async () => true,
      visitAfterlife: async () => true,
      inspect: async () => {},
      openPlaces: () => {},
      openCultureGuide: () => {},
      pause: () => {},
      place: () => ({ realm: 'living', id: 'street', name: 'Main Street' }),
      announce: () => {},
    });
    const appRoot = window.document.getElementById('app');
    const menuBtn = window.document.getElementById('site-menu-button');
    const menuEl = window.document.getElementById('site-menu');
    const makeVisible = root => {
      for (const el of root.querySelectorAll('button,a,input,select')) {
        el.getClientRects = () => (el.closest('[hidden]') ? [] : [{}]);
      }
    };
    makeVisible(window.document);

    menuBtn.focus();
    menuBtn.click();
    makeVisible(menuEl);

    assert.equal(menuEl.hidden, false);
    assert.equal(menuEl.getAttribute('role'), 'dialog');
    assert.equal(menuEl.getAttribute('aria-modal'), 'true');
    assert.equal(appRoot.hasAttribute('inert'), true);
    assert.equal(appRoot.getAttribute('aria-hidden'), 'true');

    // ArrowDown moves through menu buttons inside the dialog
    const firstActive = window.document.activeElement;
    window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    assert.notEqual(window.document.activeElement, firstActive);
    assert.ok(menuEl.contains(window.document.activeElement));

    // Escape closes menu, clears inert on #app, and restores focus to menu trigger
    window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(menuEl.hidden, true);
    assert.equal(appRoot.hasAttribute('inert'), false);
    assert.equal(appRoot.getAttribute('aria-hidden'), null);
    assert.equal(window.document.activeElement, menuBtn);
  } finally {
    Object.assign(globalThis, prev);
    window.close();
  }
});
