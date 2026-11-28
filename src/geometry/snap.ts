import { type Pose, type Shape, toXY } from './lattice';

/** Free pose: p' = R(angle)·p + (x, y), p in lattice units, angle in degrees. */
export interface FreePose {
  readonly angle: number;
  readonly x: number;
  readonly y: number;
}

export const SNAP: { angleDeg: number; distance: number } = { angleDeg: 12, distance: 0.35 };

export const poseToFree = (p: Pose): FreePose => ({ angle: p.k * 60, ...toXY([p.dq, p.dr]) });

const rad = (deg: number) => (deg * Math.PI) / 180;
export const rotateXY = (v: { x: number; y: number }, deg: number) => ({
  x: v.x * Math.cos(rad(deg)) - v.y * Math.sin(rad(deg)),
  y: v.x * Math.sin(rad(deg)) + v.y * Math.cos(rad(deg)),
});

export function centroid(s: Shape): { x: number; y: number } {
  const pts = [...s.values()].flatMap((c) => c.nodes.map(toXY));
  return { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length };
}

/** Snaps to a lattice pose keeping the centre fixed; null when angle or position is out of tolerance. */
export function snapPose(shape: Shape, free: FreePose, tol = SNAP): Pose | null {
  const k = Math.round(free.angle / 60);
  const snappedAngle = k * 60;
  const diff = Math.abs((((free.angle - snappedAngle) % 360) + 540) % 360 - 180);
  if (diff > tol.angleDeg) return null;

  const c = centroid(shape);
  const rc = rotateXY(c, free.angle);
  const sc = rotateXY(c, snappedAngle);
  const t = { x: free.x + rc.x - sc.x, y: free.y + rc.y - sc.y };

  const r0 = Math.round(t.y / (Math.sqrt(3) / 2));
  const q0 = Math.round(t.x - r0 / 2);
  let best: { q: number; r: number; d: number } | null = null;
  for (let dq = -1; dq <= 1; dq++) {
    for (let dr = -1; dr <= 1; dr++) {
      const v = toXY([q0 + dq, r0 + dr]);
      const d = Math.hypot(v.x - t.x, v.y - t.y);
      if (!best || d < best.d) best = { q: q0 + dq, r: r0 + dr, d };
    }
  }
  if (!best || best.d > tol.distance) return null;
  return { k: ((k % 6) + 6) % 6, dq: best.q, dr: best.r };
}


/** World position of the piece centre under a free pose. */
export function freeCentre(shape: Shape, f: FreePose): { x: number; y: number } {
  const r = rotateXY(centroid(shape), f.angle);
  return { x: r.x + f.x, y: r.y + f.y };
}

/** Free pose with the given angle that keeps the piece centre at `centre`. */
export function freeAroundCentre(shape: Shape, angle: number, centre: { x: number; y: number }): FreePose {
  const r = rotateXY(centroid(shape), angle);
  return { angle, x: centre.x - r.x, y: centre.y - r.y };
}
