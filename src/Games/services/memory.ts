export const MEMORY_CODES = ["01", "1A", "2B", "3C", "4D", "5E", "6F", "70"] as const;
export const MEMORY_PAIR_COUNT = MEMORY_CODES.length;

export type MemoryCode = (typeof MEMORY_CODES)[number];

export interface MemoryGameState {
  cards: readonly MemoryCode[];
  flipped: readonly [] | readonly [number] | readonly [number, number];
  matched: readonly MemoryCode[];
  missesSinceMatch: number;
  moves: number;
  score: number;
  startedAt: number | null;
  finishedAt: number | null;
}

export function createMemoryGame(random: () => number): MemoryGameState {
  const cards = [...MEMORY_CODES, ...MEMORY_CODES];
  for (let index = cards.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  return { cards, flipped: [], matched: [], missesSinceMatch: 0, moves: 0, score: 0, startedAt: null, finishedAt: null };
}

export function flipMemoryCard(state: MemoryGameState, index: number, now: number): MemoryGameState {
  const code = state.cards[index];
  if (!code || state.finishedAt !== null || state.flipped.length === 2 ||
      state.flipped[0] === index || state.matched.includes(code)) return state;

  if (state.flipped.length === 0) {
    return { ...state, flipped: [index], startedAt: state.startedAt ?? now };
  }

  const [first] = state.flipped;
  const moves = state.moves + 1;
  if (state.cards[first] !== code) {
    return { ...state, moves, flipped: [first, index], missesSinceMatch: state.missesSinceMatch + 1 };
  }

  const matched = [...state.matched, code];
  return {
    ...state,
    moves,
    flipped: [],
    matched,
    missesSinceMatch: 0,
    score: state.score + Math.max(20, 100 - state.missesSinceMatch * 20),
    finishedAt: matched.length === MEMORY_PAIR_COUNT ? now : null,
  };
}

export function hideMemoryMismatch(state: MemoryGameState): MemoryGameState {
  return state.flipped.length === 2 ? { ...state, flipped: [] } : state;
}

export function getMemoryElapsedMs(state: MemoryGameState, now: number): number {
  if (state.startedAt === null) return 0;
  return Math.max(0, (state.finishedAt ?? now) - state.startedAt);
}
