import { useMemo, useReducer, useState } from 'react';
import { t } from '../../app/i18n';
import { BoardToolbar, PieceBoard, type View } from '../../components/PieceBoard';
import { type PieceState, boardReducer, createBoardState, pieceAt } from '../../components/boardState';
import { LESSON_PUZZLE } from '../../tasks/puzzles';
import { usePlayback } from '../../components/usePlayback';
import { parallelogram, toXY, triangle } from '../../geometry/lattice';
import { freeCentre } from '../../geometry/snap';
import { coverage } from './coverage';
import { LESSON_CUT, LESSON_STEPS, LESSON_TARGET, PRACTICE_START } from './steps';
import './learning.css';

const VIEW: View = { x: -2.4, y: -3.4, w: 9, h: 6.6 };
const noop = () => {};
const WHOLE = pieceAt('W', LESSON_PUZZLE.source, { k: 0, dq: 0, dr: 0 });

function Counts({ pieces, show }: { pieces: readonly PieceState[]; show: boolean }) {
  if (!show) return null;
  return (
    <>
      {pieces.map((p) => {
        const c = freeCentre(p.shape, p.free);
        return (
          <text key={p.id} className="count-label" x={c.x} y={-c.y} textAnchor="middle" dominantBaseline="central">
            {p.shape.size}
          </text>
        );
      })}
    </>
  );
}

function Demo({ grid }: { grid: boolean }) {
  const [step, setStep] = useState(0);
  const [pieces, setPieces] = useState<readonly PieceState[]>(LESSON_STEPS[0].pieces);
  const { play, skip, playing } = usePlayback();
  const s = LESSON_STEPS[step];

  const goTo = (next: number) => {
    const target = LESSON_STEPS[next];
    play([pieces, target.pieces], (p) => setPieces(p));
    setStep(next);
  };
  const playAll = () => {
    setStep(0);
    play(LESSON_STEPS.map((x) => x.pieces), (p) => setPieces(p), () => setStep(LESSON_STEPS.length - 1));
  };

  const whole = !s.split && !s.showCut && !playing;
  const shown = whole ? [WHOLE] : pieces.map((p) => ({ ...p, color: s.split ? p.color : 0 }));
  const a = toXY(LESSON_CUT.a);
  const b = toXY(LESSON_CUT.b);
  const sizes = shown.map((p) => p.shape.size).sort((x, y) => x - y);

  return (
    <div className="lesson-demo">
      <p className="lesson-note">{t.lesson.demoNote}</p>
      <PieceBoard
        state={createBoardState(shown)}
        dispatch={noop}
        view={VIEW}
        showGrid={grid}
        disabled
        label={t.lesson.tabDemo}
        above={
          <>
            {s.showCut && <line className="cut-line is-valid" x1={a.x} y1={-a.y} x2={b.x} y2={-b.y} />}
            <Counts pieces={shown} show={grid && s.split} />
          </>
        }
      />
      <div className="lesson-step" aria-live="polite">
        <p className="lesson-step-index">{t.lesson.step(step + 1, LESSON_STEPS.length)}</p>
        <h2>{t.lesson.steps[step].title}</h2>
        <p>{t.lesson.steps[step].text}</p>
        {grid && <p className="lesson-count">{s.split ? t.lesson.sum(sizes[0], sizes[1]) : t.lesson.whole(16)}</p>}
      </div>
      <div className="toolbar" role="toolbar" aria-label={t.aria.lessonControls}>
        <button type="button" disabled={step === 0 || playing} onClick={() => goTo(step - 1)}>{t.lesson.prev}</button>
        <button type="button" className="primary" disabled={step === LESSON_STEPS.length - 1 || playing} onClick={() => goTo(step + 1)}>{t.lesson.next}</button>
        <button type="button" disabled={playing} onClick={playAll}>{t.lesson.playAll}</button>
        {playing && <button type="button" onClick={skip}>{t.lesson.skip}</button>}
        <button type="button" disabled={playing} onClick={() => { setStep(0); setPieces(LESSON_STEPS[0].pieces); }}>{t.lesson.restart}</button>
      </div>
    </div>
  );
}

function Practice({ grid, onToggleGrid }: { grid: boolean; onToggleGrid: () => void }) {
  const [state, dispatch] = useReducer(boardReducer, PRACTICE_START, createBoardState);
  const c = useMemo(() => coverage(state.pieces), [state.pieces]);
  const note = c.free ? t.lesson.noteFree : c.overlap ? t.lesson.noteOverlap : !c.connected ? t.lesson.noteApart : c.matches(triangle(4)) ? t.lesson.noteTriangle : c.matches(parallelogram(4, 2)) ? t.lesson.noteParallelogram : t.lesson.noteOther;
  return (
    <div className="lesson-practice">
      <p className="lesson-note">{t.lesson.practiceNote}</p>
      <PieceBoard state={state} dispatch={dispatch} view={VIEW} showGrid={grid} target={LESSON_TARGET} label={t.lesson.tabPractice} above={<Counts pieces={state.pieces} show={grid} />} />
      <BoardToolbar state={state} dispatch={dispatch} showGrid={grid} onToggleGrid={onToggleGrid} />
      <div className={`lesson-live${c.overlap ? ' is-warning' : ''}`} role="status" aria-live="polite">
        <p className="lesson-count">{c.free ? t.lesson.sum(4, 12) : t.lesson.covered(c.covered)}</p>
        <p>{note}</p>
      </div>
    </div>
  );
}

export function LessonScreen() {
  const [tab, setTab] = useState<'demo' | 'practice'>('demo');
  const [grid, setGrid] = useState(true);
  return (
    <div className="lesson">
      <div className="lesson-tabs" role="group" aria-label={t.aria.lessonMode}>
        <button type="button" aria-pressed={tab === 'demo'} onClick={() => setTab('demo')}>{t.lesson.tabDemo}</button>
        <button type="button" aria-pressed={tab === 'practice'} onClick={() => setTab('practice')}>{t.lesson.tabPractice}</button>
        {tab === 'demo' && <button type="button" className="grid-toggle" aria-pressed={grid} onClick={() => setGrid((g) => !g)}>{t.controls.grid}</button>}
      </div>
      <div className="lesson-body">
        <div className="lesson-main">
          <div hidden={tab !== 'demo'}><Demo grid={grid} /></div>
          <div hidden={tab !== 'practice'}><Practice grid={grid} onToggleGrid={() => setGrid((g) => !g)} /></div>
        </div>
        <aside className="lesson-principle">
          <h2>{t.lesson.principleTitle}</h2>
          <p>{t.lesson.principle}</p>
        </aside>
      </div>
    </div>
  );
}
