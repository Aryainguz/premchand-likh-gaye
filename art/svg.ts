/** Tiny SVG helpers, so each cut-out reads like a drawing instead of markup. */

export const INK = "#241a3a";

export const path = (d: string, fill: string) =>
  `<path d="${d}" fill="${fill}"/>`;

export const line = (d: string, stroke: string, width: number) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

export const oval = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;

export const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  r = 0,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

export const star = (
  x: number,
  y: number,
  r: number,
  fill: string,
  points = 5,
  inner = 0.42,
) => {
  const at = (i: number) => {
    const radius = i % 2 ? r * inner : r;
    const a = (i * Math.PI) / points;
    return `${(x + radius * Math.sin(a)).toFixed(1)} ${(y - radius * Math.cos(a)).toFixed(1)}`;
  };
  return path(
    `M${Array.from({ length: points * 2 }, (_, i) => at(i)).join(" L")} Z`,
    fill,
  );
};

export const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join("");

/** A cut-out: its drawing, its size, and the point it is pinned and turned at. */
export interface Cutout {
  width: number;
  height: number;
  pin: [x: number, y: number];
  body: string;
}

/** A small seeded random generator, so every build cuts the same paper. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A torn-paper hill or skyline that fills everything below `y`. */
export function hill(
  y: number,
  swing: number,
  fill: string,
  seed: number,
  width = 1080,
  height = 1920,
) {
  const random = seeded(seed);
  let x = -40;
  let d = `M${x} ${y}`;
  while (x < width + 40) {
    const step = 150 + random() * 120;
    const lift = (random() < 0.5 ? -1 : 1) * swing;
    d += ` Q${(x + step / 2).toFixed(0)} ${(y + lift).toFixed(0)} ${(x + step).toFixed(0)} ${(y + (random() - 0.5) * swing * 0.6).toFixed(0)}`;
    x += step;
  }
  return path(`${d} L${x} ${height + 20} L-40 ${height + 20} Z`, fill);
}
