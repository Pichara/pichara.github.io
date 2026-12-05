import assert from "node:assert/strict";
import test from "node:test";
import { createTiles, hasTileMoves, moveTiles, tileValues } from "../src/Games/services/tiles.ts";

const finalCellRoll = { position: 0.999, value: 0 };

function boardState(board) {
  const tiles = board.flatMap((value, position) => value ? [{ id: position, position, value }] : []);
  return { tiles, score: 0, status: "playing", nextId: board.length };
}

test("2048 starts with exactly two tiles and can spawn either 2 or 4", () => {
  const game = createTiles({ position: 0, value: 0 }, { position: 0, value: 0.95 });

  assert.deepEqual(tileValues(game.tiles), [2, 4, ...Array(14).fill(0)]);
  assert.equal(game.status, "playing");
});

test("2048 slides and merges each tile at most once per move", () => {
  const game = boardState([2, 2, 4, 0, 2, 2, 2, 2, ...Array(8).fill(0)]);

  const next = moveTiles(game, "left", finalCellRoll);

  assert.deepEqual(tileValues(next.state.tiles), [4, 4, 0, 0, 4, 4, 0, 0, ...Array(7).fill(0), 2]);
  assert.equal(next.state.score, 12);
  assert.deepEqual(tileValues(game.tiles).slice(0, 4), [2, 2, 4, 0]);
});

test("2048 merges from the leading edge in both horizontal and vertical moves", () => {
  const row = boardState([2, 2, 2, 0, ...Array(12).fill(0)]);
  const column = boardState([2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0]);

  assert.deepEqual(tileValues(moveTiles(row, "right", finalCellRoll).state.tiles).slice(0, 4), [0, 0, 2, 4]);
  assert.deepEqual(tileValues(moveTiles(column, "up", finalCellRoll).state.tiles).filter((_, index) => index % 4 === 0), [4, 2, 0, 0]);
  assert.deepEqual(tileValues(moveTiles(column, "down", finalCellRoll).state.tiles).filter((_, index) => index % 4 === 0), [0, 0, 2, 4]);
});

test("2048 leaves the board and score unchanged when a move cannot slide or merge", () => {
  const game = boardState([2, 4, 0, 0, ...Array(12).fill(0)]);

  assert.equal(moveTiles(game, "left", finalCellRoll), null);
  assert.equal(game.score, 0);
  assert.deepEqual(tileValues(game.tiles), [2, 4, 0, 0, ...Array(12).fill(0)]);
});

test("2048 finishes when a spawn fills the last cell and no adjacent tiles can merge", () => {
  const game = boardState([2, 4, 8, 16, 4, 8, 16, 2, 8, 16, 2, 4, 0, 2, 4, 8]);
  const final = moveTiles(game, "left", finalCellRoll).state;

  assert.equal(final.status, "lost");
  assert.equal(hasTileMoves(tileValues(final.tiles)), false);
  assert.equal(moveTiles(final, "right", finalCellRoll), null);
  assert.equal(hasTileMoves([2, 4, 8, 16, 4, 8, 16, 2, 8, 16, 2, 4, 2, 4, 8, 4]), true);
});

test("2048 tracks slide and merge identities and ends the round on reaching the target", () => {
  const game = boardState([0, 1024, 0, 1024, ...Array(12).fill(0)]);
  const move = moveTiles(game, "left", finalCellRoll);

  assert.deepEqual(move.merges, [{
    survivor: { id: 1, value: 2048, position: 0 },
    consumed: { id: 3, value: 1024, position: 0 },
  }]);
  assert.equal(move.spawned.id, 16);
  assert.equal(move.state.status, "won");
  assert.equal(move.state.score, 2048);
  assert.equal(moveTiles(move.state, "down", finalCellRoll), null);
});
