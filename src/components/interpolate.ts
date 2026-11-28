import { poseToFree, freeAroundCentre, freeCentre } from '../geometry/snap';
import type { PieceState } from './boardState';

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Pieces between two lattice arrangements: centres move straight, angles take the shorter turn. */
export function interpolatePieces(from: readonly PieceState[], to: readonly PieceState[], t: number): PieceState[] {
  if (t >= 1) return to.map((p) => ({ ...p, free: p.pose ? poseToFree(p.pose) : p.free }));
  const e = ease(Math.max(0, t));
  return to.map((target) => {
    const start = from.find((p) => p.id === target.id) ?? target;
    const a0 = start.free.angle;
    const a1 = target.free.angle;
    const turn = ((((a1 - a0) % 360) + 540) % 360) - 180;
    const c0 = freeCentre(start.shape, start.free);
    const c1 = freeCentre(target.shape, target.free);
    const centre = { x: c0.x + (c1.x - c0.x) * e, y: c0.y + (c1.y - c0.y) * e };
    return { ...target, pose: null, free: freeAroundCentre(target.shape, a0 + turn * e, centre) };
  });
}
