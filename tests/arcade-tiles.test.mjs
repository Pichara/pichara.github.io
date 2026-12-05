import assert from "node:assert/strict";
import test from "node:test";
import { createTiles, hasTileMoves, moveTiles } from "../src/Arcade/services/tiles.ts";

const finalCellRoll = { position: 0.999, value: 0 };

function boardState(board) {
  return { board, score: 0, lost: false };
}

test("2048 starts with exactly two tiles and can spawn either 2 or 4", () => {
  const game = createTiles({ position: 0, value: 0 }, { position: 0, value: 0.95 });

  assert.deepEqual(game, boardState([2, 4, ...Array(14).fill(0)]));
});

test("2048 slides and merges each tile at most once per move", () => {
  const game = boardState([2, 2, 4, 0, 2, 2, 2, 2, ...Array(8).fill(0)]);

  const next = moveTiles(game, "left", finalCellRoll);

  assert.deepEqual(next.board, [4, 4, 0, 0, 4, 4, 0, 0, ...Array(7).fill(0), 2]);
  assert.equal(next.score, 12);
  assert.deepEqual(game.board.slice(0, 4), [2, 2, 4, 0]);
});

test("2048 merges from the leading edge in both horizontal and vertical moves", () => {
  const row = boardState([2, 2, 2, 0, ...Array(12).fill(0)]);
  const column = boardState([2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0]);

  assert.deepEqual(moveTiles(row, "right", finalCellRoll).board.slice(0, 4), [0, 0, 2, 4]);
  assert.deepEqual(moveTiles(column, "up", finalCellRoll).board.filter((_, index) => index % 4 === 0), [4, 2, 0, 0]);
  assert.deepEqual(moveTiles(column, "down", finalCellRoll).board.filter((_, index) => index % 4 === 0), [0, 0, 2, 4]);
});

test("2048 leaves the board and score unchanged when a move cannot slide or merge", () => {
  const game = boardState([2, 4, 0, 0, ...Array(12).fill(0)]);

  assert.equal(moveTiles(game, "left", finalCellRoll), game);
});

test("2048 finishes when a spawn fills the last cell and no adjacent tiles can merge", () => {
  const game = boardState([2, 4, 8, 16, 4, 8, 16, 2, 8, 16, 2, 4, 0, 2, 4, 8]);
  const final = moveTiles(game, "left", finalCellRoll);

  assert.equal(final.lost, true);
  assert.equal(hasTileMoves(final.board), false);
  assert.equal(moveTiles(final, "right", finalCellRoll), final);
  assert.equal(hasTileMoves([2, 4, 8, 16, 4, 8, 16, 2, 8, 16, 2, 4, 2, 4, 8, 4]), true);
});
