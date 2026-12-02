const CATEGORIES = Object.freeze(['fare', 'change', 'speed', 'ratio', 'tip', 'algebra']);
const PHASE_CATEGORIES = Object.freeze({
  pickup: Object.freeze(['fare', 'ratio', 'algebra']),
  midRide: Object.freeze(['speed', 'ratio', 'algebra']),
  dropOff: Object.freeze(['change', 'tip', 'algebra']),
});
const DENOMINATIONS_CENTS = Object.freeze([10000, 5000, 2000, 1000, 500, 200, 100, 25, 10, 5, 1]);
const roundMoney = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);

function requireNonNegative(name, value) {
  if (!isFiniteNumber(value) || value < 0) throw new RangeError(`${name} must be a finite, non-negative number`);
}

function requirePositive(name, value) {
  if (!isFiniteNumber(value) || value <= 0) throw new RangeError(`${name} must be a finite, positive number`);
}

/** Calculate a taxi fare as distance multiplied by rate, plus an optional fixed charge. */
export function calculateFare(distance, rate, baseFare = 0) {
  requireNonNegative('distance', distance);
  requireNonNegative('rate', rate);
  requireNonNegative('baseFare', baseFare);
  return roundMoney(distance * rate + baseFare);
}

/** Return change in cents and a greedy denomination breakdown (largest first). */
export function makeChange(total, paid, denominations = DENOMINATIONS_CENTS) {
  requireNonNegative('total', total);
  requireNonNegative('paid', paid);
  if (!Array.isArray(denominations) || denominations.length === 0 || denominations.some((coin) => !Number.isSafeInteger(coin) || coin <= 0)) {
    throw new RangeError('denominations must be a non-empty list of positive integer cents');
  }
  const totalCents = Math.round(total * 100);
  const paidCents = Math.round(paid * 100);
  if (Math.abs(totalCents / 100 - total) > 1e-8 || Math.abs(paidCents / 100 - paid) > 1e-8) {
    throw new RangeError('total and paid must use whole cents');
  }
  if (paidCents < totalCents) throw new RangeError('paid must be at least the total');
  const sorted = [...denominations].sort((a, b) => b - a);
  let remaining = paidCents - totalCents;
  const breakdown = {};
  for (const denomination of sorted) {
    const count = Math.floor(remaining / denomination);
    if (count > 0) breakdown[denomination] = count;
    remaining -= count * denomination;
  }
  if (remaining !== 0) throw new RangeError('denominations cannot make the exact change');
  return Object.freeze({ amount: roundMoney((paidCents - totalCents) / 100), cents: paidCents - totalCents, breakdown: Object.freeze(breakdown) });
}

/** Speed, distance and elapsed time use the same distance unit and time unit. */
export function calculateDistance(speed, time) {
  requireNonNegative('speed', speed);
  requireNonNegative('time', time);
  return roundMoney(speed * time);
}

export function calculateSpeed(distance, time) {
  requireNonNegative('distance', distance);
  requirePositive('time', time);
  return roundMoney(distance / time);
}

export function calculateTravelTime(distance, speed) {
  requireNonNegative('distance', distance);
  requirePositive('speed', speed);
  return roundMoney(distance / speed);
}

/** Simplify a positive integer ratio using its greatest common divisor. */
export function simplifyRatio(first, second) {
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(second) || first <= 0 || second <= 0) {
    throw new RangeError('ratio terms must be positive integers');
  }
  let a = first;
  let b = second;
  while (b !== 0) [a, b] = [b, a % b];
  return Object.freeze([first / a, second / a]);
}

/** Find the share assigned to one part of an integer ratio. */
export function ratioShare(total, parts, selectedPart = 0) {
  if (!Number.isSafeInteger(total) || total < 0) throw new RangeError('total must be a non-negative integer');
  if (!Array.isArray(parts) || parts.length < 2 || parts.some((part) => !Number.isSafeInteger(part) || part <= 0)) {
    throw new RangeError('parts must contain at least two positive integers');
  }
  if (!Number.isInteger(selectedPart) || selectedPart < 0 || selectedPart >= parts.length) throw new RangeError('selectedPart is out of range');
  const divisor = parts.reduce((sum, part) => sum + part, 0);
  if (total % divisor !== 0) throw new RangeError('total must divide evenly across the ratio');
  return (total / divisor) * parts[selectedPart];
}

/** Calculate a percentage tip, rounded to the nearest cent. */
export function calculateTip(amount, percent) {
  requireNonNegative('amount', amount);
  requireNonNegative('percent', percent);
  return roundMoney(amount * percent / 100);
}

/** Solve ax + b = c. Rejects an equation with no unique solution. */
export function solveLinearEquation(a, b, c) {
  if (![a, b, c].every(isFiniteNumber) || a === 0) throw new RangeError('a, b and c must be finite and a must be non-zero');
  return (c - b) / a;
}

function hashSeed(seed) {
  const text = String(seed);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomFrom(seed) {
  let state = hashSeed(seed) || 0x6d2b79f5;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(random, values) {
  return values[Math.floor(random() * values.length)];
}

function integer(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function makeQuestion(level, seed, category, prompt, answer, unit, hints, explanation) {
  return Object.freeze({
    id: `taxi-${level}-${encodeURIComponent(String(seed))}-${category}`,
    level,
    category,
    prompt,
    answer,
    unit,
    hints: Object.freeze(hints),
    explanation,
  });
}

function fareQuestion(level, seed, random) {
  const distance = integer(random, 2, 12 + level * 2);
  const rate = integer(random, 2 + level, 5 + level * 2);
  const base = level >= 3 ? integer(random, 1, 6) : 0;
  const answer = calculateFare(distance, rate, base);
  const expression = base ? `${distance} miles at $${rate} per mile, plus a $${base} starting fare` : `${distance} miles at $${rate} per mile`;
  return makeQuestion(level, seed, 'fare', `A taxi travels ${expression}. What is the fare in dollars?`, answer, 'dollars', ['Multiply the distance by the rate.', base ? 'Then add the starting fare.' : 'The product is the fare.'], `(${distance} × ${rate})${base ? ` + ${base}` : ''} = $${answer.toFixed(2)}.`);
}

function changeQuestion(level, seed, random) {
  const fareCents = integer(random, 350, 3800 + level * 400);
  const tenderChoices = [500, 1000, 2000, 5000, 10000].filter((value) => value >= fareCents);
  const paidCents = pick(random, tenderChoices.length ? tenderChoices : [5000]);
  const answer = makeChange(fareCents / 100, paidCents / 100);
  return makeQuestion(level, seed, 'change', `The fare is $${(fareCents / 100).toFixed(2)}. A passenger pays $${(paidCents / 100).toFixed(2)}. How much change is due?`, answer.amount, 'dollars', ['Subtract the fare from the amount paid.', 'Check that change plus fare equals the amount paid.'], `$${(paidCents / 100).toFixed(2)} − $${(fareCents / 100).toFixed(2)} = $${answer.amount.toFixed(2)}.`);
}

function speedQuestion(level, seed, random) {
  const kind = pick(random, level < 3 ? ['distance', 'speed'] : ['distance', 'speed', 'time']);
  if (kind === 'distance') {
    const speed = integer(random, 20, 35 + level * 5);
    const time = integer(random, 1, 2 + Math.floor(level / 2));
    const answer = calculateDistance(speed, time);
    return makeQuestion(level, seed, 'speed', `A taxi averages ${speed} miles per hour for ${time} hours. How far does it travel?`, answer, 'miles', ['Use distance = speed × time.', 'Keep the units consistent: miles per hour × hours.'], `${speed} × ${time} = ${answer} miles.`);
  }
  if (kind === 'speed') {
    const time = integer(random, 1, 3);
    const speed = integer(random, 24, 60);
    const distance = speed * time;
    const answer = calculateSpeed(distance, time);
    return makeQuestion(level, seed, 'speed', `A taxi travels ${distance} miles in ${time} hours. What is its average speed in miles per hour?`, answer, 'miles per hour', ['Use speed = distance ÷ time.', 'Divide miles by hours.'], `${distance} ÷ ${time} = ${answer} miles per hour.`);
  }
  const speed = integer(random, 24, 60);
  const time = integer(random, 2, 5);
  const distance = speed * time;
  const answer = calculateTravelTime(distance, speed);
  return makeQuestion(level, seed, 'speed', `A ${distance}-mile journey is driven at ${speed} miles per hour. How many hours does it take?`, answer, 'hours', ['Use time = distance ÷ speed.', 'Divide miles by miles per hour.'], `${distance} ÷ ${speed} = ${answer} hours.`);
}

function ratioQuestion(level, seed, random) {
  const first = integer(random, 1, 2 + level);
  const second = integer(random, 1, 3 + level);
  const selectedPart = integer(random, 0, 1);
  const unitValue = integer(random, 2, 8 + level);
  const total = (first + second) * unitValue;
  const answer = ratioShare(total, [first, second], selectedPart);
  const names = ['driver', 'community fund'];
  return makeQuestion(level, seed, `ratio`, `A $${total} pool is divided between the ${names[0]} and ${names[1]} in the ratio ${first}:${second}. How many dollars go to the ${names[selectedPart]}?`, answer, 'dollars', ['Add the ratio parts to find the total number of equal shares.', `Divide $${total} by ${first + second}, then multiply by the selected part (${selectedPart === 0 ? first : second}).`], `$${total} ÷ ${first + second} = $${unitValue} per part; ${selectedPart === 0 ? first : second} parts = $${answer}.`);
}

function tipQuestion(level, seed, random) {
  const wholeDollars = integer(random, 12, 80 + level * 20);
  const percent = pick(random, level < 3 ? [5, 10, 15, 20] : [8, 12, 15, 18, 20, 25]);
  const amount = wholeDollars + (level >= 4 ? integer(random, 0, 99) / 100 : 0);
  const answer = calculateTip(amount, percent);
  return makeQuestion(level, seed, 'tip', `A passenger tips ${percent}% on a $${amount.toFixed(2)} fare. What is the tip in dollars?`, answer, 'dollars', ['Convert the percentage to a decimal by dividing by 100.', `Multiply $${amount.toFixed(2)} by ${percent / 100}.`], `$${amount.toFixed(2)} × ${percent / 100} = $${answer.toFixed(2)}.`);
}

function algebraQuestion(level, seed, random) {
  const x = integer(random, 2, 12 + level * 3);
  if (level === 1) {
    const add = integer(random, 2, 15);
    return makeQuestion(level, seed, 'algebra', `Solve for x: x + ${add} = ${x + add}.`, x, 'x', ['Undo addition by subtracting the same number from both sides.', `Subtract ${add} from both sides.`], `x = ${x + add} − ${add} = ${x}.`);
  }
  if (level === 2) {
    const factor = integer(random, 2, 9);
    return makeQuestion(level, seed, 'algebra', `Solve for x: ${factor}x = ${factor * x}.`, x, 'x', ['Undo multiplication by dividing both sides by the coefficient.', `Divide both sides by ${factor}.`], `x = ${factor * x} ÷ ${factor} = ${x}.`);
  }
  if (level === 3) {
    const factor = integer(random, 2, 8);
    const offset = integer(random, 2, 20);
    return makeQuestion(level, seed, 'algebra', `Solve for x: ${factor}x + ${offset} = ${factor * x + offset}.`, x, 'x', ['Undo the addition first.', `Subtract ${offset}, then divide by ${factor}.`], `x = (${factor * x + offset} − ${offset}) ÷ ${factor} = ${x}.`);
  }
  if (level === 4) {
    const leftFactor = integer(random, 2, 6);
    const rightFactor = integer(random, 1, leftFactor - 1);
    const offset = integer(random, 1, 12);
    const rightOffset = leftFactor * (x + offset) - rightFactor * x;
    return makeQuestion(level, seed, 'algebra', `Solve for x: ${leftFactor}(x + ${offset}) = ${rightFactor}x + ${rightOffset}.`, x, 'x', ['Expand the brackets using the distributive property.', 'Collect x terms on one side and constants on the other.', `Divide by the resulting coefficient of x (${leftFactor - rightFactor}).`], `Expand to ${leftFactor}x + ${leftFactor * offset} = ${rightFactor}x + ${rightOffset}; solving gives x = ${x}.`);
  }
  const leftFactor = integer(random, 3, 9);
  const rightFactor = integer(random, 1, leftFactor - 1);
  const leftOffset = integer(random, 1, 20);
  const rightOffset = (leftFactor - rightFactor) * x + leftOffset;
  return makeQuestion(level, seed, 'algebra', `Solve for x: ${leftFactor}x + ${leftOffset} = ${rightFactor}x + ${rightOffset}.`, x, 'x', ['Collect all x terms on one side.', 'Subtract the smaller x coefficient and the constant from both sides.', `Divide both sides by ${leftFactor - rightFactor}.`], `(${leftFactor} − ${rightFactor})x = ${rightOffset} − ${leftOffset}, so x = ${x}.`);
}

const QUESTION_BUILDERS = Object.freeze({ fare: fareQuestion, change: changeQuestion, speed: speedQuestion, ratio: ratioQuestion, tip: tipQuestion, algebra: algebraQuestion });

/** Generate one seeded question. Passing a category makes the choice explicit and reproducible. */
export function generateQuestion({ level, seed = 1, category } = {}) {
  if (!Number.isInteger(level) || level < 1 || level > 5) throw new RangeError('level must be an integer from 1 to 5');
  if (category !== undefined && !CATEGORIES.includes(category)) throw new RangeError(`category must be one of: ${CATEGORIES.join(', ')}`);
  const random = randomFrom(`${level}:${String(seed)}:${category ?? 'mixed'}`);
  const chosen = category ?? pick(random, CATEGORIES);
  return QUESTION_BUILDERS[chosen](level, seed, random);
}

/** Generate a stable sequence; questions receive distinct child seeds. */
export function generateQuestionSet({ level, seed = 1, count = 10, categories = CATEGORIES } = {}) {
  if (!Number.isInteger(level) || level < 1 || level > 5) throw new RangeError('level must be an integer from 1 to 5');
  if (!Number.isInteger(count) || count < 0 || count > 500) throw new RangeError('count must be an integer from 0 to 500');
  if (!Array.isArray(categories) || categories.length === 0 || categories.some((category) => !CATEGORIES.includes(category))) {
    throw new RangeError('categories must be a non-empty list of supported categories');
  }
  const random = randomFrom(`set:${level}:${String(seed)}`);
  return Object.freeze(Array.from({ length: count }, (_, index) => {
    const childSeed = `${String(seed)}:${index}:${Math.floor(random() * 0x100000000)}`;
    const category = pick(random, categories);
    return generateQuestion({ level, seed: childSeed, category });
  }));
}

/** A phase-sized game contract; callers render prompt/hints and submit the answer to scoreAnswer. */
export function createTaxiChallenge(phase, { level, seed = 1 } = {}) {
  const allowed = PHASE_CATEGORIES[phase];
  if (!allowed) throw new RangeError('phase must be pickup, midRide, or dropOff');
  const random = randomFrom(`phase:${phase}:${level}:${String(seed)}`);
  const category = pick(random, allowed);
  const question = generateQuestion({ level, seed: `${String(seed)}:${phase}`, category });
  return Object.freeze({ phase, question });
}

export const createPickupChallenge = (options) => createTaxiChallenge('pickup', options);
export const createMidRideChallenge = (options) => createTaxiChallenge('midRide', options);
export const createDropOffChallenge = (options) => createTaxiChallenge('dropOff', options);

function numericResponse(response) {
  if (typeof response === 'number') return Number.isFinite(response) ? response : NaN;
  if (typeof response !== 'string') return NaN;
  const normalized = response.trim().replace(/[$,]/g, '').replace(/\s*(?:dollars?|miles per hour|miles|hours|x)\s*$/i, '');
  if (!normalized) return NaN;
  return Number(normalized);
}

/** Score correct work on a 100-point scale; each hint costs 15 points, each retry costs 10. */
export function scoreAnswer(question, response, { attempts = 1, hintsUsed = 0 } = {}) {
  if (!question || !isFiniteNumber(question.answer)) throw new TypeError('question must be a generated taxi maths question');
  if (!Number.isInteger(attempts) || attempts < 1) throw new RangeError('attempts must be a positive integer');
  if (!Number.isInteger(hintsUsed) || hintsUsed < 0) throw new RangeError('hintsUsed must be a non-negative integer');
  const received = numericResponse(response);
  const correct = Number.isFinite(received) && Math.abs(received - question.answer) <= 0.005;
  const score = correct ? Math.max(0, 100 - hintsUsed * 15 - (attempts - 1) * 10) : 0;
  return Object.freeze({ correct, score, maxScore: 100, feedback: correct ? 'Correct — nice work.' : 'Not quite. Try the next hint and check your operations.' });
}

export const TAXI_MATH_CATEGORIES = CATEGORIES;
export const TAXI_MATH_PHASES = Object.freeze(Object.keys(PHASE_CATEGORIES));
