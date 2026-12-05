export const SNAKE_BOARD_SIZE = 14;
export const SNAKE_NODE_POINTS = 10;

export type SnakeDirection = "up" | "down" | "left" | "right";

export interface SnakePoint {
  x: number;
  y: number;
}

type SnakeBoard = {
  body: readonly [SnakePoint, ...SnakePoint[]];
  direction: SnakeDirection;
  turns: readonly SnakeDirection[];
  food: SnakePoint | null;
  score: number;
};

export type SnakeGameState = SnakeBoard & (
  | { status: "playing" | "won" }
  | { status: "lost"; collision: "wall" | "self" }
);

const VECTORS: Record<SnakeDirection, SnakePoint> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<SnakeDirection, SnakeDirection> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

function samePoint(a: SnakePoint, b: SnakePoint): boolean {
  return a.x === b.x && a.y === b.y;
}

function placeFood(body: readonly SnakePoint[], roll: number): SnakePoint | null {
  const boardArea = SNAKE_BOARD_SIZE ** 2;
  if (body.length === boardArea) return null;

  const occupied = new Set(body.map(({ x, y }) => y * SNAKE_BOARD_SIZE + x));
  let vacancy = Math.floor(roll * (boardArea - body.length));
  for (let cell = 0; cell < boardArea; cell++) {
    if (occupied.has(cell)) continue;
    if (vacancy === 0) return { x: cell % SNAKE_BOARD_SIZE, y: Math.floor(cell / SNAKE_BOARD_SIZE) };
    vacancy--;
  }
  return null;
}

export function createSnakeGame(roll: number): SnakeGameState {
  const center = Math.floor(SNAKE_BOARD_SIZE / 2);
  return {
    body: [{ x: center, y: center }, { x: center - 1, y: center }, { x: center - 2, y: center }],
    direction: "right",
    turns: [],
    food: { x: center + 2 + Math.floor(roll * 3), y: center },
    score: 0,
    status: "playing",
  };
}

export function getSnakeStepMs(score: number): number {
  const nodes = score / SNAKE_NODE_POINTS;
  return Math.round(Math.max(72, 220 * 0.945 ** nodes));
}

export function queueSnakeTurn(state: SnakeGameState, direction: SnakeDirection): SnakeGameState {
  const heading = state.turns[state.turns.length - 1] ?? state.direction;
  if (state.status !== "playing" || state.turns.length >= 2 ||
      direction === heading || direction === OPPOSITE[heading]) return state;

  return { ...state, turns: [...state.turns, direction] };
}

export function advanceSnake(state: SnakeGameState, roll: number): SnakeGameState {
  if (state.status !== "playing") return state;

  const [turn, ...turns] = state.turns;
  const direction = turn ?? state.direction;
  const vector = VECTORS[direction];
  const [previousHead] = state.body;
  const head = { x: previousHead.x + vector.x, y: previousHead.y + vector.y };
  const ate = state.food !== null && samePoint(head, state.food);
  const remaining = ate ? state.body : state.body.slice(0, -1);

  if (head.x < 0 || head.y < 0 || head.x >= SNAKE_BOARD_SIZE || head.y >= SNAKE_BOARD_SIZE) {
    return { ...state, direction, turns: [], status: "lost", collision: "wall" };
  }
  if (remaining.some((segment) => samePoint(segment, head))) {
    return { ...state, direction, turns: [], status: "lost", collision: "self" };
  }

  const body: SnakeBoard["body"] = [head, ...remaining];
  const food = ate ? placeFood(body, roll) : state.food;
  return { body, direction, turns, food, score: state.score + (ate ? SNAKE_NODE_POINTS : 0), status: food ? "playing" : "won" };
}
