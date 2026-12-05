const MEMORY_CODES = ["01", "1A", "2B", "3C", "4D", "5E", "6F", "70"] as const;

export const MEMORY_PAIR_COUNT = MEMORY_CODES.length;

type MemoryCode = (typeof MEMORY_CODES)[number];

interface MemoryGameState {
  cards: readonly MemoryCode[];
  flipped: readonly [] | readonly [number] | readonly [number, number];
  matched: readonly MemoryCode[];
  missesSinceMatch: number;
  score: number;
}

export function createMemoryGame(random: () => number): MemoryGameState {
  const cards = [...MEMORY_CODES, ...MEMORY_CODES];
  for (let index = cards.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  return { cards, flipped: [], matched: [], missesSinceMatch: 0, score: 0 };
}

export function flipMemoryCard(state: MemoryGameState, index: number): MemoryGameState {
  const code = state.cards[index];
  if (!code || state.flipped.length === 2 || state.flipped.some((cardIndex) => cardIndex === index) ||
    state.matched.includes(code)) {
    return state;
  }

  if (state.flipped.length === 0) return { ...state, flipped: [index] };

  const [first] = state.flipped;
  if (state.cards[first] !== code) {
    return { ...state, flipped: [first, index], missesSinceMatch: state.missesSinceMatch + 1 };
  }

  return {
    ...state,
    flipped: [],
    matched: [...state.matched, code],
    missesSinceMatch: 0,
    score: state.score + Math.max(20, 100 - state.missesSinceMatch * 20),
  };
}

export function hideMemoryMismatch(state: MemoryGameState): MemoryGameState {
  if (state.flipped.length !== 2) return state;
  return { ...state, flipped: [] };
}
