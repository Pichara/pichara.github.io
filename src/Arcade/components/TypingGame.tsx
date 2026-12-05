import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, ClipboardEvent, DragEvent } from "react";
import { GamePanel } from "./GamePanel";
import { getTypingResult, TYPING_DURATION_MS, TYPING_PASSAGES } from "../services/typing";

interface TypingRound {
  passageIndex: number;
  input: string;
  startedAt: number | null;
  duration: number;
}

function preventInsertion(event: ClipboardEvent<HTMLTextAreaElement> | DragEvent<HTMLTextAreaElement>) {
  event.preventDefault();
}

export default function TypingGame() {
  const [round, setRound] = useState<TypingRound | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fieldId = useId();
  const passageId = useId();
  const passageIndex = round?.passageIndex ?? 0;
  const passage = TYPING_PASSAGES[passageIndex % TYPING_PASSAGES.length];
  const value = round?.input ?? "";
  const duration = round?.duration ?? 0;
  const startedAt = round?.startedAt ?? null;
  const result = getTypingResult(passage, value, duration);
  const secondsLeft = Math.ceil((TYPING_DURATION_MS - duration) / 1000);
  const hasStarted = round !== null;

  useLayoutEffect(() => {
    if (hasStarted) fieldRef.current?.focus();
  }, [hasStarted, passageIndex]);

  useEffect(() => {
    if (startedAt === null || result.complete) return;

    const timer = window.setInterval(() => {
      const elapsed = Math.min(performance.now() - startedAt, TYPING_DURATION_MS);
      setRound((current) => {
        if (!current || current.startedAt !== startedAt || current.input === passage) return current;
        return { ...current, duration: elapsed };
      });
    }, 200);

    return () => window.clearInterval(timer);
  }, [startedAt, result.complete, passage]);

  function start() {
    setRound((current) => ({
      passageIndex: current ? current.passageIndex + 1 : 0,
      input: "",
      startedAt: null,
      duration: 0,
    }));
  }

  function handleInputChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const input = event.target.value;
    const now = performance.now();
    setRound((current) => {
      if (!current || current.duration >= TYPING_DURATION_MS || current.input === passage) return current;
      const startTime = current.startedAt ?? now;
      const elapsed = now - startTime;
      if (elapsed >= TYPING_DURATION_MS) return { ...current, duration: TYPING_DURATION_MS };
      return { ...current, input, startedAt: startTime, duration: elapsed };
    });
  }

  return (
    <GamePanel
      title="Typing Test"
      gameId="typing"
      score={result.wordsPerMinute}
      scoreUnit="WPM"
      recordScore={result.complete ? result.wordsPerMinute : 0}
      onStart={start}
      hasStarted={hasStarted}
      instructions="Copy the passage in 30 seconds. The timer starts when you type."
    >
      <dl className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-[#a8c3b1] sm:text-sm">
        <div className="flex gap-2">
          <dt>Time left</dt>
          <dd className="tabular-nums text-emerald-100">{secondsLeft}s</dd>
        </div>
        <div className="flex gap-2">
          <dt>Accuracy</dt>
          <dd className="tabular-nums text-emerald-100">{value.length ? `${result.accuracy}%` : "—"}</dd>
        </div>
      </dl>
      <p id={passageId} className="sr-only">{passage}</p>
      <p aria-hidden="true" className="rounded-md border border-emerald-300/20 bg-[#030c07] p-3 font-mono text-sm leading-relaxed text-[#a8c3b1]">
        {Array.from(passage.slice(0, value.length), (character, index) => (
          <span
            key={index}
            className={value[index] === character ? "text-[var(--accent)]" : "bg-emerald-950 text-emerald-50 underline decoration-wavy underline-offset-2"}
          >
            {character}
          </span>
        ))}
        {passage.slice(value.length)}
      </p>
      <div>
        <label htmlFor={fieldId} className="block text-sm font-semibold text-emerald-100">Type the passage</label>
        <textarea
          id={fieldId}
          ref={fieldRef}
          aria-describedby={passageId}
          rows={3}
          value={value}
          maxLength={passage.length}
          readOnly={!hasStarted || result.complete}
          onChange={handleInputChange}
          onPaste={preventInsertion}
          onDrop={preventInsertion}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="mt-1 block w-full resize-y rounded-md border border-emerald-300/25 bg-[#030c07] p-3 font-mono text-base text-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300"
        />
      </div>
      <p role="status" className="text-sm text-[#a8c3b1] empty:sr-only">
        {result.complete && `Test complete. ${result.wordsPerMinute} WPM at ${result.accuracy}% accuracy.`}
      </p>
    </GamePanel>
  );
}
