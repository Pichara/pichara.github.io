export const TILE_BOARD_SIZE = 4;
export const TILE_TARGET = 2048;

export type TileDirection = "left" | "right" | "up" | "down";

export interface Tile {
  id: number;
  position: number;
  value: number;
}

interface TileRoll {
  position: number;
  value: number;
}

export interface TilesState {
  tiles: readonly Tile[];
  score: number;
  status: "playing" | "won" | "lost";
  nextId: number;
}

interface TileMerge {
  survivor: Tile;
  consumed: Tile;
}

export interface TilesMove {
  state: TilesState;
  merges: TileMerge[];
  spawned: Tile;
}

const CELL_COUNT = TILE_BOARD_SIZE ** 2;

export function createTiles(first: TileRoll, second: TileRoll): TilesState {
  const one = spawnTile([], 0, first);
  const two = spawnTile([one], 1, second);
  return { tiles: [one, two], score: 0, status: "playing", nextId: 2 };
}

export function tileValues(tiles: readonly Tile[]): number[] {
  const values = Array<number>(CELL_COUNT).fill(0);
  for (const tile of tiles) values[tile.position] = tile.value;
  return values;
}

export function moveTiles(state: TilesState, direction: TileDirection, roll: TileRoll): TilesMove | null {
  if (state.status !== "playing") return null;

  const byPosition = new Map(state.tiles.map((tile) => [tile.position, tile]));
  const tiles: Tile[] = [];
  const merges: TileMerge[] = [];
  let score = state.score;

  for (let line = 0; line < TILE_BOARD_SIZE; line++) {
    const indices = lineIndices(direction, line);
    const group = indices.flatMap((position) => byPosition.get(position) ?? []);
    let destination = 0;
    for (let index = 0; index < group.length; index++) {
      const source = group[index];
      const next = group[index + 1];
      const position = indices[destination++];
      if (next?.value === source.value) {
        const survivor = { ...source, position, value: source.value * 2 };
        tiles.push(survivor);
        merges.push({ survivor, consumed: { ...next, position } });
        score += survivor.value;
        index++;
      } else {
        tiles.push(position === source.position ? source : { ...source, position });
      }
    }
  }

  if (merges.length === 0 && tiles.every((tile) => tile === byPosition.get(tile.position))) return null;

  const spawned = spawnTile(tiles, state.nextId, roll);
  tiles.push(spawned);
  const status = tiles.some(({ value }) => value >= TILE_TARGET)
    ? "won"
    : hasTileMoves(tileValues(tiles)) ? "playing" : "lost";
  return { state: { tiles, score, status, nextId: state.nextId + 1 }, merges, spawned };
}

export function hasTileMoves(board: readonly number[]): boolean {
  return board.some((tile, index) =>
    tile === 0 ||
    (index % TILE_BOARD_SIZE < TILE_BOARD_SIZE - 1 && tile === board[index + 1]) ||
    (index + TILE_BOARD_SIZE < board.length && tile === board[index + TILE_BOARD_SIZE]),
  );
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

function spawnTile(tiles: readonly Tile[], id: number, roll: TileRoll): Tile {
  const board = tileValues(tiles);
  const empty = board.flatMap((value, index) => value === 0 ? [index] : []);
  const position = empty[Math.floor(roll.position * empty.length)];
  return { id, position, value: roll.value < 0.9 ? 2 : 4 };
}
