# shape-assembly Specification

## Purpose

TBD - created by archiving change game-modes. Update Purpose after archive.

## Requirements

### Requirement: Own piece set
The game SHALL use its own set of pieces, no more than 12. Each piece SHALL be:
- a connected union of 2 to 6 unit triangles of the lattice, joined along whole sides;
- pairwise non-congruent under rotation to every other piece in the set.

The set SHALL be designed independently of the published Trojúhelníkové puzzle modules and SHALL NOT reproduce them.

#### Scenario: Set is valid
- **WHEN** the fixture tests inspect the piece set
- **THEN** every piece has 2–6 cells, is connected along whole sides and is not congruent to any other piece

### Requirement: Three verified levels
The game SHALL offer 3 levels. Each level SHALL have:
- an outline: a triangle of side 4, a triangle of side 5 and a regular hexagon of side 2, in that order;
- a tray of pieces taken from the set.

Each level SHALL have at least one exact filling of the outline by a subset of its tray, using translation and 60° rotations only, without mirroring. Tests SHALL verify this.

Solutions SHALL be counted up to a rotation of the whole outline: a filling and its rotated copy count once.

The levels SHALL get harder in order:
- each tray holds more distractor pieces than the one before (a piece used in no solution counts as a distractor);
- the solution count never increases;
- the last level has exactly one solution.

#### Scenario: Ladder is verified
- **WHEN** the fixture tests enumerate every exact filling of each level's outline by its tray
- **THEN** every level has at least one filling, distractor counts strictly increase, solution counts never increase and level 3 has exactly one

### Requirement: Fill the outline on one board
The game SHALL show the outline and the level's pieces on one board, with every piece starting outside the outline and no two pieces overlapping. The player SHALL move pieces by dragging and rotate them in 60° steps with the same controls as the cut game:
- "Otočit";
- the rotate handle and the keyboard;
- "Mřížka", "Zpět", "Nápověda", "Zkontrolovat" and "Znovu".

There SHALL be no cut mode. A piece left entirely outside the outline is unused.

#### Scenario: Initial state
- **WHEN** a level opens
- **THEN** the outline captioned "Cíl", the goal sentence, the outline area in unit triangles and all tray pieces outside the outline are visible

#### Scenario: Znovu resets
- **WHEN** the user presses "Znovu"
- **THEN** every piece returns to its starting place outside the outline

### Requirement: Any exact filling succeeds
After every change, the game SHALL validate the snapped arrangement. When the pieces inside the outline cover it exactly and every other piece lies entirely outside it, the game SHALL enter the success state, as in the cut game:
- a success message;
- no further manipulation;
- a brief blink (none under reduced motion);
- a merged figure.

This SHALL hold for any such arrangement, not only a stored one.

#### Scenario: Alternative filling accepted
- **WHEN** on a level with more than one solution the user fills the outline with a valid subset different from the first stored solution
- **THEN** the success state appears

#### Scenario: Unused pieces do not block success
- **WHEN** the outline is filled exactly and the distractor pieces lie outside it
- **THEN** the success state appears

### Requirement: Check reports the arrangement state
"Zkontrolovat" SHALL report one of:
- a piece is not snapped to the grid;
- a piece lies partly inside and partly outside the outline;
- pieces overlap;
- the outline is incomplete, with the number of uncovered unit triangles;
- complete.

#### Scenario: Partly outside reported
- **WHEN** a piece overlaps the outline edge and "Zkontrolovat" is pressed
- **THEN** the message says a piece sticks out of the outline and no success state is shown

#### Scenario: Gaps reported
- **WHEN** pieces inside the outline leave 4 unit triangles uncovered
- **THEN** the message reports 4 uncovered unit triangles

### Requirement: Hint shows one place at a time
Each press of "Nápověda" SHALL highlight, on the board, the place of one more piece of a solution. The hint SHALL NOT move pieces. The success message SHALL report the number of hints used.

#### Scenario: Progressive hint
- **WHEN** the user presses "Nápověda" twice on a fresh level
- **THEN** the places of two solution pieces are highlighted and no piece has moved

### Requirement: Usable on a phone
At 390 px width, the largest level SHALL fit the board without horizontal scrolling, and a lattice side SHALL be at least 40 px on screen. The board MAY be taller than it is wide; the page then scrolls vertically.

#### Scenario: Largest tray on a phone
- **WHEN** level 3 opens at 390 px width
- **THEN** the outline and all pieces are inside the board, the page does not scroll horizontally, and a lattice side measures at least 40 px
