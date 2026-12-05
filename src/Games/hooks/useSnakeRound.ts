import { useEffect, useState } from "react";

import type { SnakeDirection, SnakeGameState, SnakePoint } from "../services/snake";
import { advanceSnake, createSnakeGame, getSnakeStepMs, queueSnakeTurn } from "../services/snake";

type SnakeRound = {
  run: number;
  phase: "ready" | "playing" | "paused";
  game: SnakeGameState;
  burst: SnakePoint | null;
};

export function useSnakeRound() {
  const [round, setRound] = useState<SnakeRound>(() => ({ run: 0, phase: "ready", game: createSnakeGame(0.5), burst: null }));
  const { game, run, burst } = round;
  const status = game.status === "playing" ? round.phase : game.status;
  const stepMs = getSnakeStepMs(game.score);

  useEffect(() => {
    if (status !== "playing") return;

    const timer = window.setInterval(() => {
      const roll = Math.random();
      setRound((current) => {
        if (current.run !== run || current.phase !== "playing" || current.game.status !== "playing") return current;
        const next = advanceSnake(current.game, roll);
        return { ...current, game: next, burst: next.score > current.game.score ? next.body[0] : current.burst };
      });
    }, stepMs);

    function pauseOnHide() {
      if (document.hidden) setRound((current) => ({ ...current, phase: "paused" }));
    }
    document.addEventListener("visibilitychange", pauseOnHide);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", pauseOnHide);
    };
  }, [run, status, stepMs]);

  function restart() {
    const game = createSnakeGame(Math.random());
    setRound((current) => ({ run: current.run + 1, phase: "playing", game, burst: null }));
  }

  function togglePause() {
    setRound((current) => {
      if (current.phase === "ready" || current.game.status !== "playing") return current;
      return { ...current, phase: current.phase === "playing" ? "paused" : "playing" };
    });
  }

  function steer(direction: SnakeDirection) {
    setRound((current) => {
      if (current.phase !== "playing") return current;
      const next = queueSnakeTurn(current.game, direction);
      return next === current.game ? current : { ...current, game: next };
    });
  }

  return { game, run, status, stepMs, burst, restart, togglePause, steer };
}
