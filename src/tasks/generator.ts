import { boundaryNodes, cellsByEdge, cornerNodes, evaluateCut, isConnected, legalCuts } from '../geometry/cuts';
import { type Node, type Pose, type Shape, applyPose, congruenceKey, nodeKey, shapeOf } from '../geometry/lattice';
import { solvingCuts, type SolvingCut } from '../geometry/solver';

export interface GeneratorParams {
  readonly cutA: Node;
  readonly cutB: Node;
  /** Index (0 or 1) of the part of the target that is moved. */
  readonly moved: 0 | 1;
  readonly pose: Pose;
}

/** Polygon obtained from `target` by moving one connected part of it, as described by `p`. */
export function buildPolygon(target: Shape, p: GeneratorParams): Shape | null {
  const r = evaluateCut(target, p.cutA, p.cutB);
  if (!r.ok) return null;
  const keep = r.parts[p.moved === 0 ? 1 : 0];
  const moved = applyPose(r.parts[p.moved], p.pose);
  if ([...moved.keys()].some((id) => keep.has(id))) return null;
  return shapeOf([...keep.values(), ...moved.values()]);
}

export interface Candidate {
  readonly params: GeneratorParams;
  readonly polygon: Shape;
  readonly corners: number;
  readonly legalCuts: number;
  readonly solutions: SolvingCut[];
}

const cutLength = (a: Node, b: Node) => Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));

export interface CandidateOptions {
  readonly minCorners?: number;
  readonly maxCorners?: number;
  readonly maxSolutions?: number;
  readonly minCutLength?: number;
}

/** Enumerates irregular polygons that one lattice cut turns into `target`. Slow; used for fixture design only. */
export function candidatesFor(target: Shape, range = 8, opts: CandidateOptions = {}): Candidate[] {
  const { minCorners = 5, maxCorners = 10, maxSolutions = 2, minCutLength = 2 } = opts;
  const seen = new Set<string>();
  const out: Candidate[] = [];
  const targetKey = congruenceKey(target);
  for (const cut of legalCuts(target)) {
    for (const moved of [0, 1] as const) {
      for (let k = 0; k < 6; k++) {
        for (let dq = -range; dq <= range; dq++) {
          for (let dr = -range; dr <= range; dr++) {
            const params: GeneratorParams = { cutA: cut.cut.a, cutB: cut.cut.b, moved, pose: { k, dq, dr } };
            const polygon = buildPolygon(target, params);
            if (!polygon || !isConnected(polygon)) continue;
            const key = congruenceKey(polygon);
            if (key === targetKey || seen.has(key)) continue;
            seen.add(key);
            const corners = cornerNodes(polygon);
            if (corners.length < minCorners || corners.length > maxCorners) continue;
            const solutions = solvingCuts(polygon, target);
            if (solutions.length < 1 || solutions.length > maxSolutions) continue;
            if (solutions.some((s) => cutLength(s.cut.a, s.cut.b) < minCutLength)) continue;
            const legal = legalCuts(polygon).length;
            out.push({ params, polygon, corners: corners.length, legalCuts: legal, solutions });
          }
        }
      }
    }
  }
  return out;
}

const pair = (a: Node, b: Node) => [nodeKey(a), nodeKey(b)].sort().join('|');
const parse = (k: string) => k.split(',').map(Number) as unknown as Node;

/** Legal cuts between two of `points` that do not solve the task. */
export function distractors(polygon: Shape, target: Shape, points: readonly Node[]) {
  const pts = new Set(points.map(nodeKey));
  const solving = new Set(solvingCuts(polygon, target).map((s) => pair(s.cut.a, s.cut.b)));
  return legalCuts(polygon).filter((c) => pts.has(nodeKey(c.cut.a)) && pts.has(nodeKey(c.cut.b)) && !solving.has(pair(c.cut.a, c.cut.b)));
}

/** Corners and solving-cut ends, then greedily the boundary node adding most distractors, up to `n`; in outline order. */
export function selectPoints(polygon: Shape, target: Shape, n: number): Node[] {
  const pts = new Set(cornerNodes(polygon).map(nodeKey));
  for (const s of solvingCuts(polygon, target)) [s.cut.a, s.cut.b].forEach((x) => pts.add(nodeKey(x)));
  const solving = new Set(solvingCuts(polygon, target).map((s) => pair(s.cut.a, s.cut.b)));
  const wrong = legalCuts(polygon).filter((c) => !solving.has(pair(c.cut.a, c.cut.b))).map((c) => [nodeKey(c.cut.a), nodeKey(c.cut.b)]);
  // Full distractors first; ties go to the node that opens most half-numbered ones.
  const score = () => wrong.reduce((acc, [a, b]) => acc + (pts.has(a) && pts.has(b) ? 1000 : pts.has(a) || pts.has(b) ? 1 : 0), 0);
  while (pts.size < n) {
    let best = '';
    let top = score();
    for (const k of [...boundaryNodes(polygon)].sort()) {
      if (pts.has(k)) continue;
      pts.add(k);
      const g = score();
      pts.delete(k);
      if (g > top) [best, top] = [k, g];
    }
    if (!best) break;
    pts.add(best);
  }
  return outlineOrder(polygon, pts);
}

/** The given boundary nodes in order along the outline, starting at the lowest-left corner. */
export function outlineOrder(s: Shape, keys: ReadonlySet<string>): Node[] {
  const nbrs = new Map<string, string[]>();
  for (const [e, ids] of cellsByEdge(s)) {
    if (ids.length !== 1) continue;
    const [a, b] = e.split('~');
    nbrs.set(a, [...(nbrs.get(a) ?? []), b]);
    nbrs.set(b, [...(nbrs.get(b) ?? []), a]);
  }
  const start = nodeKey(cornerNodes(s)[0]);
  const order = keys.has(start) ? [start] : [];
  const used = new Set<string>();
  let [prev, cur] = [start, (nbrs.get(start) ?? []).sort()[0]];
  while (cur && cur !== start) {
    used.add([prev, cur].sort().join('~'));
    if (keys.has(cur)) order.push(cur);
    const next = (nbrs.get(cur) ?? []).find((m) => m !== prev && !used.has([cur, m].sort().join('~')));
    [prev, cur] = [cur, next!];
  }
  // A pinched outline would revisit a node; fixtures are checked to have none.
  if (order.length !== keys.size) throw new Error('Outline is not a simple loop');
  return order.map(parse);
}
