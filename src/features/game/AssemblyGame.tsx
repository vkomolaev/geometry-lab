import { useEffect, useMemo, useReducer, useState } from 'react';
import { t } from '../../app/i18n';
import { BoardToolbar, PieceBoard, ShapeCells } from '../../components/PieceBoard';
import { type PieceState, boardReducer, createBoardState, pieceAt } from '../../components/boardState';
import { prefersReducedMotion, usePlayback } from '../../components/usePlayback';
import { findAssemblies, validateAssembly } from '../../geometry/assembly';
import { type Shape, applyPose, area } from '../../geometry/lattice';
import { type AssemblyLevel, trayPieces } from '../../tasks/assembly';
import { layoutAssembly } from './layout';

type Status = { kind: 'info' | 'error' | 'success'; text: string };
const BLINK_MS = 1200;
const cellsKey = (s: Shape) => [...s.keys()].sort().join('|');

export function AssemblyGame({ level, onSolved, onNext }: { level: AssemblyLevel; onSolved: () => void; onNext?: () => void }) {
  // Board ids are letters, as in the cut game ("Dílek A").
  const pieces = useMemo(() => trayPieces(level).map((p, i) => ({ id: String.fromCharCode(65 + i), shape: p.shape })), [level]);
  // shortcut: row span is chosen once per level mount, not on resize; fine for a demo.
  const wide = typeof matchMedia === 'function' && matchMedia('(min-width: 700px)').matches;
  const layout = useMemo(() => layoutAssembly(level.target, pieces.map((p) => p.shape), wide ? 16 : undefined), [level, pieces, wide]);
  const solutions = useMemo(() => findAssemblies(level.target, pieces), [level, pieces]);
  const initial = useMemo(() => pieces.map((p, i) => pieceAt(p.id, p.shape, layout.starts[i], i)), [pieces, layout]);
  const [state, dispatch] = useReducer(boardReducer, initial, createBoardState);
  const [grid, setGrid] = useState(true);
  const [status, setStatus] = useState<Status>({ kind: 'info', text: t.assembly.start });
  const [regions, setRegions] = useState<readonly Shape[]>([]);
  const [hints, setHints] = useState(0);
  const [merged, setMerged] = useState(false);
  const [demo, setDemo] = useState<readonly PieceState[] | null>(null);
  const { play, playing } = usePlayback(1000);

  const placed = state.pieces.map((p) => ({ shape: p.shape, pose: p.pose }));
  const result = validateAssembly(level.target, placed);
  const solved = result.state === 'complete';
  const usedCount = state.pieces.filter((p) => p.pose && [...applyPose(p.shape, p.pose).keys()].some((id) => level.target.has(id))).length;

  useEffect(() => {
    if (!solved) return setMerged(false);
    onSolved();
    setRegions([]);
    dispatch({ type: 'select', id: null });
    setStatus({ kind: 'success', text: t.assembly.success(usedCount, hints) });
    const id = setTimeout(() => setMerged(true), prefersReducedMotion() ? 0 : BLINK_MS);
    return () => clearTimeout(id);
    // runs only when the filling becomes complete or stops being complete
  }, [solved]);

  // The solution agreeing with most pieces already in place drives the hint.
  const onHint = () => {
    if (solved || demo) return;
    const n = Math.min(hints + 1, solutions[0].length);
    setHints((h) => h + 1);
    const inPlace = new Set(state.pieces.filter((p) => p.pose).map((p) => `${p.id}:${cellsKey(applyPose(p.shape, p.pose!))}`));
    const shape = (id: string) => pieces.find((p) => p.id === id)!.shape;
    const score = (s: (typeof solutions)[number]) => s.filter((x) => inPlace.has(`${x.pieceId}:${cellsKey(applyPose(shape(x.pieceId), x.pose))}`)).length;
    const best = [...solutions].sort((a, b) => score(b) - score(a))[0];
    setRegions(best.slice(0, n).map((x) => applyPose(shape(x.pieceId), x.pose)));
    setStatus({ kind: 'info', text: t.assembly.hint });
  };

  const onCheck = () => {
    if (demo) return;
    setRegions([]);
    if (solved) return setStatus({ kind: 'success', text: t.assembly.success(usedCount, hints) });
    const text = result.state === 'not-placed' ? t.game.notPlaced : result.state === 'outside' ? t.assembly.sticksOut : result.state === 'overlap' ? t.game.overlap : t.uncovered(result.uncovered);
    setStatus({ kind: 'error', text });
  };

  // Moves the pieces one by one from the tray into the first stored solution.
  const onPlay = () => {
    dispatch({ type: 'reset' });
    setRegions([]);
    const frames: PieceState[][] = [initial.slice()];
    for (const x of solutions[0]) frames.push(frames[frames.length - 1].map((p) => (p.id === x.pieceId ? pieceAt(p.id, p.shape, x.pose, p.color) : p)));
    play(frames, setDemo, () => setStatus({ kind: 'info', text: t.assembly.shown }));
  };

  const onReset = () => {
    setDemo(null);
    dispatch({ type: 'reset' });
    setRegions([]);
    setHints(0);
    setStatus({ kind: 'info', text: t.assembly.start });
  };

  const unused = state.pieces.filter((p) => !p.pose || ![...applyPose(p.shape, p.pose).keys()].some((id) => level.target.has(id)));
  return (
    <div className="game">
      <div className="game-goal-row">
        <p className="game-goal">{t.assembly.goal[level.targetKind]}</p>
        <button type="button" className="play-solution" disabled={solved || playing} onClick={onPlay}>▶ {t.assembly.play}</button>
      </div>
      <div className="game-board">
        <div className={`assembly-board${solved ? (merged ? ' solved' : ' solved is-blinking') : ''}`}>
          <PieceBoard
            state={demo ? createBoardState(demo) : merged ? createBoardState([pieceAt('W', level.target, { k: 0, dq: 0, dr: 0 }), ...unused]) : state}
            dispatch={dispatch}
            view={layout.view}
            showGrid={grid}
            target={level.target}
            targetLabel={solved ? undefined : t.game.targetLabel}
            disabled={solved || demo !== null}
            below={regions.length ? <g className="board-hint" pointerEvents="none">{regions.map((r, i) => <ShapeCells key={i} shape={r} />)}</g> : undefined}
            label={t.aria.workBoard}
          />
        </div>
        <BoardToolbar
          state={state}
          dispatch={dispatch}
          showGrid={grid}
          onToggleGrid={() => setGrid((g) => !g)}
          onReset={onReset}
          after={
            <>
              <button type="button" onClick={onHint}>{t.controls.hint}</button>
              <button type="button" className="primary" onClick={onCheck}>{t.controls.check}</button>
            </>
          }
        />
      </div>
      <aside className="game-side">
        <p className="area">{t.targetArea(area(level.target))}</p>
        <p className={`status is-${status.kind}`} role="status" aria-live="polite">{status.text}</p>
        {solved && onNext && <button type="button" className="primary next-level" onClick={onNext}>{t.game.next}</button>}
      </aside>
    </div>
  );
}
