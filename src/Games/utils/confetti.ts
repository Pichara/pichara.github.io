// Type-only: erased at build time, so canvas-confetti stays out of the
// GamePage chunk. The runtime module is loaded lazily in fire() below.
import type confetti from "canvas-confetti";

import type { GameStatus } from "../types/game";

/** Matrix-theme palette: greens with a gold accent, matching the site. */
const MATRIX_COLORS = ["#22c55e", "#4ade80", "#a3e635", "#facc15", "#fde047", "#10b981"];

/**
 * True when a win celebration should fire for an outcome: every win, and a
 * loss or a finished run only when it also set a new best score. "ready",
 * "playing" and "paused" never celebrate.
 */
export function shouldCelebrate(status: GameStatus, isNewBest: boolean): boolean {
  if (status === "won") return true;
  if (status === "lost" || status === "complete") return isNewBest;
  return false;
}

function motionAllowed(): boolean {
  try {
    if (typeof window === "undefined" || typeof document === "undefined") return false;
    if (typeof window.matchMedia !== "function") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Fire every burst of one celebration together. canvas-confetti is fetched
 * with a dynamic import() only now — at celebration time — instead of riding
 * in the GamePage chunk downloaded when any game opens. The reduced-motion
 * check runs first, so users who prefer reduced motion (and non-browser
 * callers) never download the chunk at all; disableForReducedMotion stays on
 * as the library's own re-check at launch time. All bursts launch in order
 * from the same loaded module, preserving their relative timing.
 */
function fire(bursts: confetti.Options[]): void {
  if (!motionAllowed()) return;
  void import("canvas-confetti")
    .then(({ default: launch }) => {
      for (const options of bursts) {
        try {
          void launch({ colors: MATRIX_COLORS, disableForReducedMotion: true, ...options });
        } catch {
          // Celebrations are cosmetic and must never break the game.
        }
      }
    })
    .catch(() => {
      // The chunk failed to load (e.g. offline): skip the celebration
      // silently rather than surfacing an unhandled rejection.
    });
}

/** Full celebration for a win: a central burst plus two side cannons. */
export function celebrateWin(): void {
  fire([
    { particleCount: 130, spread: 80, startVelocity: 42, origin: { y: 0.6 } },
    { particleCount: 70, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } },
    { particleCount: 70, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } },
  ]);
}

/** Smaller single burst for a loss or a finished run that set a new best. */
export function celebrateBest(): void {
  fire([{ particleCount: 60, spread: 65, startVelocity: 32, origin: { y: 0.7 } }]);
}
