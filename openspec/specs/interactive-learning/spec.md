# interactive-learning Specification

## Purpose
Interaktivní výuka — Proč se obsah nemění?: a guided dissection lesson showing that cutting and moving pieces rigidly preserves area, with a clear separation of scripted animation and real manipulation.

## Requirements

### Requirement: Guided lesson steps
The lesson SHALL walk through fixed steps on the triangle-of-side-4 ⇄ parallelogram (4×2) figure: original figure, the cut, the pieces, the half-turn, the reconstructed figure. Each step SHALL have short Czech text, and the user SHALL be able to go forward, back and restart.

#### Scenario: Step navigation
- **WHEN** the user presses "Další" and then "Zpět"
- **THEN** the lesson shows the next step and then returns to the previous one with the figure state consistent with each step

### Requirement: Animation is labelled and replayable
The solution SHALL be available as an animation of the real engine poses (cut separation, half-turn, translation), clearly labelled "Ukázka (animace)". It SHALL be skippable, replayable, and SHALL be shown as a single immediate state when the user prefers reduced motion. Starting the animation SHALL NOT alter the user's manual arrangement history in an unrecoverable way.

#### Scenario: Reduced motion
- **WHEN** the system requests reduced motion and the user plays the demonstration
- **THEN** the final arrangement is shown without movement

### Requirement: Free manipulation is genuine
In "Vyzkoušej sám" the user SHALL drag and rotate the real pieces with the shared board, with no hidden snapping to a scripted pose beyond the lattice snap. "Znovu" SHALL return pieces to the cut-apart start and the animation SHALL NOT run during free manipulation.

#### Scenario: Independent repetition
- **WHEN** the user presses "Znovu" after the demonstration and reassembles the triangle by hand
- **THEN** the pieces respond to pointer input and no scripted motion interferes

### Requirement: Area explanation is mathematically correct
The lesson SHALL show the unit-triangle count of the original (16), of each piece (4 and 12) and of the assembled figure (16) when the grid is on, and SHALL state in Czech that rigid motions (posunutí, otočení) keep the area of every piece and that the assembled figure has the same area only if the pieces do not overlap and leave no gap. When the user's arrangement overlaps or has gaps, the live count SHALL show covered-once triangles and mark that the area is not preserved as a figure.

#### Scenario: Counts with grid
- **WHEN** "Mřížka" is on in the assembled state
- **THEN** the labels show 4 + 12 = 16 jednotkových trojúhelníků for both figures

#### Scenario: Overlap does not preserve the figure's area
- **WHEN** the user places the pieces overlapping
- **THEN** the covered area is shown as less than 16 and an explanatory Czech note about overlap is shown
