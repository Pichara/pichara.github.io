import { lazy, Suspense, useLayoutEffect, useRef } from "react";

import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import MatrixRain from "../components/MatrixRain";
import GamesHub from "./GamesHub";
import "./games.css";

const SnakeGame = lazy(() => import("./games/SnakeGame"));
const TilesGame = lazy(() => import("./games/TilesGame"));
const TetrisGame = lazy(() => import("./games/TetrisGame"));
const MemoryGame = lazy(() => import("./games/MemoryGame"));
const TypingGame = lazy(() => import("./games/TypingGame"));

export default function Games() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const main = mainRef.current;
    if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="games-root relative isolate min-h-dvh bg-[#030a07] text-emerald-50">
          <div className="games-rain" aria-hidden="true"><MatrixRain enabled /></div>
          <main ref={mainRef} tabIndex={-1} className="games-main relative mx-auto w-full max-w-[76rem] px-4 pb-12 pt-5 sm:px-8 sm:pt-7 lg:px-10">
            <Suspense fallback={<p className="py-20 text-center font-mono text-[var(--accent)]" role="status">Loading game…</p>}>
              <Routes>
                <Route index element={<GamesHub />} />
                <Route path="snake" element={<SnakeGame />} />
                <Route path="2048" element={<TilesGame />} />
                <Route path="tetris" element={<TetrisGame />} />
                <Route path="memory" element={<MemoryGame />} />
                <Route path="typing-test" element={<TypingGame />} />
                <Route path="*" element={<Navigate to="/Games" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
