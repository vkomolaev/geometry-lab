import { cornerNodes, legalCuts } from '../geometry/cuts';
import { nodeKey, type Shape } from '../geometry/lattice';
import { findTilings } from '../geometry/solver';

export interface LevelMetrics {
  /** Number of unit triangles in the target. */
  readonly size: number;
  /** Legal cuts that do not solve the level. */
  readonly distractors: number;
  /** Every solving cut has an endpoint that is not a corner of the source. */
  readonly offCorner: boolean;
  /** Smallest relative rotation of the two pieces over all solving cuts and tilings: 0, 60, 120 or 180. */
  readonly rotation: number;
}

export function levelMetrics(source: Shape, target: Shape): LevelMetrics {
  const corners = new Set(cornerNodes(source).map(nodeKey));
  const all = legalCuts(source);
  let solving = 0;
  let offCorner = true;
  let rotation = 180;
  for (const r of all) {
    const tilings = findTilings(target, r.parts[0], r.parts[1]);
    if (!tilings.length) continue;
    solving++;
    if (corners.has(nodeKey(r.cut.a)) && corners.has(nodeKey(r.cut.b))) offCorner = false;
    for (const [pa, pb] of tilings) {
      const d = (((pb.k - pa.k) % 6) + 6) % 6;
      rotation = Math.min(rotation, Math.min(d, 6 - d) * 60);
    }
  }
  return { size: target.size, distractors: all.length - solving, offCorner: solving > 0 && offCorner, rotation };
}
