import type { GameId } from "../types/game";

const KEY_PREFIX = "pichara:games:best:";
const SESSION_BESTS = new Map<GameId, number>();

export function readBestScore(storage: Storage, gameId: GameId): number {
  const value = Number(storage.getItem(`${KEY_PREFIX}${gameId}`));
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

/**
 * True only when the run's score strictly exceeds the previously stored
 * best. A tie is not a new best, and neither are invalid scores.
 */
export function isNewBestScore(previousBest: number, score: number): boolean {
  return Number.isSafeInteger(score) && score > 0 && score > previousBest;
}

export function saveBestScore(storage: Storage, gameId: GameId, score: number): number {
  const saved = readBestScore(storage, gameId);
  if (Number.isSafeInteger(score) && score > saved) {
    storage.setItem(`${KEY_PREFIX}${gameId}`, String(score));
    return score;
  }
  return saved;
}

export function getGameRecord(gameId: GameId, score = 0) {
  const sessionBest = Math.max(SESSION_BESTS.get(gameId) ?? 0, score);
  try {
    const storage = window.localStorage;
    const best = score > 0 ? saveBestScore(storage, gameId, sessionBest) : readBestScore(storage, gameId);
    return { best: Math.max(best, sessionBest), storageAvailable: true };
  } catch {
    SESSION_BESTS.set(gameId, sessionBest);
    return { best: sessionBest, storageAvailable: false };
  }
}
