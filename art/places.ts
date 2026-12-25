import type { Place } from "../src/lib/reel/vocabulary";
import { hill, line, oval, path, rect, repeat, seeded, star } from "./svg";

/**
 * Backdrops for the 1080x1920 stage, as sheets of paper from back to front. Each
 * sheet throws a shadow on the one behind it. The puppets stand at FLOOR; the
 * stage front covers everything below it.
 */
export const FLOOR = 1290;

const W = 1080;
const DARK = "#2b2350";
const PAPER = "#fff3da";
const GOLD = "#ffc23a";

export const sky = (color: string) => rect(0, 0, W, 1920, color);
export const ground = (y: number, color: string, seed: number, swing = 14) =>
  hill(y, swing, color, seed);

/** A row of flat city blocks with lit windows. */
function skyline(y: number, color: string, window: string, seed: number) {
  const random = seeded(seed);
  let x = -20;
  let out = "";
  while (x < W + 20) {
    const w = 110 + random() * 90;
    const h = 180 + random() * 330;
    out += rect(x, y - h, w + 2, h + 400, color);
    for (let wy = y - h + 34; wy < y - 30; wy += 56)
      for (let wx = x + 20; wx < x + w - 30; wx += 40)
        if (random() < 0.62) out += rect(wx, wy, 20, 28, window, 2);
    x += w;
  }
  return out;
}

export const cloud = (x: number, y: number, s: number, color = "#ffffffcc") =>
  oval(x, y, 90 * s, 34 * s, color) +
  oval(x - 44 * s, y - 20 * s, 44 * s, 36 * s, color) +
  oval(x + 24 * s, y - 32 * s, 54 * s, 44 * s, color);

export const tree = (
  x: number,
  y: number,
  s: number,
  leaf: string,
  trunk = "#7c4a2a",
) =>
  path(
    `M${x - 16 * s} ${y} L${x - 9 * s} ${y - 190 * s} L${x + 9 * s} ${y - 190 * s} L${x + 16 * s} ${y} Z`,
    trunk,
  ) +
  oval(x, y - 250 * s, 120 * s, 96 * s, leaf) +
  oval(x - 74 * s, y - 206 * s, 72 * s, 62 * s, leaf) +
  oval(x + 74 * s, y - 206 * s, 72 * s, 62 * s, leaf);

export const hut = (x: number, y: number, s: number) =>
  rect(x - 120 * s, y - 150 * s, 240 * s, 160 * s, "#d99a62") +
  rect(x - 32 * s, y - 104 * s, 64 * s, 114 * s, "#6b3f29", 4) +
  path(
    `M${x - 170 * s} ${y - 136 * s} L${x} ${y - 290 * s} L${x + 170 * s} ${y - 136 * s} Z`,
    "#a8682f",
  ) +
  repeat(5, (i) =>
    line(
      `M${x + (-120 + i * 60) * s} ${y - 144 * s} L${x} ${y - 280 * s}`,
      "#00000022",
      5,
    ),
  );

export const moon = (x: number, y: number, r: number) =>
  oval(x, y, r, r, "#ffeeb8") +
  oval(x - r * 0.3, y - r * 0.2, r * 0.16, r * 0.14, "#e8d08a") +
  oval(x + r * 0.28, y + r * 0.26, r * 0.22, r * 0.18, "#e8d08a");

export const stars = (seed: number, n: number, bottom: number) => {
  const random = seeded(seed);
  return repeat(n, () =>
    star(
      random() * W,
      60 + random() * bottom,
      5 + random() * 11,
      "#ffeeb8",
      4,
      0.34,
    ),
  );
};

export const PLACE_ART: Record<Place, string[]> = {
  home: [
    sky("#ffb867"),
    rect(610, 300, 340, 420, PAPER, 10) +
      rect(634, 324, 292, 372, "#9db0ff") +
      cloud(760, 440, 0.8) +
      oval(860, 600, 60, 60, "#ff8a2a") +
      line("M780 324 V696 M634 510 H926", PAPER, 16),
    line("M150 0 V330", DARK, 7) +
      path("M70 420 C74 330 226 330 230 420 Z", "#e0367a") +
      oval(150, 424, 30, 18, "#fff0b0"),
    path("M0 1060 H1080 V1920 H0 Z", "#b5653a") +
      repeat(5, (i) => line(`M0 ${1110 + i * 60} H1080`, "#00000018", 5)),
    rect(120, 930, 520, 200, "#3f8f86", 44) +
      rect(90, 1010, 580, 150, "#4fa79c", 40) +
      rect(150, 940, 210, 120, "#5cb9ad", 30) +
      rect(390, 940, 210, 120, "#5cb9ad", 30) +
      rect(130, 1150, 26, 50, DARK) +
      rect(604, 1150, 26, 50, DARK),
    path("M880 1170 L990 1170 L970 1030 L900 1030 Z", "#e5432f") +
      path(
        "M934 1034 C850 960 850 860 900 820 C900 900 930 960 936 1030 C960 940 980 900 1040 880 C1040 960 990 1010 940 1036 Z",
        "#2f8f5b",
      ),
    `<ellipse cx="540" cy="1270" rx="470" ry="64" fill="#e0367a"/><ellipse cx="540" cy="1270" rx="410" ry="50" fill="none" stroke="#ffc23a" stroke-width="12"/>`,
  ],
  office: [
    sky("#c9d0ff"),
    rect(90, 240, 900, 560, PAPER, 10) +
      rect(116, 266, 848, 508, "#ff9d4d") +
      oval(760, 560, 90, 90, "#ffd76a"),
    `<g><clipPath id="w"><rect x="116" y="266" width="848" height="508"/></clipPath><g clip-path="url(#w)">${skyline(780, "#5a5fc4", "#ffd76a", 4)}</g></g>${line("M400 266 V774 M684 266 V774", PAPER, 16)}`,
    path("M0 1090 H1080 V1920 H0 Z", "#7d86d8") +
      repeat(4, (i) => line(`M0 ${1150 + i * 70} H1080`, "#00000014", 5)),
    rect(620, 930, 410, 26, "#a8683a", 6) +
      rect(650, 950, 26, 220, "#7c4a2a") +
      rect(974, 950, 26, 220, "#7c4a2a") +
      rect(760, 760, 220, 146, DARK, 10) +
      rect(776, 776, 188, 114, "#8fa2ff", 4) +
      rect(850, 900, 40, 34, DARK) +
      rect(690, 868, 46, 64, "#fff", 8),
    rect(70, 780, 150, 390, "#9aa3e8", 8) +
      repeat(
        3,
        (i) =>
          rect(88, 804 + i * 122, 114, 104, "#b9c1f7", 6) +
          rect(124, 846 + i * 122, 42, 12, DARK, 5),
      ),
  ],
  classroom: [
    sky("#ffd48a"),
    rect(120, 290, 840, 470, "#8a5a34", 12) +
      rect(146, 316, 788, 418, "#1f6b58"),
    `<g opacity=".85">${line("M210 400 h260 M210 460 h190 M210 520 h300 M640 380 l80 150 l80 -150 z M640 610 h200", "#fff6e2", 9)}</g>${rect(700, 740, 90, 16, "#fff")}`,
    path("M0 1080 H1080 V1920 H0 Z", "#c98348") +
      repeat(4, (i) => line(`M0 ${1140 + i * 70} H1080`, "#00000018", 5)),
    repeat(
      3,
      (i) =>
        rect(60 + i * 350, 960, 270, 30, "#e2a860", 6) +
        rect(82 + i * 350, 986, 20, 170, "#8a5a34") +
        rect(288 + i * 350, 986, 20, 170, "#8a5a34") +
        rect(
          130 + i * 350,
          926,
          90,
          34,
          ["#e5432f", "#4a5fd0", "#1f8a70"][i],
          4,
        ),
    ),
  ],
  road: [
    sky("#ffb35c"),
    oval(290, 430, 130, 130, "#ff7a1a"),
    skyline(900, "#8f8be0", "#ffe3a0", 11),
    skyline(1010, "#5b57b8", "#ffd76a", 23),
    path("M0 1000 H1080 V1920 H0 Z", "#4b4672") +
      repeat(6, (i) => rect(-40 + i * 210, 1110, 120, 16, "#ffe9b8", 6)),
    path(
      "M640 1090 C640 960 700 920 780 916 L930 916 C1000 920 1030 990 1034 1090 Z",
      "#ffc23a",
    ) +
      path(
        "M690 1000 C694 950 730 936 770 934 L812 934 L812 1000 Z M836 934 L920 934 C960 938 976 960 984 1000 L836 1000 Z",
        "#bfe3ff",
      ) +
      rect(626, 1040, 420, 66, "#1f8a70", 16) +
      oval(720, 1112, 44, 44, DARK) +
      oval(720, 1112, 18, 18, "#dfe3f2") +
      oval(960, 1112, 44, 44, DARK) +
      oval(960, 1112, 18, 18, "#dfe3f2"),
    rect(120, 640, 18, 460, DARK) +
      rect(84, 560, 90, 210, DARK, 22) +
      oval(129, 604, 26, 26, "#ff4b3a") +
      oval(129, 666, 26, 26, "#6b5a2a") +
      oval(129, 728, 26, 26, "#24513a"),
  ],
  bazaar: [
    sky("#9db0ff"),
    cloud(260, 300, 1) + cloud(820, 420, 0.8),
    skyline(860, "#c79be8", "#fff0b0", 31),
    path("M0 1040 H1080 V1920 H0 Z", "#e2a05a"),
    repeat(3, (i) => {
      const x = 20 + i * 356;
      const [a, b] = [
        ["#e5432f", PAPER],
        ["#1f8a70", GOLD],
        ["#e0367a", PAPER],
      ][i];
      return (
        rect(x + 14, 640, 20, 480, "#7c4a2a") +
        rect(x + 296, 640, 20, 480, "#7c4a2a") +
        rect(x + 8, 900, 314, 210, ["#ffb02e", "#ff8a5c", "#8fa2ff"][i], 6) +
        repeat(6, (k) =>
          path(`M${x + k * 55} 640 h55 v70 q-27 40 -55 0 Z`, k % 2 ? b : a),
        ) +
        rect(x, 610, 330, 40, a, 8)
      );
    }),
    repeat(3, (i) =>
      repeat(5, (k) =>
        oval(
          70 + i * 356 + k * 56,
          890,
          30,
          28,
          [
            ["#ff7a1a", "#ffb02e"],
            ["#7ab648", "#e5432f"],
            ["#ffc23a", "#e0367a"],
          ][i][k % 2],
        ),
      ),
    ),
  ],
  party: [
    sky("#4b2d8f"),
    stars(5, 26, 560),
    repeat(2, (i) =>
      line(
        `M0 ${200 + i * 130} Q270 ${360 + i * 130} 540 ${200 + i * 130} Q810 ${360 + i * 130} 1080 ${200 + i * 130}`,
        "#ffffff55",
        5,
      ),
    ) +
      repeat(18, (i) => {
        const x = 30 + i * 60;
        const u = (x % 540) / 540;
        return oval(
          x,
          210 + 320 * u * (1 - u),
          17,
          21,
          ["#ffc23a", "#ff7a1a", "#ff5a9e", "#5fe0c5"][i % 4],
        );
      }),
    path(
      "M90 1090 L90 620 C90 420 340 380 540 300 C740 380 990 420 990 620 L990 1090 L880 1090 L880 660 C880 540 700 500 540 450 C380 500 200 540 200 660 L200 1090 Z",
      "#e0367a",
    ),
    repeat(
      2,
      (i) =>
        rect(104 + i * 790, 700, 82, 400, "#ffc23a", 10) +
        repeat(5, (k) => oval(145 + i * 790, 740 + k * 76, 26, 26, "#ff7a1a")),
    ),
    path("M0 1080 H1080 V1920 H0 Z", "#7b3fb5") +
      repeat(7, (i) =>
        star(90 + i * 150, 1180 + (i % 2) * 50, 26, "#ffffff2e", 6),
      ),
  ],
  village: [
    sky("#ffc06a"),
    oval(800, 400, 120, 120, "#ff7a1a"),
    cloud(260, 340, 1.1, "#fff3dacc"),
    ground(820, "#a9b8f2", 3, 60),
    ground(930, "#8fc06a", 8, 40),
    hut(250, 1030, 1.1) + tree(900, 1060, 1.35, "#2f8f5b"),
    ground(1060, "#d9a04e", 5),
  ],
  night: [
    sky("#262a78"),
    stars(12, 34, 760),
    moon(800, 400, 104),
    ground(900, "#3a3f9a", 9, 70),
    ground(1000, "#2f5f7a", 14, 40),
    tree(170, 1090, 1.3, "#24506a", "#1d2b52"),
    ground(1070, "#4a4a8c", 6),
  ],
};

const EDGE = 150;

/** The front of the stage: it hides the floor's edge and carries the captions. */
export const APRON = {
  width: W + EDGE * 2,
  height: 700,
  pin: [EDGE + W / 2, 60] as [number, number],
  body:
    path(
      `M0 60 C${EDGE + 200} 34 ${EDGE + 880} 34 ${W + EDGE * 2} 60 L${W + EDGE * 2} 700 L0 700 Z`,
      "#2b2a86",
    ) +
    line(
      `M0 96 C${EDGE + 200} 70 ${EDGE + 880} 70 ${W + EDGE * 2} 96`,
      GOLD,
      12,
    ) +
    repeat(12, (i) => {
      const x = 60 + i * 116;
      const petal = (a: number) =>
        `<ellipse cx="0" cy="-26" rx="13" ry="27" fill="#ff7a1a" transform="rotate(${a})"/>`;
      return `<g transform="translate(${x} 300)">${[0, 60, 120, 180, 240, 300].map(petal).join("")}<circle r="13" fill="${GOLD}"/></g>`;
    }) +
    line(`M0 236 H${W + EDGE * 2} M0 364 H${W + EDGE * 2}`, "#5d62d6", 9),
};

/** Marigolds and mango leaves strung across the top of the stage. */
export const TORAN = {
  width: W + 80,
  height: 190,
  pin: [W / 2 + 40, 10] as [number, number],
  body:
    repeat(13, (i) => {
      const x = 20 + i * 93;
      return (
        path(
          `M${x - 22} 40 C${x - 34} 90 ${x - 10} 130 ${x} 158 C${x + 10} 130 ${x + 34} 90 ${x + 22} 40 Z`,
          i % 2 ? "#2f8f5b" : "#3fa56b",
        ) + line(`M${x} 50 V146`, "#00000022", 4)
      );
    }) +
    repeat(
      26,
      (i) =>
        oval(
          10 + i * 46,
          34 + (i % 2) * 6,
          29,
          27,
          i % 2 ? "#ff7a1a" : "#ffb02e",
        ) + oval(10 + i * 46, 34 + (i % 2) * 6, 13, 12, "#00000014"),
    ),
};

/** The story's book. Its title is written on by the stage. */
export const COVER = {
  width: 560,
  height: 760,
  pin: [280, 10] as [number, number],
  body:
    rect(26, 20, 524, 730, "#f4e6c8", 14) +
    rect(10, 8, 524, 730, "#c4302b", 16) +
    rect(10, 8, 56, 730, "#92201f", 16) +
    `<rect x="92" y="40" width="414" height="666" rx="8" fill="none" stroke="${GOLD}" stroke-width="7"/>` +
    repeat(
      8,
      (i) =>
        `<ellipse cx="299" cy="528" rx="15" ry="40" fill="${GOLD}" transform="rotate(${i * 45} 299 566)"/>`,
    ) +
    oval(299, 566, 16, 16, "#c4302b"),
};

/** A blank board on two strings, for the reel's title. */
export const SIGN = {
  width: 860,
  height: 210,
  pin: [430, 10] as [number, number],
  body:
    rect(10, 30, 840, 170, "#fff6e2", 22) +
    `<rect x="26" y="46" width="808" height="138" rx="14" fill="none" stroke="#ff7a1a" stroke-width="7"/>` +
    oval(110, 34, 13, 13, DARK) +
    oval(750, 34, 13, 13, DARK),
};

/** The backs of the audience's heads: a turban, a bun, a cap, a pair of horns. */
export const CROWD = {
  width: 1240,
  height: 330,
  pin: [620, 320] as [number, number],
  body: [
    ["pagdi", 90],
    ["bun", 270],
    ["child", 432],
    ["horns", 610],
    ["topi", 800],
    ["veil", 975],
    ["pagdi", 1150],
  ]
    .map(([kind, x], i) => {
      const head = "#17155c";
      const cloth = [
        "#3d3aa6",
        "#17155c",
        "#17155c",
        "#17155c",
        "#4a47b8",
        "#33309a",
        "#3d3aa6",
      ][i];
      const low = kind === "child" ? 60 : 0;
      const shape = {
        pagdi:
          path("M-74 96 C-96 10 -30 -24 6 -20 C70 -18 96 40 74 96 Z", cloth) +
          line(
            "M-70 70 C-30 24 40 8 78 40 M-76 92 C-20 56 40 44 84 66",
            head,
            6,
          ),
        bun: oval(0, 6, 34, 30, cloth),
        child: path("M-20 34 L0 6 L20 34 Z", cloth),
        horns: path(
          "M-50 70 C-110 50 -96 -14 -84 -34 C-74 0 -44 26 -20 34 Z M50 70 C110 50 96 -14 84 -34 C74 0 44 26 20 34 Z",
          "#4a47b8",
        ),
        topi: path("M-62 82 C-62 24 -30 8 0 8 C30 8 62 24 62 82 Z", cloth),
        veil: path(
          "M-86 340 C-104 120 -60 6 0 6 C60 6 104 120 86 340 Z",
          cloth,
        ),
      }[kind as string];
      return `<g transform="translate(${x} ${40 + low})">${path("M-104 320 C-104 210 -50 192 0 192 C50 192 104 210 104 320 Z", cloth === head ? "#211f78" : cloth)}${oval(0, 108, 66, 80, head)}${shape}</g>`;
    })
    .join(""),
};
