import { t } from '../../app/i18n';
import type { PieceState } from '../../components/boardState';
import { type Shape, applyPose } from '../../geometry/lattice';
import { findTilings } from '../../geometry/solver';

export interface Hint {
  readonly message: string;
  /** Target regions to highlight. Hints never move a piece. */
  readonly regions: readonly Shape[];
  readonly unsolvable: boolean;
}

/** Progressive hint for the current cut: step 1 shows the anchor piece's place, later steps add the other piece. */
export function pieceHint(target: Shape, pieces: readonly PieceState[], step: number): Hint {
  const a = pieces.find((p) => p.id === 'A')!;
  const b = pieces.find((p) => p.id === 'B')!;
  const tiling = findTilings(target, a.shape, b.shape)[0];
  if (!tiling) return { message: t.game.unsolvable, regions: [], unsolvable: true };

  const entries = [
    { piece: a, pose: tiling[0] },
    { piece: b, pose: tiling[1] },
  ].sort((x, y) => y.piece.shape.size - x.piece.shape.size);
  const placed = (e: (typeof entries)[number]) => !!e.piece.pose && e.piece.pose.k === e.pose.k && e.piece.pose.dq === e.pose.dq && e.piece.pose.dr === e.pose.dr;
  if (entries.every(placed)) return { message: t.game.hintAllSet, regions: [], unsolvable: false };

  const shown = entries.slice(0, step >= 2 ? 2 : 1);
  const regions = shown.map((e) => applyPose(e.piece.shape, e.pose));
  const last = shown[shown.length - 1];
  const turn = last.piece.pose ? (((last.pose.k - last.piece.pose.k) % 6) + 6) % 6 : 0;
  const message = step >= 2 && turn !== 0 ? `${t.game.hintPlace(last.piece.id)} ${t.game.hintRotate(last.piece.id, turn * 60)}` : t.game.hintPlace(last.piece.id);
  return { message, regions, unsolvable: false };
}
