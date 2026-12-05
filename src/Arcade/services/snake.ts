export const SNAKE_BOARD_SIZE = 14;

export type SnakeDirection = "up" | "down" | "left" | "right";

interface Point {
  x: number;
  y: number;
}

interface SnakeGameState {
  body: readonly [Point, ...Point[]];
  direction: SnakeDirection;
  nextDirection: SnakeDirection | null;
  food: Point | null;
  score: number;
  status: "playing" | "lost" | "won";
}

const MOVEMENT: Record<SnakeDirection, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const REVERSE: Record<SnakeDirection, SnakeDirection> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

function samePoint(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y;
}

function placeFood(body: readonly Point[], roll: number): Point | null {
  const occupied = new Set(body.map(({ x, y }) => y * SNAKE_BOARD_SIZE + x));
  const available: Point[] = [];
  for (let y = 0; y < SNAKE_BOARD_SIZE; y++) {
    for (let x = 0; x < SNAKE_BOARD_SIZE; x++) {
      if (!occupied.has(y * SNAKE_BOARD_SIZE + x)) available.push({ x, y });
    }
  }
  return available[Math.floor(roll * available.length)] ?? null;
}

export function createSnakeGame(roll: number): SnakeGameState {
  const middle = Math.floor(SNAKE_BOARD_SIZE / 2);
  const body: SnakeGameState["body"] = [
    { x: middle, y: middle },
    { x: middle - 1, y: middle },
    { x: middle - 2, y: middle },
  ];
  return {
    body,
    direction: "right",
    nextDirection: null,
    food: placeFood(body, roll),
    score: 0,
    status: "playing",
  };
}

export function queueSnakeTurn(state: SnakeGameState, direction: SnakeDirection): SnakeGameState {
  if (state.status !== "playing" || state.nextDirection !== null ||
    direction === state.direction || direction === REVERSE[state.direction]) {
    return state;
  }
  return { ...state, nextDirection: direction };
}

export function advanceSnake(state: SnakeGameState, foodRoll: number): SnakeGameState {
  if (state.status !== "playing") return state;

  const direction = state.nextDirection ?? state.direction;
  const vector = MOVEMENT[direction];
  const head = { x: state.body[0].x + vector.x, y: state.body[0].y + vector.y };
  const ateFood = state.food !== null && samePoint(head, state.food);
  const remaining = ateFood ? state.body : state.body.slice(0, -1);
  if (head.x < 0 || head.y < 0 || head.x >= SNAKE_BOARD_SIZE || head.y >= SNAKE_BOARD_SIZE ||
    remaining.some((segment) => samePoint(segment, head))) {
    return { ...state, status: "lost" };
  }

  const body: SnakeGameState["body"] = [head, ...remaining];
  const food = ateFood ? placeFood(body, foodRoll) : state.food;
  return {
    body,
    direction,
    nextDirection: null,
    food,
    score: state.score + Number(ateFood),
    status: food === null ? "won" : "playing",
  };
}

export function getSnakeSwipeDirection(deltaX: number, deltaY: number): SnakeDirection | null {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 16) return null;
  if (Math.abs(deltaX) >= Math.abs(deltaY)) return deltaX < 0 ? "left" : "right";
  return deltaY < 0 ? "up" : "down";
}
