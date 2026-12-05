import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";

import useSwipe from "../hooks/useSwipe";
import { useTilesGame } from "../hooks/useTilesGame";
import GameBurst from "../components/GameBurst";
import GamePage from "../components/GamePage";
import { TILE_BOARD_SIZE, type Tile } from "../services/tiles";
import "./tiles-game.css";

const CELLS = Array.from({ length: TILE_BOARD_SIZE ** 2 }, (_, index) => index);
const LINES = Array.from({ length: TILE_BOARD_SIZE }, (_, index) => index);

const DIRECTIONS = [
  { direction: "left", arrow: "←", key: "ArrowLeft", letter: "a" },
  { direction: "up", arrow: "↑", key: "ArrowUp", letter: "w" },
  { direction: "down", arrow: "↓", key: "ArrowDown", letter: "s" },
  { direction: "right", arrow: "→", key: "ArrowRight", letter: "d" },
] as const;

function toPosition(position: number) {
  return { col: position % TILE_BOARD_SIZE, row: Math.floor(position / TILE_BOARD_SIZE) };
}

function tileStyle(tile: Tile): CSSProperties {
  const { col, row } = toPosition(tile.position);
  // A narrower range of greens keeps small numbers distinct from the brightest tiles.
  const level = Math.log2(tile.value);
  const lightness = 11 + level * 4;
  return {
    "--tile-x": col,
    "--tile-y": row,
    "--tile-fill": `hsl(${153 - level * 3} ${36 + level * 4}% ${lightness}%)`,
    "--tile-ink": level >= 6 ? "#07160d" : "#e7ffeb",
  } as CSSProperties;
}

export default function TilesGame() {
  const { game, move, animating, slide, restart } = useTilesGame();
  const boardRef = useRef<HTMLDivElement>(null);
  const status = animating ? "playing" : game.status;
  const swipe = useSwipe(slide, status === "playing");
  const high = Math.max(...game.tiles.map(({ value }) => value));
  const tiles = [...game.tiles, ...(move?.merges.map(({ consumed }) => consumed) ?? [])];

  useLayoutEffect(() => {
    boardRef.current?.focus({ preventScroll: true });
  }, []);

  function reset() {
    restart();
    window.requestAnimationFrame(() => boardRef.current?.focus({ preventScroll: true }));
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || game.status !== "playing") return;
    const control = DIRECTIONS.find(({ key, letter }) => event.key === key || event.key.toLowerCase() === letter);
    if (!control) return;
    event.preventDefault();
    slide(control.direction);
  }

  return (
    <GamePage
      gameId="2048"
      score={game.score}
      status={status}
      onRestart={reset}
      stats={(
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-emerald-100/65">Highest tile</span>
          <output className="font-mono text-lg tabular-nums text-[var(--accent)]">{high}</output>
        </div>
      )}
      instructions={(
        <>
          <p>Slide the board with arrows, WASD, or a swipe.</p>
          <p>Equal tiles merge once per move. Build a 2048 tile before the grid locks up.</p>
        </>
      )}
      result={<p>{game.status === "won" ? "You built the 2048 tile." : `No moves left. Your largest tile was ${high}.`}</p>}
    >
      <div className="mx-auto w-full max-w-[30rem]">
        <div
          ref={boardRef}
          role="application"
          tabIndex={0}
          aria-label="2048 board. Use arrows or W A S D to slide tiles."
          className={`games-tiles-board rounded-2xl border border-emerald-400/30 bg-[#06160e] p-[clamp(.45rem,2vw,.75rem)] ${status === "playing" ? "touch-none" : ""}`}
          onKeyDown={handleKey}
          {...swipe}
        >
          <div className="games-tiles-grid" aria-hidden="true">
            {CELLS.map((cell) => <div key={cell} className="games-tiles-slot" />)}
            {tiles.map((tile) => {
              const merging = move?.merges.some(({ survivor }) => survivor.id === tile.id);
              const consumed = move?.merges.some((merge) => merge.consumed.id === tile.id);
              const spawned = move === null || move.spawned.id === tile.id;
              return (
                <div
                  key={tile.id}
                  className="games-tile"
                  data-consumed={consumed || undefined}
                  data-merging={merging || undefined}
                  style={tileStyle(tile)}
                >
                  <div className="games-tile-face" data-spawned={spawned || undefined}>
                    {merging ? (
                      <>
                        <span className="games-tile-original">{tile.value / 2}</span>
                        <span key={move?.spawned.id} className="games-tile-merged">{tile.value}</span>
                      </>
                    ) : tile.value}
                  </div>
                </div>
              );
            })}
            {move?.merges.map(({ survivor }) => {
              const { col, row } = toPosition(survivor.position);
              return (
                <GameBurst
                  key={`${move.spawned.id}-${survivor.id}`}
                  points={survivor.value}
                  delay={0.107}
                  x={(col + 0.5) * 25}
                  y={(row + 0.5) * 25}
                />
              );
            })}
          </div>
          <ol className="sr-only" aria-label="Tile values by row">
            {LINES.map((row) => (
              <li key={row}>
                {LINES.map((col) => game.tiles.find(({ position }) => position === row * TILE_BOARD_SIZE + col)?.value ?? "empty").join(", ")}
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2" role="group" aria-label="Slide controls">
          {DIRECTIONS.map(({ direction, arrow }) => (
            <button
              key={direction}
              type="button"
              className="games-control !min-h-11 justify-center text-lg"
              aria-label={`Slide ${direction}`}
              onClick={() => slide(direction)}
              disabled={game.status !== "playing"}
            >
              {arrow}
            </button>
          ))}
        </div>
      </div>
    </GamePage>
  );
}
