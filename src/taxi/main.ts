import './taxi.css';
import { calculateFare, createDropOffChallenge, createMidRideChallenge, createPickupChallenge, scoreAnswer, type TaxiChallenge } from './math/engine.mjs';
import { createTaxiCar, stepTaxiCar } from './drive.mjs';
import { CITY_SIZE, isOnTaxiRoad, roadDistance, STREET_CENTERS, TAXI_PALETTE, TAXI_STOPS } from './district.mjs';

type Phase = 'pickup' | 'midRide' | 'dropOff';
type Ride = { startDistance: number; routeDistance: number; destination: { name: string; x: number; y: number }; midRideAsked: boolean };
type Mark = { x: number; y: number; age: number };

const element = <T extends HTMLElement>(selector: string) => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Taxi game element missing: ${selector}`);
  return found;
};
const canvas = element<HTMLCanvasElement>('#taxi-world');
const context = canvas.getContext('2d', { alpha: false });
const root = element<HTMLElement>('#taxi-game');
const startOverlay = element<HTMLElement>('#taxi-start');
const modal = element<HTMLElement>('#taxi-modal');
const mathForm = element<HTMLFormElement>('#math-form');
const answerInput = element<HTMLInputElement>('#math-answer');
const hintButton = element<HTMLButtonElement>('#math-hint');
const continueButton = element<HTMLButtonElement>('#math-continue');
const radioButton = element<HTMLButtonElement>('#taxi-radio');
const levelSelect = element<HTMLSelectElement>('#taxi-level');
const overlayMarkup = startOverlay.innerHTML;
const numberFormat = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });

let car = createTaxiCar();
let cameraX = car.x;
let cameraY = car.y;
let viewWidth = window.innerWidth;
let viewHeight = window.innerHeight;
let pixelRatio = 1;
let started = false;
let finished = false;
let animationFrame = 0;
let lastFrame = 0;
let delivered = 0;
let earned = 0;
let learningScore = 0;
let currentChallenge: TaxiChallenge | null = null;
let challengePhase: Phase | null = null;
let challengeAttempts = 0;
let hintsUsed = 0;
let challengeSolved = false;
let ride: Ride | null = null;
const pressed = new Set<string>();
const skidMarks: Mark[] = [];
let skidSample = 0;
let radioOscillators: OscillatorNode[] = [];
let radioGain: GainNode | null = null;
let audio: AudioContext | null = null;

function formatMoney(value: number) {
  return `MXN ${numberFormat.format(value)}`;
}

function resize() {
  viewWidth = Math.max(1, window.innerWidth);
  viewHeight = Math.max(1, window.innerHeight);
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(viewWidth * pixelRatio);
  canvas.height = Math.round(viewHeight * pixelRatio);
  if (!started) drawWorld();
}

function getAudio() {
  if (!audio) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audio = new Ctor();
  }
  if (audio?.state === 'suspended') void audio.resume();
  return audio;
}

function playHorn() {
  const ctx = getAudio();
  if (!ctx) return;
  const start = ctx.currentTime;
  for (const [frequency, offset] of [[392, 0], [493.88, 0.045]] as const) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(frequency, start + offset);
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.055, start + offset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.2);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + 0.21);
  }
}

function setRadio(isOn: boolean) {
  const ctx = getAudio();
  if (isOn && ctx && radioOscillators.length === 0) {
    radioGain = ctx.createGain();
    radioGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    radioGain.gain.linearRampToValueAtTime(0.014, ctx.currentTime + 0.8);
    radioGain.connect(ctx.destination);
    // A gentle, synthesized original three-tone radio bed; no sampled or external music.
    for (const [frequency, detune] of [[146.83, -4], [196, 3], [246.94, 0]] as const) {
      const oscillator = ctx.createOscillator();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune;
      oscillator.connect(radioGain);
      oscillator.start();
      radioOscillators.push(oscillator);
    }
  } else if (!isOn && ctx && radioGain) {
    const gain = radioGain;
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
    const old = radioOscillators;
    window.setTimeout(() => {
      old.forEach((oscillator) => { try { oscillator.stop(); } catch { /* already stopped */ } });
      gain.disconnect();
    }, 600);
    radioOscillators = [];
    radioGain = null;
  }
  radioButton.setAttribute('aria-pressed', String(isOn));
  radioButton.querySelector('small')!.textContent = isOn ? 'LIVE' : 'OFF';
}

function drawBlock(x: number, y: number, width: number, height: number, index: number) {
  if (!context) return;
  const ctx = context;
  const color = TAXI_PALETTE.plaster[index % TAXI_PALETTE.plaster.length];
  ctx.fillStyle = '#b7a184';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = index % 3 === 0 ? '#c9b594' : '#c0ad8a';
  ctx.fillRect(x + 8, y + 8, width - 16, height - 16);
  const inset = Math.max(20, Math.min(width, height) * 0.12);
  const roofWidth = width - inset * 2;
  const roofHeight = height - inset * 2;
  ctx.fillStyle = '#282d2d';
  ctx.fillRect(x + inset - 4, y + inset - 4, roofWidth + 8, roofHeight + 8);
  ctx.fillStyle = color;
  ctx.fillRect(x + inset, y + inset, roofWidth, roofHeight);
  ctx.fillStyle = '#d8bd85';
  ctx.fillRect(x + inset + 8, y + inset + 8, Math.max(8, roofWidth - 16), Math.max(8, roofHeight - 16));
  ctx.fillStyle = '#6e7f67';
  ctx.fillRect(x + inset + 17, y + inset + 17, Math.max(12, roofWidth - 34), Math.max(12, roofHeight - 34));
  ctx.fillStyle = '#d6c294';
  const courtyardX = x + inset + roofWidth * 0.53;
  const courtyardY = y + inset + roofHeight * 0.48;
  ctx.fillRect(courtyardX - 10, courtyardY - 9, 20, 18);
  for (let flower = 0; flower < 4; flower += 1) {
    const fx = x + inset + 12 + flower * 8;
    const fy = y + height - 18;
    ctx.fillStyle = flower % 2 ? '#f4ac37' : '#e86b49';
    ctx.beginPath(); ctx.arc(fx, fy, 3.1, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPapelPicado(x: number, y: number, rotation = 0) {
  if (!context) return;
  const ctx = context;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rotation);
  ctx.strokeStyle = '#f6cf7c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-66, -8); ctx.quadraticCurveTo(0, 8, 66, -8); ctx.stroke();
  const colors = TAXI_PALETTE.paper;
  for (let index = 0; index < 7; index += 1) {
    const px = -54 + index * 18;
    const py = -4 + Math.sin(index / 6 * Math.PI) * 5;
    ctx.fillStyle = colors[index % colors.length];
    ctx.beginPath(); ctx.moveTo(px - 7, py); ctx.lineTo(px + 7, py + 2); ctx.lineTo(px + 6, py + 18); ctx.lineTo(px, py + 14); ctx.lineTo(px - 6, py + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#263437';
    ctx.beginPath(); ctx.arc(px, py + 7, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawRoads() {
  if (!context) return;
  const ctx = context;
  const xBlocks = [[0, 255], [465, 945], [1155, 1635], [1845, 2325], [2535, 2800]];
  const yBlocks = [[0, 195], [405, 795], [1005, 1395], [1605, 1800]];
  ctx.fillStyle = TAXI_PALETTE.night;
  ctx.fillRect(0, 0, CITY_SIZE.width, CITY_SIZE.height);
  let blockIndex = 0;
  for (const [x1, x2] of xBlocks) for (const [y1, y2] of yBlocks) drawBlock(x1, y1, x2 - x1, y2 - y1, blockIndex++);

  ctx.fillStyle = TAXI_PALETTE.asphalt;
  for (const y of STREET_CENTERS.horizontal) ctx.fillRect(0, y - STREET_CENTERS.width / 2, CITY_SIZE.width, STREET_CENTERS.width);
  for (const x of STREET_CENTERS.vertical) ctx.fillRect(x - STREET_CENTERS.width / 2, 0, STREET_CENTERS.width, CITY_SIZE.height);

  ctx.strokeStyle = '#e8d29a'; ctx.lineWidth = 3; ctx.setLineDash([]);
  for (const y of STREET_CENTERS.horizontal) {
    ctx.beginPath(); ctx.moveTo(0, y - STREET_CENTERS.width / 2); ctx.lineTo(CITY_SIZE.width, y - STREET_CENTERS.width / 2); ctx.moveTo(0, y + STREET_CENTERS.width / 2); ctx.lineTo(CITY_SIZE.width, y + STREET_CENTERS.width / 2); ctx.stroke();
    ctx.strokeStyle = TAXI_PALETTE.lane; ctx.lineWidth = 3; ctx.setLineDash([22, 23]);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CITY_SIZE.width, y); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle = '#e8d29a'; ctx.lineWidth = 3;
  }
  for (const x of STREET_CENTERS.vertical) {
    ctx.beginPath(); ctx.moveTo(x - STREET_CENTERS.width / 2, 0); ctx.lineTo(x - STREET_CENTERS.width / 2, CITY_SIZE.height); ctx.moveTo(x + STREET_CENTERS.width / 2, 0); ctx.lineTo(x + STREET_CENTERS.width / 2, CITY_SIZE.height); ctx.stroke();
    ctx.strokeStyle = TAXI_PALETTE.lane; ctx.setLineDash([22, 23]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CITY_SIZE.height); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle = '#e8d29a';
  }
  // Crosswalks: each is a compact repeated stripe pattern rather than separate scene meshes.
  ctx.fillStyle = '#e7ddc4a8';
  for (const x of STREET_CENTERS.vertical) for (const y of STREET_CENTERS.horizontal) {
    for (let stripe = -3; stripe <= 3; stripe += 1) {
      ctx.fillRect(x - 82 + stripe * 23, y - 101, 12, 30);
      ctx.fillRect(x - 82 + stripe * 23, y + 71, 12, 30);
      ctx.fillRect(x - 101, y - 82 + stripe * 23, 30, 12);
      ctx.fillRect(x + 71, y - 82 + stripe * 23, 30, 12);
    }
  }
  for (const [x, y, rotation] of [[700, 900, 0], [1380, 900, 0], [2070, 900, 0], [1050, 560, Math.PI / 2], [1740, 1200, Math.PI / 2], [2430, 600, Math.PI / 2]] as const) drawPapelPicado(x, y, rotation);
  drawOfrenda(725, 620);
  drawShopSign(1240, 1160, 'MERCADO');
  drawShopSign(2050, 500, 'RECUERDOS');
}

function drawOfrenda(x: number, y: number) {
  if (!context) return;
  const ctx = context;
  ctx.fillStyle = '#34242b'; ctx.fillRect(x - 56, y - 38, 112, 76);
  ctx.fillStyle = '#ec8b4a'; ctx.fillRect(x - 49, y - 32, 98, 64);
  ctx.fillStyle = '#f5db9a'; ctx.fillRect(x - 42, y - 25, 84, 50);
  ctx.fillStyle = '#b65f57'; ctx.fillRect(x - 37, y - 19, 74, 8);
  ctx.fillStyle = '#f0a533';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath(); ctx.arc(x - 27 + i * 14, y + 9, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2d3d38'; ctx.fillRect(x - 15, y - 5, 30, 27);
  ctx.fillStyle = '#f6d99b'; ctx.font = '700 9px Source Sans 3, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('OFRENDA RADIO', x, y + 53);
}

function drawShopSign(x: number, y: number, text: string) {
  if (!context) return;
  const ctx = context;
  ctx.fillStyle = '#28332f'; ctx.fillRect(x - 43, y - 11, 86, 22);
  ctx.strokeStyle = '#efb44c'; ctx.strokeRect(x - 43, y - 11, 86, 22);
  ctx.fillStyle = '#f7e6c3'; ctx.font = '700 9px Source Sans 3, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 1);
}

function drawFlower(x: number, y: number, size: number, alpha = 1) {
  if (!context) return;
  const ctx = context;
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = TAXI_PALETTE.marigold;
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(x + Math.cos(angle) * size * 0.48, y + Math.sin(angle) * size * 0.48, size * 0.33, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffdf85'; ctx.beginPath(); ctx.arc(x, y, size * 0.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function drawMarker(x: number, y: number, label: string, color: string, time: number, flower = false) {
  if (!context) return;
  const ctx = context;
  const pulse = 1 + Math.sin(time * 0.004) * 0.12;
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = `${color}bb`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = `${color}2a`; ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
  if (flower) drawFlower(0, -3, 14, 1);
  else { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#162020'; ctx.fillRect(-Math.max(37, label.length * 3.3), 31, Math.max(74, label.length * 6.6), 18);
  ctx.strokeStyle = `${color}88`; ctx.lineWidth = 1; ctx.strokeRect(-Math.max(37, label.length * 3.3), 31, Math.max(74, label.length * 6.6), 18);
  ctx.fillStyle = '#fff0cc'; ctx.font = '700 9px Source Sans 3, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label.toUpperCase(), 0, 40);
  ctx.restore();
}

function drawPassenger(x: number, y: number, time: number) {
  if (!context) return;
  const ctx = context;
  ctx.save(); ctx.translate(x, y + Math.sin(time * 0.004) * 2);
  ctx.fillStyle = '#10161655'; ctx.beginPath(); ctx.ellipse(0, 13, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe0a2'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#d97453'; ctx.beginPath(); ctx.ellipse(0, 5, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efd7ad'; ctx.beginPath(); ctx.arc(0, -7, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#27453f'; ctx.beginPath(); ctx.arc(0, -9, 7, Math.PI, Math.PI * 2); ctx.fill();
  drawFlower(-13, -15, 8, 1);
  ctx.restore();
}

function drawTaxi() {
  if (!context) return;
  const ctx = context;
  ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.angle);
  ctx.fillStyle = '#12191a55'; ctx.beginPath(); ctx.ellipse(0, 3, 32, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#172020';
  ctx.fillRect(-20, -17, 11, 5); ctx.fillRect(12, -17, 11, 5); ctx.fillRect(-20, 12, 11, 5); ctx.fillRect(12, 12, 11, 5);
  ctx.fillStyle = '#eea92e'; ctx.beginPath(); ctx.roundRect(-27, -14, 55, 28, 7); ctx.fill();
  ctx.strokeStyle = '#ffe090'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#2d4a4e'; ctx.beginPath(); ctx.roundRect(-6, -10, 19, 20, 4); ctx.fill();
  ctx.fillStyle = '#b9ddd1'; ctx.fillRect(13, -9, 8, 18);
  ctx.fillStyle = '#fff1c9'; ctx.fillRect(23, -9, 4, 5); ctx.fillRect(23, 4, 4, 5);
  ctx.fillStyle = '#c8593f'; ctx.fillRect(-24, -10, 4, 5); ctx.fillRect(-24, 5, 4, 5);
  ctx.fillStyle = '#f7d26e'; ctx.fillRect(-2, -12, 15, 24);
  ctx.fillStyle = '#263234'; ctx.beginPath(); ctx.roundRect(-2, -5, 15, 10, 3); ctx.fill();
  ctx.fillStyle = '#f7d26e'; ctx.font = '700 6px Source Sans 3, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TAXI', 5.5, 0);
  drawFlower(19, 0, 5, 1); drawFlower(-16, 0, 5, 1);
  ctx.restore();
}

function drawWorld(time = 0) {
  if (!context || !canvas.width || !canvas.height) return;
  const ctx = context;
  const zoom = Math.max(0.76, Math.min(1.15, Math.min(viewWidth / 1500, viewHeight / 900)));
  const visibleWidth = viewWidth / zoom;
  const visibleHeight = viewHeight / zoom;
  const targetX = Math.max(visibleWidth / 2, Math.min(CITY_SIZE.width - visibleWidth / 2, car.x));
  const targetY = Math.max(visibleHeight / 2, Math.min(CITY_SIZE.height - visibleHeight / 2, car.y));
  cameraX += (targetX - cameraX) * 0.08;
  cameraY += (targetY - cameraY) * 0.08;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, viewWidth, viewHeight);
  ctx.save();
  ctx.translate(viewWidth / 2, viewHeight / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cameraX, -cameraY);
  drawRoads();

  for (let index = 0; index < skidMarks.length; index += 1) {
    const mark = skidMarks[index];
    ctx.globalAlpha = Math.max(0, 0.3 * (1 - mark.age / 5));
    ctx.fillStyle = '#272324'; ctx.beginPath(); ctx.arc(mark.x, mark.y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const stop = TAXI_STOPS[delivered];
  if (ride) {
    drawMarker(ride.destination.x, ride.destination.y, 'DROP OFF', TAXI_PALETTE.jade, time, false);
    const next = TAXI_STOPS[delivered + 1];
    if (next) drawMarker(next.x, next.y, 'NEXT PICKUP', '#e6c877', time, true);
  } else if (stop) {
    drawMarker(stop.x, stop.y, 'PICKUP', TAXI_PALETTE.marigold, time, true);
    drawPassenger(stop.x, stop.y, time);
  }
  drawTaxi();
  ctx.restore();
}

function updateHud() {
  const speedKmh = Math.round(car.speed * 0.33);
  element<HTMLElement>('#taxi-speed').textContent = String(speedKmh);
  element<HTMLElement>('#taxi-speed-needle').style.transform = `rotate(${-130 + Math.min(260, speedKmh / 0.95)}deg)`;
  element<HTMLElement>('#taxi-shift').textContent = `${delivered} / ${TAXI_STOPS.length}`;
  element<HTMLElement>('#taxi-earned').textContent = formatMoney(earned);
  const meter = ride ? currentFare() : 0;
  element<HTMLElement>('#taxi-meter').textContent = formatMoney(meter);
  element<HTMLElement>('#taxi-trip-distance').textContent = ride ? `${((car.distance - ride.startDistance) / 100).toFixed(1)} KM · MXN 13 / KM` : 'READY AT THE CURB';
  let location = 'PLAZA DEL NARANJO';
  if (ride) location = ride.destination.name.toUpperCase();
  else if (TAXI_STOPS[delivered]) location = TAXI_STOPS[delivered].name.toUpperCase();
  element<HTMLElement>('#taxi-location').textContent = location;
}

function currentFare() {
  if (!ride) return 0;
  const kilometres = (car.distance - ride.startDistance) / 100;
  return calculateFare(kilometres, 13, 38);
}

function distanceTo(point: { x: number; y: number }) {
  return Math.hypot(car.x - point.x, car.y - point.y);
}

function setPrompt(text: string) {
  element<HTMLElement>('#taxi-prompt').textContent = text;
}

function updatePrompt() {
  const stop = TAXI_STOPS[delivered];
  if (ride && distanceTo(ride.destination) < 100) {
    setPrompt(`E  ·  Drop off your passenger at ${ride.destination.name}`);
  } else if (!ride && stop && distanceTo(stop) < 105) {
    setPrompt(`E  ·  Pick up your passenger at ${stop.name}`);
  } else if (ride) {
    setPrompt(ride.midRideAsked ? `Passenger aboard · follow the teal marker to ${ride.destination.name}` : 'Passenger aboard · keep the meter running');
  } else if (stop) {
    setPrompt(`Follow the marigold flower · passenger waiting at ${stop.name}`);
  } else {
    setPrompt('Shift complete · take one last loop through the district.');
  }
}

function renderChallenge(phase: Phase, challenge: TaxiChallenge) {
  currentChallenge = challenge;
  challengePhase = phase;
  challengeAttempts = 0;
  hintsUsed = 0;
  challengeSolved = false;
  const question = challenge.question;
  element<HTMLElement>('#math-phase').textContent = `${phase === 'midRide' ? 'MID-RIDE' : phase.toUpperCase()} MATH`;
  element<HTMLElement>('#math-level').textContent = `LEVEL ${question.level}`;
  element<HTMLElement>('#math-title').textContent = phase === 'pickup' ? 'A passenger is ready' : phase === 'midRide' ? 'On the way' : 'Settle the fare';
  element<HTMLElement>('#math-prompt').textContent = question.prompt;
  element<HTMLElement>('#math-unit').textContent = question.unit === 'x' ? '' : question.unit;
  element<HTMLElement>('#math-feedback').textContent = '';
  element<HTMLElement>('#math-feedback').classList.remove('is-correct');
  element<HTMLElement>('#hint-count').textContent = '0 hints used';
  element<HTMLElement>('#math-hint').textContent = 'Show a hint';
  answerInput.value = '';
  answerInput.disabled = false;
  mathForm.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled = false;
  continueButton.hidden = true;
  modal.hidden = false;
  window.setTimeout(() => answerInput.focus(), 0);
}

function submitMathAnswer(event: SubmitEvent) {
  event.preventDefault();
  if (!currentChallenge || challengeSolved) return;
  challengeAttempts += 1;
  const result = scoreAnswer(currentChallenge.question, answerInput.value, { attempts: challengeAttempts, hintsUsed });
  const feedback = element<HTMLElement>('#math-feedback');
  if (!result.correct) {
    feedback.textContent = 'Not quite. Check the units or use a hint, then try again.';
    feedback.classList.remove('is-correct');
    answerInput.select();
    return;
  }
  challengeSolved = true;
  learningScore += result.score;
  feedback.textContent = `${result.feedback} ${currentChallenge.question.explanation}  +${result.score} points`;
  feedback.classList.add('is-correct');
  answerInput.disabled = true;
  mathForm.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled = true;
  continueButton.hidden = false;
  continueButton.focus();
}

function showHint() {
  if (!currentChallenge || challengeSolved) return;
  const question = currentChallenge.question;
  const feedback = element<HTMLElement>('#math-feedback');
  if (hintsUsed < question.hints.length) {
    feedback.textContent = question.hints[hintsUsed];
    hintsUsed += 1;
  } else {
    feedback.textContent = 'That was the last hint. Use the steps above and give it another try.';
  }
  element<HTMLElement>('#hint-count').textContent = `${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} used`;
  if (feedback.classList.contains('is-correct')) feedback.classList.remove('is-correct');
}

function continueChallenge() {
  if (!challengeSolved || !challengePhase) return;
  const phase = challengePhase;
  modal.hidden = true;
  currentChallenge = null;
  challengePhase = null;
  if (phase === 'pickup') {
    const stop = TAXI_STOPS[delivered];
    if (!stop) return;
    ride = {
      startDistance: car.distance,
      routeDistance: Math.max(1, roadDistance(stop, stop.destination)),
      destination: stop.destination,
      midRideAsked: false,
    };
    setPrompt(`Passenger aboard · destination ${ride.destination.name}`);
  } else if (phase === 'midRide' && ride) {
    ride.midRideAsked = true;
    setPrompt(`Nice work · passenger is headed to ${ride.destination.name}`);
  } else if (phase === 'dropOff' && ride) {
    const fare = currentFare();
    earned += fare;
    delivered += 1;
    ride = null;
    updateHud();
    if (delivered >= TAXI_STOPS.length) finishShift();
    else setPrompt(`Fare paid · ${formatMoney(fare)} earned. Follow the next marigold marker.`);
  }
}

function askChallenge(phase: Phase) {
  const level = Number(levelSelect.value) as 1 | 2 | 3 | 4 | 5;
  const seed = `night-${level}-ride-${delivered}-${Math.round(car.distance)}`;
  const challenge = phase === 'pickup'
    ? createPickupChallenge({ level, seed })
    : phase === 'midRide'
      ? createMidRideChallenge({ level, seed })
      : createDropOffChallenge({ level, seed });
  renderChallenge(phase, challenge);
}

function interact() {
  if (!started || modal.hidden === false) return;
  const stop = TAXI_STOPS[delivered];
  if (ride && distanceTo(ride.destination) < 100) {
    askChallenge('dropOff');
  } else if (!ride && stop && distanceTo(stop) < 105) {
    askChallenge('pickup');
  }
}

function finishShift() {
  finished = true;
  started = false;
  if (animationFrame) cancelAnimationFrame(animationFrame);
  setRadio(false);
  startOverlay.innerHTML = `
    <section class="welcome-card shift-finished-card">
      <div class="paper-banner" aria-hidden="true"><span>✿</span><span>✦</span><span>✿</span><span>✦</span><span>✿</span><span>✦</span><span>✿</span></div>
      <p class="eyebrow">FIRST LIGHT · SHIFT COMPLETE</p>
      <h2>Three fares,<br><em>all the way home.</em></h2>
      <p class="welcome-copy">You delivered every passenger before sunrise and brought in <strong>${formatMoney(earned)}</strong>. Maths points earned: <strong>${learningScore}</strong>.</p>
      <div class="welcome-details"><span>${delivered} passengers delivered</span><span>Meter total ${formatMoney(earned)}</span><span>Marigold routes remembered</span></div>
      <button id="taxi-start-button" class="start-button" type="button">Drive another shift <span aria-hidden="true">↻</span></button>
      <p class="welcome-note">The streets stay open. Your original Ofrenda Radio tones are available again on the next run.</p>
    </section>`;
  startOverlay.style.display = 'grid';
  drawWorld();
}

function resetShift() {
  car = createTaxiCar(); cameraX = car.x; cameraY = car.y;
  delivered = 0; earned = 0; learningScore = 0; ride = null; finished = false;
  skidMarks.length = 0; pressed.clear(); updateHud(); updatePrompt();
  startOverlay.innerHTML = overlayMarkup;
  startOverlay.style.display = 'none';
  started = true; lastFrame = performance.now();
  animationFrame = requestAnimationFrame(frame);
}

function handleStartClick(event: MouseEvent) {
  const button = (event.target as HTMLElement).closest('#taxi-start-button');
  if (!button) return;
  if (finished) resetShift();
  else {
    startOverlay.style.display = 'none';
    started = true;
    updateHud(); updatePrompt();
    lastFrame = performance.now();
    animationFrame = requestAnimationFrame(frame);
  }
}

function getControls() {
  const up = pressed.has('w') || pressed.has('arrowup');
  const down = pressed.has('s') || pressed.has('arrowdown');
  const left = pressed.has('a') || pressed.has('arrowleft');
  const right = pressed.has('d') || pressed.has('arrowright');
  const forward = Math.cos(car.angle) * car.vx + Math.sin(car.angle) * car.vy;
  const reversing = down && forward < 22;
  return {
    throttle: up ? 1 : reversing ? -0.68 : 0,
    brake: down && !reversing,
    steering: (right ? 1 : 0) - (left ? 1 : 0),
    handbrake: pressed.has(' ') || pressed.has('space'),
  };
}

function updateSkids(dt: number, controls: ReturnType<typeof getControls>) {
  for (const mark of skidMarks) mark.age += dt;
  while (skidMarks.length && skidMarks[0].age > 5) skidMarks.shift();
  skidSample += dt;
  if (controls.handbrake && car.speed > 85 && Math.abs(car.slip) > 0.025 && skidSample > 0.075) {
    const rearX = car.x - Math.cos(car.angle) * 23;
    const rearY = car.y - Math.sin(car.angle) * 23;
    const sideX = -Math.sin(car.angle) * 10;
    const sideY = Math.cos(car.angle) * 10;
    skidMarks.push({ x: rearX + sideX, y: rearY + sideY, age: 0 }, { x: rearX - sideX, y: rearY - sideY, age: 0 });
    skidSample = 0;
  }
}

function frame(now: number) {
  if (!started) return;
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (modal.hidden) {
    const controls = getControls();
    const grip = isOnTaxiRoad(car.x, car.y) ? 1 : 0.22;
    car = stepTaxiCar(car, controls, dt, grip);
    car = Object.freeze({ ...car, x: Math.max(20, Math.min(CITY_SIZE.width - 20, car.x)), y: Math.max(20, Math.min(CITY_SIZE.height - 20, car.y)) });
    updateSkids(dt, controls);
    const speedKmh = car.speed * 0.33;
    if (ride && !ride.midRideAsked && car.distance - ride.startDistance >= Math.max(120, ride.routeDistance * 0.36)) {
      ride.midRideAsked = false;
      askChallenge('midRide');
    }
    updatePrompt();
    updateHud();
    if (speedKmh > 3) {
      const streets = ['Calle del Naranjo', 'Avenida de las Flores', 'Calle del Papel Picado', 'Paseo de la Memoria'];
      element<HTMLElement>('#taxi-location').textContent = streets[Math.floor((car.x + car.y * 0.37) / 620) % streets.length].toUpperCase();
    }
  }
  drawWorld(now);
  animationFrame = requestAnimationFrame(frame);
}

function onKeyDown(event: KeyboardEvent) {
  const key = event.key.toLowerCase();
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) {
    if (key === 'escape' && !modal.hidden) { modal.hidden = true; currentChallenge = null; challengePhase = null; }
    return;
  }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (key === 'e' && !event.repeat) { interact(); return; }
  if (key === 'h' && !event.repeat) { playHorn(); return; }
  if (key === 'r' && !event.repeat) { setRadio(radioButton.getAttribute('aria-pressed') !== 'true'); return; }
  if (key === 'escape' && !modal.hidden) { modal.hidden = true; currentChallenge = null; challengePhase = null; return; }
  pressed.add(key);
}

function onKeyUp(event: KeyboardEvent) {
  pressed.delete(event.key.toLowerCase());
}

startOverlay.addEventListener('click', handleStartClick);
mathForm.addEventListener('submit', submitMathAnswer);
hintButton.addEventListener('click', showHint);
continueButton.addEventListener('click', continueChallenge);
radioButton.addEventListener('click', () => setRadio(radioButton.getAttribute('aria-pressed') !== 'true'));
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', () => pressed.clear());
window.addEventListener('resize', resize);
window.addEventListener('beforeunload', () => {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  radioOscillators.forEach((oscillator) => { try { oscillator.stop(); } catch { /* already stopped */ } });
  if (audio && audio.state !== 'closed') void audio.close();
});
resize(); updateHud(); updatePrompt();
