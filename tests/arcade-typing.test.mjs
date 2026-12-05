import assert from "node:assert/strict";
import test from "node:test";
import { getTypingResult, TYPING_DURATION_MS } from "../src/Arcade/services/typing.ts";

test("Typing Test computes WPM from correct characters and tracks mistakes", () => {
  assert.deepEqual(getTypingResult("look ahead", "look xh", 6000), {
    wordsPerMinute: 12,
    accuracy: 86,
    complete: false,
  });
});

test("Typing Test keeps WPM at zero until a second has elapsed", () => {
  assert.deepEqual(getTypingResult("look ahead", "lo", 100), {
    wordsPerMinute: 0,
    accuracy: 100,
    complete: false,
  });
  assert.equal(getTypingResult("look ahead", "", 0).accuracy, 0);
});

test("Typing Test finishes early when the player types the full passage accurately", () => {
  assert.deepEqual(getTypingResult("signal", "signal", 2000), {
    wordsPerMinute: 36,
    accuracy: 100,
    complete: true,
  });
  assert.equal(getTypingResult("signal", "signxl", 2000).complete, false);
});

test("Typing Test ends at 30 seconds and caps elapsed time when a timer is delayed", () => {
  assert.deepEqual(getTypingResult("look ahead", "look", TYPING_DURATION_MS + 1000), {
    wordsPerMinute: 2,
    accuracy: 100,
    complete: true,
  });
  assert.equal(getTypingResult("look ahead", "look", TYPING_DURATION_MS - 1).complete, false);
});
