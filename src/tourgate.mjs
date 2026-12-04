export const NARRATION_LIMIT_MS = 12_000;
export const GAME_LIMIT_MS = 240_000;
export const FAILED_ATTEMPT_LIMIT = 3;
export const SOLUTION_RUN_MS = 12_000;

export function createTourGate({requiresGame = false, now}) {
  let state = 'ARRIVED';
  const narrationDeadline = now() + NARRATION_LIMIT_MS;
  let gameStartedAt = null;
  let gameElapsed = 0;
  let failedAttempts = 0;
  let solutionStartedAt = null;
  let solutionProgress = null;

  function endNarration() {
    if (state !== 'ARRIVED' && state !== 'LISTENING') return false;
    state = requiresGame ? 'GATED' : 'READY';
    return true;
  }

  const elapsedAt = time => gameElapsed + (gameStartedAt === null ? 0 : time - gameStartedAt);
  const canWatchAt = time => state === 'GATED' && solutionStartedAt === null &&
    (failedAttempts >= FAILED_ATTEMPT_LIMIT || elapsedAt(time) >= GAME_LIMIT_MS);

  return {
    get state() { return state; },
    get canContinue() { return state === 'READY'; },
    get canWatchSolution() { return canWatchAt(now()); },
    get solutionProgress() { return solutionProgress; },
    startNarration() {
      if (state !== 'ARRIVED') return false;
      state = 'LISTENING';
      return true;
    },
    endNarration,
    skipNarration: endNarration,
    startGame() {
      if (state !== 'GATED' || gameStartedAt !== null || solutionStartedAt !== null) return false;
      gameStartedAt = now();
      return true;
    },
    closeGame() {
      if (state !== 'GATED' || gameStartedAt === null) return false;
      gameElapsed = elapsedAt(now());
      gameStartedAt = null;
      return true;
    },
    failAttempt() {
      if (state !== 'GATED' || gameStartedAt === null || solutionStartedAt !== null) return false;
      failedAttempts++;
      return true;
    },
    /** @param {{reachedFinish?: boolean, completedPieces?: number[]}} [result] */
    finishGame({reachedFinish, completedPieces = []} = {}) {
      if (state !== 'GATED' || gameStartedAt === null || solutionStartedAt !== null ||
          reachedFinish !== true || ![1, 2, 3, 4, 5, 6].every(piece => completedPieces.includes(piece))) return false;
      state = 'READY';
      return true;
    },
    watchSolution() {
      const time = now();
      if (!canWatchAt(time)) return false;
      solutionStartedAt = time;
      solutionProgress = 0;
      return true;
    },
    tick() {
      const time = now();
      if (time >= narrationDeadline) endNarration();
      if (state === 'GATED' && solutionStartedAt !== null) {
        solutionProgress = Math.min(1, (time - solutionStartedAt) / SOLUTION_RUN_MS);
        if (solutionProgress === 1) state = 'READY';
      }
      return state;
    },
    continue() {
      if (state !== 'READY') return false;
      state = 'DONE';
      return true;
    },
  };
}
