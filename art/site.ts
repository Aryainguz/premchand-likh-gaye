import {
  type Cutout,
  hill,
  line,
  oval,
  path,
  rect,
  repeat,
  seeded,
  star,
} from "./svg";

/** Paper for the page around the theatre: its sky, its hills and its curtain. */

const GOLD = "#ffc23a";
const KESARI = "#ff7a1a";
const WIDE = 2400;

const middle = (width: number, height: number, body: string): Cutout => ({
  width,
  height,
  pin: [width / 2, height / 2],
  body,
});

const rays = (count: number, inner: number, outer: number, fill: string) =>
  repeat(count, (i) => {
    const half = 180 / count;
    return `<path d="M${-inner * Math.sin((half * 0.82 * Math.PI) / 180)} ${-inner} L0 ${-outer} L${inner * Math.sin((half * 0.82 * Math.PI) / 180)} ${-inner} Z" fill="${fill}" transform="rotate(${i * half * 2})"/>`;
  });

const centred = (size: number, body: string) =>
  middle(
    size,
    size,
    `<g transform="translate(${size / 2} ${size / 2})">${body}</g>`,
  );

const cloud = (color: string) =>
  middle(
    420,
    190,
    oval(210, 130, 190, 52, color) +
      oval(130, 96, 84, 62, color) +
      oval(236, 78, 98, 72, color) +
      oval(318, 112, 74, 46, color),
  );

const strip = (
  y: number,
  swing: number,
  fill: string,
  seed: number,
  height: number,
): Cutout => ({
  width: WIDE,
  height,
  pin: [WIDE / 2, 0],
  body: hill(y, swing, fill, seed, WIDE, height),
});

const CURTAIN = { width: 860, height: 1500 };
const FOLDS = 7;

/** One fold of the curtain, wider than its share so that it overlaps the next. */
function fold(i: number) {
  const { width, height } = CURTAIN;
  const share = width / FOLDS;
  const [left, right] = [i * share - 34, (i + 1) * share + 34];
  const sag = i % 2 ? 26 : 0;
  const bottom = height - 40 - sag;
  const mid = (left + right) / 2;
  const fill = i % 2 ? "#c4286a" : "#e0367a";
  return (
    path(
      `M${left} -10 L${right} -10 C${right + 14} ${height * 0.4} ${right - 16} ${height * 0.7} ${right} ${bottom} Q${mid} ${bottom + 34} ${left} ${bottom} C${left - 14} ${height * 0.7} ${left + 16} ${height * 0.4} ${left} -10 Z`,
      fill,
    ) +
    line(
      `M${left + 8} ${bottom - 116} Q${mid} ${bottom - 84} ${right - 8} ${bottom - 116}`,
      GOLD,
      16,
    ) +
    line(
      `M${left + 8} ${bottom - 46} Q${mid} ${bottom - 14} ${right - 8} ${bottom - 46}`,
      GOLD,
      7,
    ) +
    oval(mid, bottom - 62, 15, 15, KESARI)
  );
}

const random = seeded(77);

export const SITE_ART: Record<string, Cutout> = {
  "sun-rays": centred(
    1000,
    rays(20, 330, 488, KESARI) +
      `<g transform="rotate(9)">${rays(20, 330, 420, GOLD)}</g>`,
  ),
  "sun-disc": centred(
    720,
    oval(0, 0, 350, 350, KESARI) +
      oval(0, 0, 268, 268, "#ff9a2e") +
      oval(0, 0, 182, 182, GOLD),
  ),
  "moon-disc": centred(
    360,
    oval(0, 0, 172, 172, "#ffeeb8") +
      oval(-52, -40, 28, 24, "#ead590") +
      oval(54, 40, 40, 32, "#ead590") +
      oval(-20, 78, 18, 15, "#ead590"),
  ),
  "cloud-day": cloud("#fffaf0"),
  "cloud-dusk": cloud("#ffd3e4"),
  "hills-far": strip(90, 74, "#8b98f0", 21, 420),
  "hills-mid": strip(80, 52, "#3fa58a", 33, 360),
  "hills-near": strip(60, 26, "#1f7a66", 45, 320),
  "hills-dusk": strip(80, 56, "#6a3fae", 21, 420),
  "hills-night": strip(70, 44, "#2b2a86", 33, 380),
  clothespin: middle(
    46,
    128,
    rect(5, 4, 17, 120, "#d99a5a", 6) +
      rect(24, 4, 17, 120, "#c78345", 6) +
      rect(2, 42, 42, 12, "#6b7280", 5),
  ),
  stars: {
    width: 1200,
    height: 620,
    pin: [0, 0],
    body: repeat(46, () =>
      star(
        20 + random() * 1160,
        20 + random() * 580,
        4 + random() * 10,
        "#ffeeb8",
        4,
        0.32,
      ),
    ),
  },
};

export const CURTAIN_ART = {
  ...CURTAIN,
  folds: Array.from({ length: FOLDS }, (_, i) => i)
    // The folds that stand forward are laid down last.
    .sort((a, b) => (b % 2) - (a % 2))
    .map(fold),
};
