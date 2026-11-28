import { type Pose, type Shape, applyPose } from './lattice';
import { type PlacedPiece, type TilingResult, validateTiling } from './tiling';

export interface Placement {
  readonly pose: Pose;
  readonly cells: readonly string[];
}

/** Every pose (rotation + translation) that puts `piece` fully inside `outline`, one per distinct cell set. */
export function placements(piece: Shape, outline: Shape): Placement[] {
  const out: Placement[] = [];
  const seen = new Set<string>();
  for (let k = 0; k < 6; k++) {
    const anchor = [...applyPose(piece, { k, dq: 0, dr: 0 }).values()][0];
    for (const t of outline.values()) {
      for (const n of anchor.nodes) {
        const pose: Pose = { k, dq: t.nodes[0][0] - n[0], dr: t.nodes[0][1] - n[1] };
        const cells = [...applyPose(piece, pose).keys()];
        if (!cells.every((id) => outline.has(id))) continue;
        const key = [...cells].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ pose, cells });
      }
    }
  }
  return out;
}

export type Assembly = readonly { readonly pieceId: string; readonly pose: Pose }[];

/** All exact fillings of `outline` by a subset of `pieces`, each used at most once; stops after `limit`. */
export function findAssemblies(outline: Shape, pieces: readonly { id: string; shape: Shape }[], limit = Infinity): Assembly[] {
  const options = pieces.map((p) => placements(p.shape, outline));
  const covered = new Set<string>();
  const used = new Set<number>();
  const chosen: { pieceId: string; pose: Pose }[] = [];
  const out: Assembly[] = [];
  const fits = (pl: Placement) => pl.cells.every((c) => !covered.has(c));

  const search = () => {
    if (out.length >= limit) return;
    if (covered.size === outline.size) return void out.push([...chosen]);
    // Branch on the uncovered cell with the fewest fitting placements.
    let best: { cell: string; opts: [number, Placement][] } | null = null;
    for (const cell of outline.keys()) {
      if (covered.has(cell)) continue;
      const opts: [number, Placement][] = [];
      options.forEach((list, i) => {
        if (!used.has(i)) for (const pl of list) if (pl.cells.includes(cell) && fits(pl)) opts.push([i, pl]);
      });
      if (!best || opts.length < best.opts.length) best = { cell, opts };
      if (!opts.length) return;
    }
    for (const [i, pl] of best!.opts) {
      used.add(i);
      pl.cells.forEach((c) => covered.add(c));
      chosen.push({ pieceId: pieces[i].id, pose: pl.pose });
      search();
      chosen.pop();
      pl.cells.forEach((c) => covered.delete(c));
      used.delete(i);
    }
  };
  search();
  return out;
}

/** Pieces entirely outside the outline are unused; a piece partly inside is `outside`; the rest must tile it. */
export function validateAssembly(outline: Shape, pieces: readonly PlacedPiece[]): TilingResult {
  const used: PlacedPiece[] = [];
  for (const p of pieces) {
    if (!p.pose) return { state: 'not-placed', uncovered: outline.size, coveredOnce: 0 };
    const cells = [...applyPose(p.shape, p.pose).keys()];
    const inside = cells.filter((id) => outline.has(id)).length;
    if (inside === 0) continue;
    if (inside < cells.length) return { state: 'outside', uncovered: outline.size, coveredOnce: 0 };
    used.push(p);
  }
  return validateTiling(outline, used);
}

/** Rotations (with re-centring translation) that map `outline` onto itself. */
export function outlineSymmetries(outline: Shape): Pose[] {
  const out: Pose[] = [];
  const nodes = (s: Shape) => [...s.values()].flatMap((c) => c.nodes);
  const min = (s: Shape) => [Math.min(...nodes(s).map((n) => n[0])), Math.min(...nodes(s).map((n) => n[1]))];
  const [q0, r0] = min(outline);
  for (let k = 0; k < 6; k++) {
    const [q1, r1] = min(applyPose(outline, { k, dq: 0, dr: 0 }));
    const pose = { k, dq: q0 - q1, dr: r0 - r1 };
    if ([...applyPose(outline, pose).keys()].every((id) => outline.has(id))) out.push(pose);
  }
  return out;
}

/** Fillings with those equal up to a rotation of the whole outline removed. */
export function distinctAssemblies(outline: Shape, pieces: readonly { id: string; shape: Shape }[], sols: readonly Assembly[]): Assembly[] {
  const syms = outlineSymmetries(outline);
  const shape = (id: string) => pieces.find((p) => p.id === id)!.shape;
  const key = (sol: Assembly, sym: Pose) =>
    sol.map((x) => `${x.pieceId}:${[...applyPose(applyPose(shape(x.pieceId), x.pose), sym).keys()].sort().join('|')}`).sort().join(';');
  const seen = new Set<string>();
  return sols.filter((sol) => {
    const k = syms.map((s) => key(sol, s)).sort()[0];
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
