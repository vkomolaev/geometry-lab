import { type Pose, type Shape } from '../geometry/lattice';
import { type FreePose, freeAroundCentre, freeCentre, poseToFree, snapPose } from '../geometry/snap';

export interface PieceState {
  readonly id: string;
  readonly shape: Shape;
  /** Exact lattice pose, or null while the piece is free. */
  readonly pose: Pose | null;
  readonly free: FreePose;
  readonly color: number;
}

export interface BoardState {
  readonly pieces: readonly PieceState[];
  readonly selected: string | null;
  readonly history: readonly (readonly PieceState[])[];
  readonly initial: readonly PieceState[];
  /** Pieces as they were when the current drag started. */
  readonly grab: readonly PieceState[] | null;
}

export type BoardAction =
  | { type: 'grab'; id: string }
  | { type: 'move'; id: string; free: FreePose }
  | { type: 'release'; id: string }
  | { type: 'rotate'; id: string; steps: number }
  | { type: 'select'; id: string | null }
  | { type: 'undo' }
  | { type: 'reset' }
  | { type: 'load'; pieces: readonly PieceState[] };

export const pieceAt = (id: string, shape: Shape, pose: Pose, color = 0): PieceState => ({ id, shape, pose, free: poseToFree(pose), color });

export const createBoardState = (pieces: readonly PieceState[]): BoardState => ({ pieces, selected: null, history: [], initial: pieces, grab: null });

const same = (a: FreePose, b: FreePose) => a.angle === b.angle && a.x === b.x && a.y === b.y;
const changed = (a: readonly PieceState[], b: readonly PieceState[]) => a.some((p, i) => !same(p.free, b[i].free));
const replace = (ps: readonly PieceState[], id: string, f: (p: PieceState) => PieceState) => ps.map((p) => (p.id === id ? f(p) : p));

export function boardReducer(s: BoardState, a: BoardAction): BoardState {
  switch (a.type) {
    case 'select':
      return { ...s, selected: a.id };
    case 'grab': {
      const piece = s.pieces.find((p) => p.id === a.id);
      if (!piece) return s;
      return { ...s, selected: a.id, grab: s.pieces, pieces: [...s.pieces.filter((p) => p.id !== a.id), piece] };
    }
    case 'move':
      return { ...s, pieces: replace(s.pieces, a.id, (p) => ({ ...p, pose: null, free: a.free })) };
    case 'release': {
      const pieces = replace(s.pieces, a.id, (p) => {
        const snapped = snapPose(p.shape, p.free);
        return snapped ? { ...p, pose: snapped, free: poseToFree(snapped) } : p;
      });
      const before = s.grab;
      const sorted = before ? before.map((p) => pieces.find((q) => q.id === p.id)!) : pieces;
      const push = before && changed(before, sorted);
      return { ...s, pieces, grab: null, history: push ? [...s.history, before] : s.history };
    }
    case 'rotate': {
      const piece = s.pieces.find((p) => p.id === a.id);
      if (!piece) return s;
      const free = freeAroundCentre(piece.shape, piece.free.angle + a.steps * 60, freeCentre(piece.shape, piece.free));
      const snapped = snapPose(piece.shape, free, { angleDeg: 12, distance: Infinity });
      const next: PieceState = snapped ? { ...piece, pose: snapped, free: poseToFree(snapped) } : { ...piece, pose: null, free };
      return { ...s, pieces: replace(s.pieces, a.id, () => next), history: [...s.history, s.pieces] };
    }
    case 'undo': {
      if (!s.history.length) return s;
      return { ...s, pieces: s.history[s.history.length - 1], history: s.history.slice(0, -1), selected: null };
    }
    case 'reset':
      return { ...createBoardState(s.initial) };
    case 'load':
      return createBoardState(a.pieces);
  }
}
