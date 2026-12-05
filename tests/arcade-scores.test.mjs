import assert from "node:assert/strict";
import test from "node:test";

import { readBestScore, saveBestScore } from "../src/Arcade/services/scores.ts";

function createStorage() {
  const entries = new Map();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
}

test("keeps separate best scores and preserves a higher saved result", () => {
  const storage = createStorage();

  assert.equal(readBestScore(storage, "snake"), 0);
  assert.equal(saveBestScore(storage, "snake", 4), 4);
  assert.equal(saveBestScore(storage, "snake", 2), 4);
  assert.equal(saveBestScore(storage, "2048", 32), 32);
  assert.equal(readBestScore(storage, "snake"), 4);
  assert.equal(readBestScore(storage, "2048"), 32);
});

test("recovers from an invalid stored score", () => {
  const storage = createStorage();
  storage.setItem("pichara:arcade:best:memory", "-100");

  assert.equal(readBestScore(storage, "memory"), 0);
  assert.equal(saveBestScore(storage, "memory", 8), 8);
  assert.equal(readBestScore(storage, "memory"), 8);
});
