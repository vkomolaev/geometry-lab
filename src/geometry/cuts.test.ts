import { describe, expect, it } from 'vitest';
import { cornerNodes, evaluateCut, legalCuts } from './cuts';
import { area, hexagon, parallelogram, sameShape, shapeOf } from './lattice';

const game = parallelogram(4, 2);

describe('legal cuts', () => {
  it('finds 9 legal cuts in the game polygon', () => {
    expect(legalCuts(game)).toHaveLength(9);
  });

  it('splits along (2,0)→(0,2) into 4 + 12 cells that rebuild the polygon', () => {
    const r = evaluateCut(game, [2, 0], [0, 2]);
    if (!r.ok) throw new Error(r.reason);
    expect(r.parts.map(area).sort((x, y) => x - y)).toEqual([4, 12]);
    expect(sameShape(shapeOf([...r.parts[0].values(), ...r.parts[1].values()]), game)).toBe(true);
  });

  it('returns a distinct reason for every illegal case', () => {
    const ring = shapeOf([...hexagon(2).values()].filter((c) => !hexagon(1).has(c.id)));
    expect(evaluateCut(game, [0, 0], [0, 0])).toEqual({ ok: false, reason: 'zero-length' });
    expect(evaluateCut(game, [2, 1], [4, 1])).toEqual({ ok: false, reason: 'endpoint-not-on-boundary' });
    expect(evaluateCut(game, [0, 0], [4, 1])).toEqual({ ok: false, reason: 'not-lattice-direction' });
    expect(evaluateCut(game, [0, 0], [2, 0])).toEqual({ ok: false, reason: 'edge-not-interior' });
    expect(evaluateCut(ring, [1, 0], [2, 0])).toEqual({ ok: false, reason: 'not-two-pieces' });
  });

  it('reports polygon corners only', () => {
    expect(cornerNodes(game)).toHaveLength(4);
    expect(cornerNodes(hexagon(2))).toHaveLength(6);
  });
});
