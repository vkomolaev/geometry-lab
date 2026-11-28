import { describe, expect, it } from 'vitest';
import { boundaryNodes, cornerNodes, legalCuts } from '../geometry/cuts';
import { area, congruenceKey, hexagon, nodeKey, triangle, type Node } from '../geometry/lattice';
import { solvingCuts } from '../geometry/solver';
import { validateTiling } from '../geometry/tiling';
import { buildPolygon, candidatesFor, distractors, selectPoints } from './generator';
import { GAME_PUZZLE, HEXAGON_PUZZLE } from './puzzles';
import { TEST_TASKS } from './testTasks';

const pairKey = (a: Node, b: Node) => [nodeKey(a), nodeKey(b)].sort().join('~');

describe('game puzzles', () => {
  it('has 9 legal cuts and exactly 2 solving cuts', () => {
    expect(legalCuts(GAME_PUZZLE.source)).toHaveLength(9);
    expect(solvingCuts(GAME_PUZZLE.source, GAME_PUZZLE.target)).toHaveLength(2);
  });

  it('has a verified hexagon puzzle', () => {
    expect(solvingCuts(HEXAGON_PUZZLE.source, HEXAGON_PUZZLE.target)).toHaveLength(1);
  });
});

describe('test task fixtures', () => {
  it('has three tasks', () => expect(TEST_TASKS).toHaveLength(3));

  for (const task of TEST_TASKS) {
    describe(task.id, () => {
      const computed = solvingCuts(task.polygon, task.target);

      it('stores exactly the computed answer key', () => {
        const a = computed.map((s) => pairKey(s.cut.a, s.cut.b)).sort();
        const b = task.answerKey.map((c) => pairKey(c.a, c.b)).sort();
        expect(b).toEqual(a);
      });

      it('numbers 8–10 outline points, every corner included, chosen by the selection rule', () => {
        const boundary = boundaryNodes(task.polygon);
        const pts = new Set(task.points.map(nodeKey));
        expect(task.points.length).toBeGreaterThanOrEqual(8);
        expect(task.points.length).toBeLessThanOrEqual(10);
        expect(pts.size).toBe(task.points.length);
        for (const k of pts) expect(boundary.has(k)).toBe(true);
        for (const c of cornerNodes(task.polygon)) expect(pts.has(nodeKey(c))).toBe(true);
        expect(selectPoints(task.polygon, task.target, task.points.length)).toEqual(task.points);
      });

      it('has at least 2 distractors and every correct cut joins numbered points', () => {
        expect(distractors(task.polygon, task.target, task.points).length).toBeGreaterThanOrEqual(2);
        const pts = new Set(task.points.map(nodeKey));
        for (const c of task.answerKey) expect(pts.has(nodeKey(c.a)) && pts.has(nodeKey(c.b))).toBe(true);
      });

      it('is irregular, 16–25 cells, and its inverse tiling validates', () => {
        expect(area(task.polygon)).toBeGreaterThanOrEqual(16);
        expect(area(task.polygon)).toBeLessThanOrEqual(25);
        expect(congruenceKey(task.polygon)).not.toBe(congruenceKey(task.target));
        const s = computed[0];
        expect(
          validateTiling(task.target, [
            { shape: s.parts[0], pose: s.tiling[0] },
            { shape: s.parts[1], pose: s.tiling[1] },
          ]).state,
        ).toBe('complete');
      });
    });
  }

  it('orders tasks by non-decreasing number of distractors', () => {
    const counts = TEST_TASKS.map((t) => distractors(t.polygon, t.target, t.points).length);
    expect(counts).toEqual([...counts].sort((x, y) => x - y));
  });

  it('joins corners in t1 and t2, and ends a t3 correct cut on a side', () => {
    const corner = (t: (typeof TEST_TASKS)[number], n: Node) => cornerNodes(t.polygon).some((c) => nodeKey(c) === nodeKey(n));
    for (const t of TEST_TASKS.slice(0, 2)) for (const c of t.answerKey) expect(corner(t, c.a) && corner(t, c.b)).toBe(true);
    const t3 = TEST_TASKS[2];
    expect(t3.answerKey.some((c) => !corner(t3, c.a) || !corner(t3, c.b))).toBe(true);
  });

  it('is not congruent to the earlier corner-only fixtures', () => {
    const earlier = [
      buildPolygon(triangle(4), { cutA: [2, 0], cutB: [2, 2], moved: 0, pose: { k: 1, dq: 5, dr: -1 } }),
      buildPolygon(hexagon(2), { cutA: [-2, 0], cutB: [2, 0], moved: 0, pose: { k: 0, dq: -1, dr: 0 } }),
      buildPolygon(triangle(5), { cutA: [2, 0], cutB: [0, 2], moved: 0, pose: { k: 1, dq: 3, dr: 2 } }),
    ].map((p) => congruenceKey(p!));
    for (const t of TEST_TASKS) expect(earlier).not.toContain(congruenceKey(t.polygon));
  });

  it('t1 is reproduced by the fixture generator', () => {
    const t1 = TEST_TASKS[0];
    const found = candidatesFor(t1.target).some((c) => JSON.stringify(c.params) === JSON.stringify(t1.params));
    expect(found).toBe(true);
  }, 60000);
});
