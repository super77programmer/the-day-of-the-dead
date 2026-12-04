import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const model = (await import('../pathmodel.js')).default;
globalThis.PathModel = model;
const Hud = require('../src/mathshud.js');

// Same ranges as build.mjs ARABIC_RE, written as escapes so this file itself is Arabic-free.
const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u;

test('levels match pathmodel exactly: equations, domains, a and slope', () => {
  assert.equal(Hud.LEVELS.length, 6);
  for (let i = 0; i < 6; i++) {
    const piece = model.pieces[i];
    const level = Hud.LEVELS[i];
    assert.equal(level.equation, piece.equation, `level ${i + 1} equation`);
    assert.equal(level.domainMin, piece.min);
    assert.equal(level.domainMax, piece.max);
    assert.equal(level.type, piece.type);
    assert.equal(level.pieceNumber, piece.number);
    const info = model.pieceInfo(piece);
    assert.equal(level.infoText, info.text);
    assert.equal(level.infoValue, info.value);
    assert.equal(level.infoLabel, info.label);
    if (piece.type === 'parabola') assert.equal(level.a, -0.5);
    else assert.equal(level.a, null);
  }
  assert.deepEqual(Hud.LEVELS.map(l => l.infoValue), [0.5, -0.5, -0.25, -0.5, 0.25, -0.5]);
});

test('level timers are within 40 seconds to 1:30 and match binding numbers', () => {
  assert.deepEqual(Hud.LEVELS.map(l => l.targetSeconds), [48, 56, 56, 64, 72, 80]);
  for (const level of Hud.LEVELS) {
    assert.ok(Hud.isTimerValid(level), `level ${level.level} timer ${level.targetSeconds}`);
    assert.ok(level.targetSeconds >= 40 && level.targetSeconds <= 90);
  }
  assert.equal(Hud.TIMER_MIN_SECONDS, 40);
  assert.equal(Hud.TIMER_MAX_SECONDS, 90);
  assert.equal(Hud.isTimerValid({ targetSeconds: 39 }), false);
  assert.equal(Hud.isTimerValid({ targetSeconds: 40 }), true);
  assert.equal(Hud.isTimerValid({ targetSeconds: 90 }), true);
  assert.equal(Hud.isTimerValid({ targetSeconds: 91 }), false);
});

test('formatTimer renders M:SS for the whole range', () => {
  assert.equal(Hud.formatTimer(40), '0:40');
  assert.equal(Hud.formatTimer(48), '0:48');
  assert.equal(Hud.formatTimer(60), '1:00');
  assert.equal(Hud.formatTimer(90), '1:30');
  assert.equal(Hud.formatTimer(0), '0:00');
  assert.equal(Hud.formatTimer(75.2), '1:16');
});

test('createHud starts on title with full lives, zero score and level timer', () => {
  const h = Hud.createHud();
  assert.equal(h.state, 'title');
  assert.equal(h.levelIndex, 0);
  assert.equal(h.lives, 3);
  assert.equal(h.score, 0);
  assert.equal(h.timeLeft, 48);
  assert.equal(h.listenDone, true, 'no listen needed outside tour');
  const tour = Hud.createHud({ tourMode: true });
  assert.equal(tour.listenDone, false);
  assert.equal(tour.listenMs, 0);
  assert.equal(tour.narrationDone, false);
});

test('title -> countdown -> running flow, timer counts down only while running', () => {
  let h = Hud.createHud();
  h = Hud.updateHud(h, { start: true }, 0);
  assert.equal(h.state, 'countdown');
  assert.deepEqual(h.events, ['start']);
  h = Hud.updateHud(h, {}, 1.5);
  assert.equal(h.state, 'countdown');
  assert.equal(h.timeLeft, 48, 'timer frozen during countdown');
  h = Hud.updateHud(h, {}, 1.5);
  assert.equal(h.state, 'running');
  assert.ok(h.events.includes('countdownDone'));
  h = Hud.updateHud(h, {}, 10);
  assert.equal(h.state, 'running');
  assert.equal(h.timeLeft, 38);
  assert.equal(h.timeElapsed, 10);
});

test('pause freezes the timer and resume continues', () => {
  let h = Hud.createHud();
  h = Hud.updateHud(h, { start: true }, 0);
  h = Hud.updateHud(h, {}, 3);
  assert.equal(h.state, 'running');
  h = Hud.updateHud(h, { pause: true }, 0);
  assert.equal(h.state, 'paused');
  const frozen = h.timeLeft;
  h = Hud.updateHud(h, {}, 10);
  assert.equal(h.state, 'paused');
  assert.equal(h.timeLeft, frozen);
  h = Hud.updateHud(h, { resume: true }, 0);
  assert.equal(h.state, 'running');
});

test('coins add 10 points each and hits cost one life', () => {
  let h = Hud.createHud();
  h = Hud.updateHud(h, { start: true }, 0);
  h = Hud.updateHud(h, {}, 3);
  h = Hud.updateHud(h, { coin: true }, 0);
  assert.equal(h.score, 10);
  assert.equal(h.coins, 1);
  h = Hud.updateHud(h, { coin: true }, 0);
  assert.equal(h.score, 20);
  h = Hud.updateHud(h, { hit: true }, 0);
  assert.equal(h.lives, 2);
  assert.equal(h.state, 'running');
  h = Hud.updateHud(h, { hit: true }, 0);
  assert.equal(h.lives, 1);
  h = Hud.updateHud(h, { hit: true }, 0);
  assert.equal(h.lives, 0);
  assert.equal(h.state, 'failed');
  assert.equal(h.failsOnLevel, 1);
});

test('timer expiry fails the level and retry resets lives and timer but keeps score', () => {
  let h = Hud.createHud();
  h = Hud.updateHud(h, { start: true }, 0);
  h = Hud.updateHud(h, {}, 3);
  h = Hud.updateHud(h, { coin: true }, 0);
  h = Hud.updateHud(h, {}, 100);
  assert.equal(h.state, 'failed');
  assert.equal(h.timeLeft, 0);
  assert.ok(h.events.includes('timeout'));
  h = Hud.updateHud(h, { retry: true }, 0);
  assert.equal(h.state, 'countdown');
  assert.equal(h.lives, 3);
  assert.equal(h.timeLeft, 48);
  assert.equal(h.score, 10, 'score kept across retry');
});

test('finish completes the level, unlocks the tour gate and next advances the level', () => {
  let h = Hud.createHud({ tourMode: true });
  h = Hud.updateHud(h, { narrationEnded: true }, 0);
  assert.equal(h.listenDone, true);
  h = Hud.updateHud(h, { start: true }, 0);
  h = Hud.updateHud(h, {}, 3);
  h = Hud.updateHud(h, { finish: true }, 0);
  assert.equal(h.state, 'complete');
  assert.equal(h.unlocked, true);
  assert.equal(Hud.canContinue(h), true);
  h = Hud.updateHud(h, { next: true }, 0);
  assert.equal(h.levelIndex, 1);
  assert.equal(h.state, 'countdown');
  assert.equal(h.timeLeft, 56);
  assert.equal(h.lives, 3);
  assert.equal(h.timeElapsed, 0);
});

test('last level next returns cleanly to the tour', () => {
  let h = Hud.createHud({ levelIndex: 5 });
  h = Hud.updateHud(h, { start: true }, 0);
  h = Hud.updateHud(h, {}, 3);
  h = Hud.updateHud(h, { finish: true }, 0);
  assert.equal(h.state, 'complete');
  h = Hud.updateHud(h, { next: true }, 0);
  assert.equal(h.state, 'returning');
  assert.deepEqual(h.events, ['return']);
});

test('manual listen-then-Continue: narration end or 12 seconds, never auto-advance', () => {
  let h = Hud.createHud({ tourMode: true });
  assert.equal(Hud.canContinue(h), false);
  h = Hud.updateHud(h, {}, 11.9);
  assert.equal(h.listenDone, false);
  assert.equal(Hud.canContinue(h), false);
  assert.equal(h.state, 'title', 'never auto-advances past a manual stop');
  h = Hud.updateHud(h, {}, 0.2);
  assert.equal(h.listenDone, true, '12 second cap unlocks listen');
  assert.equal(h.state, 'title', 'still waiting for the player');
  assert.equal(Hud.canContinue(h), false, 'maths gate still locked until finish');

  let h2 = Hud.createHud({ tourMode: true });
  h2 = Hud.updateHud(h2, { narrationEnded: true }, 1);
  assert.equal(h2.listenDone, true);
  assert.equal(h2.narrationDone, true);
  assert.equal(h2.state, 'title');
});

test('assist is offered after 3 fails or 4 minutes stuck and unlocks the gate', () => {
  assert.equal(Hud.ASSIST_AFTER_FAILS, 3);
  assert.equal(Hud.ASSIST_AFTER_STUCK_MS, 240000);
  let h = Hud.createHud();
  assert.equal(Hud.shouldOfferAssist(h), false);
  h = { ...h, failsOnLevel: 3 };
  assert.equal(Hud.shouldOfferAssist(h), true);
  h = { ...Hud.createHud(), stuckMs: 240000 };
  assert.equal(Hud.shouldOfferAssist(h), true);

  let f = Hud.createHud();
  f = Hud.updateHud(f, { start: true }, 0);
  f = Hud.updateHud(f, {}, 3);
  f = Hud.updateHud(f, { hit: true }, 0);
  f = Hud.updateHud(f, { hit: true }, 0);
  f = Hud.updateHud(f, { hit: true }, 0);
  assert.equal(f.state, 'failed');
  assert.equal(f.failsOnLevel, 1);
  f = Hud.updateHud(f, { retry: true }, 0);
  f = Hud.updateHud(f, {}, 3);
  f = Hud.updateHud(f, {}, 100);
  assert.equal(f.failsOnLevel, 2);
  f = Hud.updateHud(f, { retry: true }, 0);
  f = Hud.updateHud(f, {}, 3);
  f = Hud.updateHud(f, {}, 100);
  assert.equal(f.failsOnLevel, 3);
  assert.equal(Hud.shouldOfferAssist(f), true);
  f = Hud.updateHud(f, { assist: true }, 0);
  assert.equal(f.state, 'assist');
  f = Hud.updateHud(f, { assistDone: true }, 0);
  assert.equal(f.state, 'complete');
  assert.equal(f.unlocked, true);
  assert.equal(f.assistDone, true);
  assert.equal(Hud.canContinue(f), true);
});

test('assist is not offered before the threshold', () => {
  let f = Hud.createHud();
  f = Hud.updateHud(f, { start: true }, 0);
  f = Hud.updateHud(f, {}, 3);
  f = Hud.updateHud(f, {}, 100);
  assert.equal(f.state, 'failed');
  assert.equal(Hud.shouldOfferAssist(f), false);
  const before = f;
  f = Hud.updateHud(f, { assist: true }, 0);
  assert.equal(f.state, 'failed', 'assist ignored before threshold');
  assert.deepEqual(f.events, []);
  assert.equal(before.state, 'failed');
});

test('clean return to tour works from any state and preserves unlock', () => {
  let h = Hud.createHud({ tourMode: true });
  h = Hud.updateHud(h, { narrationEnded: true }, 0);
  h = Hud.updateHud(h, { start: true }, 0);
  h = Hud.updateHud(h, {}, 3);
  h = Hud.updateHud(h, { finish: true }, 0);
  assert.equal(Hud.canContinue(h), true);
  h = Hud.updateHud(h, { returnToTour: true }, 0);
  assert.equal(h.state, 'returning');
  assert.equal(h.unlocked, true);
  assert.equal(Hud.canContinue(h), true);
  const frozen = Hud.updateHud(h, { start: true, finish: true }, 5);
  assert.equal(frozen.state, 'returning');
  assert.deepEqual(frozen.events, []);
});

test('updateHud never mutates its input and returns fresh events each step', () => {
  const h = Hud.createHud();
  const snapshot = JSON.parse(JSON.stringify(h));
  const next = Hud.updateHud(h, { start: true }, 0);
  assert.deepEqual(h, snapshot);
  assert.notEqual(next, h);
  assert.deepEqual(next.events, ['start']);
  const idle = Hud.updateHud(next, {}, 0);
  assert.deepEqual(idle.events, [], 'events hold only this step');
});

test('equation, working and fallback text are English, exact and Arabic-free', () => {
  for (const level of Hud.LEVELS) {
    const eq = Hud.getEquationText(level);
    assert.ok(eq.includes(level.equation));
    assert.ok(eq.includes(String(level.domainMin)));
    assert.ok(eq.includes(String(level.domainMax)));
    assert.ok(eq.includes(level.infoText));
    const work = Hud.getWorking(level);
    assert.ok(work.includes(level.equation));
    assert.ok(work.includes('Target time'));
    const fb = Hud.getFallbackText(level);
    assert.ok(fb.includes(level.equation));
    assert.ok(fb.includes('Press Enter'));
    for (const text of [eq, work, fb, Hud.formatScore(10), Hud.formatLives(3)]) {
      assert.equal(ARABIC_RE.test(text), false, `Arabic found in: ${text}`);
    }
  }
  assert.equal(Hud.formatScore(20), 'Score 20');
  assert.equal(Hud.formatLives(2), 'Lives 2 of 3');
});

test('tour hook reports listen, unlock and assist for the tour integrator', () => {
  const h = Hud.createHud({ tourMode: true });
  const hook = Hud.getTourHook(h);
  assert.equal(hook.tourMode, true);
  assert.equal(hook.listenDone, false);
  assert.equal(hook.canContinue, false);
  assert.ok(hook.message.length > 0);
  const done = Hud.getTourHook({ ...h, listenDone: true, unlocked: true });
  assert.equal(done.canContinue, true);
  assert.equal(done.message, 'You can continue now.');
});

test('source creates no DOM overlay screens and stays English-only', () => {
  const src = readFileSync(new URL('../src/mathshud.js', import.meta.url), 'utf8');
  assert.equal(ARABIC_RE.test(src), false, 'source must not contain Arabic');
  assert.ok(!/createElement\(\s*['"]div['"]/i.test(src), 'no DOM overlay divs');
  assert.ok(!/createElement\(\s*['"]span['"]/i.test(src), 'no DOM overlay spans');
  assert.ok(!/innerHTML/i.test(src), 'no innerHTML HUD');
  assert.ok(!/appendChild/i.test(src), 'no DOM appendChild HUD');
  assert.ok(!/getContext\(\s*['"]2d['"]\s*\)\s*\)\s*;?\s*\/\*\s*overlay/i.test(src));
  assert.ok(src.includes('MathsHud3D'), 'panels are named 3D objects');
  assert.ok(src.includes('THREE.Line'), 'minimap is a 3D line object');
  assert.ok(src.includes('PlaneGeometry'), 'panels are 3D meshes');
});

test('HUD cost stays well under the binding caps', () => {
  const cost = Hud.getHudCost();
  assert.ok(cost.drawCalls <= 100, `draw calls ${cost.drawCalls} over 100`);
  assert.ok(cost.triangles <= 150000, `triangles ${cost.triangles} over 150k`);
  assert.ok(cost.textureBytes <= 24 * 1024 * 1024, 'textures over 24 MiB');
  assert.ok(cost.drawCalls <= 15, 'HUD sanity bound: draw calls stay far below the 100-draw cap');
  assert.ok(cost.geometryBytes < 0.3 * 1024 * 1024, 'HUD sanity bound: geometry stays under 0.3 MB');
});

test('3D panels receive the equation, score, lives and timer text (no DOM screens)', () => {
  const THREE = require('../vendor/three.min.js');
  const drawn = [];
  const stubCtx = {
    fillStyle: '', font: '', textAlign: '', textBaseline: '',
    fillRect() {},
    fillText(text) { drawn.push(String(text)); }
  };
  const realDocument = globalThis.document;
  globalThis.document = {
    createElement: () => ({ width: 0, height: 0, getContext: () => stubCtx, style: {} })
  };
  try {
    const built = Hud.buildHudPanels(THREE);
    let h = Hud.createHud();
    built.update(h, 0); // title card: equation/domain/working
    const titleText = drawn.join('\n');
    assert.ok(titleText.includes('Target time: 48 seconds'), 'title card shows the working');
    assert.ok(titleText.includes('Press Enter to start'), 'title card has the start prompt');
    h = Hud.updateHud(h, { start: true }, 0);
    built.update(h, 0); // countdown card: "Get ready"
    h = Hud.updateHud(h, {}, 3);
    h = Hud.updateHud(h, { coin: true }, 0);
    built.update(h, 6.5); // HUD row: piece, equation, score, lives, timer, x
    const text = drawn.join('\n');
    assert.ok(text.includes('Piece 1 of 6'), 'equation panel shows the current piece');
    assert.ok(text.includes(Hud.LEVELS[0].equation), 'equation panel shows the level equation');
    assert.ok(text.includes('0 <= x <= 4'), 'equation panel shows the domain');
    assert.ok(text.includes('slope m = 0.5'), 'equation panel shows slope or a');
    assert.ok(text.includes('x = 6.5'), 'equation panel shows the player x');
    assert.ok(text.includes('Score 10'), 'score panel shows the score');
    assert.ok(text.includes('Lives 3 of 3'), 'lives panel shows the lives');
    assert.ok(text.includes('Time 0:48'), 'timer panel shows the level timer');
    assert.ok(text.includes('Get ready'), 'countdown card is drawn on a 3D card panel');
    h = Hud.updateHud(h, { finish: true }, 0);
    built.update(h, 6.5);
    assert.ok(drawn.join('\n').includes('Level complete'), 'complete card is drawn on a 3D card panel');
    h = Hud.updateHud(h, { retry: true }, 0);
    h = Hud.updateHud(h, {}, 3);
    h = Hud.updateHud(h, { hit: true }, 0);
    h = Hud.updateHud(h, { hit: true }, 0);
    h = Hud.updateHud(h, { hit: true }, 0);
    assert.equal(h.state, 'failed');
    built.update(h, 6.5);
    assert.ok(drawn.join('\n').includes('Try again'), 'retry card is drawn on a 3D card panel');
    assert.equal(ARABIC_RE.test(text), false, 'panel text must be English only');
    // Panel count: 6 text planes + minimap dot are meshes, minimap curve is a Line.
    let meshes = 0;
    let lines = 0;
    built.group.traverse(o => { if (o.isMesh) meshes++; if (o.isLine) lines++; });
    assert.equal(meshes, 7, 'six text panels plus minimap dot');
    assert.equal(lines, 1, 'one minimap curve line');
    assert.equal(built.group.name, 'MathsHud3D');
    // No DOM overlay: the stub document only ever made canvases for textures.
    built.dispose();
  } finally {
    if (realDocument === undefined) delete globalThis.document;
    else globalThis.document = realDocument;
  }
});

test('every level working shows the calculated a or slope from pathmodel', () => {
  for (const level of Hud.LEVELS) {
    const work = Hud.getWorking(level);
    if (level.type === 'parabola') assert.ok(work.includes('a = -0.5'), `level ${level.level} a`);
    else assert.ok(work.includes('slope m = '), `level ${level.level} slope`);
    assert.ok(work.includes('0.30'), 'vertical scale documented');
  }
});
