import { useCallback, useEffect, useRef, useState } from 'react';
import type { PieceState } from './boardState';
import { interpolatePieces } from './interpolate';

export const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays a sequence of arrangements with requestAnimationFrame; jumps to the end under reduced motion. */
export function usePlayback(stepMs = 900) {
  const raf = useRef(0);
  const [playing, setPlaying] = useState(false);
  const finish = useRef<() => void>(() => {});

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setPlaying(false);
  }, []);

  const skip = useCallback(() => {
    cancelAnimationFrame(raf.current);
    finish.current();
    setPlaying(false);
  }, []);

  const play = useCallback(
    (frames: readonly (readonly PieceState[])[], onFrame: (p: PieceState[]) => void, onDone?: () => void) => {
      cancelAnimationFrame(raf.current);
      const last = frames[frames.length - 1];
      finish.current = () => {
        onFrame(interpolatePieces(last, last, 1));
        onDone?.();
      };
      if (frames.length < 2 || prefersReducedMotion()) {
        finish.current();
        return;
      }
      setPlaying(true);
      const start = performance.now();
      const tick = (now: number) => {
        // The rAF timestamp is the frame start and can precede `start`.
        const t = Math.max(0, (now - start) / stepMs);
        const i = Math.min(Math.floor(t), frames.length - 2);
        if (t >= frames.length - 1) {
          finish.current();
          setPlaying(false);
          return;
        }
        onFrame(interpolatePieces(frames[i], frames[i + 1], t - i));
        raf.current = requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [stepMs],
  );

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return { play, stop, skip, playing };
}
