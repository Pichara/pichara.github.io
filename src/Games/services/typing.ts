export const TYPING_DURATION_MS = 60_000;

const WORD_BANK = [
  "after", "alive", "amber", "angle", "answer", "archive", "arrow", "atlas", "awake", "balance",
  "basic", "beacon", "before", "branch", "bridge", "bright", "buffer", "build", "cable", "carry",
  "chain", "channel", "charge", "city", "clear", "clock", "cloud", "code", "color", "console",
  "core", "course", "data", "dawn", "decode", "delta", "diagram", "digital", "drift", "drive",
  "earth", "echo", "edge", "ember", "enter", "erase", "error", "exact", "exit", "field",
  "filter", "find", "flow", "focus", "forward", "frame", "gate", "glow", "green", "grid",
  "guide", "hand", "harbor", "head", "hidden", "hold", "horizon", "index", "input", "inside",
  "island", "jump", "key", "layer", "lead", "learn", "letter", "level", "light", "limit",
  "line", "link", "list", "local", "lock", "logic", "loop", "map", "mark", "memory",
  "merge", "metal", "mirror", "mode", "motion", "move", "network", "night", "north", "open",
  "orbit", "order", "output", "panel", "paper", "path", "phase", "pilot", "pixel", "plane",
  "point", "power", "press", "pulse", "quiet", "radio", "range", "rapid", "reach", "ready",
  "record", "relay", "reset", "river", "road", "root", "route", "scan", "screen", "search",
  "sector", "seed", "sense", "shade", "shift", "shore", "signal", "silent", "smooth", "solar",
  "source", "space", "spark", "speed", "spring", "stack", "start", "state", "steel", "step",
  "stone", "store", "storm", "stream", "switch", "system", "table", "target", "thread", "tile",
  "time", "token", "tower", "trace", "track", "train", "tunnel", "turn", "under", "unity",
  "update", "value", "vector", "vertex", "view", "voice", "watch", "wave", "wire", "word",
];

export interface TypingRun {
  words: readonly string[];
  submitted: readonly string[];
  current: string;
  correct: number;
  attempted: number;
  perfectWords: number;
  startedAt: number | null;
}

export function generateTypingWords(count: number, random: () => number): string[] {
  const words: string[] = [];
  let previous = -1;
  for (let index = 0; index < count; index++) {
    let pick = Math.floor(random() * (WORD_BANK.length - Number(previous >= 0)));
    if (previous >= 0 && pick >= previous) pick++;
    words.push(WORD_BANK[pick]);
    previous = pick;
  }
  return words;
}

export function createTypingRun(words: readonly string[]): TypingRun {
  return { words, submitted: [], current: "", correct: 0, attempted: 0, perfectWords: 0, startedAt: null };
}

function countCorrect(target: string, input: string): number {
  let correct = 0;
  for (let index = 0; index < input.length; index++) {
    if (target[index] === input[index]) correct++;
  }
  return correct;
}

export function enterTypingText(run: TypingRun, value: string, now: number): TypingRun {
  const target = run.words[run.submitted.length];
  if (!target || (run.startedAt !== null && now - run.startedAt >= TYPING_DURATION_MS)) return run;

  const input = value.trimStart();
  const startedAt = run.startedAt ?? (input ? now : null);
  const words = input.split(/\s+/);
  const current = words.pop() ?? "";
  if (words.length === 0) return { ...run, current, startedAt };

  const submitted = [...run.submitted];
  let { correct, attempted, perfectWords } = run;
  for (const word of words) {
    const expected = run.words[submitted.length];
    if (!expected) break;
    submitted.push(word);
    correct += countCorrect(expected, word) + 1;
    attempted += Math.max(expected.length, word.length) + 1;
    perfectWords += Number(expected === word);
  }

  return { ...run, startedAt, submitted, current, correct, attempted, perfectWords };
}

export function getTypingResult(run: TypingRun, elapsedMs: number) {
  const target = run.words[run.submitted.length] ?? "";
  const correct = run.correct + countCorrect(target, run.current);
  const attempted = run.attempted + run.current.length;
  const duration = Math.max(0, Math.min(elapsedMs, TYPING_DURATION_MS));
  return {
    accuracy: attempted > 0 ? Math.round(correct / attempted * 100) : 0,
    wordsPerMinute: duration >= 1000 ? Math.round(correct * 12_000 / duration) : 0,
    complete: elapsedMs >= TYPING_DURATION_MS,
  };
}
