import { describe, expect, it } from 'vitest';
import { hexagon, parallelogram, triangle } from './lattice';
import { solvingCuts } from './solver';
import { validateTiling } from './tiling';

describe('exhaustive solver', () => {
  it('finds exactly two mirror cuts for parallelogram 4×2 → triangle 4', () => {
    const src = parallelogram(4, 2);
    const sol = solvingCuts(src, triangle(4));
    expect(sol).toHaveLength(2);
    for (const s of sol) {
      const r = validateTiling(triangle(4), [
        { shape: s.parts[0], pose: s.tiling[0] },
        { shape: s.parts[1], pose: s.tiling[1] },
      ]);
      expect(r.state).toBe('complete');
    }
  });

  it('finds one cut for parallelogram 6×2 → hexagon 2', () => {
    expect(solvingCuts(parallelogram(6, 2), hexagon(2))).toHaveLength(1);
  });

  it('finds none when the areas differ', () => {
    expect(solvingCuts(parallelogram(4, 2), hexagon(2))).toHaveLength(0);
  });
});
