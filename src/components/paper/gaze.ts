/** Where the visitor's pointer is on the screen. Undefined until it first moves. */
let pointer: { x: number; y: number } | undefined;

if (typeof window !== "undefined") {
  window.addEventListener(
    "pointermove",
    ({ clientX: x, clientY: y }) => {
      pointer = { x, y };
    },
    { passive: true },
  );
}

/** Which way a pair of eyes at a point on the canvas must turn to follow the pointer. */
export function lookFrom(
  canvas: HTMLCanvasElement | null,
  x: number,
  y: number,
): [number, number] | undefined {
  if (!canvas || !pointer) return undefined;
  const { left, top } = canvas.getBoundingClientRect();
  const dx = pointer.x - left - x;
  const dy = pointer.y - top - y;
  const far = Math.max(140, Math.hypot(dx, dy));
  return [dx / far, dy / far];
}
