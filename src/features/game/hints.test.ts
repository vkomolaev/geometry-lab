import { describe, expect, it } from 'vitest';
import { t } from '../../app/i18n';
import { legalCuts } from '../../geometry/cuts';
import * as solver from '../../geometry/solver';
import { solvingCuts } from '../../geometry/solver';
import { GAME_PUZZLE } from '../../tasks/puzzles';
import { cutToPieces } from './cutting';
import { layoutPuzzle } from './layout';
import { pieceHint } from './hints';

const { target } = layoutPuzzle(GAME_PUZZLE.source, GAME_PUZZLE.target);
const solving = new Set(solvingCuts(GAME_PUZZLE.source, GAME_PUZZLE.target).map((s) => `${s.cut.a}|${s.cut.b}`));

describe('pieceHint', () => {
  it('flags every non-solving legal cut as unsolvable and every solving cut as solvable', () => {
    for (const r of legalCuts(GAME_PUZZLE.source)) {
      const out = cutToPieces(GAME_PUZZLE.source, r.cut.a, r.cut.b);
      if (!out.ok) throw new Error(out.reason);
      const hint = pieceHint(target, out.pieces, 1);
      expect(hint.unsolvable).toBe(!solving.has(`${r.cut.a}|${r.cut.b}`));
    }
  });

  it('highlights one region first and two on the next step without changing pieces', () => {
    const r = solvingCuts(GAME_PUZZLE.source, GAME_PUZZLE.target)[0];
    const out = cutToPieces(GAME_PUZZLE.source, r.cut.a, r.cut.b);
    if (!out.ok) throw new Error(out.reason);
    const before = JSON.stringify(out.pieces.map((p) => p.pose));
    expect(pieceHint(target, out.pieces, 1).regions).toHaveLength(1);
    expect(pieceHint(target, out.pieces, 2).regions).toHaveLength(2);
    expect(JSON.stringify(out.pieces.map((p) => p.pose))).toBe(before);
  });

  it('says the pieces are in place when they already tile the target', () => {
    const r = solvingCuts(GAME_PUZZLE.source, GAME_PUZZLE.target)[0];
    const out = cutToPieces(GAME_PUZZLE.source, r.cut.a, r.cut.b);
    if (!out.ok) throw new Error(out.reason);
    const { findTilings } = solver;
    const tiling = findTilings(target, out.pieces[0].shape, out.pieces[1].shape)[0];
    const placed = out.pieces.map((p, i) => ({ ...p, pose: tiling[i] }));
    expect(pieceHint(target, placed, 1).message).toBe(t.game.hintAllSet);
  });
});
