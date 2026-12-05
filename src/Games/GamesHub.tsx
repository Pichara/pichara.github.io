import { useEffect } from "react";

import { li as MotionListItem } from "motion/react-m";
import { Link } from "react-router-dom";

import cover from "../assets/project-games.svg";
import { GAMES, GAME_ORDER } from "./catalog";
import { getGameRecord } from "./services/scores";

export default function GamesHub() {
  useEffect(() => {
    const previous = document.title;
    document.title = "Games | Pichara.io";
    return () => { document.title = previous; };
  }, []);

  const records = GAME_ORDER.map((id) => ({ game: GAMES[id], ...getGameRecord(id) }));

  return (
    <>
      <nav aria-label="Games navigation" className="flex items-center justify-between gap-3 border-b border-emerald-300/15 pb-4">
        <Link to="/#projects" className="games-back"><span aria-hidden="true">←</span> Back to Projects</Link>
        <Link to="/" className="games-wordmark">Pichara.io</Link>
      </nav>
      <header className="games-hero relative my-6 grid overflow-hidden rounded-[1.25rem] border border-emerald-300/25 md:my-8 md:grid-cols-[.9fr_1.1fr]">
        <div className="relative z-[1] self-center px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
          <h1 className="font-display text-[clamp(4rem,10vw,7.5rem)] font-bold leading-[.9] tracking-[-.08em] text-emerald-50">Games</h1>
          <p className="mt-5 max-w-[30ch] text-base leading-relaxed text-emerald-100/75 sm:text-lg">Five browser games. Pick one and beat your best.</p>
        </div>
        <img src={cover} alt="" fetchPriority="high" className="h-36 w-full object-cover object-[50%_53%] sm:h-48 md:h-full md:max-h-[19rem]" />
      </header>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6 xl:gap-4" aria-label="Choose a game">
        {records.map(({ game, best }, index) => (
          <MotionListItem
            key={game.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: .22, delay: index * .035 }}
            className={`games-catalog-card ${index < 2 ? "xl:col-span-3" : "xl:col-span-2"}`}
          >
            <div className="flex items-start gap-4">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round" className="games-icon">
                <path d={game.icon} />
              </svg>
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-bold tracking-tight">{game.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-emerald-100/70">{game.description}</p>
              </div>
            </div>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-emerald-300/15 pt-3">
              <dl className="font-mono text-xs tabular-nums">
                <dt className="text-emerald-100/65">Best</dt>
                <dd className="mt-0.5 text-[var(--accent)]">{best.toLocaleString()} {game.unit}</dd>
              </dl>
              <Link to={`/Games/${game.id}`} aria-label={`Play ${game.title}`} className="games-button">
                Play <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </MotionListItem>
        ))}
      </ul>
      {records.some(({ storageAvailable }) => !storageAvailable) && (
        <p role="status" className="mt-4 text-sm text-emerald-100/75">Best scores are saved for this visit only.</p>
      )}
    </>
  );
}
