import assert from "node:assert/strict";
import test from "node:test";
import {
  MEMORY_PAIR_COUNT,
  createMemoryGame,
  flipMemoryCard,
  getMemoryElapsedMs,
  hideMemoryMismatch,
} from "../src/Games/services/memory.ts";

test("Memory shuffles a deck containing exactly two of each code", () => {
  const shuffled = createMemoryGame(() => 0);
  const originalOrder = createMemoryGame(() => 0.99);
  const uniqueCards = new Set(shuffled.cards);

  assert.equal(uniqueCards.size, MEMORY_PAIR_COUNT);
  assert.equal(shuffled.cards.length, MEMORY_PAIR_COUNT * 2);
  for (const card of uniqueCards) {
    assert.equal(shuffled.cards.filter((entry) => entry === card).length, 2);
  }
  assert.notDeepEqual(shuffled.cards, originalOrder.cards);
});

test("Memory locks mismatched cards until they hide and counts misses against the next pair", () => {
  const game = createMemoryGame(() => 0.99);
  const first = flipMemoryCard(game, 0, 100);
  assert.deepEqual(first.flipped, [0]);
  assert.equal(flipMemoryCard(first, 0, 200), first);
  assert.equal(flipMemoryCard(first, -1, 200), first);

  const miss = flipMemoryCard(first, 1, 200);
  assert.deepEqual(miss.flipped, [0, 1]);
  assert.equal(miss.score, 0);
  assert.equal(miss.moves, 1);
  assert.equal(flipMemoryCard(miss, MEMORY_PAIR_COUNT, 300), miss);

  const hidden = hideMemoryMismatch(miss);
  assert.deepEqual(hidden.flipped, []);
  const match = flipMemoryCard(flipMemoryCard(hidden, 0, 1100), MEMORY_PAIR_COUNT, 1200);
  assert.deepEqual(match.matched, [game.cards[0]]);
  assert.equal(match.score, 80);
  assert.equal(match.missesSinceMatch, 0);
  assert.equal(match.moves, 2);
  assert.equal(flipMemoryCard(match, 0, 1300), match);
});

test("Memory retains all eight solved pairs and awards a perfect score for a clean round", () => {
  let game = createMemoryGame(() => 0.99);
  for (let index = 0; index < MEMORY_PAIR_COUNT; index++) {
    game = flipMemoryCard(flipMemoryCard(game, index, 50 * index), index + MEMORY_PAIR_COUNT, 50 * index + 25);
  }

  assert.equal(game.matched.length, MEMORY_PAIR_COUNT);
  assert.equal(game.score, MEMORY_PAIR_COUNT * 100);
  assert.equal(game.moves, MEMORY_PAIR_COUNT);
  assert.deepEqual(game.flipped, []);
  assert.equal(hideMemoryMismatch(game), game);
});

test("Memory times the round from the first flip through the final match", () => {
  let game = createMemoryGame(() => 0.99);
  assert.equal(getMemoryElapsedMs(game, 900), 0);
  game = flipMemoryCard(game, 0, 1000);
  assert.equal(getMemoryElapsedMs(game, 2600), 1600);
  game = flipMemoryCard(game, MEMORY_PAIR_COUNT, 2700);
  for (let index = 1; index < MEMORY_PAIR_COUNT; index++) {
    game = flipMemoryCard(flipMemoryCard(game, index, 2800 + index * 500), index + MEMORY_PAIR_COUNT, 2900 + index * 500);
  }
  assert.equal(game.finishedAt, 6400);
  assert.equal(getMemoryElapsedMs(game, 30_000), 5400);
});
