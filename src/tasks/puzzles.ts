import { hexagon, parallelogram, triangle } from '../geometry/lattice';

export const GAME_PUZZLE = {
  id: 'trojuhelnik',
  targetKind: 'triangle',
  source: parallelogram(4, 2),
  target: triangle(4),
} as const;

export const HEXAGON_PUZZLE = {
  id: 'sestiuhelnik',
  targetKind: 'hexagon',
  source: parallelogram(6, 2),
  target: hexagon(2),
} as const;

export const LESSON_PUZZLE = GAME_PUZZLE;
