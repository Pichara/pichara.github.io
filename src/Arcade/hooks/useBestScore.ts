import { useEffect, useState } from "react";

import type { GameId } from "../types/arcade";
import { readBestScore, saveBestScore } from "../services/scores";

function loadScore(gameId: GameId) {
  try {
    return { best: readBestScore(window.localStorage, gameId), storageAvailable: true };
  } catch {
    return { best: 0, storageAvailable: false };
  }
}

export function useBestScore(gameId: GameId, score: number) {
  const [record, setRecord] = useState(() => loadScore(gameId));

  useEffect(() => {
    if (score <= record.best) return;

    try {
      const best = saveBestScore(window.localStorage, gameId, score);
      setRecord({ best, storageAvailable: true });
    } catch {
      setRecord({ best: score, storageAvailable: false });
    }
  }, [gameId, record.best, score]);

  return record;
}
