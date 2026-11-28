import { hexagon, triangle, type Shape } from '../geometry/lattice';
import { buildPolygon, type GeneratorParams } from './generator';
import { GAME_PUZZLE } from './puzzles';

export interface Level {
  readonly id: string;
  readonly targetKind: 'triangle' | 'hexagon';
  readonly source: Shape;
  readonly target: Shape;
}

const generated = (id: string, targetKind: Level['targetKind'], target: Shape, params: GeneratorParams): Level => {
  const source = buildPolygon(target, params);
  if (!source) throw new Error(`Invalid generator parameters for ${id}`);
  return { id, targetKind, source, target };
};

/** Picked offline from relaxed enumeration; per-level criteria are enforced in levels.test.ts. */
export const LEVELS: readonly Level[] = [
  generated('c1', 'triangle', triangle(3), { cutA: [1, 0], cutB: [0, 1], moved: 0, pose: { k: 1, dq: 0, dr: 1 } }),
  { ...GAME_PUZZLE, id: 'c2' },
  generated('c3', 'hexagon', hexagon(3), { cutA: [-3, 0], cutB: [3, 0], moved: 0, pose: { k: 2, dq: -1, dr: -3 } }),
];
