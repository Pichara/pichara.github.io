import { useEffect, useRef, useState } from "react";

import { createTiles, moveTiles, type TileDirection, type TilesMove } from "../services/tiles";

const SLIDE_MS = 118;
const FINISH_MS = 320;

function rollTile() {
  return { position: Math.random(), value: Math.random() };
}

function seedTiles() {
  return createTiles(rollTile(), rollTile());
}

export function useTilesGame() {
  const [game, setGame] = useState(seedTiles);
  const [move, setMove] = useState<TilesMove | null>(null);
  const [animating, setAnimating] = useState(false);
  const current = useRef(game);
  const timer = useRef<number | null>(null);
  const pending = useRef<TileDirection | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  function slide(direction: TileDirection) {
    if (current.current.status !== "playing") return;
    if (timer.current !== null) {
      pending.current = direction;
      return;
    }

    const result = moveTiles(current.current, direction, rollTile());
    if (!result) return;

    current.current = result.state;
    setGame(result.state);
    setMove(result);
    setAnimating(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 0 : result.state.status === "playing" ? SLIDE_MS : FINISH_MS;
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setAnimating(false);
      const queued = pending.current;
      pending.current = null;
      if (queued) slide(queued);
    }, duration);
  }

  function restart() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
    const fresh = seedTiles();
    current.current = fresh;
    setGame(fresh);
    setMove(null);
    setAnimating(false);
  }

  return { game, move, animating, slide, restart };
}
