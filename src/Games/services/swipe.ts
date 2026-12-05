export type SwipeDirection = "up" | "down" | "left" | "right";

export function getSwipeDirection(deltaX: number, deltaY: number): SwipeDirection | null {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 16) return null;
  if (Math.abs(deltaX) >= Math.abs(deltaY)) return deltaX < 0 ? "left" : "right";
  return deltaY < 0 ? "up" : "down";
}
