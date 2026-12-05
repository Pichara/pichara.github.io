const MIN_KEY = 1;
const MAX_KEY = 100;
const MAX_GUESSES = 7;

export const QUANTUM_ROOT_KEY_INTRO = [
  "[Quantum Root Key] Connection established.",
  `Guess the key from ${MIN_KEY} to ${MAX_KEY}. You have ${MAX_GUESSES} tries. Type quit to disconnect.`,
];

export type QuantumRootKeyState = {
  secret: number;
  guessesLeft: number;
};

type QuantumRootKeyTurn = {
  game: QuantumRootKeyState | null;
  message: string;
};

export function createQuantumRootKey(roll: number): QuantumRootKeyState {
  return {
    secret: MIN_KEY + Math.floor(roll * (MAX_KEY - MIN_KEY + 1)),
    guessesLeft: MAX_GUESSES,
  };
}

export function playQuantumRootKey(game: QuantumRootKeyState, input: string): QuantumRootKeyTurn {
  const entry = input.trim().toLowerCase();
  if (entry === "quit") {
    return { game: null, message: "[DISCONNECTED] Returning to the shell." };
  }

  const guess = Number(entry);
  if (!/^\d+$/.test(entry) || guess < MIN_KEY || guess > MAX_KEY) {
    return { game, message: `[INVALID INPUT] Enter a whole number from ${MIN_KEY} to ${MAX_KEY} or type quit.` };
  }

  if (guess === game.secret) {
    return { game: null, message: `[ACCESS GRANTED] Root key ${game.secret} accepted. Welcome to the Matrix.` };
  }

  const guessesLeft = game.guessesLeft - 1;
  if (guessesLeft === 0) {
    return { game: null, message: `[ACCESS DENIED] Connection closed. The root key was ${game.secret}.` };
  }

  const hint = guess < game.secret ? "Try higher." : "Try lower.";
  const count = `${guessesLeft} ${guessesLeft === 1 ? "guess" : "guesses"} left.`;
  return { game: { ...game, guessesLeft }, message: `[KEY MISMATCH] ${hint} ${count}` };
}
