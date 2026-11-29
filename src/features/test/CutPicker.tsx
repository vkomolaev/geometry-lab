import type { CSSProperties } from 'react';
import { t } from '../../app/i18n';
import { Outline, type View } from '../../components/PieceBoard';
import { type Node, type Shape, toXY } from '../../geometry/lattice';
import { labelPositions } from './labels';

interface Props {
  polygon: Shape;
  points: readonly Node[];
  picks: readonly Node[];
  onPick: (n: Node) => void;
  readOnly: boolean;
  view: View;
  label: string;
}

const same = (a: Node, b: Node) => a[0] === b[0] && a[1] === b[1];

/** Mental-imagination view: outline and numbered points only, no grid and no movable pieces. */
export function CutPicker({ polygon, points, picks, onPick, readOnly, view, label }: Props) {
  const labels = labelPositions(polygon, points);
  const line = picks.length === 2 ? picks.map(toXY) : null;
  return (
    <svg className="board picker" style={{ '--ar': view.w / view.h, '--uh': view.h } as CSSProperties} viewBox={`${view.x} ${-(view.y + view.h)} ${view.w} ${view.h}`} role="group" aria-label={label}>
      <g className="picker-shape">
        {[...polygon.values()].map((cell) => <polygon key={cell.id} points={cell.nodes.map((n) => `${toXY(n).x},${-toXY(n).y}`).join(' ')} />)}
      </g>
      <Outline shape={polygon} />
      {line && <line className="picker-cut" x1={line[0].x} y1={-line[0].y} x2={line[1].x} y2={-line[1].y} />}
      {points.map((n, i) => {
        const p = toXY(n);
        const { x: lx, y: ly } = labels[i];
        const on = picks.some((q) => same(q, n));
        return (
          <g
            key={`${n[0]},${n[1]}`}
            className={`picker-point${on ? ' is-on' : ''}`}
            role="button"
            tabIndex={readOnly ? -1 : 0}
            aria-label={t.test.point(i + 1)}
            aria-pressed={on}
            aria-disabled={readOnly}
            onClick={() => !readOnly && onPick(n)}
            onKeyDown={(e) => {
              if (!readOnly && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onPick(n);
              }
            }}
          >
            <circle className="picker-hit" cx={p.x} cy={-p.y} r={0.5} />
            <circle className="picker-dot" cx={p.x} cy={-p.y} r={on ? 0.2 : 0.14} />
            <text x={lx} y={-ly} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}
