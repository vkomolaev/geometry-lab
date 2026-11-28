import { describe, expect, it } from 'vitest';
import { congruenceKey, hexagon, parallelogram, triangle } from '../geometry/lattice';
import { solvingCuts } from '../geometry/solver';
import { validateTiling } from '../geometry/tiling';
import { LEVELS } from './levels';
import { levelMetrics } from './levelMetrics';
import { TEST_TASKS } from './testTasks';

const key = congruenceKey;

describe('cut game levels', () => {
  it('has 3 levels with unique ids', () => {
    expect(LEVELS).toHaveLength(3);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(3);
  });

  it('solves every level with one cut and rotation plus translation only', () => {
    for (const l of LEVELS) {
      expect(l.source.size).toBe(l.target.size);
      const s = solvingCuts(l.source, l.target);
      expect(s.length, l.id).toBeGreaterThan(0);
      const r = validateTiling(l.target, [
        { shape: s[0].parts[0], pose: s[0].tiling[0] },
        { shape: s[0].parts[1], pose: s[0].tiling[1] },
      ]);
      expect(r.state, l.id).toBe('complete');
    }
  });

  it('follows the fixed ladder: 9-cell triangle, parallelogram → triangle 4, 54-cell → hexagon 3', () => {
    expect(LEVELS[0].source.size).toBe(9);
    expect(key(LEVELS[0].target)).toBe(key(triangle(3)));
    expect(key(LEVELS[1].source)).toBe(key(parallelogram(4, 2)));
    expect(key(LEVELS[1].target)).toBe(key(triangle(4)));
    expect(LEVELS[2].source.size).toBe(54);
    expect(key(LEVELS[2].target)).toBe(key(hexagon(3)));
  });

  it('makes level 3 hard: one solving cut, ≥ 20 distractors, rotation ≥ 120°', () => {
    const l = LEVELS[2];
    expect(solvingCuts(l.source, l.target)).toHaveLength(1);
    const m = levelMetrics(l.source, l.target);
    expect(m.distractors).toBeGreaterThanOrEqual(20);
    expect(m.rotation).toBeGreaterThanOrEqual(120);
  });

  it('has an off-corner level', () => {
    expect(LEVELS.some((l) => levelMetrics(l.source, l.target).offCorner)).toBe(true);
  });

  it('has no congruent pair among levels or against the test tasks', () => {
    const keys = [...LEVELS.map((l) => key(l.source)), ...TEST_TASKS.map((t) => key(t.polygon))];
    expect(new Set(keys).size).toBe(keys.length);
  });
});
