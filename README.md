# Geometrická laboratoř

Interactive geometry demo (Czech by default, English via the CS/EN switch in the header) on an equilateral triangular grid. Three modes share one exact geometry engine:

- **Geometrická hra** — two games behind a switcher, 3 levels each (easy → hardest), progress and the chosen game kept in the browser's localStorage only (no server, no personal data):
  - *Rozděl a slož*: cut a polygon with one straight grid cut, then drag and rotate the two pieces into an equilateral triangle or a regular hexagon (9-cell triangle → 4×2 parallelogram → a 54-cell figure into a hexagon of side 3 with a single solving cut). Rotation and translation only, no mirroring.
  - *Slož obrazec*: fill an outline (triangle 4 → triangle 5 → hexagon 2) with some of the tray pieces; spare pieces stay outside. In the spirit of Trojúhelníkové puzzle (2022), but with **our own** set of 11 pieces, not the published modules. Pieces rotate in 60° steps, no mirroring; any exact filling counts.
  Levels are ordered by measurable features (target size, wrong cuts or spare pieces, solution count), not by calibrated difficulty.
- **Interaktivní výuka — Proč se obsah nemění?**: a step-by-step animated dissection (parallelogram → triangle) plus free manipulation with a live area count.
- **Test geometrické představivosti**: three original mental-imagination tasks; pick two numbered points; answers lock before any feedback; results with per-task time, animated solution replay and post-lock practice.

Independent demo inspired by the published methods of Jana Slezáková (UPOL). Not endorsed by UPOL. All tasks are original and machine-verified. The test is an illustrative exercise, not an IQ test or a validated instrument.

## O projektu

Geometrická laboratoř je nezávislý demonstrační projekt zaměřený na interaktivní výuku matematiky a rozvoj geometrické představivosti.

Projekt ukazuje možnosti využití moderních webových technologií ve vzdělávání, výzkumu a při digitalizaci didaktických materiálů.

Aplikaci lze dále přizpůsobit konkrétním potřebám pedagogů, škol, univerzit a vzdělávacích institucí.

### Možnosti spolupráce

- Interaktivní výukové aplikace
- Digitalizace didaktických materiálů
- Matematické a vědecké vizualizace
- Výzkumné a testovací nástroje
- Interaktivní exponáty

### Kontakt

Vitalii Komolaiev — vývojář webových aplikací, Olomouc.
E-mail: vykont@gmail.com · [LinkedIn](https://www.linkedin.com/in/vitaliykomolaev/)

## Run

```bash
npm install
npm run dev        # development server
npm test           # unit tests (Vitest)
npm run build      # type-check + static build to dist/
npm run preview    # serve dist/ locally
npm run e2e        # browser suites against the built site (needs npm run build and a local Chrome)
```

`npm run e2e` drives headless Chrome over the DevTools protocol with real mouse, touch and keyboard events (no extra dependencies). Set `CHROME=/path/to/chrome` if Chrome is not at the default macOS location.

The build is a static site with relative asset paths; it runs from any static host or subfolder and makes no network requests besides its own files.

## Structure

```
src/
  app/            shell, hash navigation (#/hra, #/vyuka, #/test), strings: cs.ts (Czech, default), en.ts (English), i18n.ts (switch, remembered in localStorage)
  components/     PieceBoard (SVG drag/rotate/snap), CutBoard, board reducer, playback
  geometry/       lattice, cuts, tiling validation, snapping, exhaustive solver
  features/       game/, learning/, test/
  tasks/          cut levels, piece set and piece levels, test fixtures, fixture generator
  analytics/      anonymous local test results (localStorage)
e2e/              browser suites (CDP)
openspec/         proposal, design, specs and tasks of this change
```

## Mathematical model

- Shapes are sets of unit triangles addressed by integer axial lattice coordinates; area is the triangle count. Equality, overlap and coverage use exact set operations, no floating-point tolerance.
- Lattice poses are rotations by multiples of 60° plus integer translations (no reflections).
- A legal cut is a straight lattice segment between two boundary nodes whose unit edges are all interior and which splits the polygon into exactly two connected pieces. Illegal cuts are rejected with one of five reasons.
- Validation counts how often each target cell is covered: complete means every target cell exactly once and nothing outside. Any valid arrangement is accepted.
- Every shipped exercise is verified by an exhaustive solver in the unit tests (all legal cuts × 6 rotations × all translations). Each cut level is checked to be solvable by one cut, and the hardest one to have exactly one solving cut, ≥ 20 wrong cuts and a needed rotation ≥ 120° (`src/tasks/levels.test.ts`); every piece-game level is solved by an exact-cover search, with solutions counted up to a rotation of the whole outline, strictly more spare pieces per level and a unique solution on level 3 (`src/tasks/assembly.test.ts`); the level 3 parallelogram has 9 legal cuts, of which exactly 2 solve it; the test answer keys equal the computed solving cuts.

## Known limitations

- Free rotation is continuous on screen, but validation only considers pieces snapped to the lattice (12° / 0.35 unit tolerance). An unsnapped piece is reported as "not on the grid", never as wrong.
- Cuts are limited to straight grid lines by design; arbitrary-angle cuts are out of scope.
- Keyboard users can select pieces, rotate them (60° buttons) and make cuts, but cannot translate pieces; assembling requires a pointer.
- Test tasks: numbered points are all corners plus selected side nodes (8–10 per task), giving 2, 3 and 4 legal but wrong cuts. Side points show the grid spacing along the outline. Task order by that count is a proxy, not a calibrated difficulty scale.
- Point ordering requires a simple outline; the fixture code throws for an outline that touches itself at a node.
- A visual web demo does not replace the tactile versions of the original aids for blind and low-vision pupils.
- Verified in headless Chrome (desktop, tablet and phone sizes; emulated touch, pen and two-finger input; reduced motion), with a mouse smoke test in Firefox and WebKit. Not yet tried on a real iPad, iPhone or Android device.
- Deployed to GitHub Pages: https://vkomolaev.github.io/geometry-lab/
- Test results stay in the browser's localStorage, anonymous (score and times only), and can be cleared from the test intro screen.

## Sources

Inspiration (general methods only, no figures or tasks reproduced): Slezáková, J. *Trojúhelníkové figury* (Učitel matematiky, 2021); *Trojúhelníkové puzzle* (MFI, 2022); *Trojúhelníkové domino* (Učitel matematiky, 2024); Slezáková, Chloupková, Chvátal, *Testing Geometric Imagination of Children from 12 to 14 in the Czech Republic* (TEM Journal, 2025).
