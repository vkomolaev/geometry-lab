import { describe, expect, it } from 'vitest';
import { interpolatePieces } from '../../components/interpolate';
import { congruenceKey, parallelogram, triangle } from '../../geometry/lattice';
import { freeCentre } from '../../geometry/snap';
import { coverage } from './coverage';
import { LESSON_STEPS, LESSON_TARGET, PRACTICE_START } from './steps';

describe('lesson steps', () => {
  it('start from the parallelogram and end in the side-4 triangle', () => {
    const first = coverage(LESSON_STEPS[0].pieces);
    expect(first.matches(parallelogram(4, 2))).toBe(true);
    expect(coverage(LESSON_STEPS[4].pieces).matches(triangle(4))).toBe(true);
    expect(congruenceKey(LESSON_TARGET)).toBe(congruenceKey(triangle(4)));
  });

  it('keep piece areas 4 and 12 in every step', () => {
    for (const s of LESSON_STEPS) expect(s.pieces.map((p) => p.shape.size).sort((a, b) => a - b)).toEqual([4, 12]);
  });
});

describe('coverage', () => {
  it('counts overlapping cells once', () => {
    const [b, a] = PRACTICE_START;
    const onTop = { ...a, pose: { k: 0, dq: 1, dr: 0 } };
    const c = coverage([b, onTop]);
    expect(c.overlap).toBe(true);
    expect(c.covered).toBeLessThan(16);
  });

  it('reports 16 covered cells when pieces are apart', () => {
    const c = coverage(PRACTICE_START);
    expect(c.covered).toBe(16);
    expect(c.connected).toBe(false);
  });
});

describe('interpolatePieces', () => {
  const from = LESSON_STEPS[2].pieces;
  const to = LESSON_STEPS[4].pieces;
  it('hits the exact end pose', () => {
    const end = interpolatePieces(from, to, 1);
    expect(end.find((p) => p.id === 'A')!.free).toEqual({ angle: 180, ...{ x: 4, y: 0 } });
  });
  it('moves the centre along a straight line', () => {
    const a0 = from.find((p) => p.id === 'A')!;
    const a1 = to.find((p) => p.id === 'A')!;
    const mid = interpolatePieces(from, to, 0.5).find((p) => p.id === 'A')!;
    const c0 = freeCentre(a0.shape, a0.free);
    const c1 = freeCentre(a1.shape, a1.free);
    const cm = freeCentre(mid.shape, mid.free);
    expect(cm.x).toBeCloseTo((c0.x + c1.x) / 2, 9);
    expect(cm.y).toBeCloseTo((c0.y + c1.y) / 2, 9);
    expect(mid.pose).toBeNull();
  });
});
