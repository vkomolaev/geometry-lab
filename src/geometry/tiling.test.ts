import { describe, expect, it } from 'vitest';
import { evaluateCut } from './cuts';
import { applyPose, congruenceKey, parallelogram, shapeOf, triangle, type Pose } from './lattice';
import { poseToFree, snapPose, type FreePose } from './snap';
import { validateTiling } from './tiling';

const game = parallelogram(4, 2);
const cut = evaluateCut(game, [2, 0], [0, 2]);
if (!cut.ok) throw new Error('fixture cut');
const [small, large] = [...cut.parts].sort((a, b) => a.size - b.size);
const halfTurn: Pose = { k: 3, dq: 4, dr: 0 };
const target = shapeOf([...large.values(), ...applyPose(small, halfTurn).values()]);
const id: Pose = { k: 0, dq: 0, dr: 0 };

describe('tiling validation', () => {
  it('builds the side-4 triangle from the half-turn solution', () => {
    expect(congruenceKey(target)).toBe(congruenceKey(triangle(4)));
  });

  it('accepts the reference arrangement', () => {
    const r = validateTiling(target, [{ shape: large, pose: id }, { shape: small, pose: halfTurn }]);
    expect(r).toEqual({ state: 'complete', uncovered: 0, coveredOnce: 16 });
  });

  it('never accepts a one-step offset', () => {
    for (const [dq, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]) {
      const r = validateTiling(target, [{ shape: large, pose: id }, { shape: small, pose: { ...halfTurn, dq: 4 + dq, dr } }]);
      expect(r.state).not.toBe('complete');
    }
  });

  it('reports overlap, outside and incomplete distinctly', () => {
    expect(validateTiling(target, [{ shape: large, pose: id }, { shape: large, pose: id }]).state).toBe('overlap');
    expect(validateTiling(target, [{ shape: large, pose: id }, { shape: small, pose: { k: 0, dq: 20, dr: 20 } }]).state).toBe('outside');
    expect(validateTiling(target, [{ shape: large, pose: id }]).state).toBe('incomplete');
  });

  it('treats a free piece as not placed', () => {
    expect(validateTiling(target, [{ shape: large, pose: id }, { shape: small, pose: null }]).state).toBe('not-placed');
  });
});

describe('snapping', () => {
  const near: FreePose = { ...poseToFree(halfTurn) };
  it('keeps an exact pose', () => {
    expect(snapPose(small, near)).toEqual(halfTurn);
  });
  it('snaps 8° off with a small offset', () => {
    expect(snapPose(small, { angle: 180 + 8, x: near.x + 0.1, y: near.y - 0.1 })).toEqual(halfTurn);
  });
  it('does not snap 30° off or far from the lattice', () => {
    expect(snapPose(small, { ...near, angle: 210 })).toBeNull();
    expect(snapPose(small, { ...near, angle: 180, x: near.x + 0.5, y: near.y })).toBeNull();
  });
});
