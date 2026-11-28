import { type Cell, type Node, type Shape, nodeKey, shapeOf } from './lattice';

export type CutReason =
  | 'zero-length'
  | 'endpoint-not-on-boundary'
  | 'not-lattice-direction'
  | 'edge-not-interior'
  | 'not-two-pieces';

export interface Cut {
  readonly a: Node;
  readonly b: Node;
}
export type CutResult =
  | { readonly ok: true; readonly cut: Cut; readonly parts: readonly [Shape, Shape] }
  | { readonly ok: false; readonly reason: CutReason };

const edgeKeys = (c: Cell): string[] => {
  const [p, q, r] = c.nodes.map(nodeKey);
  return [[p, q], [q, r], [p, r]].map((e) => e.sort().join('~'));
};

export function cellsByEdge(s: Shape): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const c of s.values()) {
    for (const e of edgeKeys(c)) m.set(e, [...(m.get(e) ?? []), c.id]);
  }
  return m;
}

const parseNode = (k: string): Node => k.split(',').map(Number) as unknown as Node;

export function boundaryNodes(s: Shape): Set<string> {
  const out = new Set<string>();
  for (const [e, ids] of cellsByEdge(s)) if (ids.length === 1) e.split('~').forEach((n) => out.add(n));
  return out;
}

/** Boundary nodes where the outline turns, or where more than two boundary edges meet. */
export function cornerNodes(s: Shape): Node[] {
  const nbrs = new Map<string, string[]>();
  for (const [e, ids] of cellsByEdge(s)) {
    if (ids.length !== 1) continue;
    const [a, b] = e.split('~');
    nbrs.set(a, [...(nbrs.get(a) ?? []), b]);
    nbrs.set(b, [...(nbrs.get(b) ?? []), a]);
  }
  const corners: Node[] = [];
  for (const [k, ns] of nbrs) {
    const [q, r] = parseNode(k);
    const d = ns.map((m) => {
      const [x, y] = parseNode(m);
      return [x - q, y - r];
    });
    const straight = ns.length === 2 && d[0][0] === -d[1][0] && d[0][1] === -d[1][1];
    if (!straight) corners.push([q, r]);
  }
  return corners.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
}

function components(s: Shape, blocked: Set<string>, byEdge: Map<string, string[]>): string[][] {
  const seen = new Set<string>();
  const out: string[][] = [];
  for (const start of s.keys()) {
    if (seen.has(start)) continue;
    const comp: string[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const id = stack.pop()!;
      comp.push(id);
      for (const e of edgeKeys(s.get(id)!)) {
        if (blocked.has(e)) continue;
        for (const next of byEdge.get(e)!) {
          if (!seen.has(next)) {
            seen.add(next);
            stack.push(next);
          }
        }
      }
    }
    out.push(comp);
  }
  return out;
}

export function evaluateCut(s: Shape, a: Node, b: Node): CutResult {
  const dq = b[0] - a[0];
  const dr = b[1] - a[1];
  if (dq === 0 && dr === 0) return { ok: false, reason: 'zero-length' };
  const boundary = boundaryNodes(s);
  if (!boundary.has(nodeKey(a)) || !boundary.has(nodeKey(b))) return { ok: false, reason: 'endpoint-not-on-boundary' };
  if (!(dq === 0 || dr === 0 || dq + dr === 0)) return { ok: false, reason: 'not-lattice-direction' };

  const len = Math.max(Math.abs(dq), Math.abs(dr));
  const [sq, sr] = [dq / len, dr / len];
  const byEdge = cellsByEdge(s);
  const blocked = new Set<string>();
  for (let i = 0; i < len; i++) {
    const p: Node = [a[0] + sq * i, a[1] + sr * i];
    const q: Node = [a[0] + sq * (i + 1), a[1] + sr * (i + 1)];
    const e = [nodeKey(p), nodeKey(q)].sort().join('~');
    if ((byEdge.get(e) ?? []).length !== 2) return { ok: false, reason: 'edge-not-interior' };
    blocked.add(e);
  }
  const comps = components(s, blocked, byEdge);
  if (comps.length !== 2) return { ok: false, reason: 'not-two-pieces' };
  const parts = comps.map((ids) => shapeOf(ids.map((id) => s.get(id)!))) as [Shape, Shape];
  return { ok: true, cut: { a, b }, parts };
}

const DIRECTIONS: readonly Node[] = [[1, 0], [0, 1], [-1, 1]];

/** Every legal cut once, each as its segment in a lattice direction. */
export function legalCuts(s: Shape): Extract<CutResult, { ok: true }>[] {
  const boundary = boundaryNodes(s);
  const out: Extract<CutResult, { ok: true }>[] = [];
  for (const k of boundary) {
    const a = parseNode(k);
    for (const [dq, dr] of DIRECTIONS) {
      for (let len = 1; len <= 40; len++) {
        const b: Node = [a[0] + dq * len, a[1] + dr * len];
        if (!boundary.has(nodeKey(b))) continue;
        const res = evaluateCut(s, a, b);
        if (res.ok) out.push(res);
      }
    }
  }
  return out;
}

export function isConnected(s: Shape): boolean {
  return components(s, new Set(), cellsByEdge(s)).length === 1;
}
