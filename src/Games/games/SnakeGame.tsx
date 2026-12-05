import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";

import type { SnakeDirection, SnakePoint } from "../services/snake";
import { useSnakeRound } from "../hooks/useSnakeRound";
import useSwipe from "../hooks/useSwipe";
import GameBurst from "../components/GameBurst";
import GamePage from "../components/GamePage";
import { SNAKE_BOARD_SIZE, SNAKE_NODE_POINTS } from "../services/snake";
import "./snake.css";

const STEERING_KEYS = new Map<string, SnakeDirection>([
  ["arrowup", "up"], ["w", "up"],
  ["arrowleft", "left"], ["a", "left"],
  ["arrowdown", "down"], ["s", "down"],
  ["arrowright", "right"], ["d", "right"],
]);

const CONTROLS: readonly { direction: SnakeDirection; glyph: string }[] = [
  { direction: "up", glyph: "↑" },
  { direction: "left", glyph: "←" },
  { direction: "down", glyph: "↓" },
  { direction: "right", glyph: "→" },
];

function cellTransform({ x, y }: SnakePoint): CSSProperties {
  return { transform: `translate3d(${x * 100}%, ${y * 100}%, 0)` };
}

export default function SnakeGame() {
  const { game, run, status, stepMs, burst, restart, togglePause, steer } = useSnakeRound();
  const board = useRef<HTMLDivElement>(null);
  const swipe = useSwipe(steer, status === "playing");
  const active = status === "playing" || status === "paused";
  const [head] = game.body;
  const collected = game.score / SNAKE_NODE_POINTS;
  const boardStyle = { "--snake-step": `${stepMs}ms`, "--snake-cell": `${100 / SNAKE_BOARD_SIZE}%` } as CSSProperties;

  useLayoutEffect(() => {
    if (run > 0) board.current?.focus({ preventScroll: true });
  }, [run]);

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!active || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === " " || event.key.toLowerCase() === "p") {
      event.preventDefault();
      if (!event.repeat) togglePause();
      return;
    }
    if (status !== "playing") return;
    const direction = STEERING_KEYS.get(event.key.toLowerCase());
    if (direction) {
      event.preventDefault();
      if (!event.repeat) steer(direction);
    }
  }

  return (
    <GamePage
      gameId="snake"
      score={game.score}
      status={status}
      onRestart={restart}
      instructions={<>Steer with <kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd>, <kbd>WASD</kbd>, or swipe on the grid. Press <kbd>Space</kbd> to pause. Each node is worth {SNAKE_NODE_POINTS} points and raises your speed.</>}
      stats={(
        <dl className="grid grid-cols-2 gap-3 font-mono text-sm tabular-nums">
          <div><dt className="text-[var(--muted)]">Nodes</dt><dd className="mt-1 text-[var(--accent)]">{collected}</dd></div>
          <div><dt className="text-[var(--muted)]">Cells / sec</dt><dd className="mt-1 text-[var(--accent)]">{(1000 / stepMs).toFixed(1)}</dd></div>
        </dl>
      )}
      result={game.status === "lost"
        ? <p>{game.collision === "wall" ? "You hit the boundary." : "You ran into your own trail."} Nodes collected: {collected}.</p>
        : <p>You filled the grid. All {collected} nodes collected.</p>}
    >
      <div className="mx-auto flex w-full max-w-[30rem] flex-col gap-3">
        <div
          ref={board}
          role="application"
          aria-label="Snake board"
          aria-describedby="snake-board-position"
          aria-keyshortcuts="ArrowUp ArrowLeft ArrowDown ArrowRight W A S D Space P"
          tabIndex={active ? 0 : -1}
          onKeyDown={handleKey}
          {...swipe}
          className={`snake-grid relative aspect-square select-none overflow-hidden rounded-lg border border-emerald-400/40 bg-[#060f0b] ${active ? "touch-none" : ""}`}
          style={boardStyle}
        >
          <span id="snake-board-position" className="sr-only">
            Head at column {head.x + 1}, row {head.y + 1}.
            {game.food && ` Node at column ${game.food.x + 1}, row ${game.food.y + 1}.`}
          </span>
          <div className="absolute inset-0" key={run} aria-hidden="true">
            {game.body.map((segment, index) => (
              <div className="snake-cell" key={index} style={cellTransform(segment)}>
                <span className={index === 0 ? "snake-head" : "snake-segment"} data-direction={index === 0 ? game.direction : undefined} />
              </div>
            ))}
            {game.food && <div className="snake-cell snake-food" key={`${game.food.x}-${game.food.y}`} style={cellTransform(game.food)}><span /></div>}
          </div>
          {burst && (
            <GameBurst key={`${run}-${game.score}`} points={SNAKE_NODE_POINTS} x={(burst.x + 0.5) / SNAKE_BOARD_SIZE * 100} y={(burst.y + 0.5) / SNAKE_BOARD_SIZE * 100} />
          )}
          {status === "paused" && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/60">
              <p role="status" className="rounded-md border border-emerald-300/30 bg-black/70 px-5 py-3 font-mono text-sm text-[var(--accent)]">Paused</p>
            </div>
          )}
        </div>
        <div className="grid grid-cols-[repeat(4,minmax(0,1fr))_minmax(4.3rem,1.25fr)] gap-1 sm:gap-2" role="group" aria-label="Snake controls">
          {CONTROLS.map(({ direction, glyph }) => (
            <button
              className="games-control font-mono text-xl"
              type="button"
              aria-label={`Steer ${direction}`}
              key={direction}
              disabled={status !== "playing"}
              onClick={() => {
                steer(direction);
                board.current?.focus({ preventScroll: true });
              }}
            >{glyph}</button>
          ))}
          <button
            className="games-control text-xs"
            type="button"
            disabled={!active}
            onClick={() => {
              togglePause();
              board.current?.focus({ preventScroll: true });
            }}
          >{status === "paused" ? "Resume" : "Pause"}</button>
        </div>
      </div>
    </GamePage>
  );
}
