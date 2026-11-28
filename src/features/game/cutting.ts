import type { PieceState } from '../../components/boardState';
import { pieceAt } from '../../components/boardState';
import { type CutReason, evaluateCut } from '../../geometry/cuts';
import { type Node, type Shape, applyPose, nodeKey } from '../../geometry/lattice';
import { centroid } from '../../geometry/snap';

const UNIT_DIRECTIONS: readonly Node[] = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];

const nodesOf = (s: Shape) => new Set([...s.values()].flatMap((c) => c.nodes.map(nodeKey)));

/** Lattice translation that moves the second part away from the first until they share no node. */
function separation(a: Shape, b: Shape): { dq: number; dr: number } {
  const ca = centroid(a);
  const cb = centroid(b);
  const v = { x: cb.x - ca.x, y: cb.y - ca.y };
  const unit = (d: Node) => ({ x: d[0] + d[1] / 2, y: (d[1] * Math.sqrt(3)) / 2 });
  const best = [...UNIT_DIRECTIONS].sort((p, q) => unit(q).x * v.x + unit(q).y * v.y - (unit(p).x * v.x + unit(p).y * v.y))[0];
  const na = nodesOf(a);
  for (let n = 1; n < 40; n++) {
    const moved = applyPose(b, { k: 0, dq: best[0] * n, dr: best[1] * n });
    if (![...nodesOf(moved)].some((k) => na.has(k))) return { dq: best[0] * n, dr: best[1] * n };
  }
  return { dq: best[0] * 40, dr: best[1] * 40 };
}

/** Splits `source` along exactly the cut a→b and returns two independent pieces, never a different cut. */
export function cutToPieces(source: Shape, a: Node, b: Node): { ok: true; pieces: PieceState[] } | { ok: false; reason: CutReason } {
  const r = evaluateCut(source, a, b);
  if (!r.ok) return r;
  const [p0, p1] = r.parts;
  const d = separation(p0, p1);
  return { ok: true, pieces: [pieceAt('A', p0, { k: 0, dq: 0, dr: 0 }, 0), pieceAt('B', p1, { k: 0, dq: d.dq, dr: d.dr }, 1)] };
}
