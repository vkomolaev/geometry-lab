# geometry-game Specification

## Purpose
Geometrická hra — Rozděl a sestav: the learner cuts a source polygon and reassembles the two pieces into a target equilateral triangle.

## Requirements

### Requirement: Cut-then-assemble puzzle flow
The game SHALL present the current level's source polygon and a subtle target silhouette of the same area, and start in cut mode. After one legal cut the two pieces SHALL be placed apart and the game SHALL switch to move/rotate mode. Exactly one cut per attempt SHALL be allowed. "Znovu" SHALL return to the uncut polygon of the same level.

#### Scenario: Initial state
- **WHEN** the game opens with no stored progress
- **THEN** level 1's figure, the target silhouette, the area in unit triangles and the controls Řezat, Přesunout, Otočit, Mřížka, Zpět, Nápověda, Zkontrolovat, Znovu are visible

#### Scenario: Second cut blocked
- **WHEN** a cut has been made
- **THEN** cut mode cannot add another cut until "Znovu"

### Requirement: Every legal cut is honoured
The game SHALL accept any legal cut the user draws, including cuts that cannot solve the puzzle, and SHALL NOT replace it with the intended cut. A cut that yields no solvable pieces SHALL still be playable and SHALL be reported as unsolvable only on "Zkontrolovat" or via "Nápověda".

#### Scenario: Wrong but legal cut
- **WHEN** the user cuts along a legal segment that is not one of the two solving cuts
- **THEN** the pieces appear exactly as cut and the user can freely move them

### Requirement: Check reports exact state
"Zkontrolovat" SHALL run engine validation of the current snapped arrangement and display a message distinguishing: no cut yet, pieces not placed on the grid, gaps remain (with count of uncovered triangles), overlap, outside the target, and complete. When complete, the game SHALL show the success state.

#### Scenario: Solved by the reference cut
- **WHEN** on the parallelogram → triangle level the user cuts (2,0)→(0,2), rotates the small piece 180° and places it on the target
- **THEN** the game reports complete

#### Scenario: Solved by the alternative arrangement
- **WHEN** on the same level the user uses the mirror cut (4,0)→(2,2) and assembles the target
- **THEN** the game reports complete

#### Scenario: Overlap reported
- **WHEN** two pieces overlap on snapped lattice poses
- **THEN** "Zkontrolovat" reports overlap and the success state is not shown

### Requirement: Hint nudges without solving
"Nápověda" SHALL be progressive: first highlight the target region of the piece to place, then a solving cut if the user's current cut is unsolvable, never automatically moving a piece or making the cut. Hint use SHALL be shown in the result.

#### Scenario: Hint before cutting
- **WHEN** the user presses "Nápověda" before cutting
- **THEN** a solving cut is highlighted but not applied

### Requirement: Levels follow the one-cut method
The game SHALL offer 3 levels, each with a triangle or regular hexagon target of the same area as its source polygon:
1. a 9-triangle figure → a triangle of side 3;
2. the 4×2 parallelogram → a triangle of side 4;
3. a figure of 54 unit triangles → a regular hexagon of side 3, with exactly one solving cut, at least 20 distractor cuts and a needed rotation of at least 120°.

Each level SHALL be solvable by one straight lattice cut into two pieces that tile the target by translation and 60° rotations only, without mirroring. Tests SHALL verify this.

#### Scenario: Every level is solvable with one cut
- **WHEN** the fixture tests enumerate all legal cuts of each level's source polygon
- **THEN** at least one cut yields two pieces that tile the target using rotations and translations only

#### Scenario: Hard level is hard
- **WHEN** the fixture tests measure level 3
- **THEN** it has exactly one solving cut, at least 20 distractor cuts and a smallest needed rotation of at least 120°

### Requirement: Level set coverage and originality
The ladder SHALL include:
- a level with a 9-triangle figure and a side-3 triangle target;
- at least one hexagon level;
- at least one level where every solving cut has an endpoint that is not a corner.

No two levels SHALL have congruent source polygons. No level SHALL be congruent to a test-mode task.

#### Scenario: Level unlike the test tasks
- **WHEN** a level's source polygon is compared with every test-mode task and every other level
- **THEN** none of them is congruent to it

### Requirement: Level navigation
Each game SHALL show its current level as "Úloha N z 3" ("Level N of 3" in English) with one numbered control per level. Completed levels SHALL be marked. Every level SHALL be selectable at any time. After a level is solved, a "Další úloha" ("Next level") control SHALL appear unless it is the last level; it SHALL open the next level in its starting state.

#### Scenario: Next level after success
- **WHEN** the user solves cut level 1
- **THEN** level 1 is marked completed and "Další úloha" opens level 2 with its uncut figure

#### Scenario: Last level has no Next
- **WHEN** the user solves level 3 of either game
- **THEN** no "Další úloha" control is shown

### Requirement: Level progress stays in the browser
Each game SHALL store its completed levels and current level separately, only in the browser's local storage and without personal data. When storage is unavailable or invalid, or holds ids of levels that no longer exist, that game SHALL start at level 1 with nothing completed.

#### Scenario: Progress survives reload
- **WHEN** the user has completed cut levels 1 and 2, is on level 3 and reloads the page
- **THEN** the cut game opens on level 3 with levels 1 and 2 marked completed

#### Scenario: Corrupt storage
- **WHEN** the stored progress cannot be parsed
- **THEN** the game opens on level 1 with no level marked completed

#### Scenario: Old 8-level progress
- **WHEN** storage holds progress from the earlier 8-level ladder
- **THEN** the cut game opens on level 1 with nothing completed

### Requirement: Goal and step stay visible
Above the board the game SHALL always show the level's goal sentence and the current step:
- "Krok 1 ze 2" with a cutting instruction;
- then "Krok 2 ze 2" with an assembling instruction;
- then a done message once solved.

The target silhouette SHALL be captioned "Cíl" ("Target" in English) until the level is solved.

#### Scenario: Step follows the phase
- **WHEN** the user makes a legal cut
- **THEN** the step changes from "Krok 1 ze 2" to "Krok 2 ze 2" and the goal sentence stays

### Requirement: Automatic success state
The game SHALL validate the snapped arrangement whenever the pieces change. When the pieces tile the target exactly, the game SHALL enter the success state without "Zkontrolovat":
- show a success message with the piece sizes and hints used;
- hide the rotate handle and stop manipulation;
- blink the pieces briefly (no blink under reduced motion);
- show them as one merged figure.

"Zpět" SHALL leave the success state.

#### Scenario: Success without Check
- **WHEN** on the parallelogram → triangle level the user cuts (2,0)→(0,2), rotates the small piece 180° and places it on the target
- **THEN** the success state appears without pressing "Zkontrolovat"

#### Scenario: Pieces merge after success
- **WHEN** the success state is entered
- **THEN** the rotate handle is hidden at once and, after the blink, the board shows a single merged figure

### Requirement: Game switcher
The "Hra" screen SHALL offer two games through a switcher at the top:
- "Rozděl a slož" ("Cut and build" in English): the one-cut game;
- "Slož obrazec" ("Fill the shape"): the piece game.

The current game SHALL be marked as pressed. Switching SHALL keep each game's own level and progress. The last chosen game SHALL be remembered in the browser's local storage. On a first visit, or when storage is unavailable or invalid, the cut game SHALL open.

#### Scenario: Switch and come back
- **WHEN** the user is on cut level 2, switches to "Slož obrazec" and then back
- **THEN** the cut game shows level 2 again, and the piece game kept its own level

#### Scenario: Last game remembered
- **WHEN** the user switches to "Slož obrazec" and reloads the page
- **THEN** "Slož obrazec" is open
