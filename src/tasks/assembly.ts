import { applyPose, downCell, hexagon, shapeOf, triangle, upCell, type Shape } from '../geometry/lattice';

export interface AssemblyPiece {
  readonly id: string;
  readonly shape: Shape;
}

export interface AssemblyLevel {
  readonly id: string;
  readonly targetKind: 'triangle' | 'hexagon';
  readonly target: Shape;
  /** Piece ids from PIECES, in tray order. */
  readonly tray: readonly string[];
}

/** "u0,0 d0,0 …": up/down unit cells; `k` turns the piece so the tray does not show solution orientations. */
const piece = (id: string, cells: string, k: number): AssemblyPiece => ({
  id,
  shape: applyPose(
    shapeOf(cells.split(' ').map((c) => {
      const [q, r] = c.slice(1).split(',').map(Number);
      return c[0] === 'u' ? upCell(q, r) : downCell(q, r);
    })),
    { k, dq: 0, dr: 0 },
  ),
});

/** Our own polyiamond set, picked offline by partitioning the outlines; not the published modules. */
export const PIECES: readonly AssemblyPiece[] = [
  piece('p1', 'd0,0 u0,0 d1,0 u1,0 u1,1', 1),
  piece('p2', 'd0,0 u0,0 d0,1 u0,1 u1,1 u0,2', 3),
  piece('p3', 'd0,0 d0,1 u0,1 u1,1 u0,2', 5),
  piece('p4', 'd0,0 u0,0 d0,1 u0,1 u0,2', 2),
  piece('p5', 'd1,0 u2,0 d0,1 u1,1', 4),
  piece('p6', 'd0,0 u0,0 u1,0 d0,1 u0,1', 1),
  piece('p7', 'd0,0 d1,0 u1,0 u2,0 u0,1 u1,1', 3),
  piece('p8', 'd0,0 u0,0 d0,1 u0,1 d1,1 u1,1', 5),
  piece('p9', 'd0,0 d1,0 u1,0 u2,0 d1,1 u1,1', 2),
  piece('p10', 'd0,0 d1,0 d0,1 u0,1 u1,1 u0,2', 4),
  piece('p11', 'd0,0 d1,0 u1,0 d2,0 u2,0 u2,1', 5),
];

export const ASSEMBLY_LEVELS: readonly AssemblyLevel[] = [
  { id: 'a1', targetKind: 'triangle', target: triangle(4), tray: ['p1', 'p2', 'p3', 'p5', 'p4'] },
  { id: 'a2', targetKind: 'triangle', target: triangle(5), tray: ['p4', 'p5', 'p3', 'p6', 'p7', 'p11', 'p8', 'p9'] },
  { id: 'a3', targetKind: 'hexagon', target: hexagon(2), tray: ['p8', 'p9', 'p10', 'p11', 'p6', 'p2', 'p4', 'p3', 'p5'] },
];

export const trayPieces = (l: AssemblyLevel): AssemblyPiece[] => l.tray.map((id) => PIECES.find((p) => p.id === id)!);
