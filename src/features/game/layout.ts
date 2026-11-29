import { type Pose, type Shape, applyPose, toXY } from '../../geometry/lattice';
import type { View } from '../../components/PieceBoard';

export const bounds = (s: Shape) => {
  const pts = [...s.values()].flatMap((c) => c.nodes.map(toXY));
  return { minX: Math.min(...pts.map((p) => p.x)), maxX: Math.max(...pts.map((p) => p.x)), minY: Math.min(...pts.map((p) => p.y)), maxY: Math.max(...pts.map((p) => p.y)) };
};

/** Places the target above the source (both on the lattice) and returns a view that fits them. */
export function layoutPuzzle(source: Shape, target: Shape): { target: Shape; view: View } {
  const s = bounds(source);
  const t = bounds(target);
  const h = Math.sqrt(3) / 2;
  const dr = Math.ceil((s.maxY + 1.6 - t.minY) / h);
  const dq = Math.round(s.minX - t.minX - dr / 2);
  const placed = applyPose(target, { k: 0, dq, dr });
  const p = bounds(placed);
  const minY = s.minY - 2.4;
  const maxY = p.maxY + 1.2;
  const h2 = maxY - minY;
  const left = Math.min(s.minX, p.minX) - 1.4;
  const right = Math.max(s.maxX, p.maxX) + 1.4;
  const pad = Math.max(0, h2 - (right - left)) / 2;
  return { target: placed, view: { x: left - pad, y: minY, w: right - left + 2 * pad, h: h2 } };
}

/** View that fits all shapes with a margin, in lattice units. */
export function fitView(shapes: readonly Shape[], margin = 1): View {
  const b = shapes.map(bounds);
  const minX = Math.min(...b.map((x) => x.minX)) - margin;
  const maxX = Math.max(...b.map((x) => x.maxX)) + margin;
  const minY = Math.min(...b.map((x) => x.minY)) - margin;
  const maxY = Math.max(...b.map((x) => x.maxY)) + margin;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

const nodeKeys = (s: Shape) => [...s.values()].flatMap((c) => c.nodes.map((n) => `${n[0]},${n[1]}`));

/** Phone row span of the tray in lattice units; keeps a lattice side ≥ 40 px at 390 px. */
export const NARROW_ROW = 7.4;

/** Outline on top; pieces packed first-fit in rows below it, no shared nodes. */
export function layoutAssembly(outline: Shape, pieces: readonly Shape[], row = NARROW_ROW): { starts: Pose[]; view: View } {
  const o = bounds(outline);
  const h = Math.sqrt(3) / 2;
  const occupied = new Set(nodeKeys(outline));
  const placed: Shape[] = [outline];
  const starts = pieces.map((piece) => {
    const b = bounds(piece);
    const xmin = o.minX - 1;
    const xmax = xmin + Math.max(o.maxX - o.minX + 2, row, b.maxX - b.minX);
    const drTop = Math.floor((o.minY - h - b.maxY) / h + 1e-9);
    for (let dr = drTop; dr > drTop - 200; dr--) {
      for (let dq = Math.ceil(xmin - b.minX - dr / 2); dq + dr / 2 + b.maxX <= xmax; dq++) {
        const moved = applyPose(piece, { k: 0, dq, dr });
        const keys = nodeKeys(moved);
        if (keys.some((k) => occupied.has(k))) continue;
        keys.forEach((k) => occupied.add(k));
        placed.push(moved);
        return { k: 0, dq, dr };
      }
    }
    throw new Error('No room for a piece');
  });
  const view = fitView(placed, 0.6);
  // Extra headroom keeps the target caption inside the board.
  return { starts, view: { ...view, h: view.h + 0.3 } };
}
