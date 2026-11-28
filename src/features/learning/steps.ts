import { type PieceState, pieceAt } from '../../components/boardState';
import { evaluateCut } from '../../geometry/cuts';
import { type Pose, applyPose, shapeOf } from '../../geometry/lattice';
import { LESSON_PUZZLE } from '../../tasks/puzzles';

export const LESSON_CUT = { a: [2, 0], b: [0, 2] } as const;
const cut = evaluateCut(LESSON_PUZZLE.source, LESSON_CUT.a, LESSON_CUT.b);
if (!cut.ok) throw new Error('Lesson cut must be legal');
const [small, large] = [...cut.parts].sort((x, y) => x.size - y.size);

/** Half-turn of the small piece about lattice node (2,0). */
export const HALF_TURN: Pose = { k: 3, dq: 4, dr: 0 };
const ID: Pose = { k: 0, dq: 0, dr: 0 };

export interface LessonStep {
  readonly pieces: readonly PieceState[];
  readonly showCut: boolean;
  /** Whether the two pieces are shown in different colours. */
  readonly split: boolean;
}

const at = (poseSmall: Pose, split: boolean): PieceState[] => [pieceAt('B', large, ID, 0), pieceAt('A', small, poseSmall, split ? 1 : 0)];

export const LESSON_STEPS: readonly LessonStep[] = [
  { pieces: at(ID, false), showCut: false, split: false },
  { pieces: at(ID, false), showCut: true, split: false },
  { pieces: at({ k: 0, dq: -1, dr: 0 }, true), showCut: false, split: true },
  { pieces: at({ ...HALF_TURN, dr: -1 }, true), showCut: false, split: true },
  { pieces: at(HALF_TURN, true), showCut: false, split: true },
];

/** The triangle that the last step builds; used as silhouette in free practice. */
export const LESSON_TARGET = shapeOf([...large.values(), ...applyPose(small, HALF_TURN).values()]);
/** Free practice starts from the cut-apart pieces. */
export const PRACTICE_START = LESSON_STEPS[2].pieces;
