import { type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode, useLayoutEffect, useRef } from 'react';
import { cellsByEdge } from '../geometry/cuts';
import { type Cell, type Shape, toXY } from '../geometry/lattice';
import { centroid, freeAroundCentre, freeCentre } from '../geometry/snap';
import { t } from '../app/i18n';
import { pointerToBoard } from './svg';
import { type BoardAction, type BoardState, type PieceState } from './boardState';

export interface View {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const COLORS = ['--piece-teal', '--piece-blue', '--piece-amber', '--piece-violet'];
const sv = (n: { x: number; y: number }) => `${n.x},${-n.y}`;
const cellPoints = (c: Cell) => c.nodes.map((n) => sv(toXY(n))).join(' ');

export function Grid({ view }: { view: View }) {
  const lines: ReactNode[] = [];
  const span = Math.ceil(Math.max(view.w, view.h) * 1.2) + 4;
  const h = Math.sqrt(3) / 2;
  for (let i = -span; i <= span; i++) {
    lines.push(<line key={`h${i}`} x1={-span * 2} x2={span * 2} y1={-i * h} y2={-i * h} />);
    lines.push(<line key={`a${i}`} x1={i - span} y1={span * 2 * h} x2={i + span} y2={-span * 2 * h} />);
    lines.push(<line key={`b${i}`} x1={i + span} y1={span * 2 * h} x2={i - span} y2={-span * 2 * h} />);
  }
  return <g className="board-grid" pointerEvents="none">{lines}</g>;
}

export function ShapeCells({ shape, className }: { shape: Shape; className?: string }) {
  return (
    <g className={className}>
      {[...shape.values()].map((c) => <polygon key={c.id} points={cellPoints(c)} />)}
    </g>
  );
}

/** Caption centred just above a shape. */
export function TargetLabel({ shape, text }: { shape: Shape; text: string }) {
  const pts = [...shape.values()].flatMap((c) => c.nodes.map(toXY));
  const x = (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2;
  const y = Math.max(...pts.map((p) => p.y)) + 0.45;
  return <text className="target-label" x={x} y={-y} textAnchor="middle">{text}</text>;
}

export function Outline({ shape }: { shape: Shape }) {
  let d = '';
  for (const [e, ids] of cellsByEdge(shape)) {
    if (ids.length !== 1) continue;
    const [a, b] = e.split('~').map((k) => toXY(k.split(',').map(Number) as unknown as [number, number]));
    d += `M${a.x} ${-a.y}L${b.x} ${-b.y}`;
  }
  // One path, so overlapping segment caps do not darken the joints.
  return <g className="piece-outline" pointerEvents="none"><path d={d} /></g>;
}

type Drag =
  | { kind: 'move'; id: string; pointerId: number; dx: number; dy: number }
  | { kind: 'rotate'; id: string; pointerId: number; centre: { x: number; y: number }; startPointer: number; startAngle: number };

interface Props {
  state: BoardState;
  dispatch: (a: BoardAction) => void;
  view: View;
  showGrid: boolean;
  /** Faint target silhouette drawn behind the pieces. */
  target?: Shape;
  /** Extra layers drawn under the pieces (for example the cut preview). */
  below?: ReactNode;
  /** Layers drawn over the pieces, without pointer events. */
  above?: ReactNode;
  disabled?: boolean;
  label: string;
  /** Caption shown above the target silhouette. */
  targetLabel?: string;
}

export function PieceBoard({ state, dispatch, view, showGrid, target, below, above, disabled, label, targetLabel }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const captured = useRef<Element | null>(null);

  // Bringing the grabbed piece to the front moves its DOM node, which drops pointer capture.
  useLayoutEffect(() => {
    const d = drag.current;
    const el = captured.current;
    if (d && el?.isConnected && !el.hasPointerCapture(d.pointerId)) el.setPointerCapture(d.pointerId);
  }, [state.pieces]);

  const toBoard = (e: RPointerEvent) => pointerToBoard(svgRef.current!, e);

  const startMove = (e: RPointerEvent<SVGGElement>, p: PieceState) => {
    if (disabled || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    captured.current = e.currentTarget;
    const b = toBoard(e);
    drag.current = { kind: 'move', id: p.id, pointerId: e.pointerId, dx: b.x - p.free.x, dy: b.y - p.free.y };
    dispatch({ type: 'grab', id: p.id });
  };

  const startRotate = (e: RPointerEvent<SVGGElement>, p: PieceState) => {
    if (disabled || drag.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    captured.current = e.currentTarget;
    const b = toBoard(e);
    const centre = freeCentre(p.shape, p.free);
    drag.current = { kind: 'rotate', id: p.id, pointerId: e.pointerId, centre, startPointer: Math.atan2(b.y - centre.y, b.x - centre.x), startAngle: p.free.angle };
    dispatch({ type: 'grab', id: p.id });
  };

  const onMove = (e: RPointerEvent<SVGGElement>, p: PieceState) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId || d.id !== p.id) return;
    const b = toBoard(e);
    if (d.kind === 'move') {
      dispatch({ type: 'move', id: d.id, free: { angle: p.free.angle, x: b.x - d.dx, y: b.y - d.dy } });
    } else {
      const now = Math.atan2(b.y - d.centre.y, b.x - d.centre.x);
      const angle = d.startAngle + ((now - d.startPointer) * 180) / Math.PI;
      dispatch({ type: 'move', id: d.id, free: freeAroundCentre(p.shape, angle, d.centre) });
    }
  };

  const end = (e: RPointerEvent<SVGGElement>, p: PieceState) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    captured.current = null;
    dispatch({ type: 'release', id: p.id });
  };

  return (
    <svg
      ref={svgRef}
      className="board"
      style={{ '--ar': view.w / view.h, '--uh': view.h } as CSSProperties}
      viewBox={`${view.x} ${-(view.y + view.h)} ${view.w} ${view.h}`}
      role="group"
      aria-label={label}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget || (e.target as Element).classList.contains('board-bg')) dispatch({ type: 'select', id: null });
      }}
    >
      <rect className="board-bg" x={view.x} y={-(view.y + view.h)} width={view.w} height={view.h} />
      {showGrid && <Grid view={view} />}
      {target && <ShapeCells shape={target} className="board-target" />}
      {target && targetLabel && <TargetLabel shape={target} text={targetLabel} />}
      {below}
      {state.pieces.map((p) => {
        const c = centroid(p.shape);
        const radius = Math.max(...[...p.shape.values()].flatMap((cell) => cell.nodes.map((n) => Math.hypot(toXY(n).x - c.x, toXY(n).y - c.y)))) + 0.7;
        const handle = { x: 0, y: radius };
        const selected = state.selected === p.id;
        return (
          <g
            key={p.id}
            className={`piece${selected ? ' is-selected' : ''}${p.pose ? '' : ' is-free'}`}
            style={{ fill: `var(${COLORS[p.color % COLORS.length]})` }}
            transform={`translate(${p.free.x} ${-p.free.y}) rotate(${-p.free.angle})`}
          >
            <g
              className="piece-body"
              tabIndex={disabled ? -1 : 0}
              role="button"
              aria-label={t.aria.piece(p.id)}
              aria-pressed={selected}
              onPointerDown={(e) => startMove(e, p)}
              onPointerMove={(e) => onMove(e, p)}
              onPointerUp={(e) => end(e, p)}
              onPointerCancel={(e) => end(e, p)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  dispatch({ type: 'select', id: p.id });
                }
              }}
            >
              <ShapeCells shape={p.shape} />
              <Outline shape={p.shape} />
            </g>
            {selected && !disabled && (
              <g
                className="rotate-handle"
                onPointerDown={(e) => startRotate(e, p)}
                onPointerMove={(e) => onMove(e, p)}
                onPointerUp={(e) => end(e, p)}
                onPointerCancel={(e) => end(e, p)}
              >
                <line x1={c.x} y1={-c.y} x2={c.x + handle.x} y2={-(c.y + handle.y)} />
                <circle cx={c.x + handle.x} cy={-(c.y + handle.y)} r={0.38} />
              </g>
            )}
          </g>
        );
      })}
      {above && <g pointerEvents="none">{above}</g>}
    </svg>
  );
}

interface ToolbarProps {
  state: BoardState;
  dispatch: (a: BoardAction) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  /** Overrides for screens whose undo/reset reach beyond the board (for example the cut step). */
  canUndo?: boolean;
  onUndo?: () => void;
  onReset?: () => void;
  /** Buttons placed before the rotate controls. */
  children?: ReactNode;
  /** Buttons placed after the shared controls. */
  after?: ReactNode;
}

export function BoardToolbar({ state, dispatch, showGrid, onToggleGrid, canUndo, onUndo, onReset, children, after }: ToolbarProps) {
  const sel = state.selected;
  return (
    <div className="toolbar" role="toolbar" aria-label={t.aria.tools}>
      {children}
      <button type="button" disabled={!sel} onClick={() => sel && dispatch({ type: 'rotate', id: sel, steps: 1 })} aria-label={t.aria.rotateLeft}>↺ {t.controls.rotate}</button>
      <button type="button" disabled={!sel} onClick={() => sel && dispatch({ type: 'rotate', id: sel, steps: -1 })} aria-label={t.aria.rotateRight}>{t.controls.rotate} ↻</button>
      <button type="button" aria-pressed={showGrid} onClick={onToggleGrid}>{t.controls.grid}</button>
      <button type="button" disabled={!(canUndo ?? state.history.length > 0)} onClick={onUndo ?? (() => dispatch({ type: 'undo' }))}>{t.controls.undo}</button>
      {after}
      <button type="button" onClick={onReset ?? (() => dispatch({ type: 'reset' }))}>{t.controls.reset}</button>
    </div>
  );
}
