import type { ReactNode } from "react";

import type { GameId } from "../types/arcade";
import { useBestScore } from "../hooks/useBestScore";

type GamePanelProps = {
  title: string;
  gameId: GameId;
  score: number;
  scoreUnit?: string;
  recordScore?: number;
  onStart: () => void;
  hasStarted: boolean;
  instructions: string;
  children: ReactNode;
};

export function GamePanel({
  title,
  gameId,
  score,
  scoreUnit,
  recordScore = score,
  onStart,
  hasStarted,
  instructions,
  children,
}: GamePanelProps) {
  const { best, storageAvailable } = useBestScore(gameId, recordScore);
  const headingId = `arcade-${gameId}-title`;
  const startLabel = hasStarted ? "Restart" : "Start";

  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--panel)] shadow-lg"
    >
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--line)] bg-emerald-950/40 px-4 py-3 sm:px-6">
        <h3 id={headingId} className="font-display text-xl font-semibold text-emerald-50">{title}</h3>
        <dl className="flex gap-4 font-mono text-xs tabular-nums">
          <div>
            <dt className="text-[var(--muted)]">Score</dt>
            <dd className="text-[var(--accent)]">{score}{scoreUnit && ` ${scoreUnit}`}</dd>
          </div>
          <div>
            <dt className="text-[var(--muted)]">Best</dt>
            <dd className="text-[var(--accent-soft)]">{best}{scoreUnit && ` ${scoreUnit}`}</dd>
          </div>
        </dl>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            className="button button-primary button-small !min-h-[44px]"
            aria-label={`${startLabel} ${title}`}
            onClick={onStart}
          >
            {startLabel}
          </button>
          <p className="text-sm leading-relaxed text-[#a8c3b1]">{instructions}</p>
        </div>
        {!storageAvailable && (
          <p role="status" className="text-xs text-[var(--muted)]">Best score is saved for this visit only.</p>
        )}
        {children}
      </div>
    </article>
  );
}
