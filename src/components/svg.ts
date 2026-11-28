import type { PointerEvent as RPointerEvent } from 'react';

/** Pointer position in board coordinates (y up), correct at any viewport size or zoom. */
export function pointerToBoard(svg: SVGSVGElement, e: RPointerEvent): { x: number; y: number } {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
  return { x: p.x, y: -p.y };
}
