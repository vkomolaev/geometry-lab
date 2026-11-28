const KEY = 'geometricka-laborator:test-results:v1';

/** Anonymous result: no name, no identifier, only score and times. */
export interface StoredResult {
  readonly at: string;
  readonly score: number;
  readonly total: number;
  readonly seconds: readonly number[];
}

export function loadResults(): StoredResult[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveResult(r: StoredResult): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([r, ...loadResults()].slice(0, 10)));
  } catch {
    // Storage may be unavailable (private mode); results are optional.
  }
}

export function clearResults(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage may be unavailable; nothing to clear.
  }
}
