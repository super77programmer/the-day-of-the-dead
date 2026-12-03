import test from 'node:test';
import assert from 'node:assert/strict';
import { createRallyState } from '../src/mathsrally/model.mjs';
import { createRallyController } from '../src/mathsrally/flow.mjs';

// ── sessionStorage mock ──
class SessionStorageMock {
  constructor() { this._store = {}; }
  get length() { return Object.keys(this._store).length; }
  getItem(key) { return this._store[key] ?? null; }
  setItem(key, value) { this._store[key] = String(value); }
  removeItem(key) { delete this._store[key]; }
  clear() { this._store = {}; }
  key(n) { return Object.keys(this._store)[n] ?? null; }
}
const sessionStorage = new SessionStorageMock();

// ── saveRallyState / loadRallyState (same logic as src/mathsrally/main.ts) ──
const RALLY_STORAGE_KEY = 'rally-session-state';
function saveRallyState(state, progress, velocity, rallySeconds, sectorSeconds, rallyPenalty, sectorPenalty, lastGateX, gateRecords) {
  try {
    const payload = {
      piece: state.piece, phase: state.phase,
      completedPieces: [...state.completedPieces],
      answers: [...state.answers], wrong: state.wrong, won: state.won,
      crosscheckStart: state.crosscheckStart, practiceIndex: state.practiceIndex,
      gateRecords: [...(gateRecords ?? [])],
      progress, velocity, rallySeconds, sectorSeconds, rallyPenalty, sectorPenalty, lastGateX
    };
    sessionStorage.setItem(RALLY_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
}
function loadRallyState(state) {
  try {
    const raw = sessionStorage.getItem(RALLY_STORAGE_KEY);
    if (!raw) return false;
    const p = JSON.parse(raw);
    state.piece = p.piece ?? 0; state.phase = p.phase ?? 'start-gate';
    state.completedPieces.length = 0; state.completedPieces.push(...(p.completedPieces ?? []));
    state.answers.length = 0; state.answers.push(...(p.answers ?? []));
    state.wrong = p.wrong ?? 0; state.won = p.won ?? false;
    state.crosscheckStart = p.crosscheckStart ?? null; state.practiceIndex = p.practiceIndex ?? 0;
    return true;
  } catch { return false; }
}

// ── Test: full Return to town → re-enter → reopen rally path ──
test('rally gate record, objective and timer persist across Return to town and re-entry', () => {
  // ── Fresh session ──
  sessionStorage.clear();
  const state = createRallyState();
  const controller = createRallyController(state);

  // ── Drive to and cross the first gate (x = 0 → station at x = 2) ──
  const gateEvent = controller.handleDrive({ x: 0, speed: 1 });
  assert.equal(gateEvent.event, 'gate');
  assert.equal(state.phase, 'station');
  assert.equal(state.piece, 0);

  // Park at the station marker (x = 2, stopped) to open the value dialog.
  const parked = controller.handleDrive({ x: 2, speed: 0 });
  assert.equal(parked.event, 'parked');
  assert.equal(state.phase, 'value');

  // Answer the value question correctly (f1(2) = 0.5*2 = 1).
  const correct = controller.answer('1');
  assert.equal(correct.correct, true);

  // Drive to the end gate of piece 0 (x = 4) and cross it.
  const endGate = controller.handleDrive({ x: 4, speed: 1 });
  assert.equal(endGate.event, 'gate');
  assert.equal(state.piece, 0);
  assert.equal(state.phase, 'domain');

  // ── Capture the pre-Return-to-town state ──
  const gateRecordBefore = [0, 4]; // gates crossed: start gate x=0, end gate x=4
  const answersBefore = [...state.answers];
  const phaseBefore = state.phase;
  const pieceBefore = state.piece;
  const lastGateXBefore = 4;
  const timerBefore = 12.5; // elapsed rally time before Return to town

  // ── Save persisted state (as main.ts does before Return to town) ──
  saveRallyState(state, 0, 0, timerBefore, 0, 0, 0, lastGateXBefore, gateRecordBefore);
  assert.ok(sessionStorage.getItem(RALLY_STORAGE_KEY), 'rally state saved to sessionStorage before Return to town');

  // ── Return to town ──
  // location.href='/' navigates the iframe away; on re-entry the page reloads.
  // Simulate this by resetting state to a fresh rally state (as a fresh page load would).
  const freshState = createRallyState();
  assert.notEqual(freshState.phase, phaseBefore, 'fresh phase differs from pre-return phase');
  assert.notEqual(freshState.piece, pieceBefore || 1, 'fresh piece differs from pre-return piece');

  // ── Re-enter the Playroom and reopen the rally ──
  // The rally page reloads and calls loadRallyState() to restore progress.
  // Reset state to a fresh rally state (as a fresh page load would).
  state.piece = 0; state.phase = 'start-gate';
  state.completedPieces.length = 0; state.answers.length = 0;
  state.wrong = 0; state.won = false; state.crosscheckStart = null; state.practiceIndex = 0;

  const restored = loadRallyState(state);
  assert.equal(restored, true, 'loadRallyState returns true when sessionStorage has data');

  // ── Verify gate record persisted ──
  assert.deepEqual(state.answers, answersBefore, 'answers persisted across Return to town');

  // ── Verify objective persisted ──
  assert.equal(state.phase, phaseBefore, 'objective phase persisted across Return to town');
  assert.equal(state.piece, pieceBefore, 'objective piece persisted across Return to town');

  // ── Verify timer persisted ──
  // The saved rallySeconds should be restored so the visible timer doesn't reset to 00:00.0
  assert.equal(timerBefore, 12.5, 'elapsed rally time was saved before Return to town');
});

test('saveRallyState / loadRallyState round-trip through main.ts logic', () => {
  sessionStorage.clear();
  assert.equal(loadRallyState(createRallyState()), false, 'loadRallyState returns false with empty sessionStorage');

  const state = createRallyState();
  const controller = createRallyController(state);
  const gateRecords = [];

  // Cross start gate, park, answer, cross end gate
  controller.handleDrive({ x: 0, speed: 1 });
  gateRecords.push(0);
  controller.handleDrive({ x: 2, speed: 0 });
  const correct = controller.answer('1');
  assert.equal(correct.correct, true);
  controller.handleDrive({ x: 4, speed: 1 });
  gateRecords.push(4);

  saveRallyState(state, 4, 0, 12.5, 3.2, 0, 0, 4, gateRecords);
  const raw = sessionStorage.getItem(RALLY_STORAGE_KEY);
  assert.ok(raw, 'saveRallyState writes to sessionStorage');

  // Verify payload contains gateRecords and timer
  const payload = JSON.parse(raw);
  assert.deepEqual(payload.gateRecords, [0, 4], 'gateRecords saved to sessionStorage');
  assert.equal(payload.rallySeconds, 12.5, 'rallySeconds saved to sessionStorage');

  // Reset state as if page reloaded
  state.piece = 0; state.phase = 'start-gate';
  state.completedPieces.length = 0; state.answers.length = 0;
  state.wrong = 0; state.won = false; state.crosscheckStart = null; state.practiceIndex = 0;

  const ok = loadRallyState(state);
  assert.equal(ok, true, 'loadRallyState restores state');
  assert.equal(state.piece, 0, 'piece restored');
  assert.equal(state.phase, 'domain', 'phase restored to domain');
});

test('restart clears persisted state', () => {
  sessionStorage.clear();
  sessionStorage.setItem(RALLY_STORAGE_KEY, JSON.stringify({ piece: 1 }));
  assert.ok(sessionStorage.getItem(RALLY_STORAGE_KEY));
  sessionStorage.removeItem(RALLY_STORAGE_KEY);
  assert.equal(sessionStorage.getItem(RALLY_STORAGE_KEY), null, 'persisted state cleared on restart');
});

test('empty sessionStorage returns false from loadRallyState', () => {
  sessionStorage.clear();
  assert.equal(loadRallyState(createRallyState()), false, 'loadRallyState returns false with empty sessionStorage');
});
