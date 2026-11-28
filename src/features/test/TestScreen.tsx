import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { t } from '../../app/i18n';
import { type StoredResult, clearResults, loadResults, saveResult } from '../../analytics/results';
import { BoardToolbar, PieceBoard } from '../../components/PieceBoard';
import { type PieceState, boardReducer, createBoardState, pieceAt } from '../../components/boardState';
import { usePlayback } from '../../components/usePlayback';
import { nodeKey, toXY, type Node } from '../../geometry/lattice';
import { solvingCuts } from '../../geometry/solver';
import { validateTiling } from '../../geometry/tiling';
import { TEST_TASKS, type TestTask } from '../../tasks/testTasks';
import { fitView } from '../game/layout';
import { CutPicker } from './CutPicker';
import { type Pick, initialTest, isCorrect, score, testReducer } from './testState';
import './test.css';

const number = (task: number, n: Node) => TEST_TASKS[task].points.findIndex((c) => nodeKey(c) === nodeKey(n)) + 1;
const noop = () => {};

function Intro({ onStart }: { onStart: () => void }) {
  const [history, setHistory] = useState<StoredResult[]>(loadResults);
  return (
    <section className="test-card">
      <h2>{t.test.introTitle}</h2>
      <p className="test-disclaimer">{t.test.disclaimer}</p>
      <ul className="test-rules">{t.test.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      <button type="button" className="button-primary" onClick={onStart}>{t.test.start}</button>
      {history.length > 0 && (
        <div className="test-history">
          <h3>{t.test.history}</h3>
          <ul>{history.map((h) => <li key={h.at}>{t.test.historyItem(new Date(h.at).toLocaleString(t.locale), h.score, h.total)}</li>)}</ul>
          <p className="test-small">{t.test.historyNote}</p>
          <button type="button" className="button-ghost" onClick={() => { clearResults(); setHistory([]); }}>{t.test.clearHistory}</button>
        </div>
      )}
    </section>
  );
}

function CutLine({ pick, className }: { pick: Pick; className: string }) {
  if (pick.length !== 2) return null;
  const [a, b] = pick.map(toXY);
  return <line className={className} x1={a.x} y1={-a.y} x2={b.x} y2={-b.y} />;
}

function Review({ task, index, pick }: { task: TestTask; index: number; pick: Pick }) {
  const solution = useMemo(() => {
    const all = solvingCuts(task.polygon, task.target);
    return all.find((c) => isCorrect({ ...task, answerKey: [c.cut] }, pick)) ?? all[0];
  }, [task, pick]);
  const start = useMemo<PieceState[]>(() => solution.parts.map((p, i) => pieceAt(i ? 'B' : 'A', p, { k: 0, dq: 0, dr: 0 }, i)), [solution]);
  const end = useMemo<PieceState[]>(() => solution.parts.map((p, i) => pieceAt(i ? 'B' : 'A', p, solution.tiling[i], i)), [solution]);
  const view = useMemo(() => fitView([task.polygon, task.target], 1.2), [task]);
  const [mode, setMode] = useState<'replay' | 'practice'>('replay');
  const [shown, setShown] = useState<readonly PieceState[]>(start);
  const [state, dispatch] = useReducer(boardReducer, start, createBoardState);
  const { play, playing } = usePlayback(1100);
  const result = validateTiling(task.target, state.pieces.map((p) => ({ shape: p.shape, pose: p.pose })));
  const correctPick: Pick = [solution.cut.a, solution.cut.b];

  return (
    <div className="test-review">
      <div className="toolbar" role="toolbar" aria-label={t.test.task(index + 1, TEST_TASKS.length)}>
        <button type="button" aria-pressed={mode === 'replay'} disabled={playing} onClick={() => { setMode('replay'); setShown(start); play([start, start, end], setShown); }}>{t.test.replay}</button>
        <button type="button" aria-pressed={mode === 'practice'} disabled={playing} onClick={() => setMode('practice')}>{t.test.practice}</button>
      </div>
      {mode === 'replay' ? (
        <>
          <p className="test-small">{t.test.replayNote}</p>
          <PieceBoard
            state={createBoardState(shown)}
            dispatch={noop}
            view={view}
            showGrid
            target={task.target}
            disabled
            label={t.test.replay}
            above={shown === start ? <><CutLine pick={pick} className={`review-cut is-user${isCorrect(task, pick) ? ' is-correct' : ''}`} /><CutLine pick={correctPick} className="review-cut is-correct-cut" /></> : null}
          />
          <p className="test-legend"><span className="swatch is-user" /> {t.test.yourCut} <span className="swatch is-correct-cut" /> {t.test.correctCut}</p>
        </>
      ) : (
        <>
          <p className="test-small">{t.test.practiceNote}</p>
          <PieceBoard state={state} dispatch={dispatch} view={view} showGrid target={task.target} label={t.test.practice} />
          <BoardToolbar state={state} dispatch={dispatch} showGrid onToggleGrid={noop} />
          {result.state === 'complete' && <p className="status is-success" role="status">{t.test.practiceDone}</p>}
        </>
      )}
    </div>
  );
}

function Results({ picks, elapsed, onRetake }: { picks: readonly Pick[]; elapsed: readonly number[]; onRetake: () => void }) {
  const [open, setOpen] = useState(0);
  const n = score(TEST_TASKS, picks);
  return (
    <section className="test-results">
      <div className="test-card">
        <h2>{t.test.resultsTitle}</h2>
        <p className={n ? 'test-score' : 'test-score is-zero'}>{t.test.score(n, TEST_TASKS.length)}</p>
        <p className="test-disclaimer">{t.test.disclaimer}</p>
        <ol className="test-list">
          {TEST_TASKS.map((task, i) => {
            const ok = isCorrect(task, picks[i]);
            return (
              <li key={task.id}>
                <button type="button" aria-pressed={open === i} onClick={() => setOpen(i)}>
                  <span>{t.test.task(i + 1, TEST_TASKS.length)}</span>
                  <span className={ok ? 'is-ok' : 'is-bad'}>{picks[i].length === 2 ? (ok ? t.test.correct : t.test.wrong) : t.test.noAnswer}</span>
                  <span>{t.test.seconds(elapsed[i])}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <button type="button" className="button-ghost" onClick={onRetake}>{t.test.retake}</button>
      </div>
      <Review key={open} task={TEST_TASKS[open]} index={open} pick={picks[open]} />
    </section>
  );
}

export function TestScreen() {
  const [s, dispatch] = useReducer(testReducer, TEST_TASKS.length, initialTest);
  const saved = useRef(false);

  useEffect(() => {
    const onVis = () => dispatch({ type: document.hidden ? 'hide' : 'show', now: performance.now() });
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (s.phase !== 'results') {
      saved.current = false;
      return;
    }
    if (saved.current) return;
    saved.current = true;
    saveResult({ at: new Date().toISOString(), score: score(TEST_TASKS, s.picks), total: TEST_TASKS.length, seconds: s.elapsed.map((ms) => Math.round(ms / 100) / 10) });
  }, [s.phase, s.picks, s.elapsed]);

  if (s.phase === 'intro') return <Intro onStart={() => dispatch({ type: 'start', now: performance.now() })} />;
  if (s.phase === 'results') return <Results picks={s.picks} elapsed={s.elapsed} onRetake={() => dispatch({ type: 'retake' })} />;

  const i = s.current;
  const task = TEST_TASKS[i];
  const pick = s.picks[i];
  const locked = s.locked[i];
  return (
    <section className="test-task">
      <nav className="test-steps" aria-label={t.aria.tasks}>
        {TEST_TASKS.map((task, j) => (
          <button key={task.id} type="button" aria-current={j === i ? 'step' : undefined} onClick={() => dispatch({ type: 'view', index: j, now: performance.now() })}>
            {j + 1}{s.locked[j] ? ` · ${t.test.submitted}` : ''}
          </button>
        ))}
      </nav>
      <h2>{t.test.task(i + 1, TEST_TASKS.length)}</h2>
      <p>{t.test.prompt(t.test.goal[task.targetKind])}</p>
      <CutPicker polygon={task.polygon} points={task.points} picks={pick} readOnly={locked} onPick={(node) => dispatch({ type: 'pick', node })} view={fitView([task.polygon], 1.2)} label={t.test.task(i + 1, TEST_TASKS.length)} />
      <div className="test-actions">
        <p className="test-chosen" aria-live="polite">{pick.length === 2 ? t.test.chosen(number(i, pick[0]), number(i, pick[1])) : t.test.chooseTwo}</p>
        {locked ? <p className="test-small">{t.test.lockedNote}</p> : <button type="button" className="button-primary" disabled={pick.length !== 2} onClick={() => dispatch({ type: 'submit', now: performance.now() })}>{t.test.submit}</button>}
      </div>
    </section>
  );
}
