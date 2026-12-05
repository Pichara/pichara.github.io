import assert from "node:assert/strict";
import test from "node:test";

import { createQuantumRootKey, playQuantumRootKey } from "../src/components/terminal/quantum-root-key.ts";

test("selects a secret from 1 through 100 and allows seven guesses", () => {
  assert.deepEqual(createQuantumRootKey(0), { secret: 1, guessesLeft: 7 });
  assert.deepEqual(createQuantumRootKey(0.9999), { secret: 100, guessesLeft: 7 });
});

test("gives higher and lower hints and counts each valid guess", () => {
  const game = createQuantumRootKey(0.41);
  const low = playQuantumRootKey(game, " 20 ");
  assert.match(low.message, /higher.*6 guesses left/i);
  const high = playQuantumRootKey(low.game, "70");
  assert.match(high.message, /lower.*5 guesses left/i);
  assert.equal(high.game.secret, 42);
  assert.equal(game.guessesLeft, 7);
});

test("rejects invalid guesses and shell commands without spending a try", () => {
  const game = createQuantumRootKey(0.41);
  for (const input of ["", "0", "101", "1.5", "1e2", "0x2a", "whoami", "game"]) {
    const result = playQuantumRootKey(game, input);
    assert.match(result.message, /invalid input/i);
    assert.equal(result.game, game);
  }
});

test("accepts the correct key on the seventh try", () => {
  let game = createQuantumRootKey(0.41);
  for (const guess of ["1", "2", "3", "4", "5", "6"]) {
    game = playQuantumRootKey(game, guess).game;
  }
  assert.equal(game.guessesLeft, 1);
  const result = playQuantumRootKey(game, "42");
  assert.match(result.message, /access granted.*42/i);
  assert.equal(result.game, null);
});

test("reveals the key and exits on the seventh miss", () => {
  let turn = { game: createQuantumRootKey(0.41) };
  for (const guess of ["1", "2", "3", "4", "5", "6", "7"]) {
    turn = playQuantumRootKey(turn.game, guess);
  }
  assert.match(turn.message, /access denied.*42/i);
  assert.equal(turn.game, null);
});

test("quit exits the game and returns to the shell", () => {
  const result = playQuantumRootKey(createQuantumRootKey(0.41), "  QUIT ");
  assert.match(result.message, /disconnected.*shell/i);
  assert.equal(result.game, null);
});
