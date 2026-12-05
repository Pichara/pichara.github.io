import { useEffect, useState } from "react";

import type { GameId } from "../types/game";
import { getGameRecord } from "../services/scores";

export function useBestScore(gameId: GameId, score: number) {
  const [record, setRecord] = useState(() => getGameRecord(gameId));

  useEffect(() => {
    if (score > record.best) setRecord(getGameRecord(gameId, score));
  }, [gameId, record.best, score]);

  return { ...record, best: Math.max(record.best, score) };
}
