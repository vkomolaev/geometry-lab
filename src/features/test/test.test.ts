import { describe, expect, it } from 'vitest';
import { evaluateCut, legalCuts } from '../../geometry/cuts';
import { nodeKey, toXY } from '../../geometry/lattice';
import { TEST_TASKS } from '../../tasks/testTasks';
import { labelPositions, touchesShape } from './labels';
import { initialTest, isCorrect, score, testReducer, type TestAction, type TestState } from './testState';

const run = (s: TestState, ...as: TestAction[]) => as.reduce(testReducer, s);
const t1 = TEST_TASKS[0];
const corners = t1.points;
const key = t1.answerKey[0];

describe('numbered points', () => {
  it('are unique and consecutive ones lie on one lattice line', () => {
    for (const t of TEST_TASKS) {
      const n = t.points;
      expect(new Set(n.map(nodeKey)).size).toBe(n.length);
      for (let i = 0; i < n.length; i++) {
        const [a, b] = [n[i], n[(i + 1) % n.length]];
        const d = [b[0] - a[0], b[1] - a[1]];
        expect(d[0] === 0 || d[1] === 0 || d[0] + d[1] === 0).toBe(true);
      }
    }
  });

  it('get labels outside the outline, clear of each other and of other points', () => {
    for (const t of TEST_TASKS) {
      const ls = labelPositions(t.polygon, t.points);
      const ps = t.points.map(toXY);
      ls.forEach((l, i) => {
        expect(touchesShape(t.polygon, l)).toBe(false);
        ls.forEach((m, j) => j !== i && expect(Math.hypot(l.x - m.x, l.y - m.y)).toBeGreaterThanOrEqual(0.45));
        ps.forEach((p, j) => j !== i && expect(Math.hypot(l.x - p.x, l.y - p.y)).toBeGreaterThanOrEqual(0.4));
      });
    }
  });
});

describe('scoring', () => {
  it('ignores point order', () => {
    expect(isCorrect(t1, [key.a, key.b])).toBe(true);
    expect(isCorrect(t1, [key.b, key.a])).toBe(true);
  });

  it('rejects a legal but non-solving cut between numbered points', () => {
    const found = TEST_TASKS.flatMap((task) => {
      const ck = new Set(task.points.map(nodeKey));
      return legalCuts(task.polygon)
        .filter((r) => ck.has(nodeKey(r.cut.a)) && ck.has(nodeKey(r.cut.b)) && !task.answerKey.some((c) => nodeKey(c.a) + nodeKey(c.b) === nodeKey(r.cut.a) + nodeKey(r.cut.b) || nodeKey(c.b) + nodeKey(c.a) === nodeKey(r.cut.a) + nodeKey(r.cut.b)))
        .map((r) => ({ task, cut: r.cut }));
    });
    expect(found.length).toBeGreaterThan(0);
    for (const { task, cut } of found) expect(isCorrect(task, [cut.a, cut.b])).toBe(false);
  });

  it('rejects an illegal cut', () => {
    const pair = corners.flatMap((a) => corners.map((b) => [a, b] as const)).find(([a, b]) => nodeKey(a) !== nodeKey(b) && !evaluateCut(t1.polygon, a, b).ok)!;
    expect(isCorrect(t1, pair)).toBe(false);
  });
});

describe('test state machine', () => {
  const s0 = initialTest(3);

  it('locks an answer on submit, records time and moves on without feedback', () => {
    const s = run(s0, { type: 'start', now: 1000 }, { type: 'pick', node: key.a }, { type: 'pick', node: key.b }, { type: 'submit', now: 21000 });
    expect(s.locked).toEqual([true, false, false]);
    expect(s.elapsed[0]).toBe(20000);
    expect(s.current).toBe(1);
    const back = run(s, { type: 'view', index: 0, now: 22000 }, { type: 'pick', node: corners[0] });
    expect(back.picks[0]).toEqual([key.a, key.b]);
  });

  it('replaces the second point when a third one is chosen and needs two points to submit', () => {
    const s = run(s0, { type: 'start', now: 0 }, { type: 'pick', node: corners[1] }, { type: 'pick', node: corners[6] }, { type: 'pick', node: corners[4] });
    expect(s.picks[0]).toEqual([corners[1], corners[4]]);
    const one = run(s0, { type: 'start', now: 0 }, { type: 'pick', node: corners[1] }, { type: 'submit', now: 5 });
    expect(one.locked[0]).toBe(false);
  });

  it('does not count time while the page is hidden', () => {
    const s = run(s0, { type: 'start', now: 0 }, { type: 'hide', now: 5000 }, { type: 'show', now: 65000 }, { type: 'pick', node: key.a }, { type: 'pick', node: key.b }, { type: 'submit', now: 70000 });
    expect(s.elapsed[0]).toBe(10000);
  });

  it('has no time limit: a correct answer after 10 minutes still scores', () => {
    const picks = TEST_TASKS.map((t) => [t.answerKey[0].a, t.answerKey[0].b] as const);
    let s = run(s0, { type: 'start', now: 0 });
    picks.forEach((p, i) => (s = run(s, { type: 'pick', node: p[0] }, { type: 'pick', node: p[1] }, { type: 'submit', now: (i + 1) * 600000 })));
    expect(s.phase).toBe('results');
    expect(s.elapsed[0]).toBe(600000);
    expect(score(TEST_TASKS, s.picks)).toBe(3);
  });

  it('starts a fresh test on retake', () => {
    const s = run(s0, { type: 'start', now: 0 }, { type: 'pick', node: key.a }, { type: 'retake' });
    expect(s).toEqual(initialTest(3));
  });
});
