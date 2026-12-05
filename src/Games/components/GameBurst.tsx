import { useState, type CSSProperties } from "react";

import { span as MotionSpan } from "motion/react-m";

const SPARKS = Array.from({ length: 12 }, (_, index) => {
  const angle = index * Math.PI / 6;
  const radius = 26 + (index % 3) * 11;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
});

type GameBurstProps = { x?: number; y?: number; points?: number; celebrate?: boolean; delay?: number };

export default function GameBurst({ x = 50, y = 50, points, celebrate = false, delay = 0 }: GameBurstProps) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  return (
    <span className={celebrate ? "games-burst games-celebrate" : "games-burst"} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">
      {SPARKS.map(({ x, y }, index) => (
        <span key={index} className="games-spark" style={{ "--spark-x": `${x}px`, "--spark-y": `${y}px`, animationDelay: `${delay}s` } as CSSProperties} />
      ))}
      {points !== undefined && points > 0 && (
        <MotionSpan
          className="games-pop"
          initial={{ y: 0, scale: .75, opacity: 0 }}
          animate={{ y: -34, scale: 1, opacity: [0, 1, 1, 0] }}
          transition={{
            y: { type: "spring", stiffness: 165, damping: 24, delay },
            scale: { type: "spring", stiffness: 440, damping: 18, delay },
            opacity: { duration: .72, times: [0, .13, .56, 1], delay },
          }}
        >+{points}</MotionSpan>
      )}
      <span className="games-burst-life" style={{ animationDelay: `${delay}s` }} onAnimationEnd={() => setVisible(false)} />
    </span>
  );
}
