import { describe, expect, it } from 'vitest';
import { parallelogram, triangle } from '../geometry/lattice';
import { boardReducer, createBoardState, pieceAt } from './boardState';

const start = () => createBoardState([pieceAt('a', triangle(2), { k: 0, dq: 0, dr: 0 }), pieceAt('b', parallelogram(2, 1), { k: 0, dq: 6, dr: 0 })]);
const run = (s: ReturnType<typeof start>, ...actions: Parameters<typeof boardReducer>[1][]) => actions.reduce(boardReducer, s);

describe('board reducer', () => {
  it('snaps a drag released near a lattice position to the exact pose', () => {
    const s = start();
    const a = s.pieces[0];
    const out = run(s, { type: 'grab', id: 'a' }, { type: 'move', id: 'a', free: { ...a.free, x: a.free.x + 3.1, y: a.free.y + 0.05 } }, { type: 'release', id: 'a' });
    expect(out.pieces.find((p) => p.id === 'a')!.pose).toEqual({ k: 0, dq: 3, dr: 0 });
  });

  it('leaves a piece free when released far from the lattice', () => {
    const s = start();
    const a = s.pieces[0];
    const out = run(s, { type: 'grab', id: 'a' }, { type: 'move', id: 'a', free: { ...a.free, x: a.free.x + 0.5 } }, { type: 'release', id: 'a' });
    expect(out.pieces.find((p) => p.id === 'a')!.pose).toBeNull();
  });

  it('brings the grabbed piece to the front and moves only it', () => {
    const s = start();
    const out = run(s, { type: 'grab', id: 'a' }, { type: 'move', id: 'a', free: { angle: 0, x: 1, y: 1 } });
    expect(out.pieces.map((p) => p.id)).toEqual(['b', 'a']);
    expect(out.pieces[0].free).toEqual(s.pieces[1].free);
  });

  it('undoes one drag and resets to the initial arrangement', () => {
    const s = start();
    const moved = run(s, { type: 'grab', id: 'a' }, { type: 'move', id: 'a', free: { angle: 0, x: 2, y: 0 } }, { type: 'release', id: 'a' });
    expect(moved.history).toHaveLength(1);
    const undone = boardReducer(moved, { type: 'undo' });
    expect(undone.pieces.find((p) => p.id === 'a')!.free).toEqual(s.pieces[0].free);
    const reset = boardReducer(moved, { type: 'reset' });
    expect(reset.history).toHaveLength(0);
    expect(reset.pieces).toEqual(s.pieces);
  });

  it('does not record history for a click without movement', () => {
    const out = run(start(), { type: 'grab', id: 'a' }, { type: 'release', id: 'a' });
    expect(out.history).toHaveLength(0);
  });

  it('rotates by 60° and lands on a lattice pose', () => {
    const out = boardReducer(start(), { type: 'rotate', id: 'a', steps: 1 });
    expect(out.pieces.find((p) => p.id === 'a')!.pose?.k).toBe(1);
  });
});
