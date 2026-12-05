export const TYPING_DURATION_MS = 30_000;

export const TYPING_PASSAGES = [
  "The green cursor blinks at the edge of the screen. Beyond it, a ribbon of code slips through the city as the streetlights give way to dawn. Follow the signal through each quiet station, keep your eyes on the next word, and remember that the smallest detail can change the path you take.",
  "A quiet terminal sits in the corner of the room. The keys click as you trace a route through the network, one line at a time. Somewhere across the city another screen lights up, and the message you sent returns with a time, a place, and a single word of advice.",
  "The last train leaves just before midnight. You watch the station wall fade into the window as the tunnel bends. A string of green lights marks the way between the tracks, and the steady rhythm makes it easy to count the seconds until the train returns to the open air.",
] as const;

export function getTypingResult(target: string, input: string, elapsedMs: number) {
  let correct = 0;
  for (let index = 0; index < input.length; index++) {
    if (input[index] === target[index]) correct++;
  }

  const duration = Math.min(elapsedMs, TYPING_DURATION_MS);
  const accuracy = input.length > 0 ? Math.round(correct / input.length * 100) : 0;
  // Wait for one second of input before extrapolating a word-per-minute rate.
  const wordsPerMinute = duration >= 1000 ? Math.round(correct / 5 * 60_000 / duration) : 0;

  return {
    accuracy,
    wordsPerMinute,
    complete: input === target || elapsedMs >= TYPING_DURATION_MS,
  };
}
