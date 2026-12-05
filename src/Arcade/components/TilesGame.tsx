import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { GamePanel } from "./GamePanel";
import type { TileDirection, TilesState } from "../services/tiles";
import { createTiles, moveTiles, TILE_BOARD_SIZE, TILE_TARGET } from "../services/tiles";

const TILE_CONTROLS = [
  { key: "ArrowLeft", direction: "left", symbol: "←" },
  { key: "ArrowUp", direction: "up", symbol: "↑" },
  { key: "ArrowDown", direction: "down", symbol: "↓" },
  { key: "ArrowRight", direction: "right", symbol: "→" },
] satisfies { key: string; direction: TileDirection; symbol: string }[];

const EMPTY_BOARD = Array<number>(TILE_BOARD_SIZE ** 2).fill(0);

function tileRoll() {
  return { position: Math.random(), value: Math.random() };
}

function tileColors(tile: number): string {
  if (tile === 0) return "border-emerald-300/10 bg-[#071b10]";
  if (tile >= 128) return "border-emerald-200 bg-emerald-300 text-[#030c07]";
  if (tile >= 16) return "border-emerald-300/55 bg-emerald-800 text-emerald-50";
  return "border-emerald-300/30 bg-emerald-950 text-emerald-200";
}

export default function TilesGame() {
  const [game, setGame] = useState<TilesState | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const board = game?.board ?? EMPTY_BOARD;
  const reachedTarget = board.some((tile) => tile >= TILE_TARGET);

  function start() {
    setGame(createTiles(tileRoll(), tileRoll()));
    boardRef.current?.focus();
  }

  function move(direction: TileDirection) {
    const roll = tileRoll();
    setGame((current) => current && moveTiles(current, direction, roll));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!game || game.lost || event.altKey || event.ctrlKey || event.metaKey) return;
    const control = TILE_CONTROLS.find(({ key }) => key === event.key);
    if (control) {
      event.preventDefault();
      move(control.direction);
    }
  }

  return (
    <GamePanel
      title="2048"
      gameId="2048"
      score={game?.score ?? 0}
      onStart={start}
      hasStarted={game !== null}
      instructions="Use the arrow keys on the board or tap the arrows. Merge equal tiles to reach 2048."
    >
      <div
        ref={boardRef}
        tabIndex={0}
        role="group"
        aria-label="2048 playing area"
        onKeyDown={handleKeyDown}
        className="mx-auto w-full max-w-64 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-300"
      >
        <div className="aspect-square">
          <table aria-label="2048 board" className="h-full w-full table-fixed border-separate border-spacing-1.5 rounded-md border border-emerald-300/20 bg-[#030c07]">
            <tbody>
              {Array.from({ length: TILE_BOARD_SIZE }, (_, row) => (
                <tr key={row} className="h-1/4">
                  {board.slice(row * TILE_BOARD_SIZE, (row + 1) * TILE_BOARD_SIZE).map((tile, col) => (
                    <td key={col} className={`rounded border text-center font-mono text-sm font-bold sm:text-base ${tileColors(tile)}`}>
                      {tile || <span className="sr-only">Empty</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {TILE_CONTROLS.map(({ direction, symbol }) => (
            <button
              key={direction}
              type="button"
              aria-label={`Slide ${direction}`}
              disabled={!game || game.lost}
              onClick={() => move(direction)}
              className="min-h-11 rounded border border-emerald-300/25 bg-[#030c07] font-mono text-lg text-emerald-200 enabled:hover:border-emerald-300 enabled:hover:bg-emerald-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 disabled:opacity-50"
            >
              {symbol}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className="text-center text-sm text-[#a8c3b1] empty:sr-only">
        {game?.lost ? "No moves left." : reachedTarget ? "2048 reached. Keep merging to raise your score." : ""}
      </p>
    </GamePanel>
  );
}
