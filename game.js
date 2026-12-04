(function () {
  'use strict';

  const M = window.PathModel;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const W = 1200;
  const H = 720;
  const gold = '#ffbf69';
  const cream = '#fff1db';
  const soft = '#cbbad5';
  const teal = '#83e2d3';
  const ink = '#211429';
  const colors = ['#ffb764', '#ef8db3', '#8fe0ce', '#f3a3d9', '#f0cc73', '#a8c7ff'];
  const speeds = [3.5, M.speed, 4.5];
  const keys = new Set();
  let speedIndex = 1;
  let run = M.createGame();
  let slideQueued = false;
  const particles = [];
  let started = false;
  let grid = false;
  let jumpQueued = false;
  let clock = 0;
  let previous = null;
  let accumulator = 0;
  let noticeUntil = 0;
  let paceUntil = 0;
  let toastText = '';
  let toastUntil = 0;
  let muted = false;
  let audio = null;

  function blip(freq, to, time, type = 'square', volume = 0.06) {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + time);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time);
      osc.connect(gain).connect(audio.destination);
      osc.start(now);
      osc.stop(now + time + 0.02);
    } catch (error) {
      muted = true;
    }
  }

  function reset(mode, start = true) {
    run = M.createGame({ mode, runSpeed: speeds[speedIndex] });
    slideQueued = false;
    particles.length = 0;
    camera = -1.6;
    started = start;
    jumpQueued = false;
    noticeUntil = 0;
    accumulator = 0;
  }

  window.addEventListener('keydown', event => {
    const key = event.code;
    if (!['Enter', 'Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'KeyT', 'KeyG', 'KeyK', 'KeyM', 'KeyR', 'Minus', 'Equal', 'NumpadAdd', 'NumpadSubtract'].includes(key)) return;
    event.preventDefault();
    keys.add(key);
    if (event.repeat) return;
    if (key === 'KeyG') grid = !grid;
    if (key === 'KeyM') { muted = !muted; toastText = muted ? 'Sound muted' : 'Sound on'; toastUntil = clock + 1.4; }
    if (key === 'KeyK') { shakeOn = !shakeOn; toastText = shakeOn ? 'Screen shake on' : 'Screen shake off'; toastUntil = clock + 1.4; }
    if (key === 'KeyT') reset(run.mode === 'trace' ? 'runner' : 'trace', run.mode !== 'trace');
    if (key === 'KeyR') reset(run.mode);
    if (key === 'Enter' && (!started || run.finished)) reset(run.mode);
    if ((key === 'ArrowDown' || key === 'KeyS') && started && !run.finished && run.mode === 'runner') slideQueued = true;
    if ((key === 'ArrowUp' || key === 'Space' || key === 'KeyW') && !run.finished && run.mode === 'runner') {
      if (!started) reset('runner');
      jumpQueued = true;
    }
    if (['Minus', 'Equal', 'NumpadAdd', 'NumpadSubtract'].includes(key)) {
      const direction = key === 'Minus' || key === 'NumpadSubtract' ? -1 : 1;
      speedIndex = Math.max(0, Math.min(speeds.length - 1, speedIndex + direction));
      if (run.mode === 'runner' && !started) reset('runner', false);
      paceUntil = clock + 2;
    }
  });
  canvas.addEventListener('pointerdown', () => {
    canvas.focus();
    if (!started && run.mode === 'runner') reset('runner');
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); jumpQueued = false; slideQueued = false; });
  document.addEventListener('visibilitychange', () => { previous = null; accumulator = 0; });

  function shape(points, fill, stroke, width = 1) {
    ctx.beginPath();
    for (const [i, [x, y]] of points.entries()) i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }

  function box(x, y, w, h, fill, stroke, radius = 12) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function ellipse(x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function text(value, x, y, size, fill = cream, weight = 600, align = 'left', family = 'system-ui, sans-serif') {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fill;
    ctx.fillText(value, x, y);
  }

  function flower(x, y, r) {
    ellipse(x, y, r * 1.38, r * 1.38, '#ff9c371e');
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ellipse(x + Math.cos(a) * r * 0.59, y + Math.sin(a) * r * 0.59,
        r * 0.47, r * 0.47, i % 2 ? '#ffae43' : '#ffd166');
    }
    ellipse(x, y, r * 0.42, r * 0.42, '#ed792c');
    ellipse(x - r * 0.13, y - r * 0.13, r * 0.16, r * 0.16, '#fff0ae');
  }

  function candle(x, y, h, lit = true) {
    const w = h * 0.40;
    box(x - w / 2, y - h * 0.68, w, h * 0.68, lit ? '#ffe1a5' : '#5d4a5e', null, w * 0.2);
    if (!lit) return;
    const sway = Math.sin(clock * 9 + x) * w * 0.17;
    ellipse(x, y - h * 0.79, w * 1.15, h * 0.29, '#ffac4a26');
    shape([[x, y - h * 0.70], [x - w * 0.37, y - h * 0.82], [x + sway, y - h], [x + w * 0.36, y - h * 0.82]], '#ffae52');
    ellipse(x, y - h * 0.79, w * 0.15, h * 0.07, '#fff4ad');
  }

  function papel(x, y, w, fill) {
    const h = w * 0.72;
    shape([[x, y], [x + w, y], [x + w, y + h * 0.85], [x + w * 0.75, y + h],
      [x + w * 0.50, y + h * 0.85], [x + w * 0.25, y + h], [x, y + h * 0.85]], fill);
    ellipse(x + w / 2, y + h * 0.42, w * 0.12, h * 0.18, '#24152f');
    for (const u of [0.23, 0.77]) ellipse(x + w * u, y + h * 0.61, w * 0.063, h * 0.10, '#24152f');
  }

  function skull(x, y, s, hero = false) {
    ellipse(x, y - 14 * s, 17 * s, 14 * s, hero ? '#fff1d7' : '#ddcab4');
    box(x - 10 * s, y - 13 * s, 20 * s, 13 * s, '#fff1d7', null, 4 * s);
    for (const sign of [-1, 1]) {
      ellipse(x + sign * 7 * s, y - 16 * s, 5.2 * s, 5.1 * s, hero ? '#a94480' : '#72546d');
      ellipse(x + sign * 7 * s, y - 16 * s, 3.3 * s, 3.5 * s, ink);
      if (hero) ellipse(x + sign * 7 * s + 1.1 * s, y - 17 * s, s, s, '#ffe493');
    }
    shape([[x, y - 13 * s], [x - 2.7 * s, y - 8 * s], [x + 2.7 * s, y - 8 * s]], '#633050');
    shape([[x - 7 * s, y - 5 * s], [x + 7 * s, y - 5 * s]], null, '#5b3a50', s);
    for (const gap of [-3, 0, 3]) shape([[x + gap * s, y - 6 * s], [x + gap * s, y - 3 * s]], null, '#5b3a50', s * 0.8);
    if (hero) flower(x, y - 27 * s, 4.5 * s);
  }

  function buildBackdrop() {
    const layer = document.createElement('canvas');
    layer.width = W;
    layer.height = H;
    const b = layer.getContext('2d');
    const wash = b.createLinearGradient(0, 95, 0, 650);
    wash.addColorStop(0, '#201831');
    wash.addColorStop(0.60, '#3e2346');
    wash.addColorStop(1, '#803e58');
    b.fillStyle = wash;
    b.fillRect(0, 0, W, H);
    const moon = b.createRadialGradient(805, 253, 10, 805, 253, 150);
    moon.addColorStop(0, '#ffd58050');
    moon.addColorStop(1, '#ffd58000');
    b.fillStyle = moon;
    b.fillRect(655, 103, 300, 300);
    b.fillStyle = '#f8ca8b';
    b.beginPath();
    b.arc(805, 253, 42, 0, Math.PI * 2);
    b.fill();
    for (let i = 0; i < 68; i++) {
      const x = (i * 137 + 23) % W;
      const y = 160 + (i * 71) % 315;
      b.fillStyle = i % 5 === 0 ? '#ffd79d9e' : '#e4b9db66';
      b.fillRect(x, y, i % 7 === 0 ? 3 : 1.5, i % 7 === 0 ? 3 : 1.5);
    }
    return layer;
  }

  const backdrop = buildBackdrop();

  function buildLayer(far) {
    const layer = document.createElement('canvas');
    layer.width = W;
    layer.height = H;
    const b = layer.getContext('2d');
    const points = far
      ? [[0, 0], [86, -29], [180, -6], [299, -76], [386, -42], [445, -24], [593, -77], [670, -33], [721, -16], [887, -84], [972, -32], [1060, -46], [1200, 0]]
      : [[0, 0], [83, -22], [177, 6], [250, 13], [360, -14], [447, 14], [555, -9], [652, 9], [762, -29], [876, 18], [969, 2], [1088, -23], [1200, 0]];
    b.fillStyle = far ? '#4f304e' : '#35223c';
    b.beginPath();
    b.moveTo(0, H);
    points.forEach(([x, y]) => b.lineTo(x, (far ? 458 : 473) + y));
    b.lineTo(W, H);
    b.fill();
    if (far) return layer;
    const win = (x, y, i) => { b.fillStyle = i % 3 ? '#e0a066' : '#ffcf7a'; b.fillRect(x, y, 4, 6); };
    for (let i = 0; i < 30; i++) {
      const x = i * 40 + (i * 11) % 9;
      const base = 492 - (i * 19) % 14;
      const height = 18 + (i * 7) % 22;
      const w = 30 + (i * 3) % 8;
      b.fillStyle = ['#2b1d36', '#33213b', '#281a31'][i % 3];
      b.fillRect(x, base - height, w, 90);
      b.fillStyle = '#5a3346';
      b.fillRect(x - 2, base - height - 3, w + 4, 4);
      if (i % 3 !== 1) win(x + 6, base - height + 8, i);
      if (height > 26) win(x + w - 10, base - height + 8, i + 1);
      b.fillStyle = '#1e1428';
      if (i % 4 === 2) b.fillRect(x + w / 2 - 4, base - 12, 8, 12);
    }
    const church = cx => {
      b.fillStyle = '#2f1f3a';
      b.fillRect(cx - 34, 430, 68, 70);
      b.fillRect(cx - 52, 404, 18, 96);
      b.fillRect(cx + 34, 404, 18, 96);
      b.beginPath(); b.arc(cx, 432, 26, Math.PI, 0); b.fill();
      for (const tx of [cx - 43, cx + 43]) { b.beginPath(); b.arc(tx, 404, 9, Math.PI, 0); b.fill(); }
      b.fillRect(cx - 1.5, 392, 3, 16); b.fillRect(cx - 6, 397, 12, 3);
      b.fillStyle = '#ffc775'; b.beginPath(); b.arc(cx, 452, 7, 0, Math.PI * 2); b.fill();
      b.fillStyle = '#1e1428'; b.fillRect(cx - 9, 476, 18, 24);
    };
    church(330);
    church(930);
    return layer;
  }

  const farLayer = buildLayer(true);
  const townLayer = buildLayer(false);
  const petals = Array.from({ length: 34 }, (_, i) => ({ x: (i * 211) % W, y: (i * 97) % H, s: 2 + (i % 4), v: 18 + (i * 13) % 26, p: i }));
  const pops = [];
  let camera = -1.6;
  let shake = 0;
  let shakeOn = true;

  function parallax(layer, factor) {
    const offset = -(((camera * 58 * factor) % W) + W) % W;
    ctx.drawImage(layer, offset, 0);
    ctx.drawImage(layer, offset + W, 0);
  }

  function drawPetals() {
    for (const p of petals) {
      const x = ((p.x - camera * 58 * 0.8 + Math.sin(clock * 0.9 + p.p) * 24) % W + W) % W;
      const y = (p.y + clock * p.v) % (H - 60);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(clock * 1.5 + p.p);
      ellipse(0, 0, p.s * 1.4, p.s * 0.7, p.p % 3 ? '#ffb347b0' : '#ff8c3ab0');
      ctx.restore();
    }
  }

  function bunting() {
    const shift = ((camera * 58 * 0.6) % 330 + 330) % 330;
    const cord = x => 122 + 18 * Math.sin(Math.PI * (((x + shift) % 330 + 330) % 330) / 330);
    shape(Array.from({ length: 41 }, (_, i) => [i * 30, cord(i * 30)]), null, '#a57194', 1.5);
    for (let i = 0; i < 24; i++) {
      const x = 22 + i * 55 - shift % 55;
      papel(x, cord(x + 12), 22, colors[(i * 5) % colors.length]);
    }
  }

  function curve(map, from, to, stroke, width) {
    if (from >= to) return;
    ctx.beginPath();
    ctx.moveTo(map.x(from), map.y(M.f(from)));
    for (const piece of M.pieces) {
      const a = Math.max(from, piece.min);
      const b = Math.min(to, piece.max);
      if (a >= b) continue;
      if (piece.type === 'line') ctx.lineTo(map.x(b), map.y(M.f(b)));
      else {
        const midpoint = (a + b) / 2;
        const controlY = 2 * piece.f(midpoint) - (piece.f(a) + piece.f(b)) / 2;
        ctx.quadraticCurveTo(map.x(midpoint), map.y(controlY), map.x(b), map.y(piece.f(b)));
      }
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function drawGrid(px, py, unit, mini = false) {
    const map = { x: x => px + x * unit, y: y => py - y * unit };
    const top = map.y(35);
    const size = mini ? 8 : 12;
    ctx.fillStyle = '#171327';
    ctx.fillRect(px, top, 28 * unit, 35 * unit);
    for (let x = 0; x <= 28; x++) {
      const major = x % 7 === 0;
      if (mini && !major) continue;
      shape([[map.x(x), top], [map.x(x), py]], null, x === 0 ? '#dfbfca' : major ? '#654768' : '#30243e');
      if (major) text(x, map.x(x), py + 11, size, soft, 600, 'center');
    }
    for (let y = 0; y <= 35; y++) {
      const major = y % 5 === 0;
      if (mini && !major) continue;
      shape([[px, map.y(y)], [map.x(28), map.y(y)]], null, y === 0 ? '#dfbfca' : major ? '#654768' : '#30243e');
      if (major && y) text(y, px - 6, map.y(y), size, soft, 600, 'right');
    }
    text('x', map.x(28) + 10, py + 1, size, cream);
    text('y', px + 6, top + 7, size, cream, 600);
    if (!mini) {
      for (const piece of M.pieces) curve(map, piece.min, piece.max, colors[piece.number - 1], 2.4);
      for (const x of [0, 4, 8, 12, 16, 20, 24]) ellipse(map.x(x), map.y(M.f(x)), 2.8, 2.8, cream);
      if (run.mode === 'trace') curve(map, 0, run.x, gold, 4);
    } else curve(map, 0, M.end, gold, 1.5);
    const x = map.x(run.x);
    const y = map.y(M.playerHeight(run.x, run.offset));
    const radius = mini ? 2.8 : 5.2;
    ellipse(x, y, radius + 1.8, radius + 1.8, '#211429');
    ellipse(x, y, radius, radius, teal);
  }

  function altar(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ellipse(0, -52, 84, 70, '#ffac4b18');
    ctx.beginPath();
    ctx.arc(0, -67, 48, Math.PI, Math.PI * 2);
    ctx.lineTo(48, -21);
    ctx.moveTo(-48, -67);
    ctx.lineTo(-48, -21);
    ctx.strokeStyle = '#e39348';
    ctx.lineWidth = 5;
    ctx.stroke();
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + i * Math.PI / 12;
      flower(Math.cos(a) * 48, -67 + Math.sin(a) * 48, 6.9);
    }
    box(-24, -95, 48, 18, '#462542', '#e89b51', 5);
    text('ALTAR', 0, -85, 9, cream, 800, 'center');
    box(-56, -38, 112, 37, '#8a456b', '#ed9477', 3);
    box(-63, -44, 126, 10, '#df796f', null, 3);
    box(-26, -36, 52, 31, '#693754', null, 3);
    for (const x of [-40, -20, 0, 20, 40]) flower(x, -12, 4);
    candle(-38, -45, 27);
    candle(38, -45, 27);
    candle(-23, -45, 17);
    candle(23, -45, 17);
    skull(0, -45, 0.65, true);
    for (const [cx, ch] of [[-78, 22], [-92, 16], [-66, 14], [78, 22], [92, 16], [66, 14]]) candle(cx, 0, ch);
    for (const cx of [-104, 104]) flower(cx, -4, 6);
    ctx.restore();
  }

  function obstacle(item, map) {
    const x = map.x(item.x);
    const y = map.y(item.y);
    const u = map.unit;
    const w = item.width * u;
    const h = item.height * u;
    ctx.save();
        if (item.type !== 'banner') ellipse(x, y + 1, w * 0.62, 3.5, '#120c1a99');
    if (item.type === 'crate') {
      box(x - w / 2, y - h, w, h, '#8a5a34', '#f1b26a', 3);
      for (const k of [0.33, 0.66]) shape([[x - w / 2, y - h * k], [x + w / 2, y - h * k]], null, '#5e3a22', 2);
      shape([[x - w / 2 + 3, y - 3], [x + w / 2 - 3, y - h + 3]], null, '#5e3a22', 2);
      for (const dx of [-0.3, 0, 0.3]) flower(x + dx * w, y - h - 3, 5.5);
    } else if (item.type === 'sugarSkull') {
      skull(x, y, h / 28);
      for (const sign of [-1, 1]) ellipse(x + sign * h * 0.33, y - h * 0.32, 2.4, 2.4, colors[(item.id + 2) % 6]);
      ellipse(x, y - h * 0.85, 3, 3, '#ef8db3');
    } else if (item.type === 'candles') {
      candle(x - w * 0.3, y, h * 0.78);
      candle(x + w * 0.32, y, h * 0.9);
      candle(x, y, h);
    }
    else {
      const bottom = y - item.bottom * u;
      const top = y - 1.25 * u;
      const half = u * 0.62;
      for (const side of [-1, 1]) {
        box(x + side * half - 2, top - 6, 4, y - top + 6, '#6d4a3c', null, 2);
        ellipse(x + side * half, top - 7, 4, 4, '#f4b85e');
      }
      shape([[x - half, top], [x, top + 10], [x + half, top]], null, '#f2c6dd', 1.5);
      for (let i = 0; i < 4; i++) {
        const fx = x - half + 6 + i * (half * 2 - 12) / 3;
        const sag = 10 * (1 - ((fx - x) / half) ** 2);
        const drop = bottom - (top + sag);
        const sway = Math.sin(clock * 3 + i + item.x) * 2;
        ctx.save();
        ctx.translate(fx + sway, top + sag);
        ctx.scale(1, drop / (half * 0.48 * 0.72));
        papel(-half * 0.24, 0, half * 0.48, colors[(i + item.id) % colors.length]);
        ctx.restore();
      }
      if (!run.sliding && run.mode === 'runner' && item.x - run.x > 0 && item.x - run.x < 3) {
        text('SLIDE', x, top - 22, 12, '#ffd38a', 850, 'center');
      }
    }
    ctx.restore();
  }

  function hero(map) {
    const x = map.x(run.x);
    const y = map.y(M.playerHeight(run.x, run.offset));
    ellipse(x, map.y(M.f(run.x)) + 1, 15 - 4 * run.offset, 3.5, '#1c1525ac');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(map.unit / 64, map.unit / 64);
    if (run.sliding) { ctx.rotate(0.23); ctx.scale(1.16, 0.43); }
    else if (run.squash > 0) { const k = run.squash / M.feel.squash; ctx.scale(1 + 0.22 * k, 1 - 0.2 * k); }
    else if (run.airborne) { const k = Math.max(-1, Math.min(1, run.vy / M.feel.jumpVelocity)); ctx.scale(1 - 0.08 * k, 1 + 0.1 * k); }
    if (run.invulnerable > 0 && Math.floor(clock * 16) % 2) ctx.globalAlpha = 0.35;
    const stride = started && !run.finished ? Math.sin(run.x * 9) * 9 : 0;
    const lift = run.airborne ? 5 : 0;
    const l = -7 - stride;
    const r = 7 + stride;
    shape([[-5, -20], [l * 0.75, -9 - lift], [l, -2 - lift]], null, '#cbb0c7', 4);
    shape([[5, -20], [r * 0.75, -10 - lift], [r, -2 - lift]], null, cream, 4);
    ellipse(r + 1, -2.6 - lift, 5.4, 2.6, '#c56d8d');
    ellipse(l + 1, -2.6 - lift, 5.1, 2.6, '#955575');
    shape([[-8, -30], [-14 - stride * 0.3, -24], [-18, -24 - lift]], null, '#f2d5cb', 4);
    box(-10, -36, 20, 18, '#389c98', '#51c3b8', 5);
    shape([[-9, -33], [0, -27], [10, -33]], null, '#f6b35c', 3);
    shape([[8, -30], [15 + stride * 0.4, -26 - lift], [18, -31 - lift]], null, '#fce6d0', 4);
    skull(0, -28, 0.86, true);
    ctx.restore();
  }

  function playView() {
    bunting();
    const unit = 58;
    const left = camera;
    const map = { unit, x: x => (x - left) * unit, y: y => 626 - y * unit };
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 230, W, 426);
    ctx.clip();
    curve(map, 0, M.end);
    ctx.lineTo(map.x(M.end + 2), map.y(M.f(M.end)));
    ctx.lineTo(map.x(M.end + 2), 656);
    ctx.lineTo(map.x(-2), 656);
    ctx.lineTo(map.x(-2), map.y(M.f(0)));
    ctx.closePath();
    ctx.fillStyle = '#25192e';
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = -2; i < 27; i++) {
      const y = map.y(M.f(Math.max(0, Math.min(M.end, i))));
      shape([[map.x(i - 0.8), y + 95], [map.x(i + 1.5), y - 9]], null, '#392540', 1.5);
    }
    ctx.restore();
    shape([[map.x(-2), map.y(0)], [map.x(0), map.y(0)]], null, '#b57b74', 2);
    shape([[map.x(24), map.y(2)], [map.x(26), map.y(2)]], null, '#b57b74', 2);
    for (const piece of M.pieces) curve(map, piece.min, piece.max, colors[piece.number - 1], 2.6);
    if (run.mode === 'trace' && run.x > 0) {
      curve(map, 0, run.x, '#ffb76538', 11);
      curve(map, 0, run.x, '#ffca76', 5);
    }
    if (run.mode === 'trace') {
      for (const piece of M.pieces) {
        const mid = (piece.min + piece.max) / 2;
        const top = Math.max(piece.f(piece.min), piece.f(mid), piece.f(piece.max));
        const lx = map.x(mid);
        const ly = map.y(top) - 46;
        const active = M.pieceAt(run.x) === piece;
        ctx.globalAlpha = active ? 1 : run.x >= piece.max ? 0.8 : 0.6;
        box(lx - 104, ly - 19, 208, 38, active ? '#2c1d38f2' : '#21172dee', colors[piece.number - 1], 9);
        text(piece.equation, lx, ly + 1, active ? 19 : 16, active ? cream : soft, 750, 'center');
        ctx.globalAlpha = 1;
      }
    }
    for (const x of [0, 4, 8, 12, 16, 20, 24]) {
      const y = map.y(M.f(x));
      ellipse(map.x(x), y, 4, 4, cream);
      text(`x = ${x}`, map.x(x), y + 23, 12, soft, 600, 'center');
    }
    if (run.mode !== 'trace') {
      for (const flowerItem of M.marigolds) {
        if (!run.collected.includes(flowerItem.x) && flowerItem.x > left - 0.3 && flowerItem.x < left + W / unit + 0.3) {
          const fx = map.x(flowerItem.x);
          const fy = map.y(flowerItem.y) + 2 * Math.sin(clock * 3.5 + flowerItem.x);
          ellipse(fx, fy, 15 + 2 * Math.sin(clock * 5 + flowerItem.x), 15 + 2 * Math.sin(clock * 5 + flowerItem.x), '#ffb34733');
          flower(fx, fy, 8);
        }
      }
      for (const item of M.course) if (item.x > left - 0.4 && item.x < left + W / unit + 0.4) obstacle(item, map);
    }
    altar(map.x(24), map.y(2), 0.95);
    drawParticles(map);
    hero(map);
    for (const p of pops) {
      const k = p.life / 0.7;
      ctx.globalAlpha = Math.min(1, k * 1.5);
      ellipse(map.x(p.x), map.y(p.y), 8 + 22 * (1 - k), 8 + 22 * (1 - k), '#ffd16633');
      text('+1', map.x(p.x), map.y(p.y) - 18 - 30 * (1 - k), 18, '#ffd166', 850, 'center');
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function piecePanel(piece, full = false) {
    const trace = run.mode === 'trace';
    const x = 28;
    const y = full ? 183 : 166;
    const w = trace || full ? 460 : 382;
    const h = full ? 162 : 103;
    const color = colors[piece.number - 1];
    box(x, y, w, h, '#21172dfa', '#654360', 12);
    box(x + 11, y + 12, 3, h - 24, color, null, 2);
    text(`Piece ${piece.number} of 6`, x + 24, y + 21, 14, color, 800);
    text(`${piece.type.toUpperCase()}  /  ${M.pieceInfo(piece).text}`, x + w - 16, y + 21, 11, soft, 800, 'right');
    text(piece.equation, x + 23, y + (full ? 70 : 53), trace || full ? 35 : 27, cream, 700);
    text(`Domain: ${piece.min} ≤ x ≤ ${piece.max}`, x + 24, y + (full ? 115 : 83), 14, soft, 600);
    if (full) text(`Player: (${run.x.toFixed(2)}, ${M.playerHeight(run.x, run.offset).toFixed(2)})`, x + 24, y + 139, 13, teal, 650);
  }

  function header() {
    box(0, 0, W, 104, '#181326', null, 0);
    box(0, 103, W, 1, '#67455e', null, 0);
    flower(43, 52, 19);
    text('TASK SHEET 2  /  GROUP 2, 10E', 78, 26, 12, gold, 800);
    text('Path of Remembrance', 76, 59, 34, cream, 700, 'left', 'Georgia, serif');
    text(run.mode === 'trace' ? 'RECORDING MODE  /  INVINCIBLE' : 'DAY OF THE DEAD  /  MEXICO', 531, 28, 12, soft, 750);
    const progress = run.x / M.end;
    for (let i = 0; i < 6; i++) {
      const x = 531 + i * 49;
      box(x, 46, 44, 7, '#48344d', null, 3);
      const fill = Math.max(0, Math.min(1, progress * 6 - i));
      if (fill > 0) box(x, 46, 44 * fill, 7, colors[i], null, 3);
    }
    text(`${run.x.toFixed(2)} / 24 x-units`, 531, 73, 13, soft, 600);
    if (run.mode === 'trace') text('25-SECOND WALKTHROUGH', 1169, 53, 14, teal, 800, 'right');
    else {
      flower(881, 54, 10);
      text(`${run.collected.length} / ${M.marigolds.length}`, 901, 54, 20, cream, 750);
      text('LIVES', 1012, 54, 12, soft, 800);
      for (let i = 0; i < M.maxLives; i++) candle(1082 + i * 31, 67, 28, i < run.lives);
    }
  }

  function fullGrid() {
    box(0, 105, W, 550, '#231a32', null, 0);
    box(566, 122, 486, 510, '#21172d', '#654360', 16);
    text('ASSIGNMENT GRID  /  0–28 × 0–35', 602, 145, 13, gold, 800);
    drawGrid(630, 601, 12.3);
    text('THE SIX-PIECE ROUTE', 52, 388, 13, gold, 800);
    text('The piece colors match the route on the grid.', 52, 416, 16, soft);
    text('The high grid ceiling is part of the assignment.', 52, 445, 16, soft);
    text('Press G to return to the zoomed course.', 52, 480, 16, cream);
    for (let i = 0; i < 6; i++) {
      const x = 52 + i * 55;
      box(x, 514, 43, 27, '#382740', colors[i], 6);
      text(i + 1, x + 21.5, 528, 14, colors[i], 800, 'center');
    }
  }

  function footer() {
    box(0, 655, W, 65, '#181326', null, 0);
    box(0, 655, W, 1, '#67455e', null, 0);
    if (run.mode === 'trace') {
      ellipse(44, 687, 7, 7, Math.floor(clock * 2) % 2 ? '#ff5d6c' : '#a8344a');
      text('RECORDING  /  invincible auto-run from x = 0 to x = 24', 62, 688, 14, cream, 750);
      text(`${run.time.toFixed(1)} s   /   T exit   /   R retake   /   G grid`, 1169, 688, 14, soft, 650, 'right');
      return;
    }
    const groups = [['SPACE / UP', 'Jump'], ['DOWN / S', 'Slide'], ['T', 'Record'], ['G', 'Grid'], ['R', 'Restart'], ['− / +', 'Pace']];
    const widths = [168, 146, 103, 94, 119, 105];
    let x = 30;
    for (const [i, [key, label]] of groups.entries()) {
      const w = [93, 76, 28, 28, 28, 51][i];
      box(x, 675, w, 25, '#35273f', '#644961', 5);
      text(key, x + w / 2, 687.5, 11, gold, 800, 'center');
      text(label, x + w + 9, 687.5, 14, soft);
      x += widths[i];
    }
    const selected = speeds[speedIndex].toFixed(1);
    const pace = run.mode === 'trace' ? 'Trace pace: 0.96 x/s' : `Runner pace: ${run.speed.toFixed(1)} x/s`;
    text(clock < paceUntil && started ? `Next runner restart: ${selected} x/s` : pace, 1169, 688, 14, soft, 650, 'right');
  }

  function titleScreen() {
    box(0, 105, W, 550, '#140e20e8', null, 0);
    flower(600, 168, 26);
    text('Path of Remembrance', 600, 232, 52, cream, 700, 'center', 'Georgia, serif');
    text('A Day of the Dead runner along six connected functions', 600, 276, 18, soft, 500, 'center');
    const rows = [['SPACE / UP / W', 'Jump (hold = higher, tap = hop)'], ['DOWN / S', 'Slide under papel picado banners'],
      ['T', 'Recording mode: invincible 25-second trace'], ['G', 'Full assignment grid'], ['R', 'Restart'],
      ['M', 'Mute sound'], ['K', 'Screen shake on / off'], ['− / +', 'Runner pace']];
    rows.forEach(([key, label], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 170 + col * 460;
      const y = 330 + row * 44;
      const w = Math.max(34, key.length * 9 + 16);
      box(x, y - 14, w, 28, '#35273f', '#644961', 6);
      text(key, x + w / 2, y, 12, gold, 800, 'center');
      text(label, x + w + 12, y, 14, soft, 550);
    });
    box(600 - 150, 528, 300, 52, '#f5b865', null, 12);
    text('START  /  ENTER', 600, 554, 19, ink, 850, 'center');
    text('Collect marigolds, keep your three candles lit, reach the ofrenda at (24, 2).', 600, 612, 14, soft, 500, 'center');
  }

  function modal() {
    if (started && !run.finished) return;
    if (!started && !grid) { titleScreen(); return; }
    const center = grid ? 276 : 600;
    const y = grid ? 368 : 285;
    if (!grid) box(0, 270, W, 385, '#16102482', null, 0);
    box(center - 248, y, 496, 242, '#25182ffb', '#9a627b', 20);
    flower(center, y + 29, 12);
    text(run.finished ? 'Ofrenda reached' : 'Carry the light home', center, y + 64, 33, cream, 700, 'center', 'Georgia, serif');
    if (!started) {
      text('On the Day of the Dead, follow six curves through', center, y + 105, 16, soft, 500, 'center');
      text('a Mexican town and bring marigolds to the ofrenda.', center, y + 129, 16, soft, 500, 'center');
    } else {
      text(run.mode === 'trace' ? `All six pieces traced from (0, 0) to (24, 2) in ${run.time.toFixed(1)} s.` : `${run.collected.length} / 23 marigolds delivered  /  ${run.hits} hits`,
        center, y + 107, 17, soft, 600, 'center');
      text('The candles shine for those we remember.', center, y + 133, 16, soft, 500, 'center');
    }
    box(center - 168, y + 166, 336, 44, '#f5b865', null, 9);
    text(run.finished ? (run.mode === 'trace' ? 'R  /  RECORD AGAIN' : 'R  /  RUN AGAIN') : 'ENTER  /  START RUN', center, y + 188, 15, ink, 850, 'center');
  }

  function draw() {
    ctx.drawImage(backdrop, 0, 0);
    parallax(farLayer, 0.1);
    parallax(townLayer, 0.3);
    drawPetals();
    ctx.save();
    if (shake > 0 && shakeOn) ctx.translate((Math.random() - 0.5) * 14 * shake, (Math.random() - 0.5) * 10 * shake);
    if (grid) fullGrid();
    else {
      playView();
      box(1011, 155, 162, 167, '#21172df5', '#654360', 11);
      text('COURSE MAP', 1025, 172, 10, gold, 850);
      text('G', 1158, 172, 10, soft, 850, 'right');
      drawGrid(1049, 302, 3.2, true);
    }
    ctx.restore();
    piecePanel(M.pieceAt(run.x), grid);
    header();
    footer();
    if (clock < noticeUntil && !run.finished) {
      box(429, 186, 342, 34, '#52314e', '#b67c99', 8);
      text('Candles relit • Current piece restarted', 600, 203, 13, cream, 750, 'center');
    }
    if (clock < toastUntil) { box(470, 230, 260, 34, '#52314e', '#b67c99', 8); text(toastText, 600, 247, 13, cream, 750, 'center'); }
    modal();
  }

  function onEvent(event) {
    const y = M.f(run.x);
    if (event === 'jump') blip(330, 660, 0.12, 'square', 0.04);
    if (event === 'pickup') blip(880, 1320, 0.09, 'triangle', 0.07);
    if (event === 'hit') blip(180, 60, 0.25, 'sawtooth', 0.07);
    if (event === 'finish') blip(523, 1046, 0.4, 'triangle', 0.07);
    if (event === 'pickup') pops.push({ x: run.x, y: y + 0.68, life: 0.7 });
    if (event === 'hit') shake = 1;
    if (event === 'restart') camera = Math.max(-1.6, run.x - 4.2);
    if (event === 'land' || event === 'jump') {
      for (let i = 0; i < (event === 'land' ? 7 : 4); i++) {
        particles.push({ kind: 'dust', x: run.x - 0.05, y, vx: (Math.random() - 0.7) * 1.4, vy: Math.random() * 0.9, life: 0.45, max: 0.45, r: 3 + Math.random() * 3 });
      }
    }
  }

  function updateParticles(dt) {
    shake = Math.max(0, shake - dt * 3);
    const target = Math.max(-1.6, Math.min(run.x - 4.2 + (run.airborne ? 0.3 : 0), 25.9 - W / 58));
    camera = Math.abs(target - camera) > 8 ? target : M.followCamera(camera, target, dt, 5);
    for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].life -= dt) <= 0) pops.splice(i, 1);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= (p.kind === 'dust' ? 1.5 : 0) * dt;
    }
  }

  function drawParticles(map) {
    for (const p of particles) {
      const k = p.life / p.max;
      if (p.kind === 'dust') ellipse(map.x(p.x), map.y(p.y), p.r * (1.6 - k), p.r * (1.6 - k) * 0.7, `rgba(214, 180, 196, ${0.45 * k})`);
    }
  }

  function resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(w / W, 0, 0, h / H, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();
  function frame(timestamp) {
    const dt = previous === null ? 0 : Math.min((timestamp - previous) / 1000, 0.12);
    previous = timestamp;
    clock += dt;
    if (started && !run.finished) {
      accumulator += dt;
      while (accumulator >= M.stepTime) {
        const before = run.restarts;
        const jumpHeld = keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
        run = M.step(run, { jumpPressed: jumpQueued, jumpHeld, slidePressed: slideQueued });
        if (run.restarts !== before) noticeUntil = clock + 1.8;
        for (const event of run.events) onEvent(event);
        jumpQueued = false;
        slideQueued = false;
        accumulator -= M.stepTime;
      }
    }
    updateParticles(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}());
