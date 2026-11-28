import { describe, expect, it } from 'vitest';
import { cellsByEdge, legalCuts } from '../../geometry/cuts';
import { applyPose, nodeKey, parallelogram, shapeOf } from '../../geometry/lattice';
import { cutToPieces } from './cutting';

const game = parallelogram(4, 2);

describe('cutToPieces', () => {
  it('splits along exactly the chosen segment for every legal cut', () => {
    for (const r of legalCuts(game)) {
      const out = cutToPieces(game, r.cut.a, r.cut.b);
      if (!out.ok) throw new Error(out.reason);
      const [p, q] = out.pieces.map((x) => x.shape);
      expect(shapeOf([...p.values(), ...q.values()]).size).toBe(game.size);
      const pe = new Set(cellsByEdge(p).keys());
      const shared = [...cellsByEdge(q).keys()].filter((e) => pe.has(e)).sort();
      const len = Math.max(Math.abs(r.cut.b[0] - r.cut.a[0]), Math.abs(r.cut.b[1] - r.cut.a[1]));
      const sq = (r.cut.b[0] - r.cut.a[0]) / len;
      const sr = (r.cut.b[1] - r.cut.a[1]) / len;
      const expected = Array.from({ length: len }, (_, i) =>
        [nodeKey([r.cut.a[0] + sq * i, r.cut.a[1] + sr * i]), nodeKey([r.cut.a[0] + sq * (i + 1), r.cut.a[1] + sr * (i + 1)])].sort().join('~'),
      ).sort();
      expect(shared).toEqual(expected);
    }
  });

  it('places the pieces apart with no shared node', () => {
    for (const r of legalCuts(game)) {
      const out = cutToPieces(game, r.cut.a, r.cut.b);
      if (!out.ok) throw new Error(out.reason);
      const [a, b] = out.pieces;
      const na = new Set([...a.shape.values()].flatMap((c) => c.nodes.map(nodeKey)));
      const moved = applyPose(b.shape, b.pose!);
      expect([...moved.values()].flatMap((c) => c.nodes.map(nodeKey)).some((k) => na.has(k))).toBe(false);
    }
  });

  it('rejects an illegal cut with its reason and produces no pieces', () => {
    expect(cutToPieces(game, [0, 0], [2, 0])).toEqual({ ok: false, reason: 'edge-not-interior' });
  });
});
