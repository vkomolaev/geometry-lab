import { describe, expect, it } from 'vitest';
import { applyPose, area, congruenceKey, hexagon, parallelogram, sameShape, triangle } from './lattice';

describe('lattice shapes', () => {
  it('has the expected areas', () => {
    expect(area(triangle(4))).toBe(16);
    expect(area(hexagon(2))).toBe(24);
    expect(area(parallelogram(4, 2))).toBe(16);
    expect(area(triangle(5))).toBe(25);
  });

  it('returns to the original after six 60° rotations', () => {
    const s = parallelogram(4, 2);
    let t = s;
    for (let i = 0; i < 6; i++) t = applyPose(t, { k: 1, dq: 0, dr: 0 });
    expect(sameShape(t, s)).toBe(true);
  });

  it('keeps area under a half-turn plus translation', () => {
    const t = applyPose(triangle(3), { k: 3, dq: 5, dr: -2 });
    expect(area(t)).toBe(9);
  });

  it('keeps hexagon invariant under a 60° rotation about its centre', () => {
    expect(sameShape(applyPose(hexagon(2), { k: 1, dq: 0, dr: 0 }), hexagon(2))).toBe(true);
  });

  it('treats rotated and translated copies as congruent', () => {
    const s = parallelogram(4, 2);
    expect(congruenceKey(applyPose(s, { k: 2, dq: 3, dr: 7 }))).toBe(congruenceKey(s));
  });
});
