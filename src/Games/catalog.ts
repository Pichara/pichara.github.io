import type { GameId } from "./types/game";

type Game = {
  id: GameId;
  title: string;
  description: string;
  unit: "pts" | "WPM";
  icon: string;
};

export const GAME_ORDER: readonly GameId[] = ["snake", "2048", "tetris", "memory", "typing-test"];

export const GAMES: Record<GameId, Game> = {
  snake: { id: "snake", title: "Snake", description: "Collect nodes as the grid gets faster.", unit: "pts", icon: "M4 19h8v-6H6V6h9 M15 4h4v4h-4z M20 15h1" },
  "2048": { id: "2048", title: "2048", description: "Slide and merge tiles to reach 2048.", unit: "pts", icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
  tetris: { id: "tetris", title: "Tetris", description: "Stack falling blocks and clear full lines.", unit: "pts", icon: "M4 4h8v5h7v10h-5v-5H9V9H4z M9 4v5 M14 9v5" },
  memory: { id: "memory", title: "Memory", description: "Flip cards and match all eight pairs.", unit: "pts", icon: "M4 7l9-4 3 5 M6 12l10-5 5 11-10 5z M12 14l3-1m-2 4 3-1" },
  "typing-test": { id: "typing-test", title: "Typing Test", description: "Type random words against a 60-second clock.", unit: "WPM", icon: "M2 6h20v12H2z M6 10h1m4 0h1m4 0h2M6 14h1m4 0h7" },
};
