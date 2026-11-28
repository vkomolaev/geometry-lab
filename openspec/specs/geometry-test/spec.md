# geometry-test Specification

## Purpose
Test geometrické představivosti: a short, original, illustrative mental-imagination test where the learner picks a cut on an irregular polygon, answers are locked before any feedback, and results include timing and visual solution replay.

## Requirements

### Requirement: Illustrative practice test with three tasks
The test SHALL consist of three original tasks, each an irregular lattice polygon, a stated target shape (e.g. "rovnostranný trojúhelník", "pravidelný šestiúhelník") and numbered points on its outline: every corner plus selected lattice nodes on the sides. The test SHALL be labelled in Czech as an illustrative practice test, not an IQ test and not a scientifically validated instrument.

#### Scenario: Start screen disclaimer
- **WHEN** the test start screen is shown
- **THEN** it states that the test is illustrative and not an IQ or validated test

### Requirement: Mental-imagination mode before submission
While a task is unanswered the UI SHALL NOT show a grid, hints, piece dragging, rotation or any solution feedback. The learner SHALL choose two numbered points; the chosen segment SHALL be drawn as the proposed cut and SHALL be changeable until submission. Submitting SHALL require two chosen points.

#### Scenario: No aids shown
- **WHEN** a task is displayed before submission
- **THEN** no grid, Nápověda, drag or rotate control is present

#### Scenario: Choose and change a cut
- **WHEN** the user selects points 2 and 7 and then points 2 and 5
- **THEN** only the segment 2–5 is shown as the proposed cut

### Requirement: Answers lock on submission with timing
Submitting a task SHALL freeze its answer, SHALL record elapsed time for that task from first display to submission, and SHALL move on without revealing correctness. Locked answers SHALL NOT be editable. Elapsed time SHALL be measured with a monotonic clock and SHALL NOT run while the page is hidden.

#### Scenario: Locked answer
- **WHEN** the user submits task 1 and returns to it
- **THEN** the chosen cut is shown read-only and cannot be changed

#### Scenario: Time recorded
- **WHEN** a task is displayed for 20 seconds and submitted
- **THEN** its recorded time is about 20 s, within one second

### Requirement: Scoring accepts every verified correct cut
An answer SHALL be correct if and only if the chosen point pair is in the task's stored set of correct cuts (as verified by the engine). A cut that is legal but unsolving, or illegal, SHALL be incorrect. Point order SHALL NOT matter. The score SHALL be the number of correct tasks out of three.

#### Scenario: Pair order irrelevant
- **WHEN** the correct cut is points 3–6 and the user picks 6 then 3
- **THEN** the answer is correct

#### Scenario: Legal but wrong cut
- **WHEN** the user picks a legal cut that does not solve the task
- **THEN** the answer is incorrect

#### Scenario: Illegal cut
- **WHEN** the chosen segment is not a legal cut of the polygon
- **THEN** the answer is incorrect

### Requirement: Results and solution replay after locking
After the last submission the app SHALL show total score, per-task correctness and time, and for each task an animated replay of a verified solution (cut, rotation, assembly into the target) driven by engine poses. Only after all answers are locked, drag/rotate practice on the task pieces SHALL be available using the shared board. Replay SHALL be shown statically under reduced motion.

#### Scenario: Results
- **WHEN** all three tasks are submitted
- **THEN** score, three per-task times and a "Přehrát řešení" control per task are shown

#### Scenario: Practice only after lock
- **WHEN** the user opens a task from the results screen
- **THEN** pieces can be dragged and rotated, and before that point no such control was available

### Requirement: Anonymous local results only
Test results MAY be stored in `localStorage` as anonymous scores and times, MUST NOT include personal data, and the user SHALL be able to clear them. No result SHALL leave the browser.

#### Scenario: Retake
- **WHEN** the user chooses "Znovu" on the results screen
- **THEN** a fresh test starts with no previous answers visible

### Requirement: Tasks rise in difficulty and are independent
The three tasks SHALL be ordered from easiest to hardest, where difficulty is the number of distractors: legal cuts between two numbered points that do not solve the task. Every task SHALL have at least 2 distractors. Every task SHALL be an original polygon that is not congruent to any published exercise and SHALL have between 16 and 25 unit triangles.

#### Scenario: Ordering
- **WHEN** the fixture test counts distractors per task
- **THEN** the count is non-decreasing from task 1 to task 3

#### Scenario: Distractors exist
- **WHEN** the fixture test enumerates legal cuts between numbered points of any task
- **THEN** at least 2 of them do not solve the task

### Requirement: Numbered points mark the outline
Each task SHALL have 8 to 10 numbered points, all of them lattice nodes on the outline, including every corner. Every correct cut SHALL join two numbered points. In the first two tasks every correct cut SHALL join two corners; in the last task a correct cut MAY end at a numbered point on a side.

#### Scenario: Points lie on the outline
- **WHEN** the fixture test checks each task's numbered points
- **THEN** there are 8 to 10 of them, each is a boundary lattice node, and every corner is among them

#### Scenario: Correct cuts are expressible
- **WHEN** the fixture test checks each task
- **THEN** both endpoints of every correct cut are numbered points, and in tasks 1 and 2 they are corners

### Requirement: Time is shown without a limit
The test SHALL measure and display per-task time but SHALL NOT impose a time limit or penalise slow answers in the score.

#### Scenario: Slow answer
- **WHEN** a task is submitted after 10 minutes with the correct cut
- **THEN** it is scored as correct
