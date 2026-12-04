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

  const feel = Object.freeze({
    gravity: 34, fallMultiplier: 1.7, jumpVelocity: 9.4, releaseCut: 0.5,
    coyote: 0.09, buffer: 0.11, minJumpTime: 0.12, slideTime: 0.6, fastFall: 14,
    invulnerable: 1.2, stumble: 0.3, stumbleFactor: 0.6, knockVelocity: 3, squash: 0.16
  });

  function pieceInfo(piece) {
    if (piece.type === 'parabola') return { label: 'a', value: piece.a, text: `a = ${piece.a}` };
    const slope = (piece.f(piece.max) - piece.f(piece.min)) / (piece.max - piece.min);
    return { label: 'slope', value: slope, text: `slope m = ${slope}` };
  }

  function jumpStep(offset, vy, held, dt, timeLeft = Infinity) {
    let g = feel.gravity * (vy > 0 && held ? 1 : feel.fallMultiplier);
    if (timeLeft > 1e-9 && timeLeft < Infinity) g = Math.max(g, 2 * (offset + vy * timeLeft) / timeLeft ** 2);
    const next = offset + vy * dt - 0.5 * g * dt * dt;
    return { offset: next, vy: vy - g * dt };
  }

  function simulateJump(holdTime, dt = stepTime) {
    let offset = 0;
    let vy = feel.jumpVelocity;
    let peak = 0;
    let time = 0;
    let cut = false;
    while (time < 5) {
      const held = time < holdTime;
      if (!held && !cut && vy > 0) { vy *= feel.releaseCut; cut = true; }
      ({ offset, vy } = jumpStep(offset, vy, held, dt));
      time += dt;
      peak = Math.max(peak, offset);
      if (offset <= 0) break;
    }
    return { peak, airtime: time };
  }

  const courseTypes = Object.freeze({
    candles: Object.freeze({ width: 0.38, height: 0.5, ground: true }),
    sugarSkull: Object.freeze({ width: 0.32, height: 0.44, ground: true }),
    crate: Object.freeze({ width: 0.42, height: 0.5, ground: true }),
    banner: Object.freeze({ width: 0.36, height: 2.4, bottom: 0.49, ground: false })
  });
  const courseRules = Object.freeze({ minGap: 2.2, altarClear: 1.5, firstX: 2.4,
    groundAfterJoin: 0.8, groundBeforeJoin: 0.9, bannerJoinClear: 0.45 });

  function buildCourse(seed = 2024) {
    let value = seed >>> 0;
    const random = () => {
      value = (Math.imul(1664525, value) + 1013904223) >>> 0;
      return value / 4294967296;
    };
    const groundNames = ['candles', 'sugarSkull', 'crate'];
    let bag = [];
    const nextGround = () => {
      if (!bag.length) {
        bag = groundNames.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      return bag.pop();
    };
    const limit = end - courseRules.altarClear;
    const items = [];
    let x = courseRules.firstX + random() * 0.6;
    let sinceBanner = 0;
    while (true) {
      const banner = sinceBanner >= 3 || (sinceBanner >= 1 && random() < 0.3);
      const type = banner ? 'banner' : nextGround();
      const spec = courseTypes[type];
      const before = banner ? courseRules.bannerJoinClear : courseRules.groundBeforeJoin;
      const after = banner ? courseRules.bannerJoinClear : courseRules.groundAfterJoin;
      let piece = pieceAt(x);
      if (!piece) break;
      if (x < piece.min + after) x = piece.min + after;
      if (x > piece.max - before) {
        if (piece.max === end) break;
        piece = pieceAt(piece.max);
        x = piece.min + after;
      }
      if (x + spec.width / 2 > limit) break;
      items.push(Object.freeze({ id: items.length, x, y: f(x), type, width: spec.width, height: spec.height,
        ...(spec.bottom === undefined ? {} : { bottom: spec.bottom }) }));
      sinceBanner = banner ? 0 : sinceBanner + 1;
      x += courseRules.minGap + random() * 0.6;
    }
    return Object.freeze(items);
  }

  const course = buildCourse();

  function createGame({ mode = 'runner', runSpeed = speed } = {}) {
    return {
      mode, speed: mode === 'trace' ? traceSpeed : runSpeed, x: 0, offset: 0, vy: 0,
      airborne: false, jumping: false, held: false, cut: false, sinceGround: 0, buffer: Infinity,
      slide: 0, invulnerable: 0, stumble: 0, squash: 0, lives: maxLives, collected: [], hits: 0,
      restarts: 0, finished: false, time: 0, events: []
    };
  }

  function step(state, input = {}, dt = stepTime, items = course) {
    if (state.finished) return { ...state, events: [] };
    const events = [];
    const trace = state.mode === 'trace';
    const piece = pieceAt(state.x);
    const pace = state.speed * (state.stumble > 0 ? feel.stumbleFactor : 1);
    let { offset, vy, airborne, jumping, cut, sinceGround, buffer, slide } = state;
    const held = !trace && Boolean(input.jumpHeld ?? input.jumpPressed);
    buffer = !trace && input.jumpPressed ? 0 : buffer + dt;
    const timeLeft = piece.max === end ? Infinity : (piece.max - state.x) / pace;
    const canJump = !jumping && (!airborne || sinceGround <= feel.coyote);
    if (buffer <= feel.buffer && canJump && timeLeft >= feel.minJumpTime) {
      vy = feel.jumpVelocity; airborne = true; jumping = true; cut = false; slide = 0; buffer = Infinity;
      events.push('jump');
    }
    if (!trace && input.slidePressed) {
      if (airborne) vy = Math.min(vy, -feel.fastFall);
      slide = feel.slideTime;
      events.push('slide');
    }
    if (airborne && jumping && !held && !cut && vy > 0) { vy *= feel.releaseCut; cut = true; }
    let x = Math.min(end, state.x + pace * dt);
    if (Math.abs(x - piece.max) < 1e-10) x = piece.max;
    let squash = Math.max(0, state.squash - dt);
    if (airborne) {
      ({ offset, vy } = jumpStep(offset, vy, held, dt, timeLeft));
      if (offset <= 1e-9 || (x >= piece.max && piece.max !== end)) {
        offset = 0; vy = 0; airborne = false; jumping = false; squash = feel.squash;
        events.push('land');
      }
    }
    sinceGround = airborne ? sinceGround + dt : 0;
    slide = airborne ? slide : Math.max(0, slide - dt);
    const sliding = !trace && !airborne && slide > 0;
    let collected = state.collected;
    if (!trace) {
      for (const flower of marigolds) {
        if (state.x < flower.x && x >= flower.x && !collected.includes(flower.x)) {
          collected = [...collected, flower.x];
          events.push('pickup');
        }
      }
    }
    let next = { ...state, x, offset, vy, airborne, jumping, held, cut, sinceGround, buffer, slide, sliding, squash,
      collected, invulnerable: Math.max(0, state.invulnerable - dt), stumble: Math.max(0, state.stumble - dt),
      time: state.time + dt, finished: x === end, events };
    if (!trace && next.invulnerable === 0) {
      const hit = items.find(item => obstacleCollision(x, offset, sliding, item));
      if (hit) {
        events.push('hit');
        if (next.lives > 1) {
          next = { ...next, lives: next.lives - 1, hits: next.hits + 1, invulnerable: feel.invulnerable,
            stumble: feel.stumble, slide: 0, sliding: false };
          if (!airborne) next = { ...next, airborne: true, jumping: false, vy: feel.knockVelocity, sinceGround: 0 };
        } else {
          events.push('restart');
          next = { ...next, x: pieceAt(x).min, offset: 0, vy: 0, airborne: false, jumping: false, slide: 0,
            sliding: false, lives: maxLives, hits: next.hits + 1, invulnerable: feel.invulnerable,
            stumble: 0, restarts: next.restarts + 1, finished: false };
        }
      }
    }
    if (next.finished) events.push('finish');
    return next;
  }

  function followCamera(current, target, dt, rate = 6) {
    return target + (current - target) * Math.exp(-rate * dt);
  }

  const api = Object.freeze({ pieces, end, speed, traceSpeed, stepTime, jumpDuration, jumpPeak, maxLives,
    ownsX, pieceAt, f, playerHeight, jumpOffset, marigolds, placeObstacles, obstacles, obstacleCollision,
    createRun, takeHit, advance, feel, pieceInfo, jumpStep, simulateJump, courseTypes, courseRules,
    buildCourse, course, createGame, step, followCamera });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.PathModel = api;
}());
