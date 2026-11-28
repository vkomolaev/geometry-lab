import { type Cut, legalCuts } from './cuts';
import { type Pose, type Shape, applyPose, congruenceKey, shapeOf } from './lattice';

const minCorner = (s: Shape): { q: number; r: number } => {
  const nodes = [...s.values()].flatMap((c) => c.nodes);
  return { q: Math.min(...nodes.map((n) => n[0])), r: Math.min(...nodes.map((n) => n[1])) };
};

/** Pose that maps `piece` exactly onto `region`, or null. Rotation + translation only. */
export function findPose(piece: Shape, region: Shape): Pose | null {
  if (piece.size !== region.size) return null;
  const target = minCorner(region);
  for (let k = 0; k < 6; k++) {
    const rotated = applyPose(piece, { k, dq: 0, dr: 0 });
    const from = minCorner(rotated);
    const pose: Pose = { k, dq: target.q - from.q, dr: target.r - from.r };
    const placed = applyPose(piece, pose);
    if ([...placed.keys()].every((id) => region.has(id))) return pose;
  }
  return null;
}

/** All poses that place `a` fully inside `target`, followed by the exact pose of `b` on the rest. */
export function findTilings(target: Shape, a: Shape, b: Shape): [Pose, Pose][] {
  const out: [Pose, Pose][] = [];
  const seen = new Set<string>();
  for (let k = 0; k < 6; k++) {
    const rotated = [...applyPose(a, { k, dq: 0, dr: 0 }).values()];
    const anchor = rotated[0];
    for (const t of target.values()) {
      for (const n of anchor.nodes) {
        const pose: Pose = { k, dq: t.nodes[0][0] - n[0], dr: t.nodes[0][1] - n[1] };
        const placed = applyPose(a, pose);
        if (![...placed.keys()].every((id) => target.has(id))) continue;
        const key = `${pose.k}:${pose.dq}:${pose.dr}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const rest = shapeOf([...target.values()].filter((c) => !placed.has(c.id)));
        const poseB = findPose(b, rest);
        if (poseB) out.push([pose, poseB]);
      }
    }
  }
  return out;
}

export interface SolvingCut {
  readonly cut: Cut;
  readonly parts: readonly [Shape, Shape];
  readonly tiling: readonly [Pose, Pose];
}

/** Every legal cut of `source` whose two pieces tile `target`. Exhaustive; for fixtures and hints only. */
export function solvingCuts(source: Shape, target: Shape): SolvingCut[] {
  if (source.size !== target.size) return [];
  const out: SolvingCut[] = [];
  for (const r of legalCuts(source)) {
    const tilings = findTilings(target, r.parts[0], r.parts[1]);
    if (tilings.length) out.push({ cut: r.cut, parts: r.parts, tiling: tilings[0] });
  }
  return out;
}

export const sameCongruence = (a: Shape, b: Shape) => congruenceKey(a) === congruenceKey(b);
