import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEVELS } from '../tasks/levels';
import { CUT_PROGRESS as KEY, loadProgress, saveProgress } from './levelProgress';

const first = LEVELS[0].id;
const fresh = { current: first, done: [] };
const load = () => loadProgress(KEY, LEVELS);

function stubStorage(store: Record<string, string> = {}) {
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => void (store[k] = v),
  });
  return store;
}

afterEach(() => vi.unstubAllGlobals());

describe('level progress', () => {
  it('round-trips valid progress', () => {
    stubStorage();
    const p = { current: LEVELS[2].id, done: [LEVELS[0].id, LEVELS[1].id] };
    saveProgress(KEY, p);
    expect(load()).toEqual(p);
  });

  it('starts at level 1 when nothing is stored', () => {
    stubStorage();
    expect(load()).toEqual(fresh);
  });

  it('falls back to level 1 on corrupt JSON', () => {
    stubStorage({ [KEY]: '{nope' });
    expect(load()).toEqual(fresh);
  });

  it('drops unknown ids and resets an unknown current level', () => {
    stubStorage({ [KEY]: JSON.stringify({ current: LEVELS[1].id, done: ['zzz', LEVELS[0].id] }) });
    expect(load()).toEqual({ current: LEVELS[1].id, done: [LEVELS[0].id] });
    stubStorage({ [KEY]: JSON.stringify({ current: 'zzz', done: [LEVELS[0].id] }) });
    expect(load()).toEqual(fresh);
  });

  it('resets old 8-level progress (ids l1–l8) to level 1', () => {
    stubStorage({ [KEY]: JSON.stringify({ current: 'l3', done: ['l1', 'l2'] }) });
    expect(load()).toEqual(fresh);
  });

  it('survives throwing storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
    });
    expect(() => saveProgress(KEY, fresh)).not.toThrow();
    expect(load()).toEqual(fresh);
  });
});
