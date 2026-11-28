import type { Cut } from '../geometry/cuts';
import { hexagon, triangle, type Node, type Shape } from '../geometry/lattice';
import { buildPolygon, type GeneratorParams } from './generator';

export interface TestTask {
  readonly id: string;
  readonly targetKind: 'triangle' | 'hexagon';
  readonly target: Shape;
  readonly polygon: Shape;
  readonly params: GeneratorParams;
  /** Numbered points in outline order; label i + 1 belongs to points[i]. */
  readonly points: readonly Node[];
  /** All cuts verified to solve the task; point order is irrelevant. */
  readonly answerKey: readonly Cut[];
}

const define = (
  id: string,
  targetKind: TestTask['targetKind'],
  target: Shape,
  params: GeneratorParams,
  points: readonly Node[],
  answerKey: readonly Cut[],
): TestTask => {
  const polygon = buildPolygon(target, params);
  if (!polygon) throw new Error(`Invalid generator parameters for ${id}`);
  return { id, targetKind, target, polygon, params, points, answerKey };
};

export const TEST_TASKS: readonly TestTask[] = [
  define('t1', 'triangle', triangle(4), { cutA: [2, 0], cutB: [2, 2], moved: 0, pose: { k: 1, dq: 4, dr: 0 } },
    [[2, 0], [2, 2], [1, 3], [0, 4], [1, 4], [2, 4], [4, 2], [4, 0]],
    [{ a: [2, 2], b: [2, 4] }, { a: [4, 0], b: [2, 2] }]),
  define('t2', 'hexagon', hexagon(2), { cutA: [-1, -1], cutB: [2, -1], moved: 0, pose: { k: 0, dq: 2, dr: -4 } },
    [[1, -5], [0, -4], [0, -2], [-1, -1], [0, -1], [2, -1], [2, -2], [4, -4], [4, -5]],
    [{ a: [0, -2], b: [2, -2] }]),
  define('t3', 'triangle', triangle(5), { cutA: [2, 0], cutB: [0, 2], moved: 0, pose: { k: 1, dq: 0, dr: 2 } },
    [[2, 0], [1, 1], [0, 2], [-1, 3], [-2, 4], [0, 4], [0, 5], [1, 4], [2, 3], [5, 0]],
    [{ a: [0, 2], b: [0, 4] }]),
];
