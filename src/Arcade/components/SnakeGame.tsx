import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { GamePanel } from "./GamePanel";
import type { SnakeDirection } from "../services/snake";
import {
  SNAKE_BOARD_SIZE,
  advanceSnake,
  createSnakeGame,
  getSnakeSwipeDirection,
  queueSnakeTurn,
} from "../services/snake";

const STEP_MS = 180;
const PREVIEW = createSnakeGame(0.56);
const BOARD_CELLS = Array.from({ length: SNAKE_BOARD_SIZE ** 2 }, (_, index) => index);
const STEERING_KEYS: Partial<Record<string, SnakeDirection>> = {
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

function useSnakeGame() {
  const [game, setGame] = useState<ReturnType<typeof createSnakeGame> | null>(null);
  const [paused, setPaused] = useState(false);
  const running = game?.status === "playing" && !paused;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const foodRoll = Math.random();
      setGame((current) => current && advanceSnake(current, foodRoll));
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  function start() {
    setGame(createSnakeGame(Math.random()));
    setPaused(false);
  }

  function turn(direction: SnakeDirection) {
    if (running) setGame((current) => current && queueSnakeTurn(current, direction));
  }

  return { game, paused, running, start, turn, setPaused };
}

export default function SnakeGame() {
  const { game, paused, running, start, turn, setPaused } = useSnakeGame();
  const boardRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const { body, food } = game ?? PREVIEW;
  const head = body[0];
  const headIndex = head.y * SNAKE_BOARD_SIZE + head.x;
  const foodIndex = food && food.y * SNAKE_BOARD_SIZE + food.x;
  const segments = new Set(body.map(({ x, y }) => y * SNAKE_BOARD_SIZE + x));
  const statusText = {
    playing: paused ? "Paused." : "Playing.",
    lost: "Collision. Game over.",
    won: "Grid cleared. You win!",
  };

  function startGame() {
    swipe.current = null;
    start();
    boardRef.current?.focus();
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!running || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = STEERING_KEYS[event.key.toLowerCase()];
    if (!direction) return;
    event.preventDefault();
    turn(direction);
  }

  function beginSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!running || !event.isPrimary || event.pointerType === "mouse") return;
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const startPoint = swipe.current;
    if (!startPoint || event.pointerId !== startPoint.id) return;
    swipe.current = null;
    const direction = getSnakeSwipeDirection(event.clientX - startPoint.x, event.clientY - startPoint.y);
    if (direction) turn(direction);
  }

  return (
    <GamePanel
      title="Snake"
      gameId="snake"
      score={game?.score ?? 0}
      onStart={startGame}
      hasStarted={game !== null}
      instructions="Collect nodes and avoid the walls and your body. Use arrow keys, WASD, or swipe on the grid."
    >
      <div
        ref={boardRef}
        role="application"
        aria-label="Snake board"
        aria-describedby="arcade-snake-position"
        tabIndex={0}
        onKeyDown={handleKey}
        onPointerDown={beginSwipe}
        onPointerUp={endSwipe}
        onLostPointerCapture={() => { swipe.current = null; }}
        className={`mx-auto grid aspect-square w-full max-w-64 select-none gap-px rounded-lg border border-emerald-300/20 bg-[#030c07] p-2 ${running ? "touch-none" : ""}`}
        style={{ gridTemplateColumns: `repeat(${SNAKE_BOARD_SIZE}, minmax(0, 1fr))` }}
      >
        <span id="arcade-snake-position" className="sr-only">
          Snake head at column {head.x + 1}, row {head.y + 1}.
          {food && ` Node at column ${food.x + 1}, row ${food.y + 1}.`}
        </span>
        {BOARD_CELLS.map((index) => {
          let appearance = "rounded-sm bg-emerald-950/40";
          if (index === headIndex) appearance = "rounded-sm bg-emerald-100";
          else if (index === foodIndex) appearance = "rounded-full bg-[var(--accent)] ring-1 ring-inset ring-emerald-100";
          else if (segments.has(index)) appearance = "rounded-sm bg-emerald-500";
          return <span aria-hidden="true" className={`aspect-square ${appearance}`} key={index} />;
        })}
      </div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p role="status" className="font-mono text-xs text-[#a8c3b1]">
          {game ? statusText[game.status] : "Ready."}
        </p>
        {game?.status === "playing" && (
          <button
            type="button"
            className="min-h-11 rounded-md border border-emerald-300/20 px-3 text-sm text-[var(--accent)] hover:bg-emerald-950"
            onClick={() => {
              setPaused(!paused);
              if (paused) boardRef.current?.focus();
            }}
          >
            {paused ? "Resume" : "Pause"}
          </button>
        )}
      </div>
    </GamePanel>
  );
}
