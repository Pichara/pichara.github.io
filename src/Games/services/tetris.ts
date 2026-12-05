export const TETRIS_ROWS = 20;
export const TETRIS_COLUMNS = 10;
export const TETRIS_LINES_PER_LEVEL = 8;

const PIECE_KINDS = ["I", "O", "T", "S", "Z", "J", "L"] as const;
export type TetrisKind = (typeof PIECE_KINDS)[number];
type Shape = readonly string[];

export interface TetrisBlock {
  id: string;
  kind: TetrisKind;
}

export type TetrisBoard = readonly (readonly (TetrisBlock | null)[])[];

const SHAPES: Record<TetrisKind, Shape> = {
  I: ["....", "####", "....", "...."],
  O: ["##", "##"],
  T: [".#.", "###", "..."],
  S: [".##", "##.", "..."],
  Z: ["##.", ".##", "..."],
  J: ["#..", "###", "..."],
  L: ["..#", "###", "..."],
};

const KICK_COLUMNS = [0, -1, 1, -2, 2];
const KICK_ROWS = [0, -1, -2];

export interface TetrisPiece {
  id: number;
  kind: TetrisKind;
  shape: Shape;
  rotation: number;
  row: number;
  column: number;
}

interface TetrisPlacement {
  piece: TetrisPiece;
  dropDistance: number;
  beforeClear: TetrisBoard;
  clearedRows: readonly number[];
  points: number;
}

export interface TetrisState {
  board: TetrisBoard;
  piece: TetrisPiece;
  nextKind: TetrisKind;
  heldKind: TetrisKind | null;
  holdAvailable: boolean;
  bag: readonly TetrisKind[];
  score: number;
  lines: number;
  gameOver: boolean;
  placement: TetrisPlacement | null;
}

export type TetrisAction = "left" | "right" | "rotate" | "down" | "tick" | "drop" | "hold";
type VisibleCell = "empty" | "stack" | "active" | "landing";

function emptyRow(): (TetrisBlock | null)[] {
  return Array.from({ length: TETRIS_COLUMNS }, () => null);
}

function drawPiece(bag: readonly TetrisKind[], roll: number) {
  const available = bag.length === 0 ? PIECE_KINDS : bag;
  const chosenIndex = Math.floor(roll * available.length);
  return {
    kind: available[chosenIndex],
    remaining: available.filter((_, index) => index !== chosenIndex),
  };
}

function spawnPiece(kind: TetrisKind, id: number): TetrisPiece {
  const shape = SHAPES[kind];
  return { id, kind, shape, rotation: 0, row: 0, column: Math.floor((TETRIS_COLUMNS - shape.length) / 2) };
}

export function createTetrisGame(firstRoll: number, nextRoll: number): TetrisState {
  const first = drawPiece([], firstRoll);
  const next = drawPiece(first.remaining, nextRoll);
  return {
    board: Array.from({ length: TETRIS_ROWS }, emptyRow),
    piece: spawnPiece(first.kind, 0),
    nextKind: next.kind,
    heldKind: null,
    holdAvailable: true,
    bag: next.remaining,
    score: 0,
    lines: 0,
    gameOver: false,
    placement: null,
  };
}

export function getTetrisPieceCells({ shape, row, column }: TetrisPiece) {
  const cells: { row: number; column: number }[] = [];
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape.length; x++) {
      if (shape[y][x] === "#") cells.push({ row: row + y, column: column + x });
    }
  }
  return cells;
}

function canPlace(board: TetrisBoard, piece: TetrisPiece, row = piece.row): boolean {
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape.length; x++) {
      if (piece.shape[y][x] !== "#") continue;
      const targetRow = row + y;
      const targetColumn = piece.column + x;
      if (targetColumn < 0 || targetColumn >= TETRIS_COLUMNS || targetRow >= TETRIS_ROWS ||
          board[targetRow]?.[targetColumn]) return false;
    }
  }
  return true;
}

export function isTetrisGrounded({ board, piece }: TetrisState): boolean {
  return !canPlace(board, piece, piece.row + 1);
}

export function getTetrisLanding({ board, piece }: TetrisState): TetrisPiece {
  let row = piece.row;
  while (canPlace(board, piece, row + 1)) row++;
  return { ...piece, row };
}

function lockPiece(state: TetrisState, piece: TetrisPiece, dropDistance: number, roll: number): TetrisState {
  const cells = getTetrisPieceCells(piece);
  if (cells.some(({ row }) => row < 0)) return { ...state, gameOver: true };

  const beforeClear = state.board.map((row) => [...row]);
  for (const [index, { row, column }] of cells.entries()) {
    beforeClear[row][column] = { id: `${piece.id}-${index}`, kind: piece.kind };
  }

  const clearedRows: number[] = [];
  const remaining = beforeClear.filter((row, index) => {
    if (!row.every(Boolean)) return true;
    clearedRows.push(index);
    return false;
  });
  const cleared = clearedRows.length;
  const board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
  const nextPiece = spawnPiece(state.nextKind, piece.id + 1);
  const preview = drawPiece(state.bag, roll);
  const points = 2 * dropDistance + 100 * cleared ** 2 * getTetrisLevel(state.lines);
  return {
    ...state,
    board,
    piece: nextPiece,
    nextKind: preview.kind,
    holdAvailable: true,
    bag: preview.remaining,
    score: state.score + points,
    lines: state.lines + cleared,
    gameOver: !canPlace(board, nextPiece),
    placement: { piece, dropDistance, beforeClear, clearedRows, points },
  };
}

function rotatePiece(state: TetrisState): TetrisState {
  const piece = state.piece;
  if (piece.kind === "O") return state;

  const shape = piece.shape.map((_, column) =>
    piece.shape.map((row) => row[column]).reverse().join(""),
  );
  for (const rowOffset of KICK_ROWS) {
    for (const columnOffset of KICK_COLUMNS) {
      const rotated = {
        ...piece,
        shape,
        rotation: piece.rotation + 1,
        row: piece.row + rowOffset,
        column: piece.column + columnOffset,
      };
      if (canPlace(state.board, rotated)) return { ...state, piece: rotated };
    }
  }
  return state;
}

function holdPiece(state: TetrisState, roll: number): TetrisState {
  if (!state.holdAvailable) return state;

  const piece = spawnPiece(state.heldKind ?? state.nextKind, state.piece.id + 1);
  const queue = state.heldKind
    ? { kind: state.nextKind, remaining: state.bag }
    : drawPiece(state.bag, roll);
  return {
    ...state,
    piece,
    nextKind: queue.kind,
    bag: queue.remaining,
    heldKind: state.piece.kind,
    holdAvailable: false,
    gameOver: !canPlace(state.board, piece),
  };
}

export function advanceTetris(state: TetrisState, action: TetrisAction, roll: number): TetrisState {
  if (state.gameOver) return state;

  switch (action) {
    case "left":
    case "right": {
      const column = state.piece.column + (action === "left" ? -1 : 1);
      const piece = { ...state.piece, column };
      return canPlace(state.board, piece) ? { ...state, piece } : state;
    }
    case "rotate":
      return rotatePiece(state);
    case "down":
    case "tick": {
      const piece = { ...state.piece, row: state.piece.row + 1 };
      if (!canPlace(state.board, piece)) {
        return action === "tick" ? lockPiece(state, state.piece, 0, roll) : state;
      }
      return { ...state, piece, score: state.score + (action === "down" ? 1 : 0) };
    }
    case "drop": {
      const piece = getTetrisLanding(state);
      return lockPiece(state, piece, piece.row - state.piece.row, roll);
    }
    case "hold":
      return holdPiece(state, roll);
  }
}

export function getTetrisLevel(lines: number): number {
  return 1 + Math.floor(lines / TETRIS_LINES_PER_LEVEL);
}

export function getTetrisFallDelay(lines: number): number {
  return Math.max(110, Math.round(790 * 0.82 ** (getTetrisLevel(lines) - 1)));
}

export function getTetrisPreview(kind: TetrisKind): Shape {
  return SHAPES[kind];
}

export function getVisibleTetrisBoard(state: TetrisState): VisibleCell[][] {
  const visible = state.board.map((row) => row.map<VisibleCell>((cell) => cell ? "stack" : "empty"));
  if (state.gameOver) return visible;
  for (const { row, column } of getTetrisPieceCells(getTetrisLanding(state))) {
    if (row >= 0) visible[row][column] = "landing";
  }
  for (const { row, column } of getTetrisPieceCells(state.piece)) {
    if (row >= 0) visible[row][column] = "active";
  }
  return visible;
}
