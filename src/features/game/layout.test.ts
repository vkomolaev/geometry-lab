import { describe, expect, it } from 'vitest';
import { applyPose } from '../../geometry/lattice';
import { ASSEMBLY_LEVELS, trayPieces } from '../../tasks/assembly';
import { layoutAssembly } from './layout';

describe('layoutAssembly', () => {
  for (const row of [undefined, 16]) {
    it(`starts every piece outside the outline without overlaps (row ${row ?? 'narrow'})`, () => {
      for (const l of ASSEMBLY_LEVELS) {
        const shapes = trayPieces(l).map((p) => p.shape);
        const { starts } = layoutAssembly(l.target, shapes, row);
        const seen = new Set<string>();
        shapes.forEach((s, i) => {
          for (const id of applyPose(s, starts[i]).keys()) {
            expect(l.target.has(id), l.id).toBe(false);
            expect(seen.has(id), l.id).toBe(false);
            seen.add(id);
          }
        });
      }
    });
  }
});
