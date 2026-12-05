import assert from "node:assert/strict";
import test from "node:test";
import {
  SNAKE_BOARD_SIZE,
  SNAKE_NODE_POINTS,
  advanceSnake,
  createSnakeGame,
  getSnakeStepMs,
  queueSnakeTurn,
} from "../src/Games/services/snake.ts";
import { getSwipeDirection } from "../src/Games/services/swipe.ts";

test("Snake starts with food in an empty cell and moves one cell per tick", () => {
  const game = createSnakeGame(0);
  assert.equal(game.score, 0);
  assert.equal(game.status, "playing");
  assert.deepEqual(game.food, { x: game.body[0].x + 2, y: game.body[0].y });
  assert.equal(game.body.some(({ x, y }) => x === game.food.x && y === game.food.y), false);

  const moved = advanceSnake(game, 0);
  assert.deepEqual(moved.body[0], { x: game.body[0].x + 1, y: game.body[0].y });
  assert.equal(moved.body.length, game.body.length);
  assert.equal(moved.score, 0);
});

test("Snake ignores reversals and consumes one queued turn per tick", () => {
  const initial = createSnakeGame(0);
  assert.equal(queueSnakeTurn(initial, "left"), initial);

  const queued = queueSnakeTurn(queueSnakeTurn(initial, "up"), "left");
  assert.equal(queueSnakeTurn(queued, "down"), queued);
  assert.equal(queueSnakeTurn(queueSnakeTurn(initial, "up"), "down").turns.length, 1);
  const turned = advanceSnake(queued, 0);
  assert.deepEqual(turned.body[0], { x: initial.body[0].x, y: initial.body[0].y - 1 });
  assert.equal(turned.direction, "up");
  assert.deepEqual(turned.turns, ["left"]);
  const corner = advanceSnake(turned, 0);
  assert.deepEqual(corner.body[0], { x: turned.body[0].x - 1, y: turned.body[0].y });
  assert.deepEqual(corner.turns, []);
});

test("Snake grows and scores when it collects food, then respawns food off the body", () => {
  const game = createSnakeGame(0);
  const fed = advanceSnake({
    ...game,
    food: { x: game.body[0].x + 1, y: game.body[0].y },
  }, 0.99);

  assert.equal(fed.body.length, game.body.length + 1);
  assert.equal(fed.score, SNAKE_NODE_POINTS);
  assert.equal(fed.body.some(({ x, y }) => x === fed.food.x && y === fed.food.y), false);
});

test("Snake loses on walls or its body but can move into a vacating tail cell", () => {
  const game = createSnakeGame(0);
  const wall = advanceSnake({ ...game, body: [{ x: SNAKE_BOARD_SIZE - 1, y: 4 }] }, 0);
  assert.equal(wall.status, "lost");
  assert.equal(wall.collision, "wall");
  assert.equal(advanceSnake(wall, 0), wall);

  const loop = [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 3 }, { x: 3, y: 2 }];
  const tail = advanceSnake({ ...game, body: loop }, 0);
  assert.equal(tail.status, "playing");
  assert.deepEqual(tail.body[0], loop[3]);

  const collision = advanceSnake({ ...game, body: [...loop, { x: 3, y: 1 }] }, 0);
  assert.equal(collision.status, "lost");
  assert.equal(collision.collision, "self");
});

test("Snake wins when the last open cell is collected", () => {
  const points = Array.from({ length: SNAKE_BOARD_SIZE ** 2 }, (_, index) => ({
    x: index % SNAKE_BOARD_SIZE,
    y: Math.floor(index / SNAKE_BOARD_SIZE),
  }));
  const [head, food, ...rest] = points;
  const game = { ...createSnakeGame(0), food, body: [head, ...rest] };
  const won = advanceSnake(game, 0);

  assert.equal(won.body.length, SNAKE_BOARD_SIZE ** 2);
  assert.equal(won.food, null);
  assert.equal(won.status, "won");
});

test("Snake accelerates as it collects nodes and caps the maximum speed", () => {
  assert.ok(getSnakeStepMs(SNAKE_NODE_POINTS) < getSnakeStepMs(0));
  assert.ok(getSnakeStepMs(10 * SNAKE_NODE_POINTS) < getSnakeStepMs(SNAKE_NODE_POINTS));
  assert.equal(getSnakeStepMs(50 * SNAKE_NODE_POINTS), getSnakeStepMs(100 * SNAKE_NODE_POINTS));
});

test("Swipes use the dominant axis and ignore small movements", () => {
  assert.equal(getSwipeDirection(10, -11), null);
  assert.equal(getSwipeDirection(-20, 10), "left");
  assert.equal(getSwipeDirection(20, 10), "right");
  assert.equal(getSwipeDirection(2, -30), "up");
  assert.equal(getSwipeDirection(2, 30), "down");
});
