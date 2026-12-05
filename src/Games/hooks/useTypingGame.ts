import { useEffect, useState } from "react";

import { createTypingRun, enterTypingText, generateTypingWords, getTypingResult, TYPING_DURATION_MS } from "../services/typing";

const WORD_BATCH_SIZE = 120;

function seedRun() {
  return createTypingRun(generateTypingWords(WORD_BATCH_SIZE, Math.random));
}

export function useTypingGame() {
  const [run, setRun] = useState(seedRun);
  const [round, setRound] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const result = getTypingResult(run, elapsed);
  const startedAt = run.startedAt;

  useEffect(() => {
    if (startedAt === null || result.complete) return;

    const timer = window.setInterval(() => {
      setElapsed(Math.min(performance.now() - startedAt, TYPING_DURATION_MS));
    }, 150);
    return () => window.clearInterval(timer);
  }, [startedAt, result.complete]);

  function restart() {
    setRun(seedRun());
    setElapsed(0);
    setRound((previous) => previous + 1);
  }

  function type(value: string) {
    if (!round || result.complete) return;

    const now = performance.now();
    const updated = enterTypingText(run, value, now);
    const needsWords = updated.submitted.length + 18 >= updated.words.length;
    setRun(needsWords && updated.submitted.length !== run.submitted.length
      ? { ...updated, words: [...updated.words, ...generateTypingWords(WORD_BATCH_SIZE, Math.random)] }
      : updated);
    if (updated.startedAt !== null) setElapsed(Math.min(now - updated.startedAt, TYPING_DURATION_MS));
  }

  return { run, round, result, elapsed, restart, type };
}
