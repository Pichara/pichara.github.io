import { useCallback, useEffect, useRef, useState } from "react";

import type { TetrisAction, TetrisBoard, TetrisState } from "../services/tetris";
import { advanceTetris, createTetrisGame, getTetrisFallDelay, isTetrisGrounded } from "../services/tetris";

const LOCK_DELAY = 440;
const LOCK_RESETS = 8;
const DROP_TIME = 82;
const CLEAR_TIME = 190;
const REPEAT_DELAY = 152;
const REPEAT_INTERVAL = 47;

type TetrisStatus = "ready" | "playing" | "paused" | "lost";
type PlacementAnimation =
  | { phase: "drop"; endsAt: number; previousBoard: TetrisBoard }
  | { phase: "clear"; endsAt: number };

interface TetrisSession {
  game: TetrisState;
  status: TetrisStatus;
  animation: PlacementAnimation | null;
  round: number;
}

type RepeatableAction = "left" | "right" | "down";

function repeatable(action: TetrisAction): action is RepeatableAction {
  return action === "left" || action === "right" || action === "down";
}

function newClock(game: TetrisState, now: number) {
  return {
    fallAt: now + getTetrisFallDelay(game.lines),
    groundedAt: isTetrisGrounded(game) ? now : null,
    lockResets: 0,
  };
}

export function useTetrisGame() {
  const [session, setSession] = useState<TetrisSession>(() => ({
    game: createTetrisGame(0.31, 0.76),
    status: "ready",
    animation: null,
    round: 0,
  }));
  const current = useRef(session);
  const clock = useRef(newClock(session.game, 0));
  const held = useRef<{ action: RepeatableAction; repeatAt: number } | null>(null);
  const pending = useRef<TetrisAction | null>(null);

  const publish = useCallback((next: TetrisSession) => {
    current.current = next;
    setSession(next);
  }, []);

  const start = useCallback(() => {
    const game = createTetrisGame(Math.random(), Math.random());
    clock.current = newClock(game, performance.now());
    held.current = null;
    pending.current = null;
    publish({ game, status: "playing", animation: null, round: current.current.round + 1 });
  }, [publish]);

  const togglePause = useCallback(() => {
    const state = current.current;
    if (state.status !== "playing" && state.status !== "paused") return;
    const status = state.game.gameOver ? "lost" : state.status === "playing" ? "paused" : "playing";
    clock.current = newClock(state.game, performance.now());
    held.current = null;
    pending.current = null;
    publish({ ...state, status, animation: null });
  }, [publish]);

  const act = useCallback((action: TetrisAction, now = performance.now()) => {
    const state = current.current;
    if (state.status !== "playing") return;
    if (state.animation) {
      if (action !== "tick" && action !== "drop") pending.current = action;
      return;
    }

    const next = advanceTetris(state.game, action, Math.random());
    if (next === state.game) return;

    let animation: PlacementAnimation | null = null;
    if (next.piece.id !== state.game.piece.id) {
      clock.current = newClock(next, now);
      const placed = next.placement;
      if (placed && placed !== state.game.placement && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        if (placed.dropDistance > 0) {
          animation = { phase: "drop", endsAt: now + DROP_TIME, previousBoard: state.game.board };
        } else if (placed.clearedRows.length) {
          animation = { phase: "clear", endsAt: now + CLEAR_TIME };
        }
      }
    } else {
      const timer = clock.current;
      if (action === "down") timer.fallAt = now + getTetrisFallDelay(next.lines);
      if (!isTetrisGrounded(next)) {
        timer.groundedAt = null;
      } else if (timer.groundedAt === null) {
        timer.groundedAt = now;
      } else if (action !== "tick" && timer.lockResets < LOCK_RESETS) {
        timer.groundedAt = now;
        timer.lockResets++;
      }
    }
    publish({ ...state, game: next, animation, status: next.gameOver && !animation ? "lost" : "playing" });
  }, [publish]);

  const press = useCallback((action: TetrisAction) => {
    const now = performance.now();
    act(action, now);
    if (repeatable(action)) held.current = { action, repeatAt: now + REPEAT_DELAY };
  }, [act]);

  const release = useCallback((action?: TetrisAction) => {
    if (!action || action === held.current?.action) held.current = null;
  }, []);

  useEffect(() => {
    if (session.status !== "playing") return;

    function update(now: number) {
      frame = window.requestAnimationFrame(update);
      const state = current.current;
      if (state.status !== "playing") return;
      if (state.animation) {
        if (now < state.animation.endsAt) return;
        if (state.animation.phase === "drop" && state.game.placement?.clearedRows.length) {
          publish({ ...state, animation: { phase: "clear", endsAt: now + CLEAR_TIME } });
        } else {
          clock.current = newClock(state.game, now);
          publish({ ...state, animation: null, status: state.game.gameOver ? "lost" : "playing" });
          const queued = pending.current;
          pending.current = null;
          if (queued) act(queued, now);
        }
        return;
      }
      if (held.current && now >= held.current.repeatAt) {
        const { action } = held.current;
        held.current.repeatAt = now + REPEAT_INTERVAL;
        act(action, now);
        return;
      }
      const timer = clock.current;
      if (timer.groundedAt !== null) {
        if (now >= timer.groundedAt + LOCK_DELAY) act("tick", now);
      } else if (now >= timer.fallAt) {
        timer.fallAt = now + getTetrisFallDelay(state.game.lines);
        if (isTetrisGrounded(state.game)) timer.groundedAt = now;
        else act("tick", now);
      }
    }

    function checkVisibility() {
      if (document.hidden && current.current.status === "playing") togglePause();
    }

    let frame = window.requestAnimationFrame(update);
    document.addEventListener("visibilitychange", checkVisibility);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", checkVisibility);
    };
  }, [act, publish, session.status, togglePause]);

  return { ...session, start, togglePause, act, press, release };
}
