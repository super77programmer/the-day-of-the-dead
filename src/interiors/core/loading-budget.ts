import type {InteriorBudgetOverride} from './types.ts';

export interface BudgetLimits {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly lights: number;
  readonly particles: number;
  readonly textureMiB: number;
  /** Per-frame milliseconds the loader may spend (the school-PC frame is ~33 ms at 30 fps). */
  readonly frameBudgetMs: number;
}

/**
 * The school-PC budget (specialist-notes/school-pc.md, tools/school-pc-budget.mjs):
 * integrated GPU, 4 cores, 4 GB RAM, 1366x768 at DPR 1. Figures match the documented budget lines.
 */
export const SCHOOL_PC_BUDGET: BudgetLimits = Object.freeze({
  drawCalls: 1200,
  triangles: 1750000,
  lights: 16,
  particles: 3000,
  textureMiB: 24,
  frameBudgetMs: 4,
});

export function resolveBudget(override?: InteriorBudgetOverride): BudgetLimits {
  const o = override ?? {};
  const pick = (v: number | undefined, base: number) => (v !== undefined && Number.isFinite(v) && v >= 0 ? v : base);
  return Object.freeze({
    drawCalls: pick(o.drawCalls, SCHOOL_PC_BUDGET.drawCalls),
    triangles: pick(o.triangles, SCHOOL_PC_BUDGET.triangles),
    lights: pick(o.lights, SCHOOL_PC_BUDGET.lights),
    particles: pick(o.particles, SCHOOL_PC_BUDGET.particles),
    textureMiB: pick(o.textureMiB, SCHOOL_PC_BUDGET.textureMiB),
    frameBudgetMs: pick(o.frameBudgetMs, SCHOOL_PC_BUDGET.frameBudgetMs),
  });
}

export interface InteriorLoadStats {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly lights: number;
  readonly particles: number;
  readonly textureMiB: number;
}

export interface BudgetCheck {
  readonly ok: boolean;
  readonly violations: readonly string[];
}

/** Compare measured stats with the limits. Every line that is over is reported. */
export function checkBudget(stats: InteriorLoadStats, limits: BudgetLimits): BudgetCheck {
  const violations: string[] = [];
  const line = (name: string, value: number, max: number) => {
    if (value > max) violations.push(`${name} ${value} > ${max}`);
  };
  line('draw calls', stats.drawCalls, limits.drawCalls);
  line('triangles', stats.triangles, limits.triangles);
  line('lights', stats.lights, limits.lights);
  line('particles', stats.particles, limits.particles);
  line('texture MiB', stats.textureMiB, limits.textureMiB);
  return {ok: violations.length === 0, violations};
}

export interface LoadTask {
  readonly name: string;
  /** Do a bounded slice of work. Return true when finished, false to be called again. */
  readonly step: () => boolean;
}

export interface LoadQueue {
  enqueue(tasks: readonly LoadTask[]): void;
  /** Run tasks until the frame budget is spent. Always makes progress: at least one step runs. */
  pump(): number;
  pending(): number;
  clear(): void;
  readonly completed: number;
  readonly failed: number;
}

export interface LoadQueueOptions {
  readonly frameBudgetMs?: number;
  /** Millisecond clock. Injected so tests can drive time. */
  readonly clock?: () => number;
}

export function createLoadQueue(options: LoadQueueOptions = {}): LoadQueue {
  const budget = options.frameBudgetMs ?? SCHOOL_PC_BUDGET.frameBudgetMs;
  const clock = options.clock ?? (() => performance.now());
  const tasks: LoadTask[] = [];
  let completed = 0;
  let failed = 0;
  return {
    enqueue(next) {
      for (const t of next) tasks.push(t);
    },
    pump() {
      const deadline = clock() + budget;
      let finished = 0;
      while (tasks.length) {
        const task = tasks[0];
        let done = false;
        try {
          done = task.step();
        } catch {
          // A broken loader step is dropped so one bad asset cannot stall every later interior.
          tasks.shift();
          failed++;
          continue;
        }
        if (done) {
          tasks.shift();
          completed++;
          finished++;
        }
        if (clock() >= deadline) break;
      }
      return finished;
    },
    pending() {
      return tasks.length;
    },
    clear() {
      tasks.length = 0;
    },
    get completed() {
      return completed;
    },
    get failed() {
      return failed;
    },
  };
}
