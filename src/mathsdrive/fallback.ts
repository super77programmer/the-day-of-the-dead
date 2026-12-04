/**
 * 2D fallback for the Driving Game (no WebGL)
 */
import { GRAPH_SEGMENTS } from './model.mjs';

export interface DriveFallback {
  dispose(): void;
  tick(state: any, dt: number): {
    gateCollected?: number;
    evalPointReached?: number;
    joinPassed?: number;
    hintNeeded?: boolean;
    finished?: boolean;
    actionValidation?: boolean;
    position?: number;
  };
  render(): void;
  update(state: any): void;
  input(action: 'left' | 'right' | 'boost' | 'brake' | 'action', active: boolean): void;
  setReducedMotion(reduced: boolean): void;
}

export function createDriveFallback(host: HTMLElement): DriveFallback {
  host.innerHTML = `
    <div style="color:#fff; text-align:center; padding:2rem; background:#1f1929;">
      <h2>2D Fallback View</h2>
      <p>The 3D driving game requires WebGL. This is the basic fallback.</p>
      <div id="fallback-status" style="margin-top:1rem; font-size:1.2rem;">Piece 1 · [0, 4]</div>
    </div>
  `;
  const statusEl = host.querySelector('#fallback-status') as HTMLElement;

  let reducedMotion = false;

  return {
    dispose() {},
    setReducedMotion(reduced: boolean) { reducedMotion = reduced; },
    update(state: any) {
      const piece = GRAPH_SEGMENTS[state.currentPiece - 1];
      statusEl.textContent = `Piece ${state.currentPiece} · ${piece.equation} [${piece.lo}, ${piece.hi}] · Score: ${state.score}`;
    },
    tick(state: any, dt: number): {
      gateCollected?: number;
      evalPointReached?: number;
      joinPassed?: number;
      hintNeeded?: boolean;
      finished?: boolean;
      actionValidation?: boolean;
      position?: number;
    } {
      if (state.won) return { finished: true };
      // In fallback, we just return empty for now (no real 3D physics)
      // Real logic would be in the main game.ts controller
      return {};
    },
    render() {},
    input(action: 'left' | 'right' | 'boost' | 'brake' | 'action', active: boolean) {
      // Fallback input handling
    }
  };
}
