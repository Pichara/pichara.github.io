import { useMemo, useRef, type KeyboardEvent } from "react";

import type { TetrisAction } from "../services/tetris";
import { useTetrisGame } from "../hooks/useTetrisGame";
import GameBurst from "../components/GameBurst";
import GamePage from "../components/GamePage";
import {
  getTetrisLanding,
  getTetrisLevel,
  getTetrisPieceCells,
  getTetrisPreview,
  getVisibleTetrisBoard,
  TETRIS_COLUMNS,
  TETRIS_LINES_PER_LEVEL,
  TETRIS_ROWS,
} from "../services/tetris";
import "./tetris.css";

const KEY_ACTIONS = new Map<string, TetrisAction>([
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
  ["ArrowUp", "rotate"],
  ["ArrowDown", "down"],
  [" ", "drop"],
  ["c", "hold"],
]);

const TOUCH_CONTROLS: readonly { action: TetrisAction; label: string; symbol: string }[] = [
  { action: "left", label: "Move left", symbol: "←" },
  { action: "right", label: "Move right", symbol: "→" },
  { action: "rotate", label: "Rotate", symbol: "↻" },
  { action: "down", label: "Soft drop", symbol: "↓" },
  { action: "drop", label: "Hard drop", symbol: "⇊" },
];

const CELL_LABELS = { empty: "·", stack: "X", active: "A", landing: "L" };

function cellTranslation(row: number, column: number, size = 1): string {
  return `translate3d(${column * 100 / size}%, ${row * 100 / size}%, 0)`;
}

export default function TetrisGame() {
  const { game, status, round, animation, start, togglePause, act, press, release } = useTetrisGame();
  const boardRef = useRef<HTMLDivElement>(null);
  const placement = game.placement;
  const dropping = animation?.phase === "drop" && placement !== null;
  const clearing = animation?.phase === "clear" && placement !== null;
  const board = animation?.phase === "drop" ? animation.previousBoard : clearing ? placement.beforeClear : game.board;
  const active = dropping ? placement.piece : clearing || game.gameOver ? null : game.piece;
  const activeShape = active && getTetrisPreview(active.kind);
  const activeSize = activeShape?.length ?? 1;
  const ghost = status === "playing" && !animation && !game.gameOver ? getTetrisLanding(game) : null;
  const visible = useMemo(() => getVisibleTetrisBoard(game), [game]);
  const level = getTetrisLevel(game.lines);
  const levelProgress = game.lines % TETRIS_LINES_PER_LEVEL;
  const canPlay = status === "playing";

  function restart() {
    start();
    boardRef.current?.focus({ preventScroll: true });
  }

  function pause() {
    togglePause();
    if (status === "paused") boardRef.current?.focus({ preventScroll: true });
  }

  function onBoardKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key.toLowerCase() === "p" && (canPlay || status === "paused")) {
      event.preventDefault();
      if (!event.repeat) pause();
      return;
    }
    const action = KEY_ACTIONS.get(event.key.toLowerCase()) ?? KEY_ACTIONS.get(event.key);
    if (!action || !canPlay) return;
    event.preventDefault();
    if (!event.repeat) press(action);
  }

  const previews = [
    { label: "Next", kind: game.nextKind },
    { label: "Hold", kind: game.heldKind },
  ];

  return (
    <GamePage
      gameId="tetris"
      status={status}
      score={game.score}
      onRestart={restart}
      instructions={(
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-sm">
          <dt><kbd className="tetris-key">←</kbd> <kbd className="tetris-key">→</kbd></dt><dd>Move</dd>
          <dt><kbd className="tetris-key">↑</kbd></dt><dd>Rotate</dd>
          <dt><kbd className="tetris-key">↓</kbd></dt><dd>Soft drop</dd>
          <dt><kbd className="tetris-key">Space</kbd></dt><dd>Hard drop</dd>
          <dt><kbd className="tetris-key">C</kbd></dt><dd>Hold a piece</dd>
          <dt><kbd className="tetris-key">P</kbd></dt><dd>Pause</dd>
        </dl>
      )}
      result={<p>{game.lines} {game.lines === 1 ? "line" : "lines"} cleared · Level {level}</p>}
    >
      <div className="tetris-console mx-auto">
        <div
          className="tetris-board"
          ref={boardRef}
          role="group"
          aria-label="Tetris playfield"
          aria-describedby="tetris-board-description"
          aria-details="tetris-board-details"
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Space C P"
          tabIndex={status === "ready" ? -1 : 0}
          onKeyDown={onBoardKeyDown}
          onKeyUp={(event) => {
            const action = KEY_ACTIONS.get(event.key);
            if (action) release(action);
          }}
          onBlur={() => release()}
        >
          <div className="pointer-events-none absolute inset-0" aria-hidden="true" key={round}>
            {board.flatMap((row, y) => row.map((block, x) => block && (
              <span
                className="tetris-cell tetris-cell--stack"
                data-kind={block.kind}
                key={block.id}
                style={{ transform: cellTranslation(y, x) }}
              />
            )))}
            {ghost && getTetrisPieceCells(ghost).map(({ row, column }, index) => (
              <span
                className="tetris-cell tetris-cell--ghost"
                data-kind={ghost.kind}
                key={`ghost-${index}`}
                style={{ transform: cellTranslation(row, column) }}
              />
            ))}
            {dropping && (
              <span
                className="tetris-drop-trail"
                style={{
                  left: `${(placement.piece.column + activeSize / 2) * 100 / TETRIS_COLUMNS}%`,
                  top: `${(placement.piece.row - placement.dropDistance + 0.5) * 100 / TETRIS_ROWS}%`,
                  height: `${placement.dropDistance * 100 / TETRIS_ROWS}%`,
                }}
              />
            )}
            {active && activeShape && (
              <span
                className={`tetris-piece${dropping ? " tetris-piece--dropping" : ""}`}
                data-kind={active.kind}
                key={`piece-${active.id}`}
                style={{
                  width: `${activeSize * 100 / TETRIS_COLUMNS}%`,
                  height: `${activeSize * 100 / TETRIS_ROWS}%`,
                  transform: cellTranslation(active.row, active.column, activeSize),
                }}
              >
                <span className="tetris-piece-rotation" style={{ transform: `rotate(${active.rotation * 90}deg)` }}>
                  {activeShape.flatMap((row, y) => Array.from(row, (cell, x) => cell === "#" && (
                    <span
                      className="tetris-active-cell"
                      key={`${x}-${y}`}
                      style={{
                        width: `${100 / activeSize}%`,
                        height: `${100 / activeSize}%`,
                        transform: cellTranslation(y, x),
                      }}
                    />
                  )))}
                </span>
              </span>
            )}
            {clearing && placement.clearedRows.map((row) => (
              <span
                key={`${placement.piece.id}-flash-${row}`}
                className="tetris-line-flash"
                style={{ top: `${row * 100 / TETRIS_ROWS}%` }}
              />
            ))}
            {!dropping && placement && placement.points > 0 && (
              <GameBurst
                key={`burst-${placement.piece.id}`}
                x={placement.clearedRows.length ? 50 : Math.min(88, Math.max(12, (placement.piece.column + 1.5) * 10))}
                y={placement.clearedRows.length
                  ? (placement.clearedRows[0] + 0.5) * 100 / TETRIS_ROWS
                  : Math.min(92, (placement.piece.row + 1) * 100 / TETRIS_ROWS)}
                points={placement.points}
              />
            )}
          </div>
          {status === "paused" && (
            <p className="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 bg-[#06150e]/95 py-4 text-center font-display text-xl font-semibold text-emerald-100">
              Paused
            </p>
          )}
        </div>
        <div className="min-w-0 space-y-2.5 sm:space-y-3" aria-label="Tetris stats" role="group">
          {previews.map(({ label, kind }) => {
            const shape = kind && getTetrisPreview(kind);
            return (
              <div key={label} className="rounded-lg border border-emerald-300/15 bg-[#050e0a] p-1.5 text-center sm:p-2.5">
                <p className="font-mono text-[0.65rem] uppercase tracking-wider text-emerald-100/70">{label}</p>
                <div
                  className="mx-auto grid aspect-square w-12 place-content-center gap-px sm:w-14"
                  role="img"
                  aria-label={kind ? `${label} piece ${kind}` : "Hold slot empty"}
                  style={shape ? { gridTemplateColumns: `repeat(${shape.length}, var(--tetris-preview-cell))` } : undefined}
                >
                  {shape && Array.from(shape.join(""), (cell, index) => (
                    <span
                      key={index}
                      className={cell === "#" ? "tetris-preview-cell" : ""}
                      data-kind={kind}
                      aria-hidden="true"
                    />
                  ))}
                  {!shape && <span aria-hidden="true" className="h-px w-4 bg-emerald-300/20" />}
                </div>
              </div>
            );
          })}
          <dl className="grid gap-x-2 gap-y-1.5 rounded-lg border border-emerald-300/15 bg-[#050e0a] p-2 text-center font-mono sm:grid-cols-2">
            <div>
              <dt className="text-xs text-emerald-100/70">Level</dt>
              <dd className="text-lg font-semibold tabular-nums text-[var(--accent)]">{level}</dd>
            </div>
            <div>
              <dt className="text-xs text-emerald-100/70">Lines</dt>
              <dd className="text-lg font-semibold tabular-nums text-[var(--accent)]">{game.lines}</dd>
            </div>
            <div
              className="col-span-full grid grid-cols-8 gap-0.5 sm:gap-1"
              role="progressbar"
              aria-label="Level progress"
              aria-valuemin={0}
              aria-valuemax={TETRIS_LINES_PER_LEVEL}
              aria-valuenow={levelProgress}
              aria-valuetext={`${TETRIS_LINES_PER_LEVEL - levelProgress} lines to the next level`}
            >
              {Array.from({ length: TETRIS_LINES_PER_LEVEL }, (_, index) => (
                <span key={index} aria-hidden="true" className={`h-1 rounded-full ${index < levelProgress ? "bg-emerald-300" : "bg-emerald-300/15"}`} />
              ))}
            </div>
          </dl>
        </div>
        <p id="tetris-board-description" className="sr-only">
          {active && `Active ${active.kind} piece. Next ${game.nextKind} piece. `}
          Use the arrow keys, Space to drop, C to hold, and P to pause.
        </p>
        <div id="tetris-board-details" className="sr-only">
          <p>Board from top to bottom. Dot is empty, X is stacked, A is active, and L is the landing position.</p>
          {visible.map((row, index) => (
            <p key={index}>Row {index + 1}. {row.map((cell) => CELL_LABELS[cell]).join(" ")}</p>
          ))}
        </div>
        <div className="col-span-2 mt-3 grid grid-cols-5 gap-1.5" role="group" aria-label="Tetris movement controls">
          {TOUCH_CONTROLS.map(({ action, label, symbol }) => (
            <button
              key={action}
              type="button"
              className="games-control tetris-touch-control text-xl"
              aria-label={label}
              title={label}
              disabled={!canPlay}
              onClick={() => act(action)}
            >
              <span aria-hidden="true">{symbol}</span>
            </button>
          ))}
        </div>
        <div className="col-span-2 mt-2 grid grid-cols-2 gap-2">
          <button
            className="games-control tetris-touch-control text-sm"
            type="button"
            disabled={!canPlay || !game.holdAvailable}
            onClick={() => act("hold")}
          >
            Hold
          </button>
          <button
            className="games-control tetris-touch-control text-sm"
            type="button"
            onClick={pause}
            disabled={!canPlay && status !== "paused"}
          >
            {status === "paused" ? "Resume" : "Pause"}
          </button>
        </div>
        <p role="status" className="sr-only">
          {status === "paused" ? "Paused." : placement?.clearedRows.length
            ? `${placement.clearedRows.length} ${placement.clearedRows.length === 1 ? "line" : "lines"} cleared. ${game.lines} total.`
            : ""}
        </p>
      </div>
    </GamePage>
  );
}
