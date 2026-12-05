export const TILE_BOARD_SIZE = 4;
export const TILE_TARGET = 2048;

export type TileDirection = "left" | "right" | "up" | "down";

interface TileRoll {
  position: number;
  value: number;
}

export interface TilesState {
  board: readonly number[];
  score: number;
  lost: boolean;
}

export function createTiles(first: TileRoll, second: TileRoll): TilesState {
  const empty = Array<number>(TILE_BOARD_SIZE ** 2).fill(0);
  return { board: spawnTile(spawnTile(empty, first), second), score: 0, lost: false };
}

export function moveTiles(state: TilesState, direction: TileDirection, roll: TileRoll): TilesState {
  if (state.lost) return state;

  const board = [...state.board];
  let score = state.score;
  for (let line = 0; line < TILE_BOARD_SIZE; line++) {
    const indices = lineIndices(direction, line);
    const tiles = indices.map((index) => board[index]).filter((tile) => tile !== 0);
    const merged: number[] = [];

    for (let index = 0; index < tiles.length; index++) {
      const tile = tiles[index];
      if (tile === tiles[index + 1]) {
        merged.push(tile * 2);
        score += tile * 2;
        index++;
      } else {
        merged.push(tile);
      }
    }

    indices.forEach((index, offset) => {
      board[index] = merged[offset] ?? 0;
    });
  }

  if (board.every((tile, index) => tile === state.board[index])) return state;

  const nextBoard = spawnTile(board, roll);
  return { board: nextBoard, score, lost: !hasTileMoves(nextBoard) };
}

export function hasTileMoves(board: readonly number[]): boolean {
  return board.some((tile, index) => {
    const hasRightNeighbor = index % TILE_BOARD_SIZE < TILE_BOARD_SIZE - 1;
    const hasLowerNeighbor = index + TILE_BOARD_SIZE < board.length;
    return tile === 0 ||
      (hasRightNeighbor && tile === board[index + 1]) ||
      (hasLowerNeighbor && tile === board[index + TILE_BOARD_SIZE]);
  });
}

function lineIndices(direction: TileDirection, line: number): number[] {
  return Array.from({ length: TILE_BOARD_SIZE }, (_, offset) => {
    const reverse = TILE_BOARD_SIZE - offset - 1;
    switch (direction) {
      case "left": return line * TILE_BOARD_SIZE + offset;
      case "right": return line * TILE_BOARD_SIZE + reverse;
      case "up": return offset * TILE_BOARD_SIZE + line;
      case "down": return reverse * TILE_BOARD_SIZE + line;
    }
  });
}

function spawnTile(board: readonly number[], roll: TileRoll): number[] {
  const cells = [...board];
  const emptyIndices = cells.flatMap((tile, index) => tile === 0 ? [index] : []);
  const index = emptyIndices[Math.floor(roll.position * emptyIndices.length)];
  cells[index] = roll.value < 0.9 ? 2 : 4;
  return cells;
}
