# piece-board Specification

## Purpose
Shared interactive SVG work area used by game, lesson and (post-lock) test: independent movable pieces with pointer drag, continuous rotation, snapping, undo and reset.

## Requirements

### Requirement: Pointer-driven drag of independent pieces
Each piece SHALL be an independent SVG element group. The board SHALL move a piece with Pointer Events (mouse, touch, pen) using pointer capture, so dragging continues when the pointer leaves the piece and no page scroll or zoom is triggered by the drag. Pointer position SHALL be converted to board coordinates correctly at any viewport size and zoom. Only the grabbed piece SHALL move and it SHALL come to the front.

#### Scenario: Mouse drag
- **WHEN** the user presses on a piece, moves the pointer 100 board units right and releases
- **THEN** the piece has moved by 100 board units and no other piece moved

#### Scenario: Touch drag does not scroll the page
- **WHEN** the user drags a piece with a finger on a touch device
- **THEN** the piece follows the finger and the page does not scroll

#### Scenario: Drag outside the piece
- **WHEN** the pointer leaves the piece's outline during a drag
- **THEN** the piece keeps following the pointer until release

### Requirement: Continuous rotation with a visible handle
A selected piece SHALL show a rotation handle. Dragging the handle SHALL rotate the piece continuously about the piece's centre with a stable origin, so the centre does not drift. Rotate-left and rotate-right buttons (60° steps) SHALL provide a non-pointer alternative with the same result.

#### Scenario: Free rotation
- **WHEN** the user drags the handle through 37°
- **THEN** the piece displays rotated by 37° about its centre while dragging

#### Scenario: Button fallback
- **WHEN** the user activates "Otočit" right on a selected piece with the keyboard
- **THEN** the piece rotates by 60° clockwise and snaps to the lattice

### Requirement: Snapping on release with preview
On release the board SHALL apply the engine's snapping rule and animate the piece to the snapped pose. While dragging, no snapping SHALL occur. A snap toggle for rotation SHALL be available (60° snap on by default). A piece that does not snap SHALL stay where released.

#### Scenario: Snap on release
- **WHEN** a piece is released within tolerance of a lattice pose
- **THEN** it moves to the exact lattice pose

### Requirement: Selection, undo and reset
Pressing a piece SHALL select it; pressing empty board space SHALL clear selection. Every completed drag, rotation or cut SHALL create an undo snapshot. "Zpět" SHALL restore the previous snapshot and "Znovu" SHALL restore the initial arrangement. Controls SHALL be disabled when there is nothing to undo.

#### Scenario: Undo
- **WHEN** the user drags a piece and presses "Zpět"
- **THEN** the piece returns to its pre-drag pose

#### Scenario: Reset
- **WHEN** the user presses "Znovu" after several moves
- **THEN** the board shows the initial arrangement with an empty undo history

### Requirement: Grid toggle
The board SHALL render an optional thin equilateral triangular grid, toggled by "Mřížka". The grid SHALL stay behind pieces and SHALL NOT intercept pointer events.

#### Scenario: Grid toggled
- **WHEN** the user switches "Mřížka" off and on
- **THEN** the grid disappears and reappears without changing any piece pose

### Requirement: Constrained interactive cutting
In cut mode ("Řezat") the board SHALL let the user press on one boundary lattice node, drag to another and preview the straight cut live as valid or invalid with the engine's reason. Releasing on a valid cut SHALL apply exactly that cut. The board SHALL NOT substitute a different cut from the one the user chose.

#### Scenario: Valid cut preview and apply
- **WHEN** the user drags between two boundary nodes forming a legal cut and releases
- **THEN** the polygon is split along exactly that segment into two independent pieces

#### Scenario: Invalid cut preview
- **WHEN** the dragged segment is not a legal cut
- **THEN** the preview is shown as invalid with a Czech reason and releasing applies nothing
