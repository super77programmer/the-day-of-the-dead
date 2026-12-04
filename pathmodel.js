(function () {
  'use strict';

  const pieces = Object.freeze([
    { number: 1, min: 0, max: 4, type: 'line', equation: 'y = 0.5x', f: x => 0.5 * x },
    { number: 2, min: 4, max: 8, type: 'parabola', equation: 'y = -0.5(x - 6)² + 4', a: -0.5, vertex: [6, 4], f: x => -0.5 * (x - 6) ** 2 + 4 },
    { number: 3, min: 8, max: 12, type: 'line', equation: 'y = -0.25x + 4', f: x => -0.25 * x + 4 },
    { number: 4, min: 12, max: 16, type: 'parabola', equation: 'y = -0.5(x - 14)² + 3', a: -0.5, vertex: [14, 3], f: x => -0.5 * (x - 14) ** 2 + 3 },
    { number: 5, min: 16, max: 20, type: 'line', equation: 'y = 0.25x - 3', f: x => 0.25 * x - 3 },
    { number: 6, min: 20, max: 24, type: 'parabola', equation: 'y = -0.5(x - 22)² + 4', a: -0.5, vertex: [22, 4], f: x => -0.5 * (x - 22) ** 2 + 4 }
  ].map(piece => Object.freeze(piece.vertex ? { ...piece, vertex: Object.freeze(piece.vertex) } : piece)));
  const end = 24;
  const speed = 4;
  const traceSpeed = end / 25;
  const stepTime = 1 / 120;
  const jumpDuration = 0.45;
  const jumpPeak = 1.33;
  const maxLives = 3;

  function ownsX(piece, x) {
    return x >= piece.min && (x < piece.max || (piece.max === end && x === end));
  }

  function pieceAt(x) {
    return pieces.find(piece => ownsX(piece, x));
  }

  function f(x) {
    return pieceAt(x)?.f(x) ?? NaN;
  }

  function jumpOffset(elapsed, duration = jumpDuration, fullDuration = jumpDuration) {
    if (elapsed <= 0 || elapsed >= duration) return 0;
    const t = elapsed / duration;
    return jumpPeak * (duration / fullDuration) * 4 * t * (1 - t);
  }

  function playerHeight(x, offset = 0) {
    return f(x) + offset;
  }

  const marigolds = Object.freeze(Array.from({ length: end - 1 }, (_, i) => {
    const x = i + 1;
    return Object.freeze({ x, y: f(x) + 0.68 });
  }));

  const obstacleTypes = Object.freeze({
    hurdle: Object.freeze({ width: 0.32, height: 0.48 }),
    skull: Object.freeze({ width: 0.28, height: 0.39 }),
    candle: Object.freeze({ width: 0.24, height: 0.55 }),
    banner: Object.freeze({ width: 0.34, height: 0.95, bottom: 0.49 })
  });

  function placeObstacles(seed = 102) {
    let value = seed >>> 0;
    const random = () => {
      value = (Math.imul(1664525, value) + 1013904223) >>> 0;
      return value / 4294967296;
    };
    const groundTypes = ['hurdle', 'skull', 'candle'];
    return pieces.flatMap(piece => {
      const slots = piece.number === 6 ? [0.63, 2.24] : piece.number % 3 === 2 ? [0.44, 1.38, 3.24] : [1.02, 2.88];
      return slots.map((slot, i) => {
        const x = piece.min + slot + (random() - 0.5) * 0.12;
        const type = slots.length === 3 && i === 0 ? 'banner' : groundTypes[Math.floor(random() * groundTypes.length)];
        return { id: (piece.number - 1) * 3 + i, x, y: f(x), type, ...obstacleTypes[type] };
      });
    });
  }

  const obstacles = Object.freeze(placeObstacles().map(Object.freeze));

  function obstacleCollision(x, offset, sliding, obstacle) {
    if (Math.abs(x - obstacle.x) > obstacle.width / 2 + 0.08) return false;
    const bodyHeight = sliding ? 0.34 : 0.82;
    return offset < obstacle.height && offset + bodyHeight > (obstacle.bottom ?? 0);
  }

  function createRun({ mode = 'runner', runSpeed = speed } = {}) {
    return {
      mode, speed: mode === 'trace' ? traceSpeed : runSpeed, x: 0, offset: 0, jump: null,
      sliding: false, lives: maxLives, stumble: 0, collected: [], hit: [], restarts: 0, finished: false
    };
  }

  function takeHit(run, obstacle) {
    if (run.mode === 'trace' || run.finished || run.stumble > 0 || run.hit.includes(obstacle.id)) return run;
    if (run.lives > 1) return { ...run, lives: run.lives - 1, stumble: 0.34, hit: [...run.hit, obstacle.id] };
    return {
      ...run, x: pieceAt(run.x).min, offset: 0, jump: null, sliding: false, lives: maxLives,
      stumble: 0.55, hit: [], restarts: run.restarts + 1
    };
  }

  function advance(run, { jump: wantsJump = false, slide = false } = {}, dt = stepTime) {
    if (run.finished) return run;
    const trace = run.mode === 'trace';
    const piece = pieceAt(run.x);
    const fullDuration = jumpDuration * speed / run.speed;
    let jump = run.jump;
    if (!trace && wantsJump && !slide && !jump && run.stumble <= 0) {
      const duration = Math.min(fullDuration, (piece.max - run.x) / run.speed);
      if (duration >= 0.10) jump = { elapsed: 0, duration };
    }
    const distance = run.speed * dt * (run.stumble > 0 ? 0.42 : 1);
    let x = Math.min(end, run.x + distance);
    if (Math.abs(x - piece.max) < 1e-10) x = piece.max;
    if (jump) {
      const elapsed = jump.elapsed + dt;
      jump = elapsed >= jump.duration - 1e-10 || x >= piece.max ? null : { ...jump, elapsed };
    }
    const offset = jump ? jumpOffset(jump.elapsed, jump.duration, fullDuration) : 0;
    const sliding = !trace && slide && !jump;
    const collected = trace ? run.collected : marigolds.reduce((items, flower) =>
      run.x < flower.x && x >= flower.x && !items.includes(flower.x) ? [...items, flower.x] : items, run.collected);
    let next = { ...run, x, jump, offset, sliding, collected, stumble: Math.max(0, run.stumble - dt), finished: x === end };
    if (!trace && next.stumble === 0) {
      const obstacle = obstacles.find(item => !next.hit.includes(item.id) && obstacleCollision(x, offset, sliding, item));
      if (obstacle) next = takeHit(next, obstacle);
    }
    return next;
  }

  const api = Object.freeze({ pieces, end, speed, traceSpeed, stepTime, jumpDuration, jumpPeak, maxLives,
    ownsX, pieceAt, f, playerHeight, jumpOffset, marigolds, placeObstacles, obstacles, obstacleCollision,
    createRun, takeHit, advance });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.PathModel = api;
}());
