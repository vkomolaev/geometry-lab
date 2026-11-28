export type Node = readonly [number, number];
export interface Cell {
  readonly id: string;
  readonly nodes: readonly [Node, Node, Node];
}
export type Shape = ReadonlyMap<string, Cell>;
export interface Pose {
  readonly k: number;
  readonly dq: number;
  readonly dr: number;
}

export const IDENTITY: Pose = { k: 0, dq: 0, dr: 0 };
export const nodeKey = (n: Node) => `${n[0]},${n[1]}`;

export function makeCell(nodes: readonly [Node, Node, Node]): Cell {
  const sorted = [...nodes].sort((a, b) => a[0] - b[0] || a[1] - b[1]) as [Node, Node, Node];
  return { id: sorted.map(nodeKey).join('|'), nodes: sorted };
}

export const upCell = (q: number, r: number) => makeCell([[q, r], [q + 1, r], [q, r + 1]]);
export const downCell = (q: number, r: number) => makeCell([[q + 1, r], [q, r + 1], [q + 1, r + 1]]);

export const shapeOf = (cells: Iterable<Cell>): Shape => new Map([...cells].map((c) => [c.id, c]));
export const area = (s: Shape) => s.size;

export function rotateNode([q, r]: Node, k: number): Node {
  let n: Node = [q, r];
  for (let i = 0; i < ((k % 6) + 6) % 6; i++) n = [-n[1], n[0] + n[1]];
  return n;
}

export function applyPose(s: Shape, p: Pose): Shape {
  return shapeOf(
    [...s.values()].map((c) =>
      makeCell(c.nodes.map((n) => {
        const m = rotateNode(n, p.k);
        return [m[0] + p.dq, m[1] + p.dr] as Node;
      }) as unknown as [Node, Node, Node]),
    ),
  );
}

export function sameShape(a: Shape, b: Shape): boolean {
  return a.size === b.size && [...a.keys()].every((id) => b.has(id));
}

function translatedToOrigin(s: Shape): string {
  const nodes = [...s.values()].flatMap((c) => c.nodes);
  const mq = Math.min(...nodes.map((n) => n[0]));
  const mr = Math.min(...nodes.map((n) => n[1]));
  return [...s.values()]
    .map((c) => makeCell(c.nodes.map((n) => [n[0] - mq, n[1] - mr] as Node) as unknown as [Node, Node, Node]).id)
    .sort()
    .join(';');
}

/** Identical for shapes related by a lattice rotation and translation. */
export function congruenceKey(s: Shape): string {
  let best = '';
  for (let k = 0; k < 6; k++) {
    const key = translatedToOrigin(applyPose(s, { k, dq: 0, dr: 0 }));
    if (best === '' || key < best) best = key;
  }
  return best;
}

export const triangle = (n: number): Shape => {
  const cells: Cell[] = [];
  for (let r = 0; r < n; r++) {
    for (let q = 0; q < n - r; q++) {
      cells.push(upCell(q, r));
      if (q + r < n - 1) cells.push(downCell(q, r));
    }
  }
  return shapeOf(cells);
};

export const parallelogram = (w: number, h: number): Shape => {
  const cells: Cell[] = [];
  for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) cells.push(upCell(q, r), downCell(q, r));
  return shapeOf(cells);
};

/** Regular hexagon of side n centred on node (0,0). */
export const hexagon = (n: number): Shape => {
  const inside = ([q, r]: Node) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= n;
  const cells: Cell[] = [];
  for (let q = -n - 1; q <= n; q++) {
    for (let r = -n - 1; r <= n; r++) {
      for (const c of [upCell(q, r), downCell(q, r)]) if (c.nodes.every(inside)) cells.push(c);
    }
  }
  return shapeOf(cells);
};

/** Board coordinates in lattice units; y grows upwards so "up" cells point up on screen after flipping. */
export const toXY = ([q, r]: Node): { x: number; y: number } => ({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
