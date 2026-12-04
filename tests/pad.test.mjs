import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceURL } from './helpers/source-loader.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pad = await import(await sourceURL(path.join(root, 'src/pad.ts')));
const padTs = await readFile(path.join(root, 'src/pad.ts'), 'utf8');
const padCss = await readFile(path.join(root, 'src/pad.css'), 'utf8');
const padHtml = await readFile(path.join(root, 'pad.html'), 'utf8');
const viteTs = await readFile(path.join(root, 'vite.config.ts'), 'utf8');
const mainTs = await readFile(path.join(root, 'src/main.ts'), 'utf8');
const runtimeTs = await readFile(path.join(root, 'src/world/runtime.ts'), 'utf8');
const racingTs = await readFile(path.join(root, 'src/ps5-racing-game.ts'), 'utf8');

test('room codes are 6 unambiguous characters and validate strictly', () => {
  for (let i = 0; i < 20; i++) {
    const code = pad.generateRoomCode();
    assert.equal(code.length, 6);
    assert.ok(pad.isValidRoomCode(code), `generated code ${code} should validate`);
    assert.ok(!/[ILO01]/.test(code), 'code must avoid ambiguous characters');
  }
  assert.equal(pad.normalizeRoomCode(' abc-def '), 'ABCDEF');
  assert.equal(pad.normalizeRoomCode('a1b2c3'), 'AB2C3');
  assert.ok(pad.isValidRoomCode('ABCDEF'));
  assert.ok(!pad.isValidRoomCode('ABCDE'));
  assert.ok(!pad.isValidRoomCode('ABCDEF1'));
  assert.ok(!pad.isValidRoomCode('ABCI0F'));
  assert.ok(!pad.isValidRoomCode('abcDEF'));
});

test('pad URL builds and parses ?pad=CODE round-trip', () => {
  const url = pad.padUrlForCode('ABCDEF', 'https://example.com');
  assert.equal(url, 'https://example.com/pad.html?pad=ABCDEF');
  assert.equal(pad.padUrlForCode('ABCDEF'), '/pad.html?pad=ABCDEF');
  assert.equal(pad.parsePadCode('?pad=ABCDEF'), 'ABCDEF');
  assert.equal(pad.parsePadCode('pad=XYZ234'), 'XYZ234');
  assert.equal(pad.parsePadCode('?pad=abc-def'), 'ABCDEF');
  assert.equal(pad.parsePadCode('?pad=ABC'), null);
  assert.equal(pad.parsePadCode('?other=1'), null);
  assert.equal(pad.parsePadCode(''), null);
  assert.equal(pad.parsePadCode(new URLSearchParams('pad=QWERTY')), 'QWERTY');
});

test('WebRTC uses free STUN only, no TURN and no paid service', () => {
  assert.ok(Array.isArray(pad.PAD_STUN_SERVERS) && pad.PAD_STUN_SERVERS.length >= 2);
  for (const server of pad.PAD_STUN_SERVERS) {
    assert.ok(server.startsWith('stun:'), `${server} should be STUN`);
    assert.ok(!server.startsWith('turn:'), 'no TURN (paid) servers allowed');
    assert.ok(!/twilio|paid|api-key/i.test(server), 'no paid service hosts');
  }
  assert.ok(pad.PAD_STUN_SERVERS.some((s) => s.includes('stun.l.google.com')), 'includes free Google STUN');
  assert.ok(padTs.includes('RTCPeerConnection'), 'uses RTCPeerConnection');
  assert.ok(padTs.includes('createDataChannel'), 'uses a data channel');
  assert.ok(padTs.includes('PAD_ICE_SERVERS'), 'shares one ICE config');
  assert.ok(padTs.includes('activeChannel.onclose'), 'remote disconnect is observed');
  assert.ok(padTs.includes('neutralizeInput'), 'disconnected inputs and held buttons are released');
});

test('pad messages encode and decode with clamping and validation', () => {
  const input = { steer: 0.5, throttle: -0.25, lookX: 1, lookY: -1, buttons: { interact: true, journal: true, sprint: true, gas: true, brake: false, handbrake: false, pause: true, jump: false }, seq: 7, t: 1234 };
  const encoded = pad.encodePadMessage(input);
  assert.equal(JSON.parse(encoded).kind, 'input');
  const decoded = pad.decodePadMessage(encoded);
  assert.equal(decoded.steer, 0.5);
  assert.equal(decoded.throttle, -0.25);
  assert.equal(decoded.lookX, 1);
  assert.equal(decoded.lookY, -1);
  assert.equal(decoded.buttons.interact, true);
  assert.equal(decoded.buttons.journal, true);
  assert.equal(decoded.buttons.sprint, true);
  assert.equal(decoded.buttons.gas, true);
  assert.equal(decoded.buttons.pause, true);
  assert.equal(decoded.buttons.brake, undefined);
  assert.equal(decoded.buttons.jump, undefined);
  assert.equal(decoded.seq, 7);
  assert.equal(decoded.t, 1234);

  const wild = pad.decodePadMessage('{"steer":5,"throttle":-9,"buttons":{"interact":true,"bogus":true},"seq":3,"t":9}');
  assert.equal(wild.steer, 1);
  assert.equal(wild.throttle, -1);
  assert.equal(wild.buttons.interact, true);
  assert.equal(wild.buttons.bogus, undefined);

  assert.equal(pad.decodePadMessage('not json'), null);
  assert.equal(pad.decodePadMessage('42'), null);
  assert.equal(pad.decodePadMessage('null'), null);
  assert.equal(pad.decodePadMessage(''), null);
  assert.deepEqual(pad.decodePadMessage('{}'), pad.emptyPadInput(0, 0));
});

test('pad merges with touch input while keyboard stays default', () => {
  const idle = pad.emptyPadInput();
  assert.deepEqual(pad.mergePadInput({ forward: 0.4, turn: -0.2 }, idle), { forward: 0.4, turn: -0.2 });
  const padOnly = { ...pad.emptyPadInput(), steer: 0.5, throttle: 0.8 };
  assert.deepEqual(pad.mergePadInput({ forward: 0, turn: 0 }, padOnly), { forward: 0.8, turn: 0.5 });
  assert.deepEqual(pad.mergePadInput({ forward: 0.5, turn: 0.5 }, padOnly), { forward: 1, turn: 1 });
  assert.deepEqual(pad.mergePadInput({ forward: -0.5, turn: -0.5 }, { ...pad.emptyPadInput(), steer: -0.8, throttle: -0.8 }), { forward: -1, turn: -1 });
  assert.ok(padTs.includes('export function attachPadHost'), 'one hook exported for the integrator');
  assert.ok(padTs.includes('world.setTouch'), 'hook merges through setTouch');
});

test('stick, wheel and tilt math map to steer and throttle', () => {
  assert.deepEqual(pad.stickToInput(0, 0, 56), { steer: 0, throttle: 0 });
  assert.deepEqual(pad.stickToInput(0, -56, 56), { steer: 0, throttle: 1 });
  assert.deepEqual(pad.stickToInput(56, 0, 56), { steer: 1, throttle: 0 });
  assert.deepEqual(pad.stickToInput(0, 56, 56), { steer: 0, throttle: -1 });
  const diag = pad.stickToInput(56, 56, 56);
  assert.ok(Math.abs(Math.hypot(diag.steer, diag.throttle) - 1) < 0.01, 'diagonal is normalised');
  assert.deepEqual(pad.stickToInput(1, 1, 0), { steer: 0, throttle: 0 });

  assert.ok(pad.wheelToThrottle(-100) > 0, 'wheel up is forward');
  assert.ok(pad.wheelToThrottle(100) < 0, 'wheel down is back');
  assert.equal(pad.dragToThrottle(-90, 180), 1);
  assert.equal(pad.dragToThrottle(90, 180), -1);
  assert.equal(pad.dragToThrottle(5, 180), 0, 'centre detent snaps to zero');

  assert.equal(pad.tiltToSteer(null), 0);
  assert.equal(pad.tiltToSteer(0), 0);
  assert.equal(pad.tiltToSteer(4), 0, 'deadzone holds zero');
  assert.equal(pad.tiltToSteer(30), 1);
  assert.equal(pad.tiltToSteer(-30), -1);
  assert.equal(pad.rallyWheelToSteer(0), 0);
  assert.equal(pad.rallyWheelToSteer(Math.PI / 3), 1);
  assert.equal(pad.rallyWheelToSteer(-Math.PI / 3), -1);
  assert.equal(pad.rallyWheelToSteer(Math.PI), 1, 'steering clamps to the wheel travel');
  assert.equal(pad.tiltToThrottle(null), 0);
  assert.equal(pad.tiltToThrottle(30), 1);
  assert.equal(pad.tiltToThrottle(-30), -1);
  assert.ok(padTs.includes('DeviceOrientation'), 'tilt uses DeviceOrientation');
  assert.ok(padTs.includes('deviceorientation'), 'tilt listens for deviceorientation');
  assert.ok(padTs.includes("typeof DeviceOrientationEvent === 'undefined'"), 'tilt feature-detects unsupported browsers');
});

test('QR encoder produces valid-sized deterministic matrices with finder patterns', () => {
  const small = pad.encodeQrMatrix('A');
  assert.equal(small.length, 21, 'short text uses version 1 (21x21)');
  assert.equal(small[0].length, 21);
  assert.equal(small[0][0], true, 'finder corner is dark');
  assert.equal(small[3][3], true, 'finder centre is dark');
  assert.equal(small[1][1], false, 'finder ring is light');

  const mid = pad.encodeQrMatrix('x'.repeat(20));
  assert.equal(mid.length, 25, '20 bytes uses version 2 (25x25)');
  const url = pad.padUrlForCode('ABCDEF', 'https://example.com');
  const urlMatrix = pad.encodeQrMatrix(url);
  assert.equal(urlMatrix.length, 29, 'pad URL uses version 3 (29x29)');

  const again = pad.encodeQrMatrix(url);
  assert.deepEqual(again, urlMatrix, 'encoding is deterministic');
  const other = pad.encodeQrMatrix(pad.padUrlForCode('XYZ234', 'https://example.com'));
  assert.notDeepEqual(other, urlMatrix, 'different codes give different matrices');

  const svg = pad.qrSvg(url);
  assert.ok(svg.startsWith('<svg'), 'SVG starts with svg tag');
  assert.ok(svg.includes('<rect'), 'SVG contains modules');
  assert.ok(svg.includes('aria-label'), 'SVG is labelled for assistive tech');
  assert.throws(() => pad.encodeQrMatrix('x'.repeat(107)), /too long/, 'over-capacity text throws');
});

test('manual offer/answer signaling round-trips and rejects bad input', () => {
  const sdp = 'v=0\r\no=- 123 2 IN IP4 127.0.0.1\r\ns=-\r\n';
  const encoded = pad.encodeSignal({ type: 'offer', sdp, code: 'ABCDEF' });
  assert.ok(!encoded.includes('+') && !encoded.includes('/'), 'base64url has no + or /');
  const decoded = pad.decodeSignal(encoded);
  assert.equal(decoded.type, 'offer');
  assert.equal(decoded.sdp, sdp);
  assert.equal(decoded.code, 'ABCDEF');

  const frames = pad.encodeSignalQrFrames(encoded, 'ABCDEF', 'AB23');
  assert.ok(frames.length > 1, 'long signaling payload is split into multiple QR frames');
  assert.ok(frames.every((frame) => new TextEncoder().encode(frame).length <= pad.QR_MAX_BYTES), 'each frame fits the local QR encoder');
  assert.equal(pad.decodeSignalQrFrame(frames[0]).code, 'ABCDEF');
  assert.equal(pad.decodeSignalQrFrame('not a frame'), null);
  const collector = pad.createSignalQrCollector('ABCDEF');
  let collected = null;
  for (const frame of [...frames].reverse()) collected = collector.add(frame) ?? collected;
  assert.equal(collected?.complete, true, 'out-of-order frames reassemble');
  assert.equal(collected?.signal, encoded);
  assert.deepEqual(pad.decodeSignal(collected.signal), decoded);
  assert.equal(pad.createSignalQrCollector('XYZ234').add(frames[0]), null, 'foreign room frames are rejected');
  assert.throws(() => pad.encodeSignalQrFrames(encoded, 'ABCDEF', 'I123'), /nonce/);

  assert.equal(pad.decodeSignal(''), null);
  assert.equal(pad.decodeSignal('not valid!!!'), null);
  assert.equal(pad.decodeSignal(pad.encodeSignal({ type: 'answer', sdp, code: 'ABC' })), null, 'bad code rejected');
});

test('pad module is standalone, English only, and leaves the entry flow intact', () => {
  assert.ok(!padTs.includes("from './main") && !padTs.includes('from "../main'), 'pad.ts must not import main.ts');
  assert.ok(!/[\u0600-\u06FF]/.test(padTs), 'no Arabic in pad.ts');
  assert.ok(!/[\u0600-\u06FF]/.test(padCss), 'no Arabic in pad.css');
  assert.ok(!/[\u0600-\u06FF]/.test(padHtml), 'no Arabic in pad.html');
  assert.ok(padTs.includes('?pad='), 'phone opens with ?pad=CODE');
  assert.ok(padTs.includes('parsePadCode'), 'parses the room code from the URL');
  assert.ok(padTs.includes('encodeQrMatrix') && padTs.includes('qrSvg'), 'renders a local QR code');
  assert.ok(padTs.includes('encodeSignalQrFrames'), 'offers and answers can be shared through QR sequences');
  assert.ok(padTs.includes('createSignalQrScanner') && padTs.includes('BarcodeDetector'), 'QR signaling can be scanned locally');
  assert.ok(padTs.includes('autoInitPad'), 'auto-init for the phone page');
  assert.ok(padHtml.includes('/src/pad.ts'), 'pad.html loads pad.ts');
  assert.ok(padHtml.includes('autoInitPad'), 'pad.html starts the pad');
  assert.ok(viteTs.includes('pad.html'), 'vite bundles pad.html');
  assert.ok(padCss.includes('.pad-host'), 'host panel styles exist');
  assert.ok(padCss.includes('.pad-phone'), 'phone remote styles exist');
  assert.ok(padCss.includes('@media(orientation:landscape)'), 'phone controls are designed for landscape');
  assert.ok(padCss.includes('.pad-rally-wheel-face') && padCss.includes('.pad-rally-angle-value'), 'Rally wheel and proportional gold arc are styled');
  assert.ok(padCss.includes('.pad-host[data-state="connected"] .pad-host-dot'), 'connection dot turns green when connected');
  assert.ok(padCss.includes('.pad-phone-ping') && padCss.includes('.pad-host-ping'), 'phone and host show ping');
  assert.ok(padCss.includes('touch-action:none'), 'touch controls block scrolling');
  assert.ok(padTs.includes('Turn your phone sideways'), 'portrait screens prompt landscape play');
  assert.ok(padTs.includes('data-button="journal"') && padTs.includes('data-button="sprint"'), 'walk layout exposes Journal and Sprint');
  assert.ok(padTs.includes('data-button="brake"') && padTs.includes('data-button="gas"') && padTs.includes('data-button="handbrake"'), 'Rally layout exposes its pedals');
  assert.ok(padTs.includes('requestPermission?'), 'tilt permission is requested from its tap handler');
  assert.ok(padTs.includes('scheduleReconnect'), 'host retries a broken phone connection');
  assert.ok(mainTs.includes('id="mode-chooser"'), 'entry-flow mode chooser is intact');
  assert.ok(mainTs.includes('Three-mode controller'), 'entry-flow controller is intact');
  assert.ok(!runtimeTs.includes("import('../pad')"), 'world runtime no longer loads the Phone pad host (non-game presentation)');
  assert.ok(!runtimeTs.includes('attachPadHost('), 'world runtime does not mount the Phone pad host');
  assert.ok(!runtimeTs.includes('padHostDispose'), 'world has no Phone pad host state to release');
  assert.ok(!runtimeTs.includes('padHostSetMode'), 'world mode changes do not drive a Phone pad layout');
  assert.ok(!runtimeTs.includes("id==='journal'"), 'the Phone pad Journal mapping is not in the non-game world runtime');
  assert.ok(racingTs.includes("new BroadcastChannel('dotd-pad-runtime')"), 'Rally listens to the runtime input bus');
  assert.ok(racingTs.includes("data.kind !== 'input' || data.mode !== 'rally'"), 'Rally accepts only Rally pad input');
  assert.ok(racingTs.includes('padGas = held.gas === true'), 'Gas is wired into Rally');
  assert.ok(racingTs.includes('padHandbrake = held.handbrake === true'), 'Handbrake is wired into Rally');
  assert.ok(racingTs.includes('playerX + padSteer * dt * 6'), 'Rally steering responds proportionally to the phone wheel');
  assert.ok(racingTs.includes('isHandbraking ? -20'), 'Handbrake affects Rally speed');
});

test('phone-pad scope is explicit: it drives Play Mode Rally but not the DDE 6 Teacher Mode bridge task', () => {
  assert.match(padTs, /export type PadMode = 'walk' \| 'rally'/, 'the phone protocol has only walk and rally modes');
  assert.ok(racingTs.includes("publishPadState(teacher ? 'walk' : 'rally', paused)"), 'PS5 advertises Teacher Mode as walk and Play Mode as rally');
  assert.ok(racingTs.includes('if (!data || teacherMode || disposed) return;'), 'the PS5 game ignores phone input while Teacher Mode is active');
  assert.ok(racingTs.includes("data.kind !== 'input' || data.mode !== 'rally'"), 'only Rally-mode input controls the standard PS5 race');
});
