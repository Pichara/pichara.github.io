import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

import { AnimatePresence } from "motion/react";
import { Link } from "react-router-dom";

import type { GameId, GameStatus } from "../types/game";
import { useBestScore } from "../hooks/useBestScore";
import GameOverlay from "./GameOverlay";
import { GAMES } from "../catalog";

type GamePageProps = {
  gameId: GameId;
  score: number;
  recordScore?: number;
  status: GameStatus;
  onRestart: () => void;
  instructions: ReactNode;
  stats?: ReactNode;
  result?: ReactNode;
  children: ReactNode;
};

export default function GamePage({ gameId, score, recordScore = score, status, onRestart, instructions, stats, result, children }: GamePageProps) {
  const game = GAMES[gameId];
  const { best, storageAvailable, isNewBest } = useBestScore(gameId, recordScore);
  const outcome = status === "won" || status === "lost" || status === "complete";
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.title;
    document.title = `${game.title} | Pichara Games`;
    return () => { document.title = previous; };
  }, [game.title]);

  useLayoutEffect(() => {
    if (boardRef.current) boardRef.current.inert = outcome;
  }, [outcome]);

  function restart() {
    if (boardRef.current) boardRef.current.inert = false;
    onRestart();
  }

  return (
    <>
      <nav aria-label={`${game.title} navigation`} className="flex items-center justify-between gap-3 border-b border-emerald-300/15 pb-4">
        <Link to="/Games" className="games-back"><span aria-hidden="true">←</span> All games</Link>
        <Link to="/" className="games-wordmark">Pichara.io</Link>
      </nav>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-5 sm:py-7">
        <h1 className="font-display text-4xl font-bold leading-none tracking-[-.06em] sm:text-6xl">{game.title}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <dl className="games-scoreboard" aria-label="Scores">
            <div><dt>Score</dt><dd>{score.toLocaleString()} <span>{game.unit}</span></dd></div>
            <div><dt>Best</dt><dd>{best.toLocaleString()} <span>{game.unit}</span></dd></div>
          </dl>
          {status !== "ready" && <button type="button" className="games-control" onClick={restart}>Restart</button>}
        </div>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:gap-5">
        <div className="games-stage" data-status={status}>
          <div ref={boardRef} className="games-play-area min-w-0 w-full">{children}</div>
          <AnimatePresence>
            {(status === "ready" || outcome) && (
              <GameOverlay key={status} status={status} title={game.title} onRestart={restart} result={result} score={score} best={best} isNewBest={isNewBest} unit={game.unit} />
            )}
          </AnimatePresence>
        </div>
        <aside aria-label="Game information" className="games-sidebar">
          {stats && <div className="games-sidebar-stats">{stats}</div>}
          <div className="p-4 sm:p-5">
            <h2 className="mb-3 font-display text-lg font-semibold">How to play</h2>
            <div className="space-y-3 text-sm leading-relaxed text-emerald-100/75">{instructions}</div>
            {!storageAvailable && <p role="status" className="mt-4 text-xs text-emerald-100/75">Best scores are saved for this visit only.</p>}
          </div>
        </aside>
      </div>
    </>
  );
}
