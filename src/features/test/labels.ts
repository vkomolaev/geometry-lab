import { type Node, type Shape, toXY } from '../../geometry/lattice';
import { centroid } from '../../geometry/snap';

type XY = { x: number; y: number };
const OFFSET = 0.5;

function inTriangle(p: XY, [a, b, c]: XY[]) {
  const s = (u: XY, v: XY, w: XY) => (u.x - w.x) * (v.y - w.y) - (v.x - w.x) * (u.y - w.y);
  const d = [s(p, a, b), s(p, b, c), s(p, c, a)];
  return !(d.some((x) => x < 0) && d.some((x) => x > 0));
}

/** True when a label disc of radius `r` around `p` touches the polygon. */
export function touchesShape(shape: Shape, p: XY, r = 0.2) {
  const cells = [...shape.values()].map((c) => c.nodes.map(toXY));
  const probes = [p, ...Array.from({ length: 8 }, (_, i) => ({ x: p.x + r * Math.cos((i * Math.PI) / 4), y: p.y + r * Math.sin((i * Math.PI) / 4) }))];
  return probes.some((q) => cells.some((t) => inTriangle(q, t)));
}

/** Label position per point: outside the polygon, clear of other points and labels, as close to "away from centre" as possible. */
export function labelPositions(shape: Shape, points: readonly Node[]): XY[] {
  const c = centroid(shape);
  const xy = points.map(toXY);
  const placed: XY[] = [];
  for (const p of xy) {
    const out = Math.atan2(p.y - c.y, p.x - c.x);
    const angles = Array.from({ length: 24 }, (_, i) => out + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 12);
    const fits = (l: XY) => !touchesShape(shape, l) && xy.every((q) => q === p || Math.hypot(q.x - l.x, q.y - l.y) >= 0.4) && placed.every((q) => Math.hypot(q.x - l.x, q.y - l.y) >= 0.45);
    const cands = angles.map((a) => ({ x: p.x + OFFSET * Math.cos(a), y: p.y + OFFSET * Math.sin(a) }));
    placed.push(cands.find(fits) ?? cands[0]);
  }
  return placed;
}
