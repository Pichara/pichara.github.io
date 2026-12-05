import assert from "node:assert/strict";
import test from "node:test";
import {
  MEMORY_PAIR_COUNT,
  createMemoryGame,
  flipMemoryCard,
  hideMemoryMismatch,
} from "../src/Arcade/services/memory.ts";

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
  const first = flipMemoryCard(game, 0);
  assert.deepEqual(first.flipped, [0]);
  assert.equal(flipMemoryCard(first, 0), first);
  assert.equal(flipMemoryCard(first, -1), first);

  const miss = flipMemoryCard(first, 1);
  assert.deepEqual(miss.flipped, [0, 1]);
  assert.equal(miss.score, 0);
  assert.equal(flipMemoryCard(miss, MEMORY_PAIR_COUNT), miss);

  const hidden = hideMemoryMismatch(miss);
  assert.deepEqual(hidden.flipped, []);
  const match = flipMemoryCard(flipMemoryCard(hidden, 0), MEMORY_PAIR_COUNT);
  assert.deepEqual(match.matched, [game.cards[0]]);
  assert.equal(match.score, 80);
  assert.equal(match.missesSinceMatch, 0);
  assert.equal(flipMemoryCard(match, 0), match);
});

test("Memory retains all eight solved pairs and awards a perfect score for a clean round", () => {
  let game = createMemoryGame(() => 0.99);
  for (let index = 0; index < MEMORY_PAIR_COUNT; index++) {
    game = flipMemoryCard(flipMemoryCard(game, index), index + MEMORY_PAIR_COUNT);
  }

  assert.equal(game.matched.length, MEMORY_PAIR_COUNT);
  assert.equal(game.score, MEMORY_PAIR_COUNT * 100);
  assert.deepEqual(game.flipped, []);
  assert.equal(hideMemoryMismatch(game), game);
});
