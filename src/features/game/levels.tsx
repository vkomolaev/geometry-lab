import { useState } from 'react';
import { type LevelProgress, loadProgress, saveProgress } from '../../analytics/levelProgress';
import { t } from '../../app/i18n';

/** Current level and completed marks of one game, persisted under `key`. */
export function useLevelProgress<L extends { id: string }>(key: string, levels: readonly L[]) {
  const [progress, setProgress] = useState(() => loadProgress(key, levels));
  const update = (p: LevelProgress) => {
    setProgress(p);
    saveProgress(key, p);
  };
  const index = levels.findIndex((l) => l.id === progress.current);
  const open = (id: string) => update({ ...progress, current: id });
  const next = levels[index + 1];
  return {
    progress,
    level: levels[index],
    open,
    markDone: () => !progress.done.includes(progress.current) && update({ ...progress, done: [...progress.done, progress.current] }),
    onNext: next && (() => open(next.id)),
  };
}

export function LevelBar({ levels, progress, onOpen }: { levels: readonly { id: string }[]; progress: LevelProgress; onOpen: (id: string) => void }) {
  const index = levels.findIndex((l) => l.id === progress.current);
  return (
    <div className="puzzle-picker" role="group" aria-label={t.aria.puzzle}>
      <strong className="level-title">{t.game.levelOf(index + 1, levels.length)}</strong>
      {levels.map((l, i) => {
        const done = progress.done.includes(l.id);
        return (
          <button key={l.id} type="button" aria-pressed={i === index} aria-label={done ? `${t.game.levelChip(i + 1)}, ${t.game.levelDone}` : t.game.levelChip(i + 1)} onClick={() => onOpen(l.id)}>
            {i + 1}{done && <span aria-hidden="true"> ✓</span>}
          </button>
        );
      })}
    </div>
  );
}
