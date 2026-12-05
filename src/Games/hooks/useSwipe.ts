import { useRef, type PointerEvent } from "react";

import { getSwipeDirection, type SwipeDirection } from "../services/swipe";

export default function useSwipe(onSwipe: (direction: SwipeDirection) => void, enabled: boolean) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!enabled || !event.isPrimary || event.pointerType === "mouse") return;
      start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const point = start.current;
      if (!enabled || !point || point.id !== event.pointerId) return;
      const direction = getSwipeDirection(event.clientX - point.x, event.clientY - point.y);
      if (!direction) return;
      start.current = null;
      onSwipe(direction);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const point = start.current;
      if (!point || point.id !== event.pointerId) return;
      start.current = null;
      if (!enabled) return;
      const direction = getSwipeDirection(event.clientX - point.x, event.clientY - point.y);
      if (direction) onSwipe(direction);
    },
    onLostPointerCapture() {
      start.current = null;
    },
  };
}
