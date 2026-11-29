import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../app/i18n';
import { type CutReason, boundaryNodes, evaluateCut } from '../geometry/cuts';
import { type Node, type Shape, toXY } from '../geometry/lattice';
import { Grid, Outline, ShapeCells, TargetLabel, type View } from './PieceBoard';
import { pointerToBoard } from './svg';

type Preview = { start: Node; end: Node | null; cursor: { x: number; y: number }; reason: CutReason | null };
const PICK_RADIUS = 0.6;
/** Minimum hit radius in screen pixels (44 px target). */
const MIN_HIT_PX = 22;
const parse = (k: string) => k.split(',').map(Number) as unknown as Node;

interface Props {
  shape: Shape;
  view: View;
  showGrid: boolean;
  onCut: (a: Node, b: Node) => void;
  disabled?: boolean;
  /** Cut to highlight as a hint; it is only drawn, never applied. */
  hint?: { a: Node; b: Node } | null;
  target?: Shape;
  label: string;
  targetLabel?: string;
}

export function CutBoard({ shape, view, showGrid, onCut, disabled, hint, target, label, targetLabel }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState<string>(t.cut.start);
  const [keyStart, setKeyStart] = useState<Node | null>(null);
  const activePointer = useRef<number | null>(null);
  const nodes = [...boundaryNodes(shape)].map(parse);
  const [pxPerUnit, setPxPerUnit] = useState(Infinity);
  useLayoutEffect(() => {
    const svg = svgRef.current!;
    const measure = () => setPxPerUnit(svg.getScreenCTM()?.a || Infinity);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [view.w]);
  const hitR = Math.max(0.45, MIN_HIT_PX / pxPerUnit);

  const nearest = (p: { x: number; y: number }): Node | null => {
    let best: Node | null = null;
    let bd = Math.max(PICK_RADIUS, hitR);
    for (const n of nodes) {
      const q = toXY(n);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  };

  const verdict = (a: Node, b: Node | null) => (b && (a[0] !== b[0] || a[1] !== b[1]) ? evaluateCut(shape, a, b) : null);

  const update = (start: Node, p: { x: number; y: number }) => {
    const end = nearest(p);
    const r = verdict(start, end);
    setPreview({ start, end, cursor: p, reason: r && !r.ok ? r.reason : null });
    setMessage(!end || !r ? t.cut.dragging : r.ok ? t.cut.valid : t.cutReason[r.reason]);
  };

  const onKey = (n: Node) => {
    if (!keyStart) {
      setKeyStart(n);
      setMessage(t.cut.keyStart);
      return;
    }
    setKeyStart(null);
    const r = verdict(keyStart, n);
    if (r?.ok) onCut(keyStart, n);
    else setMessage(r ? t.cut.rejected + t.cutReason[r.reason] : t.cut.start);
  };

  const a = preview && toXY(preview.start);
  const b = preview && (preview.end ? toXY(preview.end) : preview.cursor);
  const valid = !!preview && !!preview.end && !preview.reason && !!verdict(preview.start, preview.end)?.ok;

  return (
    <>
      <svg ref={svgRef} className="board" style={{ '--ar': view.w / view.h, '--uh': view.h } as CSSProperties} viewBox={`${view.x} ${-(view.y + view.h)} ${view.w} ${view.h}`} role="group" aria-label={label}>
        <rect className="board-bg" x={view.x} y={-(view.y + view.h)} width={view.w} height={view.h} />
        {showGrid && <Grid view={view} />}
        {target && <ShapeCells shape={target} className="board-target" />}
        {target && targetLabel && <TargetLabel shape={target} text={targetLabel} />}
        <g className="piece" style={{ fill: 'var(--piece-teal)' }}>
          <ShapeCells shape={shape} />
          <Outline shape={shape} />
        </g>
        {hint && <line className="cut-hint" x1={toXY(hint.a).x} y1={-toXY(hint.a).y} x2={toXY(hint.b).x} y2={-toXY(hint.b).y} />}
        {preview && a && b && <line className={`cut-line ${valid ? 'is-valid' : 'is-invalid'}`} x1={a.x} y1={-a.y} x2={b.x} y2={-b.y} />}
        {nodes.map((n, i) => {
          const q = toXY(n);
          const key = `${n[0]},${n[1]}`;
          const picked = keyStart && key === `${keyStart[0]},${keyStart[1]}`;
          const active = picked || (preview && (key === `${preview.start[0]},${preview.start[1]}` || (preview.end && key === `${preview.end[0]},${preview.end[1]}`)));
          return (
            <g
              key={key}
              className="cut-point"
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-label={t.cut.node(i + 1)}
              aria-pressed={!!picked}
              onKeyDown={(e) => {
                if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onKey(n);
                }
              }}
            >
              <circle className={`cut-node${active ? ' is-active' : ''}`} cx={q.x} cy={-q.y} r={active ? 0.2 : 0.12} />
              {!disabled && (
                <circle
                  className="cut-hit"
                  cx={q.x}
                  cy={-q.y}
                  r={hitR}
                  onPointerDown={(e) => {
                    if (activePointer.current !== null) return;
                    activePointer.current = e.pointerId;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    // Hit areas overlap on small screens, so start from the node nearest to the pointer.
                    const p = pointerToBoard(svgRef.current!, e);
                    update(nearest(p) ?? n, p);
                  }}
                  onPointerMove={(e) => {
                    if (e.pointerId === activePointer.current && preview) update(preview.start, pointerToBoard(svgRef.current!, e));
                  }}
                  onPointerUp={(e) => {
                    if (e.pointerId !== activePointer.current) return;
                    activePointer.current = null;
                    if (!preview) return;
                    const r = verdict(preview.start, preview.end);
                    if (r?.ok && preview.end) onCut(preview.start, preview.end);
                    else if (r && !r.ok) setMessage(t.cut.rejected + t.cutReason[r.reason]);
                    else setMessage(t.cut.start);
                    setPreview(null);
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }}
                  onPointerCancel={(e) => {
                    if (e.pointerId !== activePointer.current) return;
                    activePointer.current = null;
                    setPreview(null);
                    setMessage(t.cut.start);
                  }}
                />
              )}
            </g>
          );
        })}
      </svg>
      <p className="cut-message" role="status" aria-live="polite">{message}</p>
    </>
  );
}
