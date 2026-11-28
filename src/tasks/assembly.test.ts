import { describe, expect, it } from 'vitest';
import { cellsByEdge } from '../geometry/cuts';
import { distinctAssemblies, findAssemblies } from '../geometry/assembly';
import { congruenceKey, hexagon, triangle } from '../geometry/lattice';
import { ASSEMBLY_LEVELS, PIECES, trayPieces } from './assembly';

const connected = (s: (typeof PIECES)[number]['shape']) => {
  const links = new Map<string, string[]>();
  for (const [, ids] of cellsByEdge(s)) if (ids.length === 2) for (const [a, b] of [ids, [...ids].reverse()]) links.set(a, [...(links.get(a) ?? []), b]);
  const seen = new Set([s.keys().next().value!]);
  for (const id of seen) for (const m of links.get(id) ?? []) seen.add(m);
  return seen.size === s.size;
};

describe('piece set', () => {
  it('has at most 12 pieces of 2–6 cells, connected along whole sides, pairwise non-congruent', () => {
    expect(PIECES.length).toBeLessThanOrEqual(12);
    for (const p of PIECES) {
      expect(p.shape.size, p.id).toBeGreaterThanOrEqual(2);
      expect(p.shape.size, p.id).toBeLessThanOrEqual(6);
      expect(connected(p.shape), p.id).toBe(true);
    }
    const keys = PIECES.map((p) => congruenceKey(p.shape));
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(PIECES.length);
  });
});

describe('assembly levels', () => {
  const stats = ASSEMBLY_LEVELS.map((l) => {
    const tray = trayPieces(l);
    const sols = distinctAssemblies(l.target, tray, findAssemblies(l.target, tray));
    const used = new Set(sols.flatMap((s) => s.map((x) => x.pieceId)));
    return { tray, sols, distractors: tray.length - used.size };
  });

  it('has 3 levels with outlines triangle 4, triangle 5, hexagon 2 and trays of at most 9', () => {
    expect(ASSEMBLY_LEVELS.map((l) => congruenceKey(l.target))).toEqual([triangle(4), triangle(5), hexagon(2)].map(congruenceKey));
    for (const s of stats) expect(s.tray.length).toBeLessThanOrEqual(9);
    expect(new Set(ASSEMBLY_LEVELS.map((l) => l.id)).size).toBe(3);
  });

  it('is solvable, with strictly more distractors, no more solutions, and a unique last level', () => {
    for (const s of stats) expect(s.sols.length).toBeGreaterThan(0);
    for (let i = 1; i < stats.length; i++) {
      expect(stats[i].distractors).toBeGreaterThan(stats[i - 1].distractors);
      expect(stats[i].sols.length).toBeLessThanOrEqual(stats[i - 1].sols.length);
    }
    expect(stats[2].sols).toHaveLength(1);
  });
});
