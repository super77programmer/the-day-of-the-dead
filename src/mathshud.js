/* Path Game Maker: in-world 3D maths HUD for the runner.
 * Pure state machine (no THREE, no DOM) plus a lazy THREE panel builder.
 * All HUD text lives on 3D mesh panels in the scene (CanvasTexture on
 * PlaneGeometry, THREE.Line minimap). No DOM overlay screens are created.
 * English only. No Arabic. No photos. No network.
 * Exports window.R3D.MathsHud in a browser and module.exports under Node.
 */
(function () {
  'use strict';

  function getPathModel() {
    if (typeof globalThis !== 'undefined' && globalThis.PathModel) return globalThis.PathModel;
    try {
      if (typeof require !== 'undefined') return require('../pathmodel.js');
    } catch (e) { /* fall through to hardcoded exact values */ }
    return null;
  }

  var PM = getPathModel();

  var TIMER_MIN_SECONDS = 40;
  var TIMER_MAX_SECONDS = 90;
  var LISTEN_MAX_MS = 12000;
  var ASSIST_AFTER_FAILS = 3;
  var ASSIST_AFTER_STUCK_MS = 4 * 60 * 1000;
  var MAX_LIVES = 3;
  var COIN_SCORE = 10;
  var COUNTDOWN_SECONDS = 3;

  // Binding numbers from R3D_CONTRACT.md (advisor Dot spec, Dec 4 8:30 PM).
  // Equations, domains and a/slope come from pathmodel.js (source of truth).
  var BINDING = [
    { targetSeconds: 48, repeats: 5, speedStart: 8.0, speedEnd: 9.4 },
    { targetSeconds: 56, repeats: 6, speedStart: 8.6, speedEnd: 10.0 },
    { targetSeconds: 56, repeats: 6, speedStart: 9.2, speedEnd: 10.6 },
    { targetSeconds: 64, repeats: 7, speedStart: 9.8, speedEnd: 11.2 },
    { targetSeconds: 72, repeats: 8, speedStart: 10.4, speedEnd: 11.8 },
    { targetSeconds: 80, repeats: 9, speedStart: 11.0, speedEnd: 12.4 }
  ];

  function buildLevels() {
    var levels = [];
    for (var i = 0; i < 6; i++) {
      var piece = PM && PM.pieces ? PM.pieces[i] : null;
      var fallback = [
        { number: 1, min: 0, max: 4, type: 'line', equation: 'y = 0.5x' },
        { number: 2, min: 4, max: 8, type: 'parabola', equation: 'y = -0.5(x - 6)² + 4', a: -0.5 },
        { number: 3, min: 8, max: 12, type: 'line', equation: 'y = -0.25x + 4' },
        { number: 4, min: 12, max: 16, type: 'parabola', equation: 'y = -0.5(x - 14)² + 3', a: -0.5 },
        { number: 5, min: 16, max: 20, type: 'line', equation: 'y = 0.25x - 3' },
        { number: 6, min: 20, max: 24, type: 'parabola', equation: 'y = -0.5(x - 22)² + 4', a: -0.5 }
      ][i];
      var p = piece || fallback;
      var info = null;
      if (PM && typeof PM.pieceInfo === 'function' && piece) {
        try { info = PM.pieceInfo(piece); } catch (e) { info = null; }
      }
      if (!info) {
        if (p.type === 'parabola') info = { label: 'a', value: -0.5, text: 'a = -0.5' };
        else {
          var slopes = [0.5, -0.5, -0.25, -0.5, 0.25, -0.5];
          info = { label: 'slope', value: slopes[i], text: 'slope m = ' + slopes[i] };
        }
      }
      levels.push(Object.freeze({
        index: i,
        level: i + 1,
        pieceNumber: p.number,
        equation: p.equation,
        domainMin: p.min,
        domainMax: p.max,
        type: p.type,
        a: p.type === 'parabola' ? (p.a !== undefined ? p.a : -0.5) : null,
        slope: p.type === 'line' ? info.value : null,
        infoLabel: info.label,
        infoValue: info.value,
        infoText: info.text,
        targetSeconds: BINDING[i].targetSeconds,
        repeats: BINDING[i].repeats,
        speedStart: BINDING[i].speedStart,
        speedEnd: BINDING[i].speedEnd
      }));
    }
    return Object.freeze(levels);
  }

  var LEVELS = buildLevels();

  function getLevelByIndex(index) {
    var i = Math.floor(Number(index));
    if (!isFinite(i)) i = 0;
    i = Math.max(0, Math.min(LEVELS.length - 1, i));
    return LEVELS[i];
  }

  function getLevel(state) {
    return getLevelByIndex(state && state.levelIndex);
  }

  function isTimerValid(level) {
    var t = level && level.targetSeconds;
    return typeof t === 'number' && t >= TIMER_MIN_SECONDS && t <= TIMER_MAX_SECONDS;
  }

  function formatTimer(seconds) {
    var s = Math.max(0, Math.ceil(Number(seconds) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : String(r));
  }

  function formatScore(score) {
    return 'Score ' + Math.max(0, Math.floor(Number(score) || 0));
  }

  function formatLives(lives) {
    var n = Math.max(0, Math.min(MAX_LIVES, Math.floor(Number(lives) || 0)));
    return 'Lives ' + n + ' of ' + MAX_LIVES;
  }

  function getWorking(level) {
    var L = level || LEVELS[0];
    var lines = [];
    lines.push('Level ' + L.level + ' of 6: ' + L.equation);
    lines.push('Domain: ' + L.domainMin + ' <= x <= ' + L.domainMax);
    lines.push(L.infoText);
    if (L.type === 'parabola') {
      lines.push('Vertex form: y = a(x - h)^2 + k with a = ' + L.a);
      lines.push('The arch peaks at the vertex and falls on both sides.');
    } else {
      lines.push('Straight line with slope m = ' + L.slope);
      lines.push('The blocks rise or fall steadily along the track.');
    }
    lines.push('Target time: ' + L.targetSeconds + ' seconds.');
    lines.push('Vertical scale: block top = 0.30 x f(x) metres.');
    return lines.join('\n');
  }

  function getEquationText(level) {
    var L = level || LEVELS[0];
    return L.equation + '\n' + L.domainMin + ' <= x <= ' + L.domainMax + '\n' + L.infoText;
  }

  function getFallbackText(level) {
    var L = level || LEVELS[0];
    var out = [];
    out.push('Level ' + L.level + ' of 6. ' + L.equation + '.');
    out.push('Domain: ' + L.domainMin + ' to ' + L.domainMax + '.');
    out.push(L.infoText + '.');
    out.push('Target time: ' + L.targetSeconds + ' seconds. Score: 10 points per coin. Lives: 3.');
    out.push('Controls: Left and Right arrows change lane. Up, W or Space jump. Down or S slide. P pause. M mute. T recording mode.');
    out.push('Press Enter to start. Press R to retry. Press Enter to continue when the level is complete.');
    return out.join(' ');
  }

  function createHud(options) {
    var opts = options || {};
    var levelIndex = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(Number(opts.levelIndex) || 0)));
    var level = LEVELS[levelIndex];
    return {
      levelIndex: levelIndex,
      state: 'title',
      score: Math.max(0, Math.floor(Number(opts.score) || 0)),
      lives: MAX_LIVES,
      coins: 0,
      timeLeft: level.targetSeconds,
      timeElapsed: 0,
      countdownLeft: 0,
      failsOnLevel: 0,
      totalFails: 0,
      stuckMs: 0,
      tourMode: Boolean(opts.tourMode),
      listenMs: 0,
      narrationDone: false,
      listenDone: !opts.tourMode,
      unlocked: false,
      assistDone: false,
      assistOffered: false,
      events: []
    };
  }

  function clone(state, patch) {
    var next = {};
    for (var k in state) next[k] = state[k];
    for (var p in patch) next[p] = patch[p];
    return next;
  }

  function shouldOfferAssist(state) {
    if (!state) return false;
    return state.failsOnLevel >= ASSIST_AFTER_FAILS || state.stuckMs >= ASSIST_AFTER_STUCK_MS;
  }

  function canContinue(state) {
    if (!state) return false;
    if (!state.listenDone) return false;
    return Boolean(state.unlocked || state.assistDone);
  }

  function getTourHook(state) {
    var s = state || createHud({ tourMode: true });
    var assist = shouldOfferAssist(s);
    var message;
    if (!s.listenDone) message = 'Listen first. Continue unlocks when the narration ends or after 12 seconds.';
    else if (!s.unlocked && !s.assistDone) {
      message = assist
        ? 'You can keep trying, or choose Watch the solution run. Either way Continue will unlock.'
        : 'Play the level to the altar gate to unlock Continue.';
    } else message = 'You can continue now.';
    return {
      tourMode: Boolean(s.tourMode),
      listenDone: Boolean(s.listenDone),
      unlocked: Boolean(s.unlocked),
      assistDone: Boolean(s.assistDone),
      assistOffered: Boolean(assist),
      canContinue: canContinue(s),
      message: message
    };
  }

  function updateHud(state, input, dt) {
    var inp = input || {};
    var step = typeof dt === 'number' && isFinite(dt) ? Math.max(0, dt) : 0;
    var s = state;
    var events = [];
    var patch = {};

    // Listen timer always advances in tour mode (audio failure never blocks).
    if (s.tourMode && !s.listenDone) {
      var listenMs = s.listenMs + step * 1000;
      if (inp.narrationEnded) {
        patch.listenMs = listenMs;
        patch.narrationDone = true;
        patch.listenDone = true;
        events.push('listenDone');
      } else if (listenMs >= LISTEN_MAX_MS) {
        patch.listenMs = listenMs;
        patch.listenDone = true;
        events.push('listenDone');
      } else {
        patch.listenMs = listenMs;
      }
    } else if (inp.narrationEnded && !s.narrationDone) {
      patch.narrationDone = true;
      if (s.tourMode) patch.listenDone = true;
    }

    var cur = clone(s, patch);
    var st = cur.state;

    if (st === 'returning') {
      return clone(cur, { events: [] });
    }

    if (inp.returnToTour) {
      return clone(cur, { state: 'returning', events: ['return'] });
    }

    if (st === 'title') {
      if (inp.start) {
        return clone(cur, { state: 'countdown', countdownLeft: COUNTDOWN_SECONDS, events: ['start'] });
      }
      return clone(cur, { events: events });
    }

    if (st === 'countdown') {
      var left = cur.countdownLeft - step;
      if (left <= 0) {
        return clone(cur, { state: 'running', countdownLeft: 0, events: events.concat(['countdownDone']) });
      }
      return clone(cur, { countdownLeft: left, events: events });
    }

    if (st === 'paused') {
      if (inp.pause || inp.resume) {
        return clone(cur, { state: 'running', events: ['resume'] });
      }
      return clone(cur, { events: events });
    }

    if (st === 'running') {
      if (inp.pause) {
        return clone(cur, { state: 'paused', events: ['pause'] });
      }
      var timeLeft = cur.timeLeft - step;
      var timeElapsed = cur.timeElapsed + step;
      var stuckMs = cur.stuckMs + step * 1000;
      var lives = cur.lives;
      var score = cur.score;
      var coins = cur.coins;
      var nextState = 'running';
      var extra = [];

      if (inp.coin) {
        score += COIN_SCORE;
        coins += 1;
        extra.push('coin');
      }
      if (inp.hit) {
        lives -= 1;
        extra.push('hit');
        if (lives <= 0) {
          nextState = 'failed';
          extra.push('failed');
        }
      }
      if (inp.finish) {
        nextState = 'complete';
        extra.push('finish');
      } else if (timeLeft <= 0 && nextState === 'running') {
        timeLeft = 0;
        nextState = 'failed';
        extra.push('timeout');
      }
      if (nextState === 'failed') {
        return clone(cur, {
          state: 'failed', lives: Math.max(0, lives), score: score, coins: coins,
          timeLeft: Math.max(0, timeLeft), timeElapsed: timeElapsed, stuckMs: stuckMs,
          failsOnLevel: cur.failsOnLevel + 1, totalFails: cur.totalFails + 1,
          assistOffered: (cur.failsOnLevel + 1) >= ASSIST_AFTER_FAILS || stuckMs >= ASSIST_AFTER_STUCK_MS,
          events: events.concat(extra)
        });
      }
      if (nextState === 'complete') {
        return clone(cur, {
          state: 'complete', lives: lives, score: score, coins: coins,
          timeLeft: Math.max(0, timeLeft), timeElapsed: timeElapsed, stuckMs: stuckMs,
          unlocked: true, events: events.concat(extra)
        });
      }
      return clone(cur, {
        state: 'running', lives: lives, score: score, coins: coins,
        timeLeft: Math.max(0, timeLeft), timeElapsed: timeElapsed, stuckMs: stuckMs,
        events: events.concat(extra)
      });
    }

    if (st === 'complete') {
      if (inp.next) {
        if (cur.levelIndex < LEVELS.length - 1) {
          var nl = LEVELS[cur.levelIndex + 1];
          return clone(cur, {
            levelIndex: cur.levelIndex + 1, state: 'countdown', countdownLeft: COUNTDOWN_SECONDS,
            lives: MAX_LIVES, timeLeft: nl.targetSeconds, timeElapsed: 0, stuckMs: 0,
            failsOnLevel: 0, events: ['next']
          });
        }
        return clone(cur, { state: 'returning', events: ['return'] });
      }
      if (inp.retry) {
        var rl = LEVELS[cur.levelIndex];
        return clone(cur, {
          state: 'countdown', countdownLeft: COUNTDOWN_SECONDS, lives: MAX_LIVES,
          timeLeft: rl.targetSeconds, timeElapsed: 0, stuckMs: 0, events: ['retry']
        });
      }
      return clone(cur, { events: events });
    }

    if (st === 'failed') {
      if (inp.assist && shouldOfferAssist(cur)) {
        return clone(cur, { state: 'assist', events: ['assistStart'] });
      }
      if (inp.retry) {
        var fl = LEVELS[cur.levelIndex];
        return clone(cur, {
          state: 'countdown', countdownLeft: COUNTDOWN_SECONDS, lives: MAX_LIVES,
          timeLeft: fl.targetSeconds, timeElapsed: 0, stuckMs: 0, events: ['retry']
        });
      }
      return clone(cur, { events: events });
    }

    if (st === 'assist') {
      if (inp.assistDone) {
        return clone(cur, { state: 'complete', unlocked: true, assistDone: true, events: ['assistDone'] });
      }
      return clone(cur, { events: events });
    }

    return clone(cur, { events: events });
  }

  // ---- THREE builder (lazy, zero cost until called) ----

  function getHudCost() {
    // One Group, 7 planes + 1 line + 1 dot sphere. Shared geometries.
    // Textures: 1024x256 + 3x(512x160) + 1536x512 + 1024x512, RGBA.
    // All well under caps (100 draws, 150k tris, 24 MiB).
    var textureBytes = (1024 * 256 + 3 * 512 * 160 + 1536 * 512 + 1024 * 512) * 4;
    return {
      drawCalls: 9,
      triangles: 320,
      textureBytes: textureBytes,
      geometryBytes: 4096,
      note: 'Estimate. Real cost measured in browser; see report.'
    };
  }

  function buildHudPanels(THREE, options) {
    if (!THREE) throw new Error('THREE is required to build HUD panels');
    var opts = options || {};
    var group = new THREE.Group();
    group.name = 'MathsHud3D';

    function makeTextPanel(width, height, texW, texH) {
      var canvas = document.createElement('canvas');
      canvas.width = texW;
      canvas.height = texH;
      var ctx = canvas.getContext('2d');
      var texture = new THREE.CanvasTexture(canvas);
      texture.minFilter = THREE.LinearFilter;
      var material = new THREE.MeshBasicMaterial({ map: texture, transparent: false, side: THREE.DoubleSide });
      var mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
      return { canvas: canvas, ctx: ctx, texture: texture, mesh: mesh, lastText: '' };
    }

    function drawPanel(panel, lines, fontPx, bg, fg) {
      var text = lines.join('\n');
      if (text === panel.lastText) return;
      panel.lastText = text;
      var ctx = panel.ctx;
      var W = panel.canvas.width;
      var H = panel.canvas.height;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = fg;
      ctx.font = '700 ' + fontPx + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var n = lines.length;
      for (var i = 0; i < n; i++) {
        var y = H * (i + 1) / (n + 1);
        ctx.fillText(lines[i], W / 2, y);
      }
      panel.texture.needsUpdate = true;
    }

    var equationPanel = makeTextPanel(4.8, 1.2, 1024, 256);
    equationPanel.mesh.position.set(3.2, 2.2, 0);
    group.add(equationPanel.mesh);

    var scorePanel = makeTextPanel(1.8, 0.55, 512, 160);
    scorePanel.mesh.position.set(-2.2, 1.5, -4.0);
    group.add(scorePanel.mesh);

    var livesPanel = makeTextPanel(1.8, 0.55, 512, 160);
    livesPanel.mesh.position.set(0, 1.5, -4.0);
    group.add(livesPanel.mesh);

    var timerPanel = makeTextPanel(1.8, 0.55, 512, 160);
    timerPanel.mesh.position.set(2.2, 1.5, -4.0);
    group.add(timerPanel.mesh);

    var titlePanel = makeTextPanel(6.0, 3.0, 1536, 512);
    titlePanel.mesh.position.set(0, 2.4, -6.0);
    group.add(titlePanel.mesh);

    var cardPanel = makeTextPanel(6.0, 3.0, 1024, 512);
    cardPanel.mesh.position.set(0, 2.4, -6.0);
    cardPanel.mesh.visible = false;
    group.add(cardPanel.mesh);

    // Minimap as a THREE.Line sampling f(x) for the current level domain.
    var minimapGroup = new THREE.Group();
    minimapGroup.name = 'MathsHudMinimap';
    minimapGroup.position.set(-3.4, 0.6, -3.0);
    group.add(minimapGroup);

    var lineGeom = new THREE.BufferGeometry();
    var lineMat = new THREE.LineBasicMaterial({ color: 0xffbf69 });
    var line = new THREE.Line(lineGeom, lineMat);
    minimapGroup.add(line);

    var dotGeom = new THREE.SphereGeometry(0.08, 8, 6);
    var dotMat = new THREE.MeshBasicMaterial({ color: 0x83e2d3 });
    var dot = new THREE.Mesh(dotGeom, dotMat);
    minimapGroup.add(dot);

    function updateMinimap(level, playerX) {
      var positions = [];
      var steps = 24;
      for (var i = 0; i <= steps; i++) {
        var x = level.domainMin + (level.domainMax - level.domainMin) * i / steps;
        var y = 0;
        if (PM && typeof PM.f === 'function') {
          y = PM.f(x);
          if (!isFinite(y)) y = 0;
        }
        var fx = 3 * (x - level.domainMin);
        var fy = 0.30 * y;
        positions.push(fx, fy, 0);
      }
      lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      var px = 3 * (Math.max(level.domainMin, Math.min(level.domainMax, Number(playerX) || level.domainMin)) - level.domainMin);
      var py = 0;
      if (PM && typeof PM.f === 'function') {
        var raw = PM.f(Math.max(level.domainMin, Math.min(level.domainMax, Number(playerX) || level.domainMin)));
        if (isFinite(raw)) py = 0.30 * raw;
      }
      dot.position.set(px, py, 0);
    }

    var cachedLevel = -1;
    var cachedState = '';

    function update(state, playerX) {
      var level = getLevel(state);
      if (level.index !== cachedLevel) {
        cachedLevel = level.index;
        updateMinimap(level, playerX);
      } else if (typeof playerX === 'number') {
        updateMinimap(level, playerX);
      }
      // Contract: the HUD shows the current piece, its equation and domain, and x.
      var eqLines = ['Piece ' + level.pieceNumber + ' of 6'].concat(getEquationText(level).split('\n'));
      if (typeof playerX === 'number' && isFinite(playerX)) {
        eqLines.push('x = ' + (Math.round(playerX * 10) / 10));
      }
      drawPanel(equationPanel, eqLines, 40, '#21172d', '#fff1db');
      drawPanel(scorePanel, [formatScore(state.score), state.coins + ' coins'], 56, '#21172d', '#fff1db');
      drawPanel(livesPanel, [formatLives(state.lives)], 56, '#21172d', '#fff1db');
      drawPanel(timerPanel, ['Time ' + formatTimer(state.timeLeft)], 56, '#21172d', '#fff1db');

      var key = state.state + ':' + state.levelIndex + ':' + state.score + ':' + state.lives + ':' + Math.ceil(state.timeLeft);
      if (key !== cachedState) {
        cachedState = key;
        if (state.state === 'title') {
          titlePanel.mesh.visible = true;
          cardPanel.mesh.visible = false;
          // Title card: equation, domain, a/slope working, per R3D_CONTRACT.
          drawPanel(titlePanel, getWorking(level).split('\n').concat(['Press Enter to start']), 40, '#21172d', '#fff1db');
        } else if (state.state === 'complete') {
          titlePanel.mesh.visible = false;
          cardPanel.mesh.visible = true;
          var last = state.levelIndex >= LEVELS.length - 1;
          drawPanel(cardPanel, [
            'Level complete',
            'Score ' + state.score,
            'Time left ' + formatTimer(state.timeLeft),
            last ? 'Press Enter to return to tour' : 'Press Enter for next level'
          ], 56, '#21172d', '#fff1db');
        } else if (state.state === 'failed') {
          titlePanel.mesh.visible = false;
          cardPanel.mesh.visible = true;
          var lines = ['Try again', 'Score ' + state.score, 'Press R to retry'];
          if (shouldOfferAssist(state)) lines.push('Press A to watch the solution run');
          drawPanel(cardPanel, lines, 56, '#21172d', '#fff1db');
        } else if (state.state === 'countdown') {
          titlePanel.mesh.visible = false;
          cardPanel.mesh.visible = true;
          drawPanel(cardPanel, ['Level ' + level.level, level.equation, 'Get ready'], 64, '#21172d', '#fff1db');
        } else if (state.state === 'paused') {
          titlePanel.mesh.visible = false;
          cardPanel.mesh.visible = true;
          drawPanel(cardPanel, ['Paused', 'Press P to resume'], 64, '#21172d', '#fff1db');
        } else if (state.state === 'assist') {
          titlePanel.mesh.visible = false;
          cardPanel.mesh.visible = true;
          drawPanel(cardPanel, ['Watch the solution run', level.equation, 'Press Enter when done'], 56, '#21172d', '#fff1db');
        } else if (state.state === 'returning') {
          titlePanel.mesh.visible = false;
          cardPanel.mesh.visible = false;
        } else {
          titlePanel.mesh.visible = false;
          cardPanel.mesh.visible = false;
        }
      }
    }

    function dispose() {
      var panels = [equationPanel, scorePanel, livesPanel, timerPanel, titlePanel, cardPanel];
      for (var i = 0; i < panels.length; i++) {
        panels[i].mesh.geometry.dispose();
        panels[i].texture.dispose();
        panels[i].mesh.material.dispose();
      }
      lineGeom.dispose();
      lineMat.dispose();
      dotGeom.dispose();
      dotMat.dispose();
      if (group.parent) group.parent.remove(group);
    }

    return {
      group: group,
      update: update,
      dispose: dispose,
      cost: getHudCost(),
      panels: {
        equation: equationPanel.mesh,
        score: scorePanel.mesh,
        lives: livesPanel.mesh,
        timer: timerPanel.mesh,
        title: titlePanel.mesh,
        card: cardPanel.mesh,
        minimap: minimapGroup
      }
    };
  }

  var api = Object.freeze({
    LEVELS: LEVELS,
    TIMER_MIN_SECONDS: TIMER_MIN_SECONDS,
    TIMER_MAX_SECONDS: TIMER_MAX_SECONDS,
    LISTEN_MAX_MS: LISTEN_MAX_MS,
    ASSIST_AFTER_FAILS: ASSIST_AFTER_FAILS,
    ASSIST_AFTER_STUCK_MS: ASSIST_AFTER_STUCK_MS,
    MAX_LIVES: MAX_LIVES,
    COIN_SCORE: COIN_SCORE,
    COUNTDOWN_SECONDS: COUNTDOWN_SECONDS,
    getLevelByIndex: getLevelByIndex,
    getLevel: getLevel,
    isTimerValid: isTimerValid,
    formatTimer: formatTimer,
    formatScore: formatScore,
    formatLives: formatLives,
    getWorking: getWorking,
    getEquationText: getEquationText,
    getFallbackText: getFallbackText,
    createHud: createHud,
    updateHud: updateHud,
    shouldOfferAssist: shouldOfferAssist,
    canContinue: canContinue,
    getTourHook: getTourHook,
    getHudCost: getHudCost,
    buildHudPanels: buildHudPanels
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else {
    globalThis.R3D = globalThis.R3D || {};
    globalThis.R3D.MathsHud = api;
  }
}());
