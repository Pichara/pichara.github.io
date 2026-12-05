import { useEffect, useState } from "react";

import type { GameStatus } from "../types/game";
import type { MemoryGameState } from "../services/memory";
import { createMemoryGame, flipMemoryCard, getMemoryElapsedMs, hideMemoryMismatch } from "../services/memory";

const REVEAL_MS = 750;
const FINAL_MATCH_MS = 360;

type MemoryRound = {
  run: number;
  game: MemoryGameState;
  burst: { index: number; points: number } | null;
};

export function useMemoryRound() {
  const [round, setRound] = useState<MemoryRound>(() => ({ run: 0, game: createMemoryGame(() => 0.99), burst: null }));
  const [clock, setClock] = useState(0);
  const [settledRun, setSettledRun] = useState<number | null>(null);
  const { game, run } = round;
  const { startedAt, finishedAt } = game;
  const status: GameStatus = run === 0 ? "ready" : settledRun === run ? "won" : "playing";

  useEffect(() => {
    if (startedAt === null || finishedAt !== null) return;

    const timer = window.setInterval(() => setClock(performance.now()), 1000);
    return () => window.clearInterval(timer);
  }, [run, startedAt, finishedAt]);

  useEffect(() => {
    if (game.flipped.length !== 2) return;

    const timer = window.setTimeout(() => {
      setRound((current) => current.game === game ? { ...current, game: hideMemoryMismatch(game) } : current);
    }, REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [game]);

  useEffect(() => {
    if (finishedAt === null) return;

    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : FINAL_MATCH_MS;
    const timer = window.setTimeout(() => setSettledRun(run), delay);
    return () => window.clearTimeout(timer);
  }, [run, finishedAt]);

  function restart() {
    const game = createMemoryGame(Math.random);
    setClock(0);
    setRound((current) => ({ run: current.run + 1, game, burst: null }));
  }

  function flip(index: number) {
    const now = performance.now();
    setRound((current) => {
      if (current.run === 0) return current;
      const next = flipMemoryCard(current.game, index, now);
      if (next === current.game) return current;
      const points = next.score - current.game.score;
      return { ...current, game: next, burst: points > 0 ? { index, points } : current.burst };
    });
  }

  return { ...round, status, elapsed: getMemoryElapsedMs(game, clock), flip, restart };
}
