import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

import { useIsPresent } from "motion/react";
import { div as MotionDiv } from "motion/react-m";

import GameBurst from "./GameBurst";
import { celebrateBest, celebrateWin, shouldCelebrate } from "../utils/confetti";

type GameOverlayProps = {
  status: "ready" | "won" | "lost" | "complete";
  title: string;
  onRestart: () => void;
  result?: ReactNode;
  score: number;
  best: number;
  isNewBest: boolean;
  unit: string;
};

const HEADINGS = { won: "You win!", lost: "Game over", complete: "Time’s up", ready: "" };

export default function GameOverlay({ status, title, onRestart, result, score, best, isNewBest, unit }: GameOverlayProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const celebratedRef = useRef<string | null>(null);
  const ready = status === "ready";
  const present = useIsPresent();

  useLayoutEffect(() => {
    if (!ready) buttonRef.current?.focus({ preventScroll: true });
  }, [ready]);

  // Fire the confetti burst exactly once per outcome. The overlay is keyed
  // by status, so it remounts for each new outcome; the ref also guards
  // against a re-fire when isNewBest flips after the overlay first shows
  // (the best score is recorded by a parent effect that runs after this
  // one on the outcome frame).
  useEffect(() => {
    if (ready || !shouldCelebrate(status, isNewBest)) return;
    const kind = status === "won" ? "win" : "best";
    const key = `${status}:${kind}`;
    if (celebratedRef.current === key) return;
    celebratedRef.current = key;
    if (kind === "win") celebrateWin();
    else celebrateBest();
  }, [status, isNewBest, ready]);

  return (
    <MotionDiv
      className={`games-overlay${ready ? " games-overlay-ready" : ""}`}
      aria-hidden={!present || undefined}
      style={{ pointerEvents: present ? "auto" : "none" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: .18 }}
    >
      <MotionDiv
        className="games-overlay-card"
        data-outcome={status}
        initial={{ scale: .92, y: 14 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: .97, y: 6 }}
        transition={{ type: "spring", stiffness: 410, damping: 27 }}
      >
        {status === "won" && <GameBurst x={50} y={50} celebrate />}
        {!ready && <h2 className="font-display text-4xl font-bold tracking-tight" role="status">{HEADINGS[status]}</h2>}
        {!ready && (
          <dl className="games-scoreboard" aria-label="Final score">
            <div><dt>Score</dt><dd>{score.toLocaleString()} <span>{unit}</span></dd></div>
            <div><dt>Best</dt><dd>{best.toLocaleString()} <span>{unit}</span></dd></div>
          </dl>
        )}
        {result && !ready && <div className="text-sm leading-relaxed text-emerald-100/85">{result}</div>}
        <button ref={buttonRef} type="button" className="games-button games-button-large" disabled={!present} onClick={onRestart}>
          {ready ? `Start ${title}` : "Play again"} <span aria-hidden="true">↗</span>
        </button>
      </MotionDiv>
    </MotionDiv>
  );
}
