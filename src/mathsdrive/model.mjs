/**
 * Pure maths model for the Driving Game (Task Sheet 2)
 * Six functions, domains, joins, gate positions, answer checking, hints, state machine.
 */

export const GRAPH_SEGMENTS = [
  { id: 1, lo: 0, hi: 4, equation: 'y = 0.5x', kind: 'line', at: (x) => 0.5 * x },
  { id: 2, lo: 4, hi: 8, equation: 'y = −0.5(x − 6)² + 4', kind: 'parabola', at: (x) => -0.5 * Math.pow(x - 6, 2) + 4 },
  { id: 3, lo: 8, hi: 12, equation: 'y = −0.25x + 4', kind: 'line', at: (x) => -0.25 * x + 4 },
  { id: 4, lo: 12, hi: 16, equation: 'y = −0.5(x − 14)² + 3', kind: 'parabola', at: (x) => -0.5 * Math.pow(x - 14, 2) + 3 },
  { id: 5, lo: 16, hi: 20, equation: 'y = 0.25x − 3', kind: 'line', at: (x) => 0.25 * x - 3 },
  { id: 6, lo: 20, hi: 24, equation: 'y = −0.5(x − 22)² + 4', kind: 'parabola', at: (x) => -0.5 * Math.pow(x - 22, 2) + 4 },
];

// Domain gates: player must drive through these to collect domain endpoints
export const DOMAIN_GATES = [
  { id: 1, x: 0, value: 0 }, { id: 1, x: 4, value: 2 },
  { id: 2, x: 4, value: 2 }, { id: 2, x: 8, value: 2 },
  { id: 3, x: 8, value: 2 }, { id: 3, x: 12, value: 1 },
  { id: 4, x: 12, value: 1 }, { id: 4, x: 16, value: 1 },
  { id: 5, x: 16, value: 1 }, { id: 5, x: 20, value: 2 },
  { id: 6, x: 20, value: 2 }, { id: 6, x: 24, value: 2 },
];

// Evaluation points: player must hit marked spots to read f(x) at chosen x
export const EVAL_POINTS = [
  { id: 1, x: 2, target: 1 },
  { id: 2, x: 6, target: 4 },
  { id: 3, x: 10, target: 1.5 },
  { id: 4, x: 14, target: 3 },
  { id: 5, x: 18, target: 1.5 },
  { id: 6, x: 22, target: 4 },
];

// Join points: player passes checkpoints at joins to prove continuity
export const JOIN_POINTS = [
  { id: 1, x: 4, value: 2 },
  { id: 2, x: 8, value: 2 },
  { id: 3, x: 12, value: 1 },
  { id: 4, x: 16, value: 1 },
  { id: 5, x: 20, value: 2 },
];

export function createGameState() {
  return {
    score: 0,
    hearts: 3,
    currentPiece: 1,
    completedPieces: [],
    completedCount: 0,
    lastEvaluated: null,
    lastAction: null,
    won: false,
  };
}

export function serializeState(state) {
  return JSON.stringify(state);
}

export function hydrateState(raw) {
  try {
    const s = JSON.parse(raw);
    return {
      score: s.score || 0,
      hearts: s.hearts || 3,
      currentPiece: s.currentPiece || 1,
      completedPieces: s.completedPieces || [],
      completedCount: s.completedCount || 0,
      lastEvaluated: s.lastEvaluated || null,
      lastAction: s.lastAction || null,
      won: s.won || false,
    };
  } catch {
    return createGameState();
  }
}

export function checkAnswer(state, action, id, value) {
  if (state.won) return false;

  if (action === 'gate') {
    const gate = DOMAIN_GATES.find(g => g.id === state.currentPiece && g.x === id);
    if (gate && Math.abs((value || 0) - gate.value) < 0.1) {
      return true;
    }
  } else if (action === 'eval') {
    const point = EVAL_POINTS.find(p => p.id === state.currentPiece && p.x === id);
    if (point && Math.abs((value || 0) - point.target) < 0.1) {
      return true;
    }
  } else if (action === 'join') {
    const join = JOIN_POINTS.find(j => j.id === state.currentPiece && j.x === id);
    if (join && Math.abs((value || 0) - join.value) < 0.1) {
      return true;
    }
  }
  return false;
}

export function getHint(pieceId, lastAction) {
  const piece = GRAPH_SEGMENTS.find(p => p.id === pieceId);
  if (!piece) return "Keep driving.";
  if (lastAction === 'gate') return `Drive through the domain endpoints [${piece.lo}, ${piece.hi}].`;
  if (lastAction === 'eval') return `Find the marked spot and read f(x) at x = ${EVAL_POINTS.find(p => p.id === pieceId)?.x}.`;
  if (lastAction === 'join') return `Pass the checkpoint at the join x = ${JOIN_POINTS.find(j => j.id === pieceId)?.x}.`;
  return `Drive the road ${piece.equation} from ${piece.lo} to ${piece.hi}.`;
}

export function processAction(state, action, id, value) {
  if (state.won) return false;
  
  const ok = checkAnswer(state, action, id, value);
  state.lastAction = action;

  if (ok) {
    state.score += 100;
    
    // Check if piece completed (all gates, eval, join for this piece)
    const pieceGates = DOMAIN_GATES.filter(g => g.id === state.currentPiece);
    const pieceEval = EVAL_POINTS.find(p => p.id === state.currentPiece);
    const pieceJoin = JOIN_POINTS.find(j => j.id === state.currentPiece);

    // Simplified completion logic:
    // For the demo, we mark piece complete when a join is passed or all gates/evals are done
    if (action === 'join' && !state.completedPieces.includes(state.currentPiece)) {
      state.completedPieces.push(state.currentPiece);
      state.completedCount++;
      state.lastEvaluated = value || 0;
      
      if (state.currentPiece < 6) {
        state.currentPiece++;
      } else {
        state.won = true;
      }
    } else if (action === 'gate' || action === 'eval') {
      state.lastEvaluated = value || 0;
      // If we have collected enough for this piece, we might trigger join logic in the world
    }
    return true;
  } else {
    state.hearts--;
    return false;
  }
}

export function resetState(state) {
  state.score = 0;
  state.hearts = 3;
  state.currentPiece = 1;
  state.completedPieces = [];
  state.completedCount = 0;
  state.lastEvaluated = null;
  state.lastAction = null;
  state.won = false;
}
