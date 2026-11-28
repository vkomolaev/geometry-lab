import { type Pose, type Shape, applyPose } from './lattice';

export interface PlacedPiece {
  readonly shape: Shape;
  /** null while the piece is free (not snapped to the lattice). */
  readonly pose: Pose | null;
}

export type TilingState = 'not-placed' | 'outside' | 'overlap' | 'incomplete' | 'complete';
export interface TilingResult {
  readonly state: TilingState;
  /** Target cells not covered by any piece. */
  readonly uncovered: number;
  /** Target cells covered exactly once. */
  readonly coveredOnce: number;
}

/** Exact coverage count per target cell; precedence: not-placed, outside, overlap, incomplete. */
export function validateTiling(target: Shape, pieces: readonly PlacedPiece[]): TilingResult {
  const count = new Map<string, number>();
  let outside = 0;
  let free = 0;
  for (const p of pieces) {
    if (!p.pose) {
      free++;
      continue;
    }
    for (const id of applyPose(p.shape, p.pose).keys()) {
      if (target.has(id)) count.set(id, (count.get(id) ?? 0) + 1);
      else outside++;
    }
  }
  const counts = [...target.keys()].map((id) => count.get(id) ?? 0);
  const coveredOnce = counts.filter((n) => n === 1).length;
  const uncovered = counts.filter((n) => n === 0).length;
  const overlapped = counts.some((n) => n > 1);
  const state: TilingState = free > 0 ? 'not-placed' : outside > 0 ? 'outside' : overlapped ? 'overlap' : uncovered > 0 ? 'incomplete' : 'complete';
  return { state, uncovered, coveredOnce };
}
