import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceTetris,
  createTetrisGame,
  getTetrisFallDelay,
  getTetrisLevel,
  getTetrisLanding,
  getVisibleTetrisBoard,
  isTetrisGrounded,
  TETRIS_COLUMNS,
  TETRIS_ROWS,
} from "../src/Games/services/tetris.ts";

const fixtureBlock = (row, column) => ({ id: `fixture-${row}-${column}`, kind: "T" });

test("creates a clear well and draws all seven pieces without repeats within a bag", () => {
  const startingGame = createTetrisGame(0, 0);
  assert.equal(TETRIS_ROWS, 20);
  assert.equal(TETRIS_COLUMNS, 10);
  assert.equal(startingGame.board.length, TETRIS_ROWS);
  assert.ok(startingGame.board.every((row) => row.length === TETRIS_COLUMNS && !row.some(Boolean)));

  let game = startingGame;
  const drawn = [];
  for (let turn = 0; turn < 7; turn++) {
    drawn.push(game.piece.kind);
    game = advanceTetris(game, "drop", 0);
  }

  assert.deepEqual(drawn, ["I", "O", "T", "S", "Z", "J", "L"]);
  assert.equal(game.piece.kind, "I");
  assert.ok(!startingGame.board.flat().some(Boolean));
});

test("blocks movement through walls and can shift a rotating piece into the well", () => {
  let game = createTetrisGame(0, 0);
  for (let move = 0; move < 3; move++) game = advanceTetris(game, "left", 0);
  assert.equal(game.piece.column, 0);
  assert.equal(advanceTetris(game, "left", 0), game);

  game = advanceTetris(game, "rotate", 0);
  game = advanceTetris(game, "left", 0);
  game = advanceTetris(game, "left", 0);
  assert.equal(game.piece.column, -2);

  const rotated = advanceTetris(game, "rotate", 0);
  assert.equal(rotated.piece.column, 0);
  assert.deepEqual(rotated.piece.shape, ["....", "....", "####", "...."]);
});

test("distinguishes gravity, soft drop, and hard drop", () => {
  const startingGame = createTetrisGame(0, 0);
  const gravity = advanceTetris(startingGame, "tick", 0);
  const softDrop = advanceTetris(gravity, "down", 0);

  assert.equal(gravity.piece.row, 1);
  assert.equal(gravity.score, 0);
  assert.equal(softDrop.piece.row, 2);
  assert.equal(softDrop.score, 1);
  assert.equal(getVisibleTetrisBoard(softDrop).flat().filter((cell) => cell === "landing").length, 4);

  const hardDrop = advanceTetris(softDrop, "drop", 0);
  assert.equal(hardDrop.piece.kind, startingGame.nextKind);
  assert.equal(hardDrop.score, 1 + 2 * (TETRIS_ROWS - 4));
  assert.equal(hardDrop.board.at(-1).filter(Boolean).length, 4);
});

test("clears two completed rows together, lowers the stack, and awards points", () => {
  const game = createTetrisGame(0.2, 0);
  const board = game.board.map((row, index) => {
    if (index >= TETRIS_ROWS - 2) return row.map((_, column) => column !== 4 && column !== 5 ? fixtureBlock(index, column) : null);
    if (index === TETRIS_ROWS - 3) return row.map((_, column) => column === 0 ? fixtureBlock(index, column) : null);
    return row;
  });

  const after = advanceTetris({ ...game, board }, "drop", 0);
  assert.equal(after.lines, 2);
  assert.equal(after.score, 400 + 2 * (TETRIS_ROWS - 2));
  assert.deepEqual(after.board.at(-1), board.at(-3));
  assert.equal(after.board.flat().filter(Boolean).length, 1);
  assert.equal(board.at(-1).filter(Boolean).length, 8);
  assert.deepEqual(after.placement.clearedRows, [18, 19]);
  assert.ok(after.placement.beforeClear.at(-1).every(Boolean));
  assert.equal(after.board.at(-1)[0], board.at(-3)[0]);
});

test("ends the game when the next piece cannot spawn", () => {
  const game = createTetrisGame(0, 0);
  const board = game.board.map((row, index) => index === 0
    ? row.map((_, column) => column === 4 ? fixtureBlock(index, column) : null)
    : row);
  const ended = advanceTetris({ ...game, board }, "drop", 0);

  assert.equal(ended.gameOver, true);
  assert.equal(advanceTetris(ended, "left", 0), ended);
  assert.ok(!getVisibleTetrisBoard(ended).flat().includes("active"));
});

test("increases gravity every eight lines with a bounded minimum delay", () => {
  assert.equal(getTetrisLevel(7), 1);
  assert.equal(getTetrisLevel(8), 2);
  assert.ok(getTetrisFallDelay(8) < getTetrisFallDelay(7));
  assert.equal(getTetrisFallDelay(80), getTetrisFallDelay(800));
});

test("holding uses the next piece once and unlocks when a piece is placed", () => {
  const game = createTetrisGame(0, 0);
  const held = advanceTetris(game, "hold", 0);
  assert.equal(held.heldKind, "I");
  assert.equal(held.piece.kind, "O");
  assert.equal(held.nextKind, "T");
  assert.equal(advanceTetris(held, "hold", 0), held);

  const placed = advanceTetris(held, "drop", 0);
  const swapped = advanceTetris(placed, "hold", 0);
  assert.equal(swapped.heldKind, "T");
  assert.equal(swapped.piece.kind, "I");
  assert.equal(swapped.nextKind, placed.nextKind);
  assert.equal(swapped.piece.row, 0);
});

test("soft drop leaves time to slide on the floor before gravity locks the piece", () => {
  const game = createTetrisGame(0, 0);
  const landed = { ...game, piece: getTetrisLanding(game) };
  assert.ok(isTetrisGrounded(landed));
  assert.equal(advanceTetris(landed, "down", 0), landed);

  const shifted = advanceTetris(landed, "left", 0);
  assert.equal(shifted.piece.column, landed.piece.column - 1);
  assert.equal(advanceTetris(shifted, "tick", 0).placement.piece, shifted.piece);
});
