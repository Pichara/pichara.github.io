import SnakeGame from "./components/SnakeGame";
import TilesGame from "./components/TilesGame";
import TetrisGame from "./components/TetrisGame";
import MemoryGame from "./components/MemoryGame";
import TypingGame from "./components/TypingGame";

export default function Arcade() {
  return (
    <section id="arcade" className="section container-shell" aria-labelledby="arcade-title">
      <div className="section-heading" data-reveal>
        <h2 id="arcade-title" className="section-title">Arcade</h2>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <SnakeGame />
        <TilesGame />
        <TetrisGame />
        <MemoryGame />
        <div className="min-w-0 md:col-span-2">
          <TypingGame />
        </div>
      </div>
    </section>
  );
}
