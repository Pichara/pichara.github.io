export const TETRIS_ROWS = 18;
export const TETRIS_COLUMNS = 10;

const PIECE_KINDS = ["I", "O", "T", "S", "Z", "J", "L"] as const;
type PieceKind = (typeof PIECE_KINDS)[number];
type Shape = readonly string[];
type Board = readonly (readonly boolean[])[];

const SHAPES: Record<PieceKind, Shape> = {
  I: ["....", "####", "....", "...."],
  O: ["##", "##"],
  T: [".#.", "###", "..."],
  S: [".##", "##.", "..."],
  Z: ["##.", ".##", "..."],
  J: ["#..", "###", "..."],
  L: ["..#", "###", "..."],
};

const ROTATION_OFFSETS = [0, -1, 1, -2, 2];
const LINES_PER_LEVEL = 8;

interface FallingPiece {
  kind: PieceKind;
  shape: Shape;
  row: number;
  column: number;
}

export interface TetrisState {
  board: Board;
  piece: FallingPiece;
  nextKind: PieceKind;
  bag: readonly PieceKind[];
  score: number;
  lines: number;
  gameOver: boolean;
}

export type TetrisAction = "left" | "right" | "rotate" | "down" | "tick" | "drop";
type VisibleCell = "empty" | "stack" | "active" | "landing";

function emptyRow(): boolean[] {
  return Array.from({ length: TETRIS_COLUMNS }, () => false);
}

function drawPiece(bag: readonly PieceKind[], roll: number) {
  const available = bag.length === 0 ? PIECE_KINDS : bag;
  const chosenIndex = Math.floor(roll * available.length);
  return {
    kind: available[chosenIndex],
    remaining: available.filter((_, index) => index !== chosenIndex),
  };
}

function spawnPiece(kind: PieceKind): FallingPiece {
  const shape = SHAPES[kind];
  return { kind, shape, row: 0, column: Math.floor((TETRIS_COLUMNS - shape.length) / 2) };
}

export function createTetrisGame(firstRoll: number, nextRoll: number): TetrisState {
  const first = drawPiece([], firstRoll);
  const next = drawPiece(first.remaining, nextRoll);
  return {
    board: Array.from({ length: TETRIS_ROWS }, emptyRow),
    piece: spawnPiece(first.kind),
    nextKind: next.kind,
    bag: next.remaining,
    score: 0,
    lines: 0,
    gameOver: false,
  };
}

function pieceCells({ shape, row, column }: FallingPiece) {
  return shape.flatMap((line, rowOffset) =>
    Array.from(line).flatMap((cell, columnOffset) =>
      cell === "#" ? [{ row: row + rowOffset, column: column + columnOffset }] : [],
    ),
  );
}

function canPlace(board: Board, piece: FallingPiece): boolean {
  return pieceCells(piece).every(({ row, column }) =>
    column >= 0 && column < TETRIS_COLUMNS && row < TETRIS_ROWS && !board[row]?.[column],
  );
}

function landingPosition({ board, piece }: TetrisState): FallingPiece {
  let row = piece.row;
  while (canPlace(board, { ...piece, row: row + 1 })) row++;
  return { ...piece, row };
}

function lockPiece(state: TetrisState, piece: FallingPiece, dropPoints: number, roll: number): TetrisState {
  const cells = pieceCells(piece);
  if (cells.some(({ row }) => row < 0)) return { ...state, gameOver: true };

  const board = state.board.map((row) => [...row]);
  for (const { row, column } of cells) board[row][column] = true;

  const remaining = board.filter((row) => !row.every(Boolean));
  const cleared = TETRIS_ROWS - remaining.length;
  const nextBoard = [...Array.from({ length: cleared }, emptyRow), ...remaining];
  const nextPiece = spawnPiece(state.nextKind);
  const preview = drawPiece(state.bag, roll);
  return {
    board: nextBoard,
    piece: nextPiece,
    nextKind: preview.kind,
    bag: preview.remaining,
    score: state.score + dropPoints + 100 * cleared ** 2,
    lines: state.lines + cleared,
    gameOver: !canPlace(nextBoard, nextPiece),
  };
}

function rotatePiece(state: TetrisState): TetrisState {
  const piece = state.piece;
  if (piece.kind === "O") return state;

  const shape = piece.shape.map((_, column) =>
    piece.shape.map((row) => row[column]).reverse().join(""),
  );
  for (const rowOffset of [0, -1, -2]) {
    for (const columnOffset of ROTATION_OFFSETS) {
      const rotated = { ...piece, shape, row: piece.row + rowOffset, column: piece.column + columnOffset };
      if (canPlace(state.board, rotated)) return { ...state, piece: rotated };
    }
  }
  return state;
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
      if (!canPlace(state.board, piece)) return lockPiece(state, state.piece, 0, roll);
      return { ...state, piece, score: state.score + (action === "down" ? 1 : 0) };
    }
    case "drop": {
      const piece = landingPosition(state);
      return lockPiece(state, piece, 2 * (piece.row - state.piece.row), roll);
    }
  }
}

export function getTetrisLevel(lines: number): number {
  return 1 + Math.floor(lines / LINES_PER_LEVEL);
}

export function getTetrisFallDelay(lines: number): number {
  return Math.max(110, 680 - 60 * (getTetrisLevel(lines) - 1));
}

export function getTetrisPreview(kind: PieceKind): Shape {
  return SHAPES[kind];
}

export function getVisibleTetrisBoard(state: TetrisState | null): VisibleCell[][] {
  const board = state?.board ?? Array.from({ length: TETRIS_ROWS }, emptyRow);
  const visible = board.map((row) => row.map<VisibleCell>((cell) => cell ? "stack" : "empty"));
  if (!state || state.gameOver) return visible;

  for (const { row, column } of pieceCells(landingPosition(state))) {
    if (row >= 0) visible[row][column] = "landing";
  }
  for (const { row, column } of pieceCells(state.piece)) {
    if (row >= 0) visible[row][column] = "active";
  }
  return visible;
}
