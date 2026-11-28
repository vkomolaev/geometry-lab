import { describe, expect, it } from 'vitest';
import { distinctAssemblies, findAssemblies, outlineSymmetries, placements, validateAssembly } from './assembly';
import { downCell, shapeOf, triangle, upCell } from './lattice';

const tri2 = triangle(2);
const unit = shapeOf([upCell(0, 0)]);
const trapezoid = shapeOf([upCell(0, 0), downCell(0, 0), upCell(1, 0)]);
const rhombus = shapeOf([upCell(0, 0), downCell(0, 0)]);

describe('placements', () => {
  it('lists each distinct cell set once', () => {
    expect(placements(tri2, tri2)).toHaveLength(1); // 120° symmetric: 3 rotations, one cell set
    expect(placements(trapezoid, tri2)).toHaveLength(3);
    expect(placements(unit, tri2)).toHaveLength(4); // a 60° turn makes an up cell a down cell
  });
});

describe('findAssemblies', () => {
  it('counts fillings up to cell sets and leaves unused pieces out', () => {
    expect(findAssemblies(tri2, [{ id: 't', shape: trapezoid }, { id: 'u', shape: unit }])).toHaveLength(3);
    const withSpare = findAssemblies(tri2, [{ id: 'r', shape: rhombus }, { id: 'w', shape: tri2 }]);
    expect(withSpare).toHaveLength(1);
    expect(withSpare[0].map((s) => s.pieceId)).toEqual(['w']);
  });

  it('finds nothing when no subset fits and respects the limit', () => {
    expect(findAssemblies(tri2, [{ id: 'a', shape: rhombus }, { id: 'b', shape: rhombus }])).toHaveLength(0);
    expect(findAssemblies(tri2, [{ id: 't', shape: trapezoid }, { id: 'u', shape: unit }], 1)).toHaveLength(1);
  });

  it('returns poses that validate as complete', () => {
    const pieces = [{ id: 't', shape: trapezoid }, { id: 'u', shape: unit }];
    for (const sol of findAssemblies(tri2, pieces)) {
      const placed = sol.map((s) => ({ shape: pieces.find((p) => p.id === s.pieceId)!.shape, pose: s.pose }));
      expect(validateAssembly(tri2, placed).state).toBe('complete');
    }
  });
});

describe('validateAssembly', () => {
  const far = { k: 0, dq: 10, dr: 0 };
  const [sol] = findAssemblies(tri2, [{ id: 't', shape: trapezoid }, { id: 'u', shape: unit }]);
  const t = { shape: trapezoid, pose: sol.find((s) => s.pieceId === 't')!.pose };
  const u = { shape: unit, pose: sol.find((s) => s.pieceId === 'u')!.pose };

  it('ignores pieces entirely outside the outline', () => {
    expect(validateAssembly(tri2, [t, u, { shape: rhombus, pose: far }]).state).toBe('complete');
  });

  it('reports not placed, sticking out, overlap and gaps', () => {
    expect(validateAssembly(tri2, [t, { shape: unit, pose: null }]).state).toBe('not-placed');
    expect(validateAssembly(tri2, [t, { shape: rhombus, pose: { k: 0, dq: 1, dr: 0 } }]).state).toBe('outside');
    expect(validateAssembly(tri2, [t, u, { shape: unit, pose: u.pose }]).state).toBe('overlap');
    const gap = validateAssembly(tri2, [t]);
    expect(gap.state).toBe('incomplete');
    expect(gap.uncovered).toBe(1);
  });
});

describe('symmetry', () => {
  it('finds the rotations of triangles and hexagons', async () => {
    const { hexagon } = await import('./lattice');
    expect(outlineSymmetries(triangle(3))).toHaveLength(3);
    expect(outlineSymmetries(hexagon(2))).toHaveLength(6);
  });

  it('counts the 3 trapezoid fillings of triangle 2 as one up to rotation', () => {
    const pieces = [{ id: 't', shape: trapezoid }, { id: 'u', shape: unit }];
    expect(distinctAssemblies(tri2, pieces, findAssemblies(tri2, pieces))).toHaveLength(1);
  });
});
