import { useId, useLayoutEffect, useRef } from "react";

import { useTypingGame } from "../hooks/useTypingGame";
import GameBurst from "../components/GameBurst";
import GamePage from "../components/GamePage";
import { TYPING_DURATION_MS } from "../services/typing";
import "./typing-game.css";

const WORDS_PER_VIEW = 14;

export default function TypingGame() {
  const { run, round, result, elapsed, restart, type } = useTypingGame();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const promptId = useId();
  const wordIndex = run.submitted.length;
  const firstWord = Math.floor(wordIndex / WORDS_PER_VIEW) * WORDS_PER_VIEW;
  const displayed = run.words.slice(firstWord, firstWord + WORDS_PER_VIEW);
  const remaining = Math.ceil((TYPING_DURATION_MS - elapsed) / 1000);
  const clock = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
  const hasTyped = run.startedAt !== null;
  const status = result.complete ? "complete" : round > 0 ? "playing" : "ready";

  useLayoutEffect(() => {
    if (round > 0) inputRef.current?.focus({ preventScroll: true });
  }, [round]);

  return (
    <GamePage
      gameId="typing-test"
      score={result.wordsPerMinute}
      recordScore={result.complete ? result.wordsPerMinute : 0}
      status={status}
      onRestart={restart}
      stats={(
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-emerald-100/65">Accuracy</dt>
            <dd className="mt-1 font-mono text-xl tabular-nums text-[var(--accent)]">{hasTyped ? `${result.accuracy}%` : "—"}</dd>
          </div>
          <div>
            <dt className="text-emerald-100/65">Correct words</dt>
            <dd className="mt-1 font-mono text-xl tabular-nums text-[var(--accent)]">{run.perfectWords}</dd>
          </div>
        </dl>
      )}
      instructions={(
        <>
          <p>Type the highlighted word and press <kbd className="games-typing-key">Space</kbd> for the next one. The clock starts with your first letter.</p>
          <p>Use Backspace to fix the current word. Your WPM is based on correctly typed characters.</p>
        </>
      )}
      result={(
        <dl className="grid grid-cols-2 gap-x-5 gap-y-2">
          <div><dt>Accuracy</dt><dd className="font-mono text-lg text-[var(--accent)]">{result.accuracy}%</dd></div>
          <div><dt>Correct words</dt><dd className="font-mono text-lg text-[var(--accent)]">{run.perfectWords}</dd></div>
        </dl>
      )}
    >
      <div className="games-typing-terminal relative mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-emerald-300/25 bg-[#040f09]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-300/15 bg-emerald-950/50 px-4 py-3 font-mono text-xs sm:px-6">
          <span className="flex items-center gap-2 text-emerald-100/75">
            <span className="games-typing-light" aria-hidden="true" />
            {hasTyped ? "Test running" : "Waiting for input"}
          </span>
          <output aria-label="Seconds remaining" aria-live="off" className="font-semibold tabular-nums text-[var(--accent)]" data-urgent={remaining <= 10}>
            {clock}
          </output>
        </div>
        <div className="h-0.5 bg-[#13291b]" aria-hidden="true">
          <div className="games-typing-meter h-full origin-left bg-[var(--accent)]" style={{ transform: `scaleX(${1 - elapsed / TYPING_DURATION_MS})` }} />
        </div>
        <div className="p-4 sm:p-6">
          <div className="games-typing-words min-h-[7rem]" aria-hidden="true" key={`${round}-${firstWord}`}>
            {displayed.map((word, offset) => {
              const index = firstWord + offset;
              const active = index === wordIndex;
              const done = index < wordIndex;
              const typed = active ? run.current : run.submitted[index] ?? "";
              const letters = [...word, ...typed.slice(word.length)];

              return (
                <span key={index} className="games-typing-word" data-active-word={active || undefined}>
                  {letters.map((letter, column) => {
                    const next = active && column === typed.length;
                    const compared = typed[column];
                    const state = compared === undefined ? done ? "incorrect" : "pending" : compared === word[column] ? "correct" : "incorrect";
                    return <span key={column} data-letter={state} data-next={next || undefined}>{letter}</span>;
                  })}
                  {active && typed.length >= word.length && <span className="games-typing-caret" />}
                </span>
              );
            })}
          </div>
          <p id={promptId} className="sr-only" aria-live="polite">Next word {run.words[wordIndex]}</p>
          <label htmlFor={inputId} className="mb-2 mt-5 block text-sm font-semibold text-emerald-100">Type the highlighted word</label>
          <div className="relative flex items-center rounded-lg border border-emerald-300/30 bg-black/60 focus-within:border-emerald-300">
            <span aria-hidden="true" className="pl-3 pr-1 font-mono text-[var(--accent)]">›</span>
            <input
              id={inputId}
              ref={inputRef}
              type="text"
              aria-describedby={promptId}
              value={run.current}
              maxLength={24}
              onChange={(event) => type(event.currentTarget.value)}
              onPaste={(event) => event.preventDefault()}
              onDrop={(event) => event.preventDefault()}
              readOnly={status !== "playing"}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="min-h-12 w-full min-w-0 rounded-lg bg-transparent px-3 !font-mono text-base text-emerald-50 focus-visible:outline-none"
            />
          </div>
          {run.perfectWords > 0 && (
            <GameBurst key={`${round}-${run.perfectWords}`} points={1} x={82} y={67} />
          )}
        </div>
      </div>
    </GamePage>
  );
}
