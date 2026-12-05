import assert from "node:assert/strict";
import test from "node:test";
import { createTypingRun, enterTypingText, generateTypingWords, getTypingResult, TYPING_DURATION_MS } from "../src/Games/services/typing.ts";

test("Typing Test computes WPM from correct characters and tracks mistakes", () => {
  const empty = createTypingRun(["look", "ahead"]);
  const first = enterTypingText(empty, "look ", 200);
  const second = enterTypingText(first, "xh", 1000);
  assert.deepEqual(getTypingResult(second, 6000), {
    wordsPerMinute: 12,
    accuracy: 86,
    complete: false,
  });
});

test("Typing Test keeps WPM at zero until a second has elapsed", () => {
  const empty = createTypingRun(["look", "ahead"]);
  const run = enterTypingText(empty, "lo", 1000);
  assert.deepEqual(getTypingResult(run, 100), {
    wordsPerMinute: 0,
    accuracy: 100,
    complete: false,
  });
  assert.equal(getTypingResult(empty, 0).accuracy, 0);
  assert.equal(run.startedAt, 1000);
});

test("Typing Test counts a full matching word without ending the timed run", () => {
  const empty = createTypingRun(["signal", "root"]);
  const run = enterTypingText(empty, "signal", 100);
  assert.deepEqual(getTypingResult(run, 2000), {
    wordsPerMinute: 36,
    accuracy: 100,
    complete: false,
  });
  const submitted = enterTypingText(run, "signal ", 2100);
  assert.deepEqual(submitted.submitted, ["signal"]);
  assert.equal(submitted.current, "");
  assert.equal(submitted.perfectWords, 1);
});

test("Typing Test ends at 60 seconds and rejects late input when a timer is delayed", () => {
  const run = enterTypingText(createTypingRun(["look", "ahead"]), "look", 100);
  assert.deepEqual(getTypingResult(run, TYPING_DURATION_MS + 1000), {
    wordsPerMinute: 1,
    accuracy: 100,
    complete: true,
  });
  assert.equal(getTypingResult(run, TYPING_DURATION_MS - 1).complete, false);
  assert.equal(enterTypingText(run, "looks", 100 + TYPING_DURATION_MS), run);
});

test("Typing Test generates random words without immediate repetitions", () => {
  const low = generateTypingWords(12, () => 0);
  const high = generateTypingWords(12, () => 0.999);
  assert.equal(low.length, 12);
  assert.notDeepEqual(low, high);
  assert.ok(low.every((word, index) => word && word !== low[index - 1]));
});

test("Typing Test counts missing and extra letters against accuracy", () => {
  const empty = createTypingRun(["signal", "root"]);
  const missing = enterTypingText(empty, "sig ", 200);
  const extra = enterTypingText(missing, "rootx", 2000);
  assert.equal(getTypingResult(missing, 2000).accuracy, 57);
  assert.equal(getTypingResult(extra, 2000).accuracy, 67);
});

test("Typing Test grades each submitted word when a keyboard enters a phrase at once", () => {
  const empty = createTypingRun(["look", "ahead", "signal"]);
  const run = enterTypingText(empty, "look   ahead sig", 100);
  assert.deepEqual(run.submitted, ["look", "ahead"]);
  assert.equal(run.current, "sig");
  assert.equal(run.perfectWords, 2);
  assert.equal(getTypingResult(run, 2000).accuracy, 100);
});
