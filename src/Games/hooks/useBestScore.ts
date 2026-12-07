import { useEffect, useState } from "react";

import type { GameId } from "../types/game";
import { getGameRecord, isNewBestScore } from "../services/scores";

export function useBestScore(gameId: GameId, score: number) {
  const [record, setRecord] = useState(() => getGameRecord(gameId));
  const [isNewBest, setIsNewBest] = useState(false);

  useEffect(() => {
    if (isNewBestScore(record.best, score)) {
      setRecord(getGameRecord(gameId, score));
      setIsNewBest(true);
    } else if (score === 0) {
      // A fresh run started, so a previous run's new-best flag must not leak
      // into the next outcome.
      setIsNewBest(false);
    }
  }, [gameId, record.best, score]);

  return { ...record, best: Math.max(record.best, score), isNewBest };
}
