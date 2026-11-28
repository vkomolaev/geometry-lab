export const CUT_PROGRESS = 'geometricka-laborator:game-progress:v2';
export const ASSEMBLY_PROGRESS = 'geometricka-laborator:assembly-progress:v1';

export interface LevelProgress {
  readonly current: string;
  readonly done: readonly string[];
}

/** Progress stored under `key`; unknown ids are dropped, anything invalid starts at the first level. */
export function loadProgress(key: string, levels: readonly { id: string }[]): LevelProgress {
  const fresh: LevelProgress = { current: levels[0].id, done: [] };
  const known = (id: unknown): id is string => levels.some((l) => l.id === id);
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!v || !known(v.current) || !Array.isArray(v.done)) return fresh;
    return { current: v.current, done: [...new Set<string>(v.done.filter(known))] };
  } catch {
    return fresh;
  }
}

export function saveProgress(key: string, p: LevelProgress): void {
  try {
    localStorage.setItem(key, JSON.stringify(p));
  } catch {
    // Storage may be unavailable (private mode); progress is optional.
  }
}
