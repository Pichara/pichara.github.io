import type { GameId } from "../types/arcade";

const KEY_PREFIX = "pichara:arcade:best:";

export function readBestScore(storage: Storage, gameId: GameId): number {
  const score = Number(storage.getItem(`${KEY_PREFIX}${gameId}`));
  return Number.isSafeInteger(score) && score >= 0 ? score : 0;
}

export function saveBestScore(storage: Storage, gameId: GameId, score: number): number {
  const stored = readBestScore(storage, gameId);

  if (score > stored) {
    storage.setItem(`${KEY_PREFIX}${gameId}`, String(score));
    return score;
  }

  return stored;
}
