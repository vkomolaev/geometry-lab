import type { PieceState } from '../../components/boardState';
import { isConnected } from '../../geometry/cuts';
import { type Shape, applyPose, congruenceKey, shapeOf } from '../../geometry/lattice';

export interface Coverage {
  readonly free: boolean;
  /** Distinct lattice cells covered by snapped pieces. */
  readonly covered: number;
  readonly sum: number;
  readonly overlap: boolean;
  readonly connected: boolean;
  readonly matches: (s: Shape) => boolean;
}

/** Live figure area: overlapping cells count once, so overlap shows up as a smaller covered area. */
export function coverage(pieces: readonly PieceState[]): Coverage {
  const sum = pieces.reduce((n, p) => n + p.shape.size, 0);
  const free = pieces.some((p) => !p.pose);
  const placed = pieces.filter((p) => p.pose).flatMap((p) => [...applyPose(p.shape, p.pose!).values()]);
  const union = shapeOf(placed);
  const covered = union.size;
  const overlap = placed.length > covered;
  const connected = covered > 0 && isConnected(union);
  return { free, covered, sum, overlap, connected, matches: (s) => !free && !overlap && congruenceKey(union) === congruenceKey(s) };
}
