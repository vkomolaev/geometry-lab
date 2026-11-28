import { describe, expect, it } from 'vitest';
import { legalCuts } from '../geometry/cuts';
import { solvingCuts } from '../geometry/solver';
import { parallelogram, triangle } from '../geometry/lattice';
import { levelMetrics } from './levelMetrics';

describe('levelMetrics', () => {
  const source = parallelogram(4, 2);
  const target = triangle(4);
  const m = levelMetrics(source, target);

  it('reports the 4×2 parallelogram as side-endpoint cuts with the smallest rotation 60°', () => {
    expect(m.size).toBe(16);
    expect(m.offCorner).toBe(true);
    // The 4-cell triangle piece is 120°-symmetric, so its half turn is also reachable as 60°.
    expect(m.rotation).toBe(60);
  });

  it('counts distractors as legal minus solving cuts', () => {
    expect(m.distractors).toBe(legalCuts(source).length - solvingCuts(source, target).length);
  });
});
