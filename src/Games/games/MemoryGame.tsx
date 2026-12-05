import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

import type { MemoryCode } from "../services/memory";
import { useMemoryRound } from "../hooks/useMemoryRound";
import GameBurst from "../components/GameBurst";
import GamePage from "../components/GamePage";
import { MEMORY_PAIR_COUNT } from "../services/memory";
import "./memory.css";

const COLUMNS = 4;
const SYMBOLS: Record<MemoryCode, { glyph: string; label: string }> = {
  "01": { glyph: "◈", label: "Diamond" },
  "1A": { glyph: "✦", label: "Star" },
  "2B": { glyph: "◎", label: "Orbit" },
  "3C": { glyph: "▲", label: "Triangle" },
  "4D": { glyph: "▣", label: "Square" },
  "5E": { glyph: "ϟ", label: "Bolt" },
  "6F": { glyph: "⬢", label: "Hexagon" },
  "70": { glyph: "✚", label: "Cross" },
};

const CARD_MOVES = new Map<string, number>([
  ["ArrowRight", 1], ["ArrowLeft", -1], ["ArrowUp", -COLUMNS], ["ArrowDown", COLUMNS],
]);

function timeLabel(elapsed: number): string {
  const seconds = Math.floor(elapsed / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function MemoryGame() {
  const { game, run, status, elapsed, burst, flip, restart } = useMemoryRound();
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const [focused, setFocused] = useState(0);
  const mismatch = game.flipped.length === 2;
  const time = timeLabel(elapsed);

  useLayoutEffect(() => {
    if (run > 0) cards.current[0]?.focus({ preventScroll: true });
  }, [run]);

  function handleCardKey(event: KeyboardEvent<HTMLButtonElement>, index: number, unavailable: boolean) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!unavailable && !event.repeat) flip(index);
      return;
    }
    const offset = CARD_MOVES.get(event.key);
    if (offset === undefined) return;
    event.preventDefault();
    const next = index + offset;
    if (next >= 0 && next < game.cards.length) cards.current[next]?.focus({ preventScroll: true });
  }

  return (
    <GamePage
      gameId="memory"
      score={game.score}
      status={status}
      onRestart={() => {
        setFocused(0);
        restart();
      }}
      instructions={<>Turn over two cards and look for matching symbols. Use <kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd> to move and <kbd>Enter</kbd> to flip, or tap a card. A match earns up to 100 points. Misses reduce the next match’s value.</>}
      stats={(
        <dl className="grid grid-cols-3 gap-2 font-mono text-sm tabular-nums">
          <div><dt className="text-[var(--muted)]">Pairs</dt><dd className="mt-1 text-[var(--accent)]">{game.matched.length}/{MEMORY_PAIR_COUNT}</dd></div>
          <div><dt className="text-[var(--muted)]">Moves</dt><dd className="mt-1 text-[var(--accent)]">{game.moves}</dd></div>
          <div><dt className="text-[var(--muted)]">Time</dt><dd className="mt-1 text-[var(--accent)]">{time}</dd></div>
        </dl>
      )}
      result={<p>All {MEMORY_PAIR_COUNT} pairs in <strong>{game.moves} moves</strong> and <strong>{time}</strong>.</p>}
    >
      <div className="mx-auto w-full max-w-[31rem]">
        <div key={run} role="group" aria-label="Memory cards" className="relative grid grid-cols-4 gap-2 sm:gap-3">
          {game.cards.map((card, index) => {
            const matched = game.matched.includes(card);
            const revealed = game.flipped.some((position) => position === index);
            const faceUp = matched || revealed;
            const unavailable = faceUp || mismatch || game.finishedAt !== null;
            const symbol = SYMBOLS[card];

            return (
              <button
                key={index}
                type="button"
                ref={(button) => { cards.current[index] = button; }}
                className="memory-card aspect-square min-h-11 rounded-lg"
                disabled={status === "ready"}
                aria-disabled={unavailable}
                tabIndex={focused === index ? 0 : -1}
                aria-label={`Card ${index + 1}, ${faceUp ? symbol.label : "face down"}${matched ? ", matched" : ""}`}
                data-open={faceUp}
                data-matched={matched}
                data-miss={mismatch && revealed}
                onFocus={() => setFocused(index)}
                onKeyDown={(event) => handleCardKey(event, index, unavailable)}
                onClick={() => { if (!unavailable) flip(index); }}
              >
                <span className="memory-card-turn" aria-hidden="true">
                  <span className="memory-card-face memory-card-back">
                    <span className="memory-card-corner">{String(index + 1).padStart(2, "0")}</span>
                    <span className="memory-card-key">·</span>
                  </span>
                  <span className="memory-card-face memory-card-front">
                    <span className="memory-card-corner">{card}</span>
                    <span className="memory-card-symbol">{symbol.glyph}</span>
                  </span>
                </span>
              </button>
            );
          })}
          {burst && (
            <GameBurst
              key={game.score}
              points={burst.points}
              x={(burst.index % COLUMNS + 0.5) / COLUMNS * 100}
              y={(Math.floor(burst.index / COLUMNS) + 0.5) / COLUMNS * 100}
            />
          )}
        </div>
        <p role="status" className="mt-4 min-h-5 text-center font-mono text-xs text-[var(--muted)]">
          {mismatch ? "No match. Cards will turn back." : `${game.matched.length} of ${MEMORY_PAIR_COUNT} pairs matched.`}
        </p>
      </div>
    </GamePage>
  );
}
