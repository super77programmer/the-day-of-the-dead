/** Pure checkpoint and answer logic for TAXI-GATE. */
export const TAXI_GATE_QUESTIONS = Object.freeze([
  { id: 'bridge-vertex', type: 'equation', prompt: 'The bridge arch has vertex (0, 8) and passes through (4, 0). Find its equation.', answer: 'y=-0.5x^2+8', accepted: ['y=-0.5x^2+8', 'y=−0.5x²+8', 'y=-1/2x^2+8', 'y=−1/2x²+8'] },
  { id: 'bridge-height', type: 'value', prompt: 'The arch is y = −0.5x² + 8. What is its height at x = 2?', answer: '6', accepted: ['6', '6 units'] },
]);

export function normalizeTaxiAnswer(value) {
  return String(value ?? '').toLowerCase().replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/\s+/g, '').replace(/−/g, '-');
}

export function isTaxiGateAnswerCorrect(question, value) {
  if (!question) return false;
  const candidate = normalizeTaxiAnswer(value);
  return [question.answer, ...(question.accepted ?? [])].some((answer) => normalizeTaxiAnswer(answer) === candidate);
}

export function createTaxiGateState({ mode = 'ACADEMIC', checkpoints = [120, 360, 600], questions = TAXI_GATE_QUESTIONS } = {}) {
  return { mode: String(mode).toUpperCase(), checkpoints: [...checkpoints].sort((a, b) => a - b), questions, next: 0, stopped: false, complete: false };
}

/** Returns a gate only once when crossing a checkpoint. Free Play never gates. */
export function observeTaxiCheckpoint(state, distance) {
  if (state.mode !== 'ACADEMIC' || state.complete || state.stopped) return null;
  const checkpoint = state.checkpoints[state.next];
  if (checkpoint == null || distance < checkpoint) return null;
  state.stopped = true;
  return { checkpoint, question: state.questions[state.next % state.questions.length], index: state.next };
}

export function answerTaxiGate(state, question, answer) {
  const correct = isTaxiGateAnswerCorrect(question, answer);
  if (correct && state.stopped) {
    state.stopped = false;
    state.next += 1;
    state.complete = state.next >= state.checkpoints.length;
  }
  return { correct, resumed: correct && !state.stopped, complete: state.complete };
}
