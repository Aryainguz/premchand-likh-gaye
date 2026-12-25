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
} satisfies Record<string, Cutout>;

export type FilmThing = keyof typeof FILM_THINGS;
