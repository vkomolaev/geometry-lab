import { useEffect, useMemo, useReducer, useState } from 'react';
import { t } from '../../app/i18n';
import { CutBoard } from '../../components/CutBoard';
import { BoardToolbar, PieceBoard, ShapeCells } from '../../components/PieceBoard';
import { boardReducer, createBoardState, pieceAt } from '../../components/boardState';
import { prefersReducedMotion } from '../../components/usePlayback';
import { type Cut } from '../../geometry/cuts';
import { type Node, type Shape, area } from '../../geometry/lattice';
import { findTilings, solvingCuts } from '../../geometry/solver';
import { validateTiling } from '../../geometry/tiling';
import { ASSEMBLY_PROGRESS, CUT_PROGRESS } from '../../analytics/levelProgress';
import { ASSEMBLY_LEVELS } from '../../tasks/assembly';
import { LEVELS, type Level } from '../../tasks/levels';
import { cutToPieces } from './cutting';
import { pieceHint } from './hints';
import { AssemblyGame } from './AssemblyGame';
import { layoutPuzzle } from './layout';
import { LevelBar, useLevelProgress } from './levels';
import './game.css';

type Status = { kind: 'info' | 'error' | 'success'; text: string };
const BLINK_MS = 1200;

function PuzzleGame({ puzzle, onSolved, onNext }: { puzzle: Level; onSolved: () => void; onNext?: () => void }) {
  const layout = useMemo(() => layoutPuzzle(puzzle.source, puzzle.target), [puzzle]);
  const solving = useMemo(() => solvingCuts(puzzle.source, puzzle.target), [puzzle]);
  const [state, dispatch] = useReducer(boardReducer, createBoardState([]));
  const [phase, setPhase] = useState<'cut' | 'assemble'>('cut');
  const [grid, setGrid] = useState(true);
  const [status, setStatus] = useState<Status>({ kind: 'info', text: t.game.cutOnly });
  const [hintCut, setHintCut] = useState<Cut | null>(null);
  const [regions, setRegions] = useState<readonly Shape[]>([]);
  const [step, setStep] = useState(0);
  const [hints, setHints] = useState(0);
  const [merged, setMerged] = useState(false);

  const backToCut = (text: string) => {
    dispatch({ type: 'load', pieces: [] });
    setPhase('cut');
    setRegions([]);
    setHintCut(null);
    setStep(0);
    setStatus({ kind: 'info', text });
  };

  const onCut = (a: Node, b: Node) => {
    const r = cutToPieces(puzzle.source, a, b);
    if (!r.ok) return;
    dispatch({ type: 'load', pieces: r.pieces });
    setPhase('assemble');
    setHintCut(null);
    setStatus({ kind: 'info', text: t.game.cutDone });
  };

  const solved = useMemo(
    () => phase === 'assemble' && validateTiling(layout.target, state.pieces.map((p) => ({ shape: p.shape, pose: p.pose }))).state === 'complete',
    [phase, layout.target, state.pieces],
  );
  const sizes = state.pieces.map((p) => area(p.shape)).sort((x, y) => x - y);
  useEffect(() => {
    if (!solved) return setMerged(false);
    onSolved();
    setRegions([]);
    dispatch({ type: 'select', id: null });
    setStatus({ kind: 'success', text: t.game.success(sizes[0], sizes[1], hints) });
    const id = setTimeout(() => setMerged(true), prefersReducedMotion() ? 0 : BLINK_MS);
    return () => clearTimeout(id);
    // runs only when the tiling becomes complete or stops being complete
  }, [solved]);

  const onHint = () => {
    if (solved) return;
    setHints((n) => n + 1);
    if (phase === 'cut') {
      setHintCut(solving[0].cut);
      setStatus({ kind: 'info', text: t.game.hintCut });
      return;
    }
    const h = pieceHint(layout.target, state.pieces, step + 1);
    setStep((s) => s + 1);
    setRegions(h.regions);
    setStatus({ kind: h.unsolvable ? 'error' : 'info', text: h.message });
  };

  const onCheck = () => {
    setRegions([]);
    if (phase === 'cut') return setStatus({ kind: 'info', text: t.game.cutOnly });
    const a = state.pieces.find((p) => p.id === 'A')!;
    const b = state.pieces.find((p) => p.id === 'B')!;
    if (solved) return setStatus({ kind: 'success', text: t.game.success(sizes[0], sizes[1], hints) });
    const r = validateTiling(layout.target, state.pieces.map((p) => ({ shape: p.shape, pose: p.pose })));
    if (findTilings(layout.target, a.shape, b.shape).length === 0) return setStatus({ kind: 'error', text: t.game.unsolvable });
    const text = r.state === 'not-placed' ? t.game.notPlaced : r.state === 'outside' ? t.game.outside : r.state === 'overlap' ? t.game.overlap : t.uncovered(r.uncovered);
    setStatus({ kind: 'error', text });
  };

  const onUndo = () => (state.history.length ? dispatch({ type: 'undo' }) : backToCut(t.game.cutOnly));
  const onReset = () => {
    setHints(0);
    backToCut(t.game.cutOnly);
  };

  const modeButtons = (
    <>
      <button type="button" aria-pressed={phase === 'cut'} onClick={() => phase === 'assemble' && setStatus({ kind: 'info', text: t.game.cutLocked })}>{t.controls.cut}</button>
      <button type="button" aria-pressed={phase === 'assemble'} onClick={() => phase === 'cut' && setStatus({ kind: 'info', text: t.game.moveLocked })}>{t.controls.move}</button>
    </>
  );
  const actionButtons = (
    <>
      <button type="button" onClick={onHint}>{t.controls.hint}</button>
      <button type="button" className="primary" onClick={onCheck}>{t.controls.check}</button>
    </>
  );

  return (
    <div className="game">
      <p className="game-goal">{t.game.goal[puzzle.targetKind]}</p>
      <p className={`game-step${solved ? ' is-done' : ''}`}>
        <strong>{t.game.taskStep(phase === 'cut' ? 1 : 2)}</strong> {solved ? t.game.stepDone : phase === 'cut' ? t.game.stepCut : t.game.stepAssemble}
      </p>
      <div className="game-board">
        {phase === 'cut' ? (
          <CutBoard shape={puzzle.source} view={layout.view} showGrid={grid} hint={hintCut} target={layout.target} targetLabel={t.game.targetLabel} onCut={onCut} label={t.aria.cutBoard} />
        ) : (
          <div className={solved ? (merged ? 'solved' : 'solved is-blinking') : undefined}>
            <PieceBoard
              state={merged ? createBoardState([pieceAt('W', layout.target, { k: 0, dq: 0, dr: 0 })]) : state}
              dispatch={dispatch}
              view={layout.view}
              showGrid={grid}
              target={layout.target}
              targetLabel={solved ? undefined : t.game.targetLabel}
              disabled={solved}
              below={regions.length ? <g className="board-hint" pointerEvents="none">{regions.map((r, i) => <ShapeCells key={i} shape={r} />)}</g> : undefined}
              label={t.aria.workBoard}
            />
          </div>
        )}
        <BoardToolbar
          state={state}
          dispatch={dispatch}
          showGrid={grid}
          onToggleGrid={() => setGrid((g) => !g)}
          canUndo={state.history.length > 0 || phase === 'assemble'}
          onUndo={onUndo}
          onReset={onReset}
          after={actionButtons}
        >
          {modeButtons}
        </BoardToolbar>
      </div>
      <aside className="game-side">
        <p className="area">{t.sourceArea(area(puzzle.source))}</p>
        <p className="area">{t.targetArea(area(puzzle.target))}</p>
        <p className={`status is-${status.kind}`} role="status" aria-live="polite">{status.text}</p>
        {solved && onNext && <button type="button" className="primary next-level" onClick={onNext}>{t.game.next}</button>}
      </aside>
    </div>
  );
}

const MODE_KEY = 'geometricka-laborator:game-mode:v1';
type Mode = 'cut' | 'assembly';
const loadMode = (): Mode => {
  try {
    return localStorage.getItem(MODE_KEY) === 'assembly' ? 'assembly' : 'cut';
  } catch {
    return 'cut';
  }
};

export function GameScreen() {
  const [mode, setMode] = useState<Mode>(loadMode);
  const cut = useLevelProgress(CUT_PROGRESS, LEVELS);
  const assembly = useLevelProgress(ASSEMBLY_PROGRESS, ASSEMBLY_LEVELS);
  const choose = (m: Mode) => {
    setMode(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      // Storage may be unavailable; the choice then lasts for this visit only.
    }
  };
  const game = mode === 'cut' ? cut : assembly;
  return (
    <>
      <div className="game-head">
        <div className="game-switch" role="group" aria-label={t.aria.gameMode}>
          {(['cut', 'assembly'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => choose(m)}>{t.game.modes[m]}</button>
          ))}
        </div>
        <LevelBar levels={mode === 'cut' ? LEVELS : ASSEMBLY_LEVELS} progress={game.progress} onOpen={game.open} />
      </div>
      {mode === 'cut' ? (
        <PuzzleGame key={cut.level.id} puzzle={cut.level} onSolved={cut.markDone} onNext={cut.onNext} />
      ) : (
        <AssemblyGame key={assembly.level.id} level={assembly.level} onSolved={assembly.markDone} onNext={assembly.onNext} />
      )}
    </>
  );
}
