import { useEffect, useRef, useState } from "react";
import { GamePanel } from "./GamePanel";
import {
  MEMORY_PAIR_COUNT,
  createMemoryGame,
  flipMemoryCard,
  hideMemoryMismatch,
} from "../services/memory";

const CARD_INDEXES = Array.from({ length: MEMORY_PAIR_COUNT * 2 }, (_, index) => index);
const REVEAL_MS = 850;

export default function MemoryGame() {
  const [game, setGame] = useState<ReturnType<typeof createMemoryGame> | null>(null);
  const firstCard = useRef<HTMLButtonElement>(null);
  const pairCount = game?.matched.length ?? 0;
  const mismatch = game?.flipped.length === 2;

  useEffect(() => {
    if (!game || game.flipped.length !== 2) return;
    const timer = window.setTimeout(() => {
      setGame((current) => current === game ? hideMemoryMismatch(game) : current);
    }, REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [game]);

  function startGame() {
    setGame(createMemoryGame(Math.random));
    firstCard.current?.focus();
  }

  return (
    <GamePanel
      title="Memory"
      gameId="memory"
      score={game?.score ?? 0}
      onStart={startGame}
      hasStarted={game !== null}
      instructions="Flip cards to match their codes. Pairs earn up to 100 points each. Misses reduce the next pair’s value."
    >
      <div aria-label="Memory cards" role="group" className="mx-auto grid w-full max-w-64 grid-cols-4 gap-2">
        {CARD_INDEXES.map((index) => {
          const code = game?.cards[index];
          const matched = code !== undefined && game?.matched.includes(code);
          const faceUp = matched || game?.flipped.some((cardIndex) => cardIndex === index);
          const unavailable = !game || Boolean(faceUp) || mismatch;
          let appearance = "border-emerald-300/35 bg-emerald-950/70 text-emerald-100";
          if (matched) appearance = "border-emerald-400/40 bg-[#07170d] text-[var(--accent)]";
          else if (faceUp) appearance = "border-emerald-200/75 bg-emerald-100 text-emerald-950";
          else if (!unavailable) appearance += " hover:border-emerald-300 hover:bg-emerald-900/70";

          return (
            <button
              ref={index === 0 ? firstCard : undefined}
              type="button"
              key={index}
              tabIndex={game ? 0 : -1}
              aria-disabled={unavailable}
              aria-label={`Card ${index + 1}, ${faceUp ? code : "face down"}${matched ? ", matched" : ""}`}
              className={`aspect-square min-h-11 rounded-md border font-mono text-base font-semibold ${appearance}`}
              onClick={() => setGame((current) => current && flipMemoryCard(current, index))}
            >
              {faceUp ? code : "?"}
            </button>
          );
        })}
      </div>
      <p role="status" className="flex min-h-11 items-center font-mono text-xs text-[#a8c3b1]">
        {pairCount === MEMORY_PAIR_COUNT
          ? "All pairs matched. You win!"
          : `${mismatch ? "No match. " : ""}${pairCount}/${MEMORY_PAIR_COUNT} pairs matched.`}
      </p>
    </GamePanel>
  );
}
