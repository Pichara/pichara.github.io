import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { celebrateBest, celebrateWin, shouldCelebrate } from "../src/Games/utils/confetti.ts";
import { isNewBestScore } from "../src/Games/services/scores.ts";

test("celebrates every win, and a loss or finished run only for a new best", () => {
  assert.equal(shouldCelebrate("won", false), true);
  assert.equal(shouldCelebrate("won", true), true);
  assert.equal(shouldCelebrate("lost", true), true);
  assert.equal(shouldCelebrate("complete", true), true);
  assert.equal(shouldCelebrate("lost", false), false);
  assert.equal(shouldCelebrate("complete", false), false);
});

test("never celebrates while a round is still going or waiting to start", () => {
  for (const status of ["ready", "playing", "paused"]) {
    assert.equal(shouldCelebrate(status, false), false);
    assert.equal(shouldCelebrate(status, true), false);
  }
});

test("a new best must strictly beat the previous best", () => {
  assert.equal(isNewBestScore(0, 10), true);
  assert.equal(isNewBestScore(50, 51), true);
  assert.equal(isNewBestScore(50, 50), false, "a tie is not a new best");
  assert.equal(isNewBestScore(50, 49), false);
  assert.equal(isNewBestScore(0, 0), false, "a zero score is never a new best");
});

test("rejects invalid scores as new bests", () => {
  assert.equal(isNewBestScore(0, Number.NaN), false);
  assert.equal(isNewBestScore(0, Infinity), false);
  assert.equal(isNewBestScore(0, 10.5), false);
  assert.equal(isNewBestScore(0, -10), false);
});

test("celebrations never throw without a browser", () => {
  assert.doesNotThrow(() => {
    celebrateWin();
    celebrateBest();
  });
});

test("canvas-confetti loads lazily at celebration time, not with the game chunk", () => {
  const source = readFileSync(new URL("../src/Games/utils/confetti.ts", import.meta.url), "utf8");
  // A type-only import is erased at build time; any other static import
  // would pull the library back into the chunk downloaded on game open.
  assert.doesNotMatch(source, /^import\s+(?!type\b)[^;]*from\s+"canvas-confetti"/m);
  assert.match(source, /import\("canvas-confetti"\)/);
});
