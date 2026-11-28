# geometry-engine Specification

## Purpose
Exact, UI-independent geometry on the equilateral triangular lattice that all three modes share: shapes as sets of unit triangles, rigid motions, legal cuts and tiling validation.

## Requirements

### Requirement: Shapes are exact sets of unit triangles
A shape SHALL be a finite set of elementary triangles of the equilateral lattice, addressed by integer coordinates only. Area SHALL be the number of elementary triangles (one unit triangle = one area unit). No floating-point comparison SHALL be used to decide shape equality, area, overlap or coverage.

#### Scenario: Area of known shapes
- **WHEN** the area of an equilateral triangle of side 4, a regular hexagon of side 2 and a 4×2 parallelogram is computed
- **THEN** the results are 16, 24 and 16 unit triangles respectively

### Requirement: Lattice rigid motions are exact
A lattice pose SHALL be a rotation by a multiple of 60° followed by a translation by an integer lattice vector. Applying a pose to a shape SHALL produce a shape with the same area and map every elementary triangle onto an elementary triangle. Reflections are not poses.

#### Scenario: Rotation round trip
- **WHEN** any shape is rotated by 60° six times
- **THEN** the result equals the original shape exactly

#### Scenario: Half-turn preserves area
- **WHEN** a piece is rotated by 180° and translated by any lattice vector
- **THEN** the resulting piece has the same number of unit triangles as before

### Requirement: Legal cuts are straight lattice segments
A cut SHALL be a straight segment between two lattice nodes on the polygon boundary, along one of the three lattice directions, whose every unit edge is shared by two triangles of the polygon. A legal cut SHALL split the polygon into exactly two edge-connected pieces.

#### Scenario: Valid cut
- **WHEN** the segment from lattice node (2,0) to (0,2) is applied to the 4×2 parallelogram
- **THEN** exactly two pieces of 4 and 12 unit triangles result and their union equals the parallelogram

### Requirement: Illegal cuts are rejected with a reason
The engine SHALL reject a cut with a stable, distinct reason for each of: endpoint not on the boundary, segment not along a lattice direction, unit edge on or outside the boundary, result not exactly two connected pieces, and zero-length segment. A rejected cut SHALL leave the polygon unchanged.

#### Scenario: Rejection reasons
- **WHEN** each of the five illegal cases is submitted
- **THEN** each returns its own reason and no pieces

#### Scenario: Cut along the boundary is rejected
- **WHEN** the segment runs along an edge of the polygon outline
- **THEN** the cut is rejected with the reason "hrana na obvodu"

#### Scenario: Cut that does not separate is rejected
- **WHEN** a segment leaves the polygon connected as a single piece
- **THEN** the cut is rejected and the polygon is left unchanged

### Requirement: Tiling validation is exact and pose-independent
Given a target shape and a set of placed pieces, validation SHALL report one of: complete, incomplete (uncovered target triangles remain, no overlap, nothing outside), overlap (some triangle covered more than once), outside (some triangle outside the target). Complete SHALL mean every target triangle is covered exactly once and no piece triangle lies outside the target. Any arrangement satisfying this SHALL be accepted, not only the author's reference arrangement.

#### Scenario: Reference solution accepted
- **WHEN** the 4-triangle piece is rotated 180° about node (2,0) and the 12-triangle piece stays in place, targeting the triangle of side 4
- **THEN** validation reports complete

#### Scenario: Alternative valid arrangement accepted
- **WHEN** the mirror-image valid cut (4,0)→(2,2) is used and its pieces are assembled by their own valid pose
- **THEN** validation reports complete

#### Scenario: Overlap and gap detected
- **WHEN** one piece is placed one lattice step off a valid arrangement
- **THEN** validation reports overlap, or outside, and never complete

### Requirement: Free poses snap to the lattice
Snapping SHALL convert a free pose (continuous angle and position) into a lattice pose only when the angle is within the angular tolerance of a multiple of 60° and the position is within the positional tolerance of a lattice position. Otherwise the pose SHALL stay free and SHALL be treated as not placed by validation.

#### Scenario: Near-aligned release snaps
- **WHEN** a piece is released 8° from a multiple of 60° and within the positional tolerance of a lattice node
- **THEN** it snaps to the exact lattice pose

#### Scenario: Far-off release does not snap
- **WHEN** a piece is released 30° from every multiple of 60°
- **THEN** it keeps its free pose and is reported as not placed

### Requirement: Task fixtures are machine-verified
Every shipped exercise (game puzzle, lesson figure, test task) SHALL be checked by an automated test that enumerates all legal cuts and, by exhaustive search over the 6 rotations and all lattice translations, determines which cut pieces tile the target. For test tasks, the stored set of correct cuts SHALL equal that computed set.

#### Scenario: Game puzzle ground truth
- **WHEN** the 4×2 parallelogram → triangle-of-side-4 puzzle is enumerated
- **THEN** it has 9 legal cuts and exactly 2 of them (mirror images) yield a tiling

#### Scenario: Test answer-key integrity
- **WHEN** the automated fixture test runs over all test tasks
- **THEN** each task's stored correct cuts equal the exhaustively computed solving cuts

### Requirement: Fixtures are original
No fixture SHALL reproduce a published figure. Fixtures SHALL be derived from the engine's own generator (move a connected part of a known target shape and verify the inverse solution) and SHALL NOT be copied from external sources.

#### Scenario: Generated fixture
- **WHEN** a task fixture is built
- **THEN** it records its target, its polygon, the generator parameters used and, for test tasks, its numbered points, and the inverse tiling passes validation
