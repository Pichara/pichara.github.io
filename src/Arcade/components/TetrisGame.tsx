import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { GamePanel } from "./GamePanel";
import {
  advanceTetris,
  createTetrisGame,
  getTetrisFallDelay,
  getTetrisLevel,
  getTetrisPreview,
  getVisibleTetrisBoard,
  type TetrisAction,
  type TetrisState,
} from "../services/tetris";

const KEY_ACTIONS = new Map<string, TetrisAction>([
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
  ["ArrowUp", "rotate"],
  ["ArrowDown", "down"],
  [" ", "drop"],
]);

const CONTROLS: readonly { action: TetrisAction; label: string; symbol: string }[] = [
  { action: "left", label: "Move left", symbol: "←" },
  { action: "right", label: "Move right", symbol: "→" },
  { action: "rotate", label: "Rotate", symbol: "↻" },
  { action: "down", label: "Move down", symbol: "↓" },
  { action: "drop", label: "Drop", symbol: "⇊" },
];

const CELL_STYLES = {
  empty: "bg-emerald-950/50",
  stack: "bg-emerald-500/70",
  active: "bg-[var(--accent-soft)]",
  landing: "border border-emerald-400/50 bg-emerald-500/10",
};

const CELL_LETTERS = { empty: ".", stack: "X", active: "A", landing: "L" };

const CONTROL_STYLE =
  "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-emerald-300/20 bg-emerald-950/60 px-2 text-[var(--accent-soft)] hover:border-emerald-300/60 disabled:cursor-default disabled:opacity-40";

export default function TetrisGame() {
  const [game, setGame] = useState<TetrisState | null>(null);
  const [paused, setPaused] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const hasActiveGame = game !== null && !game.gameOver;
  const running = hasActiveGame && !paused;
  const lines = game?.lines ?? 0;
  const fallDelay = getTetrisFallDelay(lines);

  useEffect(() => {
    if (!running) return;

    const timer = window.setInterval(() => {
      const roll = Math.random();
      setGame((current) => current && advanceTetris(current, "tick", roll));
    }, fallDelay);
    return () => window.clearInterval(timer);
  }, [running, fallDelay]);

  function start() {
    setGame(createTetrisGame(Math.random(), Math.random()));
    setPaused(false);
    boardRef.current?.focus({ preventScroll: true });
  }

  function play(action: TetrisAction) {
    if (!running) return;

    const roll = Math.random();
    setGame((current) => current && advanceTetris(current, action, roll));
  }

  function handleBoardKey(event: KeyboardEvent<HTMLDivElement>) {
    const action = KEY_ACTIONS.get(event.key);
    if (!running || !action || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    if (action === "drop" && event.repeat) return;
    play(action);
  }

  const visible = getVisibleTetrisBoard(game);
  const preview = game && !game.gameOver ? getTetrisPreview(game.nextKind) : null;

  return (
    <GamePanel
      title="Tetris"
      gameId="tetris"
      score={game?.score ?? 0}
      onStart={start}
      hasStarted={game !== null}
      instructions="Clear full rows. Use ← and → to move, ↑ to rotate, ↓ to lower, and Space to drop. Touch controls are below."
    >
      <div className="mx-auto flex w-full max-w-[18rem] items-start gap-3 rounded-lg border border-emerald-300/20 bg-[#030c07] p-3 sm:gap-4">
        <div
          ref={boardRef}
          role="group"
          aria-label="Tetris playfield"
          aria-describedby="arcade-tetris-board-description"
          aria-details="arcade-tetris-board-details"
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Space"
          tabIndex={hasActiveGame ? 0 : -1}
          onKeyDown={handleBoardKey}
          className="grid aspect-[5/9] w-full min-w-0 grid-cols-10 grid-rows-[repeat(18,minmax(0,1fr))] gap-px border border-emerald-300/25 bg-black p-px"
        >
          {visible.map((row, rowIndex) => row.map((cell, columnIndex) => (
            <span key={`${rowIndex}-${columnIndex}`} aria-hidden="true" className={CELL_STYLES[cell]} />
          )))}
        </div>
        <div className="w-16 shrink-0 font-mono text-xs text-[#a8c3b1]">
          <p>Next</p>
          <div
            className="my-2 grid aspect-square w-12 gap-px rounded border border-emerald-300/20 p-1.5"
            style={preview ? { gridTemplateColumns: `repeat(${preview.length}, minmax(0, 1fr))` } : undefined}
            role="img"
            aria-label={preview ? `${game?.nextKind} piece` : "No upcoming piece"}
          >
            {preview?.flatMap((row, rowIndex) => Array.from(row, (cell, columnIndex) => (
              <span
                key={`${rowIndex}-${columnIndex}`}
                aria-hidden="true"
                className={cell === "#" ? "bg-[var(--accent)]" : "bg-transparent"}
              />
            )))}
          </div>
          <dl className="mt-5 space-y-3 tabular-nums">
            <div><dt>Lines</dt><dd className="text-[var(--accent)]">{lines}</dd></div>
            <div><dt>Level</dt><dd className="text-[var(--accent)]">{getTetrisLevel(lines)}</dd></div>
          </dl>
        </div>
      </div>
      <p id="arcade-tetris-board-description" className="sr-only">
        {hasActiveGame && `Active ${game.piece.kind} piece. Next ${game.nextKind} piece. `}
        Left and right arrows move, up rotates, down lowers, and Space drops.
      </p>
      <div id="arcade-tetris-board-details" className="sr-only">
        <p>Playfield from top to bottom. Dot is empty, X is stacked, A is active, and L is the landing position.</p>
        {visible.map((row, index) => (
          <p key={index}>Row {index + 1}. {row.map((cell) => CELL_LETTERS[cell]).join(" ")}</p>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Tetris controls">
        {CONTROLS.map(({ action, label, symbol }) => (
          <button
            key={action}
            type="button"
            className={`${CONTROL_STYLE} font-mono text-lg`}
            aria-label={label}
            title={label}
            disabled={!running}
            onClick={() => play(action)}
          >
            {symbol}
          </button>
        ))}
        <button
          type="button"
          className={`${CONTROL_STYLE} text-xs font-semibold`}
          disabled={!hasActiveGame}
          onClick={() => {
            if (paused) boardRef.current?.focus({ preventScroll: true });
            setPaused(!paused);
          }}
        >
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
      <p role="status" className="min-h-5 text-center text-xs text-[#a8c3b1]">
        {game?.gameOver ? "Game over. The stack reached the top." : paused ? "Paused." : ""}
      </p>
    </GamePanel>
  );
}
