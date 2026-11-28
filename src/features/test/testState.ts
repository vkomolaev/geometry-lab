import type { Node } from '../../geometry/lattice';
import { nodeKey } from '../../geometry/lattice';
import type { TestTask } from '../../tasks/testTasks';

export type Pick = readonly Node[];

export interface TestState {
  readonly phase: 'intro' | 'task' | 'results';
  readonly current: number;
  readonly picks: readonly Pick[];
  readonly locked: readonly boolean[];
  /** Milliseconds spent on each task while it was visible and unlocked. */
  readonly elapsed: readonly number[];
  /** performance.now() when timing of the current task resumed, or null when paused. */
  readonly since: number | null;
}

export type TestAction =
  | { type: 'start'; now: number }
  | { type: 'pick'; node: Node }
  | { type: 'submit'; now: number }
  | { type: 'view'; index: number; now: number }
  | { type: 'hide'; now: number }
  | { type: 'show'; now: number }
  | { type: 'retake' };

export const initialTest = (n: number): TestState => ({
  phase: 'intro',
  current: 0,
  picks: Array(n).fill([]),
  locked: Array(n).fill(false),
  elapsed: Array(n).fill(0),
  since: null,
});

const same = (a: Node, b: Node) => a[0] === b[0] && a[1] === b[1];
const set = <T,>(xs: readonly T[], i: number, v: T) => xs.map((x, j) => (j === i ? v : x));

/** Stops the clock of the current task and adds the running interval to it. */
function pause(s: TestState, now: number): TestState {
  if (s.since === null) return s;
  return { ...s, elapsed: set(s.elapsed, s.current, s.elapsed[s.current] + (now - s.since)), since: null };
}
const resume = (s: TestState, now: number): TestState => (s.phase === 'task' && !s.locked[s.current] ? { ...s, since: now } : s);

export function testReducer(s: TestState, a: TestAction): TestState {
  switch (a.type) {
    case 'start':
      return { ...initialTest(s.picks.length), phase: 'task', since: a.now };
    case 'retake':
      return initialTest(s.picks.length);
    case 'pick': {
      if (s.phase !== 'task' || s.locked[s.current]) return s;
      const p = s.picks[s.current];
      const next = p.some((n) => same(n, a.node)) ? p.filter((n) => !same(n, a.node)) : p.length < 2 ? [...p, a.node] : [p[0], a.node];
      return { ...s, picks: set(s.picks, s.current, next) };
    }
    case 'submit': {
      if (s.phase !== 'task' || s.locked[s.current] || s.picks[s.current].length !== 2) return s;
      const done = pause(s, a.now);
      const locked = set(done.locked, done.current, true);
      const nextOpen = locked.findIndex((l) => !l);
      if (nextOpen === -1) return { ...done, locked, phase: 'results' };
      return { ...done, locked, current: nextOpen, since: a.now };
    }
    case 'view':
      if (s.phase !== 'task' || a.index === s.current) return s;
      return resume({ ...pause(s, a.now), current: a.index }, a.now);
    case 'hide':
      return pause(s, a.now);
    case 'show':
      return s.since === null ? resume(s, a.now) : s;
  }
}

/** Correct iff the unordered pair of picked nodes is one of the verified solving cuts. */
export function isCorrect(task: TestTask, pick: Pick): boolean {
  if (pick.length !== 2) return false;
  const key = [nodeKey(pick[0]), nodeKey(pick[1])].sort().join('~');
  return task.answerKey.some((c) => [nodeKey(c.a), nodeKey(c.b)].sort().join('~') === key);
}

export const score = (tasks: readonly TestTask[], picks: readonly Pick[]) => tasks.filter((t, i) => isCorrect(t, picks[i])).length;
