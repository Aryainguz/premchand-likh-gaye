import type { Look } from "../art/people";
import { ground, hut, moon, sky, stars, tree } from "../art/places";
import { hang } from "../art/props";
import { type Cutout, line, oval, path, rect, repeat } from "../art/svg";

/**
 * Places, people and things that only the story films need. They are cut from the
 * same paper as the kit, but never sent to the browser.
 */

const DARK = "#2b2350";
const PAPER = "#fff3da";
const GOLD = "#ffc23a";
const WOOD = "#8a5a34";
const HAY = "#e9b44c";

const boards = (y: number, color: string, gap = 64) =>
  rect(0, y, 1080, 1920 - y, color) +
  repeat(6, (i) => line(`M0 ${y + 50 + i * gap} H1080`, "#0000001a", 5));

const arch = (x: number, y: number, w: number, h: number, fill: string) =>
  path(
    `M${x} ${y + h} L${x} ${y + w * 0.62} C${x} ${y + w * 0.3} ${x + w * 0.3} ${y + w * 0.24} ${x + w / 2} ${y} C${x + w * 0.7} ${y + w * 0.24} ${x + w} ${y + w * 0.3} ${x + w} ${y + w * 0.62} L${x + w} ${y + h} Z`,
    fill,
  );

const books = (x: number, y: number, colors: string[]) =>
  colors
    .map((color, i) =>
      rect(x + (i % 2) * 12, y - (i + 1) * 30, 150, 28, color, 4),
    )
    .join("");

const haystack = (x: number, y: number, s: number) =>
  path(
    `M${x - 190 * s} ${y} C${x - 200 * s} ${y - 130 * s} ${x - 90 * s} ${y - 210 * s} ${x} ${y - 214 * s} C${x + 90 * s} ${y - 210 * s} ${x + 200 * s} ${y - 130 * s} ${x + 190 * s} ${y} Z`,
    HAY,
  ) +
  repeat(9, (i) =>
    line(
      `M${x + (-150 + i * 37) * s} ${y - 24 * s} l${(i % 2 ? 26 : -20) * s} ${-(60 + (i % 3) * 30) * s}`,
      "#c98f2c",
      7,
    ),
  );

export const FILM_PLACES = {
  hostel: [
    sky("#9fb0f5"),
    rect(90, 330, 330, 400, PAPER, 10) +
      rect(116, 356, 278, 348, "#ffb867") +
      oval(300, 480, 52, 52, "#ff7a1a") +
      line("M255 356 V704 M116 530 H394", PAPER, 16),
    rect(560, 350, 400, 300, "#7c4a2a", 10) +
      rect(580, 370, 360, 260, "#fff6e2", 4) +
      repeat(5, (i) => line(`M606 ${412 + i * 46} H914`, "#2b235044", 7)) +
      line("M700 392 V610 M810 392 V610", "#2b235044", 7),
    boards(1080, "#c07a45"),
    rect(560, 900, 430, 30, WOOD, 6) +
      rect(590, 926, 24, 230, "#6d4426") +
      rect(936, 926, 24, 230, "#6d4426") +
      books(610, 900, ["#e5432f", "#1f8a70", "#ffc23a", "#4a5fd0"]) +
      books(810, 900, ["#7b3fb5", "#e0367a"]),
    rect(40, 980, 400, 60, "#e0367a", 18) +
      rect(40, 1030, 400, 40, PAPER, 8) +
      rect(56, 1060, 26, 110, WOOD) +
      rect(398, 1060, 26, 110, WOOD) +
      rect(58, 936, 120, 56, "#fffaf0", 20),
  ],
  maidan: [
    sky("#8fc3f5"),
    oval(860, 380, 96, 96, "#ffb02e"),
    ground(860, "#a9b8f2", 13, 50),
    ground(960, "#8fc06a", 18, 40),
    tree(110, 1080, 1.1, "#2f8f5b") + tree(1010, 1070, 0.9, "#3fa56b"),
    ground(1060, "#6fae52", 5),
  ],
  river: [
    sky("#1d2168"),
    stars(31, 34, 640),
    moon(240, 420, 92),
    ground(850, "#2c3187", 9, 50),
    rect(0, 900, 1080, 1020, "#2a4f8f") +
      repeat(16, (i) =>
        line(
          `M${(i * 211) % 1000} ${930 + (i % 6) * 24} q40 -12 80 0`,
          "#7ea6e0",
          6,
        ),
      ) +
      line("M210 930 h60 M196 956 h90 M214 982 h52", "#ffeeb8", 9),
    repeat(5, (i) =>
      path(
        `M${-30 + i * 230} 1050 h190 l-34 74 h-122 Z`,
        i % 2 ? "#6d4426" : "#7c4a2a",
      ),
    ),
    rect(0, 1030, 1080, 40, "#a8683a") +
      repeat(19, (i) => rect(i * 60 - 6, 1030, 8, 40, "#00000026")),
    boards(1070, "#8a5a34", 74),
  ],
  court: [
    sky("#f6c58f"),
    repeat(3, (i) => arch(60 + i * 340, 330, 280, 700, "#b94a3a")),
    repeat(3, (i) => arch(96 + i * 340, 400, 208, 630, "#7c2f38")),
    repeat(4, (i) => rect(20 + i * 340, 300, 44, 800, "#fff0d8", 6)) +
      rect(0, 262, 1080, 60, "#fff0d8", 6),
    boards(1070, "#a8683a"),
    rect(330, 860, 420, 240, WOOD, 10) +
      rect(310, 840, 460, 40, "#6d4426", 8) +
      line("M540 910 V1030 M480 940 H600", GOLD, 9) +
      path(
        "M446 1000 a34 26 0 0 0 68 0 Z M566 1000 a34 26 0 0 0 68 0 Z",
        GOLD,
      ) +
      line(
        "M480 940 L450 1000 M480 940 L510 1000 M600 940 L570 1000 M600 940 L630 1000",
        GOLD,
        5,
      ),
  ],
  courtyard: [
    sky("#ffc98a"),
    oval(170, 400, 88, 88, "#ff7a1a"),
    ground(860, "#a9b8f2", 13, 40),
    rect(470, 560, 640, 540, "#e0a06a") +
      path("M420 580 L780 390 L1140 580 Z", "#a8502f") +
      repeat(6, (i) => line(`M${500 + i * 105} 572 L780 402`, "#00000022", 5)),
    rect(680, 770, 210, 330, "#6b3f29", 8) +
      rect(700, 790, 80, 310, "#8a5a34") +
      rect(790, 790, 80, 310, "#8a5a34") +
      rect(530, 780, 96, 110, "#6b3f29", 6) +
      line("M578 780 V890 M530 835 H626", "#e0a06a", 8),
    ground(1080, "#d99a52", 5),
    path("M60 1140 h150 l-20 90 h-110 Z", "#c0562f") +
      oval(135, 1040, 84, 96, "#2f8f5b"),
  ],
  barn: [
    sky("#3b2a5e"),
    rect(620, 380, 320, 320, "#262a78", 8) +
      moon(790, 520, 62) +
      line("M780 380 V700 M620 540 H940", "#8a5a34", 18),
    repeat(8, (i) =>
      rect(
        i * 140 - 20,
        250,
        132,
        i === 5 || i === 6 ? 0 : 900,
        i % 2 ? "#6d4a63" : "#785069",
      ),
    ) +
      rect(0, 240, 1080, 60, "#4a3048") +
      rect(0, 760, 1080, 46, "#5b3a52"),
    haystack(160, 1140, 1.05) + haystack(960, 1130, 0.8),
    ground(1090, "#8a5f4a", 5),
  ],
  pound: [
    sky("#262a78"),
    stars(8, 26, 560),
    ground(900, "#3a3f9a", 9, 60),
    path(
      "M-20 640 H640 L664 700 L630 760 L690 830 L656 920 L720 1000 L700 1120 H-20 Z",
      "#a8644a",
    ) +
      path(
        "M900 640 H1100 V1120 H860 L900 1010 L862 930 L914 830 L880 740 Z",
        "#a8644a",
      ) +
      repeat(6, (row) =>
        repeat(7, (i) =>
          line(
            `M${i * 104 + (row % 2) * 52 - 30} ${680 + row * 74} h64`,
            "#00000026",
            9,
          ),
        ),
      ),
    ground(1090, "#5b4a78", 5) +
      rect(730, 1080, 70, 40, "#a8644a", 8) +
      rect(806, 1096, 50, 30, "#8f5240", 6) +
      rect(690, 1104, 44, 28, "#8f5240", 6),
  ],
  haveli: [
    sky("#e0568a"),
    repeat(3, (i) => arch(50 + i * 340, 420, 300, 680, "#ffd76a")),
    repeat(3, (i) => arch(86 + i * 340, 490, 228, 610, "#7b2f86")),
    rect(0, 270, 1080, 90, "#ffd76a") +
      repeat(12, (i) => oval(45 + i * 90, 315, 22, 22, "#e0367a")),
    line("M540 0 V420", DARK, 8) +
      path("M400 430 H680 L620 500 H460 Z", GOLD) +
      repeat(5, (i) => oval(420 + i * 60, 424, 17, 24, "#fff6d8")),
    boards(1080, "#8a3f7a"),
    `<ellipse cx="540" cy="1290" rx="560" ry="96" fill="#1f8a70"/><ellipse cx="540" cy="1290" rx="500" ry="78" fill="none" stroke="${GOLD}" stroke-width="13"/>`,
  ],
  train: [
    sky("#7a8f5f"),
    repeat(2, (i) => rect(100 + i * 480, 380, 400, 350, PAPER, 26)) +
      repeat(
        2,
        (i) =>
          `<g><clipPath id="v${i}"><rect x="${128 + i * 480}" y="408" width="344" height="294" rx="12"/></clipPath><g clip-path="url(#v${i})">${rect(128 + i * 480, 408, 344, 294, "#ffc98a")}${ground(600, "#8fc06a", 7 + i, 30)}${tree(330 + i * 420, 700, 0.7, "#2f8f5b")}</g></g>`,
      ) +
      repeat(2, (i) =>
        repeat(3, (k) =>
          line(`M${200 + i * 480 + k * 100} 408 V702`, "#5b6b48", 10),
        ),
      ),
    rect(0, 250, 1080, 46, "#5b6b48") +
      repeat(3, (i) =>
        rect(
          120 + i * 320,
          190,
          220,
          66,
          ["#a8683a", "#e0367a", "#4a5fd0"][i],
          14,
        ),
      ),
    rect(0, 940, 1080, 60, "#a8683a", 10) +
      rect(0, 1000, 1080, 130, "#8a5a34") +
      repeat(6, (i) => line(`M${90 + i * 180} 1000 V1130`, "#00000022", 7)),
    boards(1120, "#5b4a3a"),
  ],
  banyan: [
    sky("#ffcf8f"),
    ground(860, "#a9b8f2", 3, 50),
    ground(950, "#8fc06a", 8, 36),
    path(
      "M440 1100 C470 900 450 760 420 640 L660 640 C630 760 620 900 650 1100 Z",
      "#7c4a2a",
    ) +
      repeat(7, (i) =>
        line(
          `M${190 + i * 118} 620 q${i % 2 ? 10 : -10} 160 0 ${230 + (i % 3) * 60}`,
          "#8a5a34",
          11,
        ),
      ),
    oval(540, 480, 520, 230, "#2f8f5b") +
      oval(220, 540, 260, 150, "#2f8f5b") +
      oval(880, 540, 260, 150, "#2f8f5b") +
      oval(400, 400, 210, 120, "#3fa56b") +
      oval(720, 430, 200, 110, "#3fa56b"),
    ground(1090, "#d9a04e", 5),
    path("M190 1080 H890 L920 1180 H160 Z", "#c98a5a") +
      rect(170, 1056, 740, 40, "#e0a870", 12),
  ],
  hamlet: [
    sky("#ffd08a"),
    oval(200, 390, 100, 100, "#ff8a2a"),
    ground(840, "#a9b8f2", 3, 60),
    ground(940, "#a8c96a", 8, 40),
    hut(840, 1070, 1.35) + hut(470, 1010, 0.8),
    tree(90, 1080, 1.25, "#2f8f5b"),
    ground(1070, "#d9a04e", 5),
  ],
  ruins: [
    sky("#e8895f"),
    oval(820, 420, 110, 110, "#ffd76a"),
    ground(840, "#8a5f8f", 13, 50),
    arch(-60, 470, 330, 640, "#a8644a") +
      arch(0, 580, 210, 530, "#5b3a52") +
      arch(800, 540, 330, 570, "#a8644a") +
      arch(860, 640, 210, 470, "#5b3a52"),
    path(
      "M270 640 L340 610 L372 660 L430 640 L452 720 L430 1110 H270 Z",
      "#c07a55",
    ) +
      path("M650 780 L700 740 L752 770 L800 730 V1110 H640 Z", "#c07a55") +
      repeat(5, (i) => line(`M290 ${740 + i * 74} h110`, "#00000022", 8)) +
      repeat(4, (i) => line(`M676 ${830 + i * 70} h96`, "#00000022", 8)),
    ground(1070, "#b98a4a", 5) +
      rect(60, 1070, 90, 48, "#a8644a", 10) +
      rect(160, 1092, 54, 32, "#8f5240", 8) +
      rect(930, 1080, 80, 44, "#a8644a", 10),
    path("M170 1150 H910 L980 1330 H100 Z", "#8f2f45") +
      line("M196 1172 H884 L936 1306 H144 Z", GOLD, 9),
  ],
  ford: [
    sky("#f0a86a"),
    oval(240, 460, 104, 104, "#ff7a1a"),
    ground(830, "#8f8be0", 13, 50),
    ground(920, "#7fae5a", 18, 40),
    tree(960, 1010, 1.1, "#2f8f5b") + tree(90, 1000, 0.8, "#3fa56b"),
    path(
      "M-20 1010 C200 960 320 1080 540 1080 C760 1080 900 960 1100 1000 V1920 H-20 Z",
      "#a8743f",
    ),
    path(
      "M-20 1120 C260 1080 380 1150 560 1140 C760 1130 880 1090 1100 1120 V1920 H-20 Z",
      "#6d4a34",
    ) +
      repeat(9, (i) =>
        line(
          `M${(i * 263) % 980} ${1168 + (i % 4) * 34} q46 -14 92 0`,
          "#a8805a",
          8,
        ),
      ),
  ],
  kitchen: [
    sky("#d98a55"),
    rect(640, 330, 260, 270, "#7c3f2a", 10) +
      rect(664, 354, 212, 222, "#ffd48a") +
      line("M770 354 V576 M664 464 H876", "#7c3f2a", 12),
    rect(70, 560, 440, 26, WOOD, 6) +
      repeat(4, (i) =>
        path(
          `M${104 + i * 104} 480 h64 c26 30 18 80 -6 80 h-52 c-24 0 -32 -50 -6 -80 Z`,
          ["#ffc23a", "#c9d0d8", "#c0562f", "#ffb02e"][i],
        ),
      ) +
      repeat(3, (i) =>
        line(
          `M${130 + i * 120} 640 v70 m-26 44 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0`,
          "#7c3f2a",
          9,
        ),
      ),
    ground(1080, "#b5653a", 5),
    path("M700 1130 V960 H1010 V1130 Z", "#9a4a30") +
      path("M760 1130 V1040 a50 50 0 0 1 100 0 V1130 Z", "#3a1f26") +
      path(
        "M770 1130 C760 1080 800 1080 806 1040 C826 1070 856 1090 848 1130 Z",
        "#ff8a2a",
      ) +
      path("M730 900 H950 C976 930 960 968 930 968 H750 Z", DARK) +
      rect(716, 890, 248, 20, "#4a4470", 8),
  ],
  bungalow: [
    sky("#9fd0f5"),
    oval(180, 380, 84, 84, "#ffb02e"),
    tree(80, 1010, 1.3, "#2f8f5b") + tree(1030, 1000, 1.2, "#3fa56b"),
    path("M170 520 L540 360 L910 520 Z", "#c0562f") +
      rect(200, 510, 680, 580, "#fff6e2") +
      repeat(2, (i) => rect(278 + i * 410, 640, 114, 180, "#4f8f7f", 6)) +
      repeat(8, (i) =>
        line(
          `M${290 + (i % 2) * 410} ${670 + Math.floor(i / 2) * 38} h90`,
          "#00000022",
          6,
        ),
      ),
    rect(460, 700, 160, 390, "#6b3f29", 6) +
      rect(480, 720, 56, 350, WOOD) +
      rect(544, 720, 56, 350, WOOD),
    repeat(4, (i) => rect(206 + i * 206, 540, 46, 560, "#fffdf4", 8)) +
      rect(180, 510, 720, 50, "#fffdf4", 6) +
      rect(150, 1070, 780, 40, "#e6d8bc", 6),
    ground(1090, "#6fae52", 5),
  ],
  jhopdi: [
    sky("#4a3048"),
    rect(660, 400, 220, 240, "#262a78", 8) +
      moon(770, 510, 46) +
      line("M770 400 V640", WOOD, 14),
    repeat(6, (i) =>
      line(`M${-20 + i * 220} 230 L${90 + i * 220} 330`, "#8a5a34", 30),
    ) + rect(0, 300, 1080, 46, "#6d4426"),
    rect(110, 800, 200, 22, WOOD, 6) +
      oval(210, 770, 46, 24, "#c0562f") +
      oval(210, 706, 70, 70, "#ffc23a33") +
      path(
        "M210 762 C178 724 206 700 210 660 C216 700 244 724 210 762 Z",
        GOLD,
      ),
    ground(1080, "#7a5446", 5),
    rect(520, 1000, 500, 34, "#a8683a", 14) +
      rect(536, 1020, 26, 130, "#8a5a34") +
      rect(976, 1020, 26, 130, "#8a5a34") +
      repeat(8, (i) => line(`M${560 + i * 56} 1004 l30 26`, "#fff0d288", 6)),
  ],
  nightroad: [
    sky("#1d2168"),
    stars(17, 38, 700),
    moon(250, 400, 84),
    ground(880, "#2c3187", 9, 60),
    rect(800, 800, 180, 130, "#4b4f9e") +
      path("M770 806 L890 716 L1010 806 Z", "#3a3f8a") +
      rect(866, 846, 48, 50, GOLD, 4),
    tree(110, 1070, 1.5, "#23406a", "#1a2450"),
    ground(1010, "#35407f", 14, 40),
    path(
      "M430 1010 C520 1100 300 1200 180 1920 H900 C860 1300 620 1100 520 1010 Z",
      "#6b6aa8",
    ),
  ],
} satisfies Record<string, string[]>;

export type FilmPlace = keyof typeof FILM_PLACES;

const HAIR = "#241826";

export const FILM_PEOPLE = {
  pita: {
    skin: "brown",
    face: "long",
    hair: "#d9d3cf",
    style: "sides",
    moustache: "grand",
    wrinkles: true,
    top: { kind: "vest", color: "#b5653a", trim: "#fff6e2" },
    bottom: { kind: "dhoti", color: "#fff6e2" },
    shoes: "#6b4327",
  },
  khala: {
    skin: "wheat",
    face: "round",
    hair: "#d9d3cf",
    style: "bun",
    veil: { color: "#8fc9b4", trim: "#fff6e2" },
    wrinkles: true,
    top: { kind: "kurta", color: "#5aa08a", trim: "#fff6e2" },
    bottom: { kind: "salwar", color: "#f8f3e6" },
    shoes: "#6b4327",
  },
  gaya: {
    skin: "deep",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#5b6b48", trim: "#c9d8a8" },
    moustache: "grand",
    top: { kind: "kurta", color: "#8a5a34", trim: "#e9b44c" },
    bottom: { kind: "dhoti", color: "#e8dcc0" },
    shoes: "#4a3020",
  },
  girl: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "braids",
    bindi: true,
    top: { kind: "kurta", color: "#ffb02e", trim: "#e0367a" },
    bottom: { kind: "salwar", color: "#e0367a" },
    shoes: "#7c2450",
  },
  passenger: {
    skin: "deep",
    face: "round",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#c9b79c", trim: "#8a7a62" },
    moustache: "neat",
    top: { kind: "vest", color: "#9a8f7c", trim: "#fff6e2" },
    bottom: { kind: "dhoti", color: "#e8dcc0" },
    shoes: "#6b4327",
  },
  servant: {
    skin: "brown",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#fff6e2", trim: "#e0367a" },
    moustache: "neat",
    top: { kind: "kurta", color: "#fff6e2", trim: "#e0367a" },
    bottom: { kind: "dhoti", color: "#fff6e2" },
    shoes: "#6b4327",
  },
  begum: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "long",
    veil: { color: "#7b3fb5", trim: "#ffc23a" },
    top: { kind: "kurta", color: "#a83f8f", trim: "#ffc23a" },
    bottom: { kind: "salwar", color: "#ffc23a" },
    shoes: "#7c2450",
  },
  nawab: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "crop",
    hat: { kind: "topi", color: "#ffc23a", trim: "#e0367a" },
    moustache: "grand",
    top: { kind: "kurta", color: "#f8f3e6", trim: "#ffc23a" },
    bottom: { kind: "salwar", color: "#e0367a" },
    shoes: "#b98a2a",
  },
  gora: {
    skin: "wheat",
    face: "long",
    hair: "#a8743f",
    style: "crop",
    hat: { kind: "helmet", color: "#fffaf0", trim: "#c9284f" },
    top: { kind: "jacket", color: "#c9284f", trim: "#fffaf0" },
    bottom: { kind: "trousers", color: "#fffaf0" },
    shoes: "#241826",
  },
  sadhu: {
    skin: "brown",
    face: "long",
    hair: "#4a3a34",
    style: "bun",
    beard: true,
    glasses: true,
    top: { kind: "vest", color: "#ff9d2a", trim: "#ffd76a" },
    bottom: { kind: "dhoti", color: "#ff9d2a" },
    shoes: "#8a5a34",
  },
  vipra: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "sides",
    moustache: "neat",
    top: { kind: "kurta", color: "#fff6e2", trim: "#c9284f" },
    bottom: { kind: "dhoti", color: "#ffe2a0" },
    shoes: "#8a5a34",
  },
  beta: {
    skin: "deep",
    face: "round",
    hair: HAIR,
    style: "crop",
    top: { kind: "vest", color: "#8a9a4a", trim: "#f3e8cf" },
    bottom: { kind: "dhoti", color: "#f3e8cf" },
    shoes: "#87553a",
  },
  sujan: {
    skin: "brown",
    face: "long",
    hair: "#e8e4da",
    style: "sides",
    hat: { kind: "pagdi", color: "#c9284f", trim: "#ffc23a" },
    moustache: "grand",
    wrinkles: true,
    top: { kind: "kurta", color: "#2f4f8f", trim: "#ffc23a" },
    bottom: { kind: "salwar", color: "#fff6e2" },
    shoes: "#6b4327",
  },
  kisan: {
    skin: "brown",
    face: "long",
    hair: "#e8e4da",
    style: "sides",
    hat: { kind: "pagdi", color: "#c9b79c", trim: "#8a7a62" },
    moustache: "grand",
    wrinkles: true,
    top: { kind: "vest", color: "#8a7a62", trim: "#e8dcc0" },
    bottom: { kind: "dhoti", color: "#e8dcc0" },
    shoes: "#6b4327",
  },
  dandy: {
    skin: "wheat",
    face: "long",
    hair: HAIR,
    style: "quiff",
    glasses: true,
    top: { kind: "blazer", color: "#7b3fb5", trim: "#ffd76a" },
    bottom: { kind: "trousers", color: "#efe2c4" },
    shoes: "#241826",
  },
  shrikanth: {
    skin: "wheat",
    face: "long",
    hair: HAIR,
    style: "crop",
    glasses: true,
    moustache: "neat",
    top: { kind: "kurta", color: "#3f7f6f", trim: "#ffd76a" },
    bottom: { kind: "dhoti", color: "#fff6e2" },
    shoes: "#6b4327",
  },
  kailash: {
    skin: "wheat",
    face: "long",
    hair: HAIR,
    style: "quiff",
    top: { kind: "shirt", color: "#8fc3f5", trim: "#fff6e2" },
    bottom: { kind: "trousers", color: "#efe2c4" },
    shoes: "#6b4327",
  },
} satisfies Record<string, Look>;

export type FilmPerson = keyof typeof FILM_PEOPLE;

const sack = (x: number, y: number, s: number, color: string) =>
  path(
    `M${x - 70 * s} ${y} C${x - 92 * s} ${y - 70 * s} ${x - 60 * s} ${y - 118 * s} ${x - 30 * s} ${y - 126 * s} L${x + 30 * s} ${y - 126 * s} C${x + 60 * s} ${y - 118 * s} ${x + 92 * s} ${y - 70 * s} ${x + 70 * s} ${y} Z`,
    color,
  ) + line(`M${x - 34 * s} ${y - 118 * s} H${x + 34 * s}`, "#6d4426", 9 * s);

export const FILM_THINGS = {
  kite: {
    width: 300,
    height: 460,
    pin: [150, 150],
    body:
      path("M150 6 L290 150 L150 294 L10 150 Z", "#e0367a") +
      path("M150 6 L290 150 L150 150 Z M10 150 L150 294 L150 150 Z", GOLD) +
      line("M150 10 V290 M16 150 Q150 60 284 150", DARK, 6) +
      path("M150 290 L186 350 L114 350 Z", "#4a5fd0") +
      line("M150 350 C190 390 110 410 150 452", DARK, 5),
  },
  cart: {
    width: 640,
    height: 420,
    pin: [320, 410],
    body:
      sack(170, 230, 1.05, "#f3e2c0") +
      sack(310, 230, 1.15, "#e6cfa2") +
      sack(450, 230, 1.05, "#f3e2c0") +
      sack(240, 130, 0.9, "#fff0d2") +
      sack(380, 130, 0.9, "#e6cfa2") +
      rect(60, 222, 520, 34, "#8a5a34", 8) +
      line("M60 240 H6", "#6d4426", 16) +
      repeat(
        2,
        (i) =>
          `<g transform="translate(${190 + i * 260} 320)"><circle r="84" fill="none" stroke="#6d4426" stroke-width="20"/>${repeat(4, (k) => `<path d="M0 -84 V84" stroke="#8a5a34" stroke-width="12" transform="rotate(${k * 45})"/>`)}<circle r="20" fill="${GOLD}"/></g>`,
      ),
  },
  moneybags: hang(
    420,
    212,
    sack(130, 196, 1.5, "#ffc23a") +
      sack(300, 202, 1.35, "#ffb02e") +
      `<text x="130" y="136" font-size="96" font-weight="800" text-anchor="middle" fill="#8a5a10" font-family="Anek Devanagari">₹</text><text x="300" y="146" font-size="88" font-weight="800" text-anchor="middle" fill="#8a5a10" font-family="Anek Devanagari">₹</text>`,
  ),
  roti: hang(
    240,
    150,
    oval(120, 96, 112, 46, "#e6c48a") +
      oval(120, 84, 112, 46, "#f3dcae") +
      oval(86, 78, 15, 7, "#c99a5a") +
      oval(150, 92, 19, 8, "#c99a5a") +
      oval(128, 64, 11, 5, "#c99a5a"),
  ),
  straw: {
    width: 330,
    height: 170,
    pin: [165, 162],
    body:
      path("M20 90 H310 L280 164 H50 Z", "#a8502f") +
      path("M36 92 C60 30 120 52 150 24 C190 52 250 26 296 92 Z", HAY) +
      repeat(8, (i) =>
        line(`M${60 + i * 30} 88 l${i % 2 ? 14 : -10} -36`, "#c98f2c", 6),
      ),
  },
  gathri: {
    width: 260,
    height: 240,
    pin: [130, 220],
    body:
      path(
        "M20 150 C10 60 80 50 130 54 C180 50 250 60 240 150 C240 220 180 232 130 232 C80 232 20 220 20 150 Z",
        "#b5447a",
      ) +
      path(
        "M130 60 C96 10 60 14 70 44 C80 60 110 62 130 60 C150 62 180 60 190 44 C200 14 164 10 130 60 Z",
        "#d05a92",
      ) +
      repeat(6, (i) =>
        oval(
          60 + (i % 3) * 68,
          120 + Math.floor(i / 3) * 56,
          11,
          11,
          "#ffd76a",
        ),
      ),
  },
  rope: hang(
    360,
    250,
    line("M10 20 C80 160 280 160 350 20", "#d9b27a", 17) +
      line("M150 128 l-34 74 M176 134 l4 84 M204 130 l40 70", "#d9b27a", 13),
  ),
  hookah: hang(
    150,
    260,
    rect(60, 60, 20, 130, WOOD) +
      oval(70, 214, 54, 40, "#c0562f") +
      path("M46 20 H94 L84 62 H56 Z", "#c0562f") +
      line("M80 130 C130 120 140 170 130 210", DARK, 8),
  ),
  chessboard: {
    width: 460,
    height: 250,
    pin: [230, 240],
    body:
      path("M70 110 H390 L450 236 H10 Z", "#6d4426") +
      repeat(4, (row) =>
        repeat(8, (i) => {
          const [near, far] = [row + 1, row].map((r) => ({
            y: 118 + r * 27,
            left: 74 - r * 13,
            step: (312 + r * 26) / 8,
          }));
          return path(
            `M${far.left + i * far.step} ${far.y} h${far.step} L${near.left + (i + 1) * near.step} ${near.y} h${-near.step} Z`,
            (row + i) % 2 ? "#8a3a2a" : "#ffe2a0",
          );
        }),
      ) +
      repeat(5, (i) => {
        const [x, y] = [
          [120, 150],
          [190, 128],
          [250, 176],
          [318, 134],
          [350, 190],
        ][i];
        const color = i % 2 ? "#fff6e2" : "#e0367a";
        return (
          path(
            `M${x - 20} ${y} L${x - 9} ${y - 46} H${x + 9} L${x + 20} ${y} Z`,
            color,
          ) + oval(x, y - 58, 15, 15, color)
        );
      }),
  },
  vazir: {
    width: 150,
    height: 270,
    pin: [75, 262],
    body:
      path(
        "M12 262 C16 220 44 216 50 190 L58 110 H92 L100 190 C106 216 134 220 138 262 Z",
        "#e0367a",
      ) +
      rect(40, 96, 70, 22, "#ffd76a", 8) +
      path("M38 98 L26 36 L54 62 L75 22 L96 62 L124 36 L112 98 Z", "#e0367a") +
      oval(75, 20, 13, 13, "#ffd76a") +
      rect(20, 236, 110, 18, "#ffd76a", 8),
  },
  sword: {
    width: 90,
    height: 430,
    pin: [45, 400],
    body:
      path("M34 310 C28 200 30 90 66 10 C76 100 70 210 58 310 Z", "#dfe6f2") +
      line("M46 300 C42 200 46 110 64 40", "#9fb0c9", 6) +
      rect(8, 304, 76, 20, GOLD, 9) +
      rect(34, 322, 24, 74, "#8a3a2a", 8) +
      oval(46, 402, 18, 18, GOLD),
  },
  wheat: {
    width: 250,
    height: 230,
    pin: [125, 222],
    body:
      sack(125, 222, 1.5, "#e6cfa2") +
      oval(125, 34, 52, 20, HAY) +
      repeat(5, (i) => oval(92 + i * 17, 28 + (i % 2) * 8, 7, 10, "#c98f2c")),
  },
  ledger: hang(
    300,
    220,
    rect(10, 14, 280, 196, "#a81f2a", 12) +
      rect(24, 30, 252, 164, "#fff0d2", 6) +
      line("M150 30 V194", "#a81f2a55", 5) +
      repeat(5, (i) =>
        line(`M42 ${56 + i * 27} h84 M168 ${56 + i * 27} h84`, "#2b235066", 6),
      ) +
      line("M10 112 H290", "#ffd76a", 8),
  ),
  notice: hang(
    320,
    400,
    path("M8 12 L314 6 L308 392 L14 396 Z", "#fff6e2") +
      rect(36, 40, 246, 52, DARK, 4) +
      line("M58 66 H258", "#fff6e2", 12) +
      rect(36, 112, 110, 120, "#c9b79c", 4) +
      oval(91, 160, 26, 30, "#8a7a62") +
      path("M50 232 C54 190 128 190 132 232 Z", "#8a7a62") +
      repeat(4, (i) => line(`M168 ${126 + i * 32} h110`, "#2b235077", 8)) +
      repeat(4, (i) =>
        line(`M40 ${266 + i * 32} h${i === 3 ? 140 : 238}`, "#2b235077", 8),
      ),
  ),
  ghee: hang(
    230,
    230,
    path(
      "M40 70 H190 C240 120 226 222 160 222 H70 C4 222 -10 120 40 70 Z",
      "#c0562f",
    ) +
      oval(115, 66, 82, 26, "#8f3a20") +
      oval(115, 70, 62, 17, "#ffe08a") +
      rect(30, 126, 170, 14, "#ffd76a", 6),
  ),
  khadau: {
    width: 230,
    height: 120,
    pin: [115, 60],
    body:
      path(
        "M14 44 C30 16 90 34 130 28 C180 20 222 26 220 48 C216 70 170 62 130 66 C80 72 22 74 14 44 Z",
        "#a8683a",
      ) +
      rect(52, 62, 26, 38, "#7c4a2a", 5) +
      rect(156, 58, 26, 38, "#7c4a2a", 5) +
      rect(170, 4, 12, 30, "#7c4a2a", 5) +
      oval(176, 8, 15, 11, GOLD),
  },
  danda: {
    width: 70,
    height: 380,
    pin: [35, 340],
    body:
      path("M20 14 C24 4 48 4 50 14 L46 366 H26 Z", "#c98348") +
      line("M30 40 V340", "#ffffff44", 6) +
      repeat(4, (i) => line(`M27 ${290 + i * 18} H46`, "#e0367a", 8)),
  },
  gulli: {
    width: 170,
    height: 70,
    pin: [85, 35],
    body:
      path("M6 35 L44 12 H126 L164 35 L126 58 H44 Z", "#ffc23a") +
      line("M48 26 H122", "#ffffff77", 7),
  },
  snake: {
    width: 330,
    height: 330,
    pin: [165, 318],
    body:
      line(
        "M40 292 C120 330 280 320 288 270 C292 226 90 262 92 210 C94 164 190 190 186 120",
        "#24513a",
        36,
      ) +
      line(
        "M40 292 C120 330 280 320 288 270 C292 226 90 262 92 210 C94 164 190 190 186 120",
        "#7ab648",
        12,
      ) +
      path(
        "M186 10 C250 20 262 90 208 142 H164 C110 90 122 20 186 10 Z",
        "#2f7a4f",
      ) +
      oval(164, 62, 10, 13, GOLD) +
      oval(208, 62, 10, 13, GOLD) +
      line("M186 96 V126 l-12 18 M186 126 l12 18", "#ff4b3a", 6),
  },
  coat: {
    width: 260,
    height: 300,
    pin: [130, 20],
    body:
      path(
        "M90 14 H170 L250 70 L226 170 L198 150 L204 290 H56 L62 150 L34 170 L10 70 Z",
        "#3f6b52",
      ) +
      path("M100 14 L130 110 L160 14 Z", "#fff6e2") +
      line("M130 110 V284", "#00000033", 6) +
      repeat(3, (i) => oval(146, 150 + i * 44, 7, 7, GOLD)),
  },
} satisfies Record<string, Cutout>;

export type FilmThing = keyof typeof FILM_THINGS;
