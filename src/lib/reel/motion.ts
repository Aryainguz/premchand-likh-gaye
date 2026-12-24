/** Small timing helpers. Times are in seconds, progress runs from 0 to 1. */

export const clamp = (x: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, x));

/** Puppets move in steps, like stop motion: twelve poses a second. */
export const POSES_PER_SECOND = 12;
export const onTwos = (t: number) =>
  Math.floor(t * POSES_PER_SECOND + 1e-6) / POSES_PER_SECOND;

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const smooth = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};

/** Arrives with a little overshoot, the way card snaps into place. */
export const snap = (x: number) => {
  const k = clamp(x) - 1;
  return 1 + 2.4 * k * k * k + 1.4 * k * k;
};

/** Degrees of swing for something on a string, `t` seconds after it was dropped. */
export const swing = (t: number, degrees = 9) =>
  t < 0
    ? 0
    : degrees * Math.exp(-1.7 * t) * Math.sin(t * 7.5 + 0.6) +
      1.1 * Math.sin(t * 1.9);

/** A steady value between 0 and 1 for a whole number; the same every time. */
export const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
