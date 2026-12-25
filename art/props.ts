import type { Prop } from "../src/lib/reel/vocabulary";
import { type Cutout, line, oval, path, rect, repeat, star } from "./svg";

const DARK = "#2b2350";
const PAPER = "#fff6e2";
const GOLD = "#ffc23a";
const RED = "#e5432f";
const PINK = "#e0367a";
const GREEN = "#1f8a70";
const BLUE = "#4a5fd0";
const ORANGE = "#ff7a1a";

/** Props hang from strings, so each one is pinned at the middle of its top edge. */
export const hang = (width: number, height: number, body: string): Cutout => ({
  width,
  height,
  pin: [width / 2, 8],
  body,
});

const ruled = (x: number, y: number, w: number, rows: number, gap: number) =>
  repeat(rows, (i) =>
    line(
      `M${x} ${y + i * gap} h${i === rows - 1 ? w * 0.6 : w}`,
      "#2b235055",
      7,
    ),
  );

const heart =
  "M150 270 C40 190 10 130 26 78 C44 24 116 16 150 74 C184 16 256 24 274 78 C290 130 260 190 150 270 Z";

export const PROP_ART: Record<Exclude<Prop, "none">, Cutout> = {
  phone: hang(
    190,
    340,
    rect(6, 6, 178, 328, DARK, 30) +
      rect(20, 34, 150, 258, "#8fa2ff", 10) +
      oval(95, 312, 12, 12, "#8fa2ff") +
      rect(34, 60, 90, 46, PAPER, 16) +
      rect(66, 122, 90, 46, GOLD, 16) +
      rect(34, 184, 104, 46, PAPER, 16) +
      oval(152, 52, 24, 24, RED) +
      line("M152 42 v12 M152 63 v1", "#fff", 7),
  ),
  laptop: hang(
    380,
    270,
    rect(52, 6, 276, 190, DARK, 16) +
      rect(68, 22, 244, 158, "#8fa2ff", 6) +
      line(
        "M92 58 h90 M92 88 h140 M92 118 h70 M176 118 h60 M92 148 h110",
        PAPER,
        10,
      ) +
      path(
        "M10 236 L46 196 L334 196 L370 236 C370 262 10 262 10 236 Z",
        "#5a5285",
      ) +
      rect(150, 214, 80, 14, DARK, 6),
  ),
  money: hang(
    360,
    230,
    repeat(
      3,
      (i) =>
        `<g transform="rotate(${-10 + i * 10} 180 200)">${rect(40, 40 + i * 6, 280, 136, ["#9b7bd8", "#7fb56a", "#c9a4f0"][i], 8)}${oval(180, 108 + i * 6, 40, 40, "#ffffff55")}</g>`,
    ) +
      `<g transform="rotate(10 180 200)" font-family="Kohinoor Devanagari" font-weight="700" font-size="58" fill="${DARK}">${line("M160 98 h40 M160 114 h40 M166 98 c34 0 34 30 0 30 l30 28", DARK, 7)}</g>`,
  ),
  coin: hang(
    220,
    220,
    oval(110, 110, 104, 104, "#d18f1c") +
      oval(110, 110, 88, 88, GOLD) +
      line(
        "M82 72 h56 M82 96 h56 M88 72 c46 0 46 48 0 48 l44 42",
        "#8a5510",
        11,
      ),
  ),
  bill: hang(
    230,
    340,
    path(
      "M10 8 L220 8 L220 326 L194 308 L168 330 L142 308 L116 330 L90 308 L64 330 L38 308 L10 326 Z",
      PAPER,
    ) +
      rect(34, 34, 162, 36, RED, 6) +
      ruled(38, 104, 100, 4, 34) +
      repeat(4, (i) => line(`M168 ${104 + i * 34} h26`, DARK, 7)) +
      line("M34 250 h162", DARK, 5) +
      rect(116, 266, 80, 26, GOLD, 5),
  ),
  clock: hang(
    260,
    290,
    oval(64, 44, 38, 34, RED) +
      oval(196, 44, 38, 34, RED) +
      line("M76 262 L58 284 M184 262 L202 284", DARK, 16) +
      oval(130, 158, 116, 116, RED) +
      oval(130, 158, 92, 92, PAPER) +
      repeat(12, (i) => {
        const a = (i * Math.PI) / 6;
        return oval(
          130 + 76 * Math.sin(a),
          158 - 76 * Math.cos(a),
          i % 3 ? 4 : 8,
          i % 3 ? 4 : 8,
          DARK,
        );
      }) +
      line("M130 158 L130 98 M130 158 L172 180", DARK, 11) +
      oval(130, 158, 10, 10, RED),
  ),
  tea: hang(
    230,
    280,
    line("M84 74 q-20 -24 0 -46 M128 74 q20 -24 0 -46", "#ffffffcc", 10) +
      path("M40 90 L190 90 L168 264 C150 274 80 274 62 264 Z", "#ffffffb8") +
      path("M46 124 L184 124 L166 256 C148 264 82 264 64 256 Z", "#b9672c") +
      path("M46 124 L184 124 L182 142 L48 142 Z", "#dc9a5e") +
      repeat(5, (i) =>
        line(`M${72 + i * 22} 150 L${78 + i * 18} 256`, "#00000018", 6),
      ),
  ),
  food: hang(
    360,
    220,
    path("M10 96 C20 200 340 200 350 96 Z", "#b9bfd6") +
      oval(180, 96, 170, 58, "#dfe3f2") +
      oval(180, 92, 140, 42, "#c5cbe2") +
      oval(112, 84, 46, 22, "#fff") +
      oval(196, 72, 40, 20, "#c9541f") +
      oval(196, 70, 28, 12, "#f08a2c") +
      oval(262, 92, 38, 20, "#7a9a2e") +
      oval(186, 112, 52, 18, "#e8b260") +
      oval(178, 106, 50, 16, "#f4cb85"),
  ),
  gift: hang(
    270,
    290,
    rect(20, 104, 230, 176, PINK, 8) +
      rect(8, 78, 254, 56, "#f05a96", 8) +
      rect(114, 78, 42, 202, GOLD) +
      path("M135 84 C60 90 34 20 74 14 C108 10 132 50 135 84 Z", GOLD) +
      path("M135 84 C210 90 236 20 196 14 C162 10 138 50 135 84 Z", GOLD) +
      oval(135, 78, 18, 16, "#e09b14"),
  ),
  parcel: hang(
    290,
    250,
    rect(12, 40, 266, 200, "#c98f56", 8) +
      path("M12 48 L44 10 L246 10 L278 48 Z", "#dcaa74") +
      rect(122, 10, 46, 118, "#ffe2a8") +
      rect(34, 172, 84, 48, PAPER, 4) +
      line("M46 188 h56 M46 204 h36", DARK, 6) +
      line("M212 210 L230 188 L248 210 M230 190 V226", "#6b3f1a", 8),
  ),
  book: hang(
    340,
    250,
    path(
      "M170 40 C130 12 60 10 14 30 L14 220 C60 200 130 204 170 232 C210 204 280 200 326 220 L326 30 C280 10 210 12 170 40 Z",
      RED,
    ) +
      path(
        "M170 52 C132 28 72 26 30 42 L30 204 C76 190 134 194 170 216 C206 194 264 190 310 204 L310 42 C268 26 208 28 170 52 Z",
        PAPER,
      ) +
      line("M170 54 V214", "#00000033", 6) +
      repeat(5, (i) =>
        line(
          `M52 ${72 + i * 25} q48 -12 96 8 M192 ${80 + i * 25} q48 -20 96 -8`,
          "#2b235055",
          6,
        ),
      ),
  ),
  marksheet: hang(
    250,
    330,
    rect(8, 8, 234, 314, PAPER, 8) +
      rect(28, 28, 194, 40, BLUE, 6) +
      ruled(34, 104, 120, 5, 34) +
      repeat(5, (i) => rect(180, 92 + i * 34, 34, 22, i % 2 ? GREEN : RED, 4)) +
      oval(178, 280, 32, 32, "#e5432f") +
      line("M164 280 l10 12 l20 -24", "#fff", 8),
  ),
  key: hang(
    170,
    310,
    oval(85, 80, 74, 74, GOLD) +
      `<circle cx="85" cy="66" r="28" fill="#8a5510"/>` +
      rect(70, 144, 30, 158, GOLD, 8) +
      rect(98, 222, 40, 24, GOLD, 4) +
      rect(98, 262, 52, 24, GOLD, 4),
  ),
  umbrella: hang(
    360,
    330,
    line("M180 30 V286 C180 322 236 322 236 286", DARK, 13) +
      path(
        "M10 178 C16 60 100 18 180 14 C260 18 344 60 350 178 C322 150 288 150 264 178 C240 150 204 150 180 178 C156 150 120 150 96 178 C72 150 38 150 10 178 Z",
        PINK,
      ) +
      path(
        "M96 178 C104 96 140 40 180 14 C220 40 256 96 264 178 C240 150 204 150 180 178 C156 150 120 150 96 178 Z",
        GOLD,
      ),
  ),
  scooter: hang(
    400,
    320,
    line("M108 60 L66 58 M100 60 L82 236", DARK, 16) +
      path(
        "M76 118 C122 100 136 170 144 214 L240 214 C238 160 288 146 352 158 C378 190 376 226 358 248 L92 248 C66 220 60 150 76 118 Z",
        "#37b6a2",
      ) +
      path("M236 146 C260 122 344 122 366 146 L360 166 L244 170 Z", DARK) +
      oval(88, 96, 24, 24, GOLD) +
      oval(98, 268, 44, 44, DARK) +
      oval(98, 268, 20, 20, "#dfe3f2") +
      oval(312, 268, 44, 44, DARK) +
      oval(312, 268, 20, 20, "#dfe3f2"),
  ),
  suitcase: hang(
    320,
    290,
    line("M118 62 V28 C118 14 202 14 202 28 V62", "#6b3f1a", 16) +
      rect(10, 60, 300, 216, "#b5653a", 22) +
      rect(66, 60, 28, 216, "#7c4220") +
      rect(226, 60, 28, 216, "#7c4220") +
      rect(62, 150, 36, 30, GOLD, 5) +
      rect(222, 150, 36, 30, GOLD, 5) +
      star(160, 150, 34, PAPER, 5),
  ),
  medicine: hang(
    200,
    310,
    rect(56, 8, 88, 50, PAPER, 10) +
      path(
        "M64 58 L136 58 L136 82 C180 100 184 120 184 150 L184 286 C184 302 16 302 16 286 L16 150 C16 120 20 100 64 82 Z",
        "#b0562a",
      ) +
      rect(16, 150, 168, 104, PAPER) +
      rect(86, 166, 28, 72, RED) +
      rect(64, 188, 72, 28, RED),
  ),
  heart: hang(
    300,
    280,
    path(heart, RED) + line("M66 122 C60 90 78 68 100 66", "#ffffffaa", 14),
  ),
  brokenheart: hang(
    320,
    280,
    path(
      "M150 270 C40 190 10 130 26 78 C44 24 116 16 146 70 L124 118 L168 150 L132 196 Z",
      "#a92f45",
    ) +
      path(
        "M170 270 C280 190 310 130 294 78 C276 24 204 16 166 70 L144 118 L188 150 L152 196 Z",
        "#c73a52",
      ),
  ),
  cake: hang(
    300,
    300,
    repeat(
      3,
      (i) =>
        rect(92 + i * 50, 50, 14, 66, [BLUE, GOLD, GREEN][i], 4) +
        path(`M${99 + i * 50} 10 q18 24 0 38 q-18 -14 0 -38 Z`, ORANGE),
    ) +
      rect(44, 112, 212, 80, PINK, 14) +
      path(
        "M44 128 q18 38 36 6 q18 38 36 6 q18 38 36 6 q18 38 36 6 q18 38 36 6 q16 30 32 -16 L256 122 C256 108 44 108 44 122 Z",
        PAPER,
      ) +
      rect(20, 184, 260, 96, "#c7527f", 14) +
      repeat(6, (i) => oval(48 + i * 41, 232, 10, 10, GOLD)) +
      rect(4, 274, 292, 18, "#dfe3f2", 8),
  ),
  trophy: hang(
    280,
    310,
    line(
      "M60 60 C4 60 20 150 92 150 M220 60 C276 60 260 150 188 150",
      "#d18f1c",
      18,
    ) +
      path(
        "M52 10 L228 10 C228 120 206 184 160 196 L160 236 L120 236 L120 196 C74 184 52 120 52 10 Z",
        GOLD,
      ) +
      rect(84, 232, 112, 30, "#d18f1c", 6) +
      rect(62, 260, 156, 42, DARK, 8) +
      star(140, 92, 46, PAPER),
  ),
  letter: hang(
    330,
    240,
    rect(8, 30, 314, 200, PAPER, 10) +
      path(
        "M8 40 L165 150 L322 40 C322 30 316 28 308 28 L22 28 C14 28 8 30 8 40 Z",
        "#f0dfb8",
      ) +
      line("M14 38 L165 146 L316 38", "#00000022", 6) +
      oval(165, 148, 30, 30, RED) +
      star(165, 148, 17, "#ffb8a8"),
  ),
  cricket: hang(
    300,
    330,
    `<g transform="rotate(24 150 160)">${rect(128, 6, 34, 104, DARK, 12)}${path("M108 108 L182 108 L188 300 C186 322 104 322 102 300 Z", "#e2b46c")}${line("M145 122 L145 306", "#00000020", 8)}</g>` +
      oval(60, 262, 44, 44, RED) +
      line("M28 240 C60 250 74 276 70 304", PAPER, 6),
  ),
};
