import { type Cutout, line, oval, path, rect, repeat, star } from "./svg";

/**
 * Every puppet is a head, a body and one arm that is used twice. Faces are left
 * blank: the stage draws eyes, brows and mouth live, so puppets can blink and talk.
 * All heads share the same face position, which `FACE` in src/lib/reel/puppet.ts
 * relies on.
 */
export interface Look {
  skin: "wheat" | "brown" | "deep";
  face: "round" | "long";
  hair: string;
  style: "crop" | "quiff" | "long" | "bun" | "braids" | "curly" | "sides";
  hat?: { kind: "topi" | "pagdi" | "helmet"; color: string; trim: string };
  /** A sari or dupatta drawn over the head. */
  veil?: { color: string; trim: string };
  moustache?: "neat" | "grand";
  beard?: boolean;
  glasses?: boolean;
  bindi?: boolean;
  wrinkles?: boolean;
  top: {
    kind: "shirt" | "tee" | "kurta" | "blazer" | "jacket" | "sari" | "vest";
    color: string;
    trim: string;
  };
  bottom: { kind: "trousers" | "dhoti" | "salwar" | "skirt"; color: string };
  shoes: string;
}

const SKIN = {
  wheat: { base: "#c98a5c", shade: "#ab6f45", cheek: "#dd7f62" },
  brown: { base: "#a9704a", shade: "#8a5735", cheek: "#c56a50" },
  deep: { base: "#87553a", shade: "#6b3f29", cheek: "#a9543f" },
};

const HAIR = "#241826";
const GREY = "#d9d3cf";

export const PEOPLE = {
  man: {
    skin: "brown",
    face: "long",
    hair: HAIR,
    style: "quiff",
    top: { kind: "shirt", color: "#4a5fd0", trim: "#f6c445" },
    bottom: { kind: "trousers", color: "#2b2350" },
    shoes: "#f4efe6",
  },
  woman: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "long",
    bindi: true,
    top: { kind: "kurta", color: "#e0367a", trim: "#ffc94a" },
    bottom: { kind: "salwar", color: "#ffb02e" },
    shoes: "#7c2450",
  },
  kid: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "crop",
    top: { kind: "tee", color: "#ff8a2a", trim: "#fff3d6" },
    bottom: { kind: "trousers", color: "#2f7d6b" },
    shoes: "#d8342f",
  },
  mother: {
    skin: "brown",
    face: "round",
    hair: HAIR,
    style: "bun",
    bindi: true,
    veil: { color: "#1f8a70", trim: "#ffc94a" },
    top: { kind: "sari", color: "#1f8a70", trim: "#ffc94a" },
    bottom: { kind: "skirt", color: "#1f8a70" },
    shoes: "#7c4a2a",
  },
  father: {
    skin: "brown",
    face: "long",
    hair: "#5b535c",
    style: "sides",
    glasses: true,
    moustache: "neat",
    top: { kind: "vest", color: "#8a6bd1", trim: "#f4efe6" },
    bottom: { kind: "trousers", color: "#6a5a48" },
    shoes: "#3a2a24",
  },
  boss: {
    skin: "wheat",
    face: "long",
    hair: HAIR,
    style: "crop",
    moustache: "neat",
    glasses: true,
    top: { kind: "blazer", color: "#33304f", trim: "#e5432f" },
    bottom: { kind: "trousers", color: "#33304f" },
    shoes: "#1d1626",
  },
  elder: {
    skin: "brown",
    face: "round",
    hair: GREY,
    style: "bun",
    glasses: true,
    wrinkles: true,
    veil: { color: "#f5f0e4", trim: "#4a5fd0" },
    top: { kind: "sari", color: "#f5f0e4", trim: "#4a5fd0" },
    bottom: { kind: "skirt", color: "#f5f0e4" },
    shoes: "#7c4a2a",
  },
  rider: {
    skin: "deep",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "helmet", color: "#ff6a1a", trim: "#fff3d6" },
    top: { kind: "jacket", color: "#ff6a1a", trim: "#fff3d6" },
    bottom: { kind: "trousers", color: "#3a3550" },
    shoes: "#1d1626",
  },
  // From here on, people out of the stories.
  halku: {
    skin: "deep",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#e8dcc0", trim: "#c9b68c" },
    moustache: "neat",
    top: { kind: "kurta", color: "#c9a877", trim: "#8a6a40" },
    bottom: { kind: "dhoti", color: "#efe6d2" },
    shoes: "#6b4327",
  },
  hamid: {
    skin: "brown",
    face: "round",
    hair: HAIR,
    style: "crop",
    hat: { kind: "topi", color: "#f8f3e6", trim: "#ffc23a" },
    top: { kind: "kurta", color: "#8fc7b5", trim: "#f8f3e6" },
    bottom: { kind: "salwar", color: "#f8f3e6" },
    shoes: "#a9704a",
  },
  kaki: {
    skin: "brown",
    face: "round",
    hair: GREY,
    style: "bun",
    wrinkles: true,
    veil: { color: "#efe9dc", trim: "#b9a988" },
    top: { kind: "sari", color: "#efe9dc", trim: "#b9a988" },
    bottom: { kind: "skirt", color: "#efe9dc" },
    shoes: "#a9704a",
  },
  bhaisahab: {
    skin: "brown",
    face: "long",
    hair: HAIR,
    style: "crop",
    glasses: true,
    top: { kind: "kurta", color: "#f4efe6", trim: "#4a5fd0" },
    bottom: { kind: "dhoti", color: "#f4efe6" },
    shoes: "#3a2a24",
  },
  chhota: {
    skin: "brown",
    face: "round",
    hair: HAIR,
    style: "quiff",
    top: { kind: "kurta", color: "#ffb02e", trim: "#e5432f" },
    bottom: { kind: "salwar", color: "#f4efe6" },
    shoes: "#3a2a24",
  },
  vanshidhar: {
    skin: "wheat",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "topi", color: "#2b2350", trim: "#6a62a8" },
    moustache: "neat",
    top: { kind: "blazer", color: "#5a6b4a", trim: "#2b2350" },
    bottom: { kind: "dhoti", color: "#f4efe6" },
    shoes: "#1d1626",
  },
  alopidin: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#e0367a", trim: "#ffc23a" },
    moustache: "grand",
    top: { kind: "kurta", color: "#7b3fb5", trim: "#ffc23a" },
    bottom: { kind: "dhoti", color: "#fff6e2" },
    shoes: "#e5432f",
  },
  babu: {
    skin: "brown",
    face: "long",
    hair: HAIR,
    style: "quiff",
    top: { kind: "blazer", color: "#a8683a", trim: "#1f8a70" },
    bottom: { kind: "trousers", color: "#6b4a34" },
    shoes: "#1d1626",
  },
  ishwari: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "crop",
    hat: { kind: "topi", color: "#7b3fb5", trim: "#ffc23a" },
    top: { kind: "kurta", color: "#ffc23a", trim: "#7b3fb5" },
    bottom: { kind: "salwar", color: "#fff6e2" },
    shoes: "#7b3fb5",
  },
  algu: {
    skin: "brown",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#ff7a1a", trim: "#ffd59a" },
    moustache: "grand",
    top: { kind: "kurta", color: "#fff6e2", trim: "#ff7a1a" },
    bottom: { kind: "dhoti", color: "#fff6e2" },
    shoes: "#6b4327",
  },
  jumman: {
    skin: "wheat",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "topi", color: "#f8f3e6", trim: "#1f8a70" },
    beard: true,
    top: { kind: "kurta", color: "#1f8a70", trim: "#f8f3e6" },
    bottom: { kind: "salwar", color: "#f8f3e6" },
    shoes: "#6b4327",
  },
  jhuri: {
    skin: "deep",
    face: "round",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#e5432f", trim: "#ffc23a" },
    moustache: "neat",
    top: { kind: "vest", color: "#4a5fd0", trim: "#fff6e2" },
    bottom: { kind: "dhoti", color: "#fff6e2" },
    shoes: "#6b4327",
  },
} satisfies Record<string, Look>;

/**
 * Who joined later. They are cut after everybody else, so that the paper of the
 * older pieces keeps the edges it has.
 */
export const LATECOMERS = {
  mirza: {
    skin: "wheat",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "topi", color: "#c0392f", trim: "#ffc23a" },
    moustache: "grand",
    top: { kind: "kurta", color: "#2f6f8f", trim: "#ffc23a" },
    bottom: { kind: "salwar", color: "#fff6e2" },
    shoes: "#c0392f",
  },
  mir: {
    skin: "brown",
    face: "round",
    hair: HAIR,
    style: "crop",
    hat: { kind: "topi", color: "#fff6e2", trim: "#7b3fb5" },
    beard: true,
    top: { kind: "kurta", color: "#d8a13a", trim: "#7b3fb5" },
    bottom: { kind: "salwar", color: "#f8f3e6" },
    shoes: "#7b3fb5",
  },
  shankar: {
    skin: "deep",
    face: "long",
    hair: HAIR,
    style: "crop",
    hat: { kind: "pagdi", color: "#fff1cf", trim: "#d98a3a" },
    moustache: "neat",
    top: { kind: "vest", color: "#d98a3a", trim: "#fff1cf" },
    bottom: { kind: "dhoti", color: "#f3e8cf" },
    shoes: "#87553a",
  },
  jankinath: {
    skin: "brown",
    face: "long",
    hair: HAIR,
    style: "quiff",
    top: { kind: "shirt", color: "#fff6e2", trim: "#1f8a70" },
    bottom: { kind: "trousers", color: "#3f6b52" },
    shoes: "#6b4327",
  },
  anandi: {
    skin: "wheat",
    face: "round",
    hair: HAIR,
    style: "bun",
    bindi: true,
    veil: { color: "#c9284f", trim: "#ffc23a" },
    top: { kind: "sari", color: "#c9284f", trim: "#ffc23a" },
    bottom: { kind: "skirt", color: "#c9284f" },
    shoes: "#7c2450",
  },
  lalbihari: {
    skin: "brown",
    face: "round",
    hair: HAIR,
    style: "curly",
    moustache: "neat",
    top: { kind: "vest", color: "#7a4fb0", trim: "#fff6e2" },
    bottom: { kind: "dhoti", color: "#fff6e2" },
    shoes: "#6b4327",
  },
  champion: {
    skin: "deep",
    face: "long",
    hair: HAIR,
    style: "curly",
    top: { kind: "vest", color: "#e5532f", trim: "#ffd76a" },
    bottom: { kind: "dhoti", color: "#efe2c4" },
    shoes: "#87553a",
  },
  bhagat: {
    skin: "deep",
    face: "long",
    hair: GREY,
    style: "sides",
    hat: { kind: "pagdi", color: "#8f9bb8", trim: "#e8e4da" },
    moustache: "grand",
    wrinkles: true,
    top: { kind: "kurta", color: "#6f7d9c", trim: "#e8e4da" },
    bottom: { kind: "dhoti", color: "#e8e4da" },
    shoes: "#6b4327",
  },
  chaddha: {
    skin: "wheat",
    face: "round",
    hair: "#57505c",
    style: "sides",
    glasses: true,
    moustache: "neat",
    top: { kind: "blazer", color: "#f4efe6", trim: "#2f6f8f" },
    bottom: { kind: "trousers", color: "#f4efe6" },
    shoes: "#6b4327",
  },
} satisfies Record<string, Look>;

/** The oxen share the puppets' face position, so they blink and talk the same way. */
export function ox(coat: string, shade: string, bell: string) {
  const muzzle = "#f0d2b4";
  const headArt: Cutout = {
    width: 330,
    height: 400,
    pin: [165, 350],
    body: shift(
      30,
      44,
      path(
        "M70 96 C20 90 -8 40 10 -24 C28 20 60 40 104 62 Z M200 96 C250 90 278 40 260 -24 C242 20 210 40 166 62 Z",
        "#f4e6c8",
      ) +
        path(
          "M52 128 C0 100 -26 130 -22 160 C10 184 40 176 62 160 Z M218 128 C270 100 296 130 292 160 C260 184 230 176 208 160 Z",
          shade,
        ) +
        path(
          "M58 150 C54 40 216 40 212 150 C216 210 206 262 186 300 L84 300 C64 262 54 210 58 150 Z",
          coat,
        ) +
        path("M135 58 L160 110 L135 164 L110 110 Z", "#fff6e2") +
        oval(135, 270, 74, 48, muzzle) +
        oval(104, 252, 9, 12, shade) +
        oval(166, 252, 9, 12, shade),
    ),
  };
  const bodyArt: Cutout = {
    width: 360,
    height: 560,
    pin: [180, 540],
    body:
      repeat(
        4,
        (i) =>
          rect([70, 122, 190, 242][i], 380, 46, 160, i % 3 ? shade : coat, 14) +
          rect([70, 122, 190, 242][i], 516, 46, 24, "#3a2a24", 6),
      ) +
      path(
        "M180 40 C300 40 336 160 330 280 C326 400 270 436 180 436 C90 436 34 400 30 280 C24 160 60 40 180 40 Z",
        coat,
      ) +
      path(
        "M84 60 C120 120 240 120 276 60 L262 44 C220 80 140 80 98 44 Z",
        bell,
      ) +
      oval(180, 126, 26, 28, "#ffc23a") +
      rect(168, 140, 24, 18, "#8a5510", 6),
  };
  return { head: headArt, body: bodyArt };
}

const shift = (x: number, y: number, body: string) =>
  `<g transform="translate(${x} ${y})">${body}</g>`;

function hairBehind({ style, hair, veil }: Look) {
  if (veil) {
    const { color, trim } = veil;
    return (
      path(
        "M-6 330 C-30 130 34 -14 135 -18 C236 -14 300 130 276 330 C230 350 40 350 -6 330 Z",
        color,
      ) + line("M4 322 C-16 136 44 0 135 -4 C226 0 286 136 266 322", trim, 11)
    );
  }
  switch (style) {
    case "long":
      return path(
        "M26 150 C14 20 256 20 244 150 C262 230 270 300 250 346 C214 360 196 330 192 300 L78 300 C74 330 56 360 20 346 C0 300 8 230 26 150 Z",
        hair,
      );
    case "braids":
      return (
        oval(28, 214, 28, 58, hair) +
        oval(242, 214, 28, 58, hair) +
        star(28, 268, 24, "#e5432f", 4, 0.5) +
        star(242, 268, 24, "#e5432f", 4, 0.5)
      );
    case "curly":
      return repeat(9, (i) => {
        const a = Math.PI + (i * Math.PI) / 8;
        return oval(
          135 + 100 * Math.cos(a),
          132 + 92 * Math.sin(a),
          40,
          38,
          hair,
        );
      });
    default:
      return "";
  }
}

function hairInFront({ style, hair, hat }: Look) {
  if (hat) return hatOn(hat, hair);
  switch (style) {
    case "quiff":
      return path(
        "M44 172 C34 96 60 44 112 34 C150 14 214 24 230 78 C244 112 236 146 226 172 C222 142 214 122 200 112 C168 122 112 120 84 104 C62 122 52 146 44 172 Z",
        hair,
      );
    case "crop":
      return path(
        "M44 168 C32 70 88 30 135 30 C182 30 238 70 226 168 C222 134 212 116 194 104 C176 112 160 98 146 108 C130 96 112 112 96 102 C68 108 50 134 44 168 Z",
        hair,
      );
    case "sides":
      return (
        path("M46 200 C34 150 40 116 62 98 C66 124 60 160 58 196 Z", hair) +
        path(
          "M224 200 C236 150 230 116 208 98 C204 124 210 160 212 196 Z",
          hair,
        ) +
        line("M84 92 C110 72 160 72 186 92", hair, 7)
      );
    case "curly":
      return repeat(5, (i) =>
        oval(75 + i * 30, 96 - 10 * Math.sin((i * Math.PI) / 4), 24, 21, hair),
      );
    default:
      return (
        path(
          "M42 176 C32 72 88 34 135 34 C182 34 238 72 228 176 C220 124 184 98 135 64 C86 98 50 124 42 176 Z",
          hair,
        ) + line("M135 38 L135 66", "#f2e6d8", 3)
      );
  }
}

function hatOn({ kind, color, trim }: NonNullable<Look["hat"]>, hair: string) {
  switch (kind) {
    case "topi":
      return (
        path("M46 156 C46 116 224 116 224 156 C214 128 56 128 46 156 Z", hair) +
        path(
          "M54 128 C54 62 96 36 150 32 C200 34 226 70 216 128 C176 106 94 106 54 128 Z",
          color,
        ) +
        line("M58 116 C98 96 172 96 212 116", trim, 8)
      );
    case "helmet":
      return (
        path(
          "M30 176 C14 50 82 4 135 4 C188 4 256 50 240 176 C226 126 196 112 135 112 C74 112 44 126 30 176 Z",
          color,
        ) +
        line("M135 8 L135 108", trim, 18) +
        path(
          "M44 128 C80 92 190 92 226 128 C222 104 200 86 135 86 C70 86 48 104 44 128 Z",
          "#2b2350",
        )
      );
    case "pagdi":
      return (
        path("M46 164 C46 124 224 124 224 164 C214 136 56 136 46 164 Z", hair) +
        path(
          "M26 128 C10 44 92 -6 146 2 C224 2 262 62 244 128 C206 160 64 160 26 128 Z",
          color,
        ) +
        line("M34 118 C86 60 176 40 238 74", trim, 9) +
        line("M30 92 C84 34 158 16 220 40", trim, 7) +
        line("M54 142 C120 104 196 92 246 110", trim, 9) +
        path("M206 14 C216 -26 254 -30 262 -4 C258 16 236 30 218 34 Z", color)
      );
  }
}

/** The head, 330 by 400, pinned at the neck. */
export function head(look: Look): Cutout {
  const { base, shade, cheek } = SKIN[look.skin];
  const chin = look.face === "round" ? 292 : 304;
  const jaw = look.face === "round" ? 246 : 238;
  const old = "#00000022";
  const drawn = [
    hairBehind(look),
    rect(108, 240, 54, 92, shade, 18),
    look.veil
      ? ""
      : oval(44, 184, 16, 23, shade) + oval(226, 184, 16, 23, shade),
    path(
      `M46 168 C42 ${jaw} 88 ${chin - 2} 135 ${chin} C182 ${chin - 2} 228 ${jaw} 224 168 C226 30 44 30 46 168 Z`,
      base,
    ),
    oval(74, 228, 18, 11, cheek),
    oval(196, 228, 18, 11, cheek),
    hairInFront(look),
    line("M135 202 q-9 16 4 20", shade, 6),
    look.wrinkles
      ? line("M96 132 q39 -11 78 0", old, 5) +
        line("M72 246 q-4 12 6 20 M198 246 q4 12 -6 20", old, 5)
      : "",
    look.beard
      ? path(
          "M52 214 C56 300 100 326 135 328 C170 326 214 300 218 214 C200 262 172 262 135 238 C98 262 70 262 52 214 Z",
          look.hair,
        )
      : "",
    look.moustache === "neat"
      ? path(
          "M135 232 C120 222 98 228 90 244 C108 246 124 246 135 240 C146 246 162 246 180 244 C172 228 150 222 135 232 Z",
          look.hair,
        )
      : "",
    look.moustache === "grand"
      ? path(
          "M135 230 C112 216 82 228 58 206 C60 240 100 256 135 242 C170 256 210 240 212 206 C188 228 158 216 135 230 Z",
          look.hair,
        )
      : "",
    look.bindi ? oval(135, 138, 8, 8, "#d8272f") : "",
    look.style === "long"
      ? oval(48, 224, 7, 13, "#ffc94a") + oval(222, 224, 7, 13, "#ffc94a")
      : "",
    look.glasses
      ? `<g fill="#ffffff2e" stroke="#2b2350" stroke-width="6"><circle cx="94" cy="194" r="31"/><circle cx="176" cy="194" r="31"/></g>${line("M125 190 q10 -7 20 0", "#2b2350", 6)}`
      : "",
  ].join("");
  return {
    width: 330,
    height: 400,
    pin: [165, 350],
    body: shift(30, 44, drawn),
  };
}

function legs({ bottom, shoes }: Look, skin: string) {
  const { kind, color } = bottom;
  const feet = oval(132, 538, 34, 15, shoes) + oval(228, 538, 34, 15, shoes);
  const fold = "#00000026";
  switch (kind) {
    case "trousers":
      return (
        feet +
        path(
          "M104 290 L256 290 L254 534 L200 534 L182 356 L160 534 L106 534 Z",
          color,
        )
      );
    case "salwar":
      return (
        feet +
        path(
          "M96 290 L264 290 C276 400 266 480 246 530 L204 530 C190 470 186 420 180 380 C174 420 170 470 156 530 L114 530 C94 480 84 400 96 290 Z",
          color,
        )
      );
    case "dhoti":
      return (
        rect(122, 460, 24, 72, skin, 10) +
        rect(214, 460, 24, 72, skin, 10) +
        feet +
        path(
          "M98 286 L262 286 C278 380 268 450 250 492 L196 480 L180 370 L164 480 L110 492 C92 450 82 380 98 286 Z",
          color,
        ) +
        line(
          "M180 300 C172 360 150 420 122 478 M184 300 C192 360 212 420 238 478",
          fold,
          7,
        )
      );
    case "skirt":
      return (
        feet +
        path(
          "M100 280 L260 280 C280 370 292 460 296 528 C230 546 130 546 64 528 C68 460 80 370 100 280 Z",
          color,
        ) +
        line(
          "M140 320 C130 400 118 470 112 528 M180 320 L180 536 M220 320 C230 400 242 470 248 528",
          fold,
          7,
        )
      );
  }
}

function top({ top: { kind, color, trim } }: Look, skin: string) {
  const long =
    "M112 44 C140 26 220 26 248 44 C278 58 282 90 276 130 L290 420 C230 440 130 440 70 420 L84 130 C78 90 82 58 112 44 Z";
  const short =
    "M112 44 C140 26 220 26 248 44 C280 58 284 92 276 140 L270 318 C220 332 140 332 90 318 L84 140 C76 92 80 58 112 44 Z";
  const neck = path("M146 32 L214 32 L180 82 Z", skin);
  switch (kind) {
    case "tee":
      return (
        path(short, color) +
        oval(180, 34, 36, 20, skin) +
        rect(88, 150, 184, 26, trim) +
        rect(88, 196, 184, 26, trim)
      );
    case "shirt":
      return (
        path(short, color) +
        neck +
        path(
          "M146 30 L180 84 L128 74 Z M214 30 L180 84 L232 74 Z",
          "#ffffff40",
        ) +
        line("M180 90 L180 316", "#00000026", 5) +
        repeat(4, (i) => oval(180, 122 + i * 50, 5, 5, trim)) +
        rect(208, 128, 44, 44, "#ffffff2e", 5)
      );
    case "vest":
      return (
        path(short, trim) +
        neck +
        path(
          "M114 46 L146 34 L180 150 L214 34 L246 46 C274 60 274 96 268 140 L264 306 C220 320 140 320 96 306 L92 140 C86 96 86 60 114 46 Z",
          color,
        ) +
        repeat(3, (i) => oval(180, 180 + i * 42, 6, 6, trim))
      );
    case "blazer":
      return (
        path(short, color) +
        path("M142 32 L218 32 L180 190 Z", "#f4efe6") +
        path("M172 56 L188 56 L196 160 L180 184 L164 160 Z", trim) +
        path(
          "M142 30 L180 196 L116 120 Z M218 30 L180 196 L244 120 Z",
          "#ffffff1f",
        ) +
        oval(180, 226, 6, 6, "#f6c445") +
        oval(180, 268, 6, 6, "#f6c445")
      );
    case "jacket":
      return (
        path(short, color) +
        path(
          "M136 30 C150 58 210 58 224 30 L224 60 C200 84 160 84 136 60 Z",
          trim,
        ) +
        line("M180 70 L180 318", trim, 7) +
        rect(86, 206, 188, 20, trim)
      );
    case "kurta":
      return (
        path(long, color) +
        neck +
        line("M180 84 L180 190", trim, 8) +
        repeat(3, (i) => oval(180, 104 + i * 32, 6, 6, "#fff")) +
        line("M74 404 C130 424 230 424 286 404", trim, 13)
      );
    case "sari":
      return (
        path(short, trim) +
        path(
          "M128 38 C180 92 250 200 278 316 L90 324 C84 220 92 110 128 38 Z",
          color,
        ) +
        line("M134 42 C186 96 250 196 274 300", trim, 10) +
        path("M88 296 L272 288 L274 324 L88 332 Z", color)
      );
  }
}

/** The body from shoulders to feet, 360 by 560, pinned between the feet. */
export function body(look: Look): Cutout {
  const { shade } = SKIN[look.skin];
  const extra =
    look.top.kind === "jacket"
      ? rect(38, 70, 60, 200, "#d94f0c", 16) +
        rect(262, 70, 60, 200, "#d94f0c", 16)
      : "";
  return {
    width: 360,
    height: 560,
    pin: [180, 540],
    body: extra + legs(look, shade) + top(look, shade),
  };
}

/** One arm, 90 by 250, pinned at the shoulder. The hand is at (45, 218). */
export function arm(look: Look): Cutout {
  const { base } = SKIN[look.skin];
  const { kind, color, trim } = look.top;
  const sleeve = kind === "sari" || kind === "vest" ? trim : color;
  const short = kind === "tee" || kind === "sari";
  const end = short ? 100 : 170;
  return {
    width: 90,
    height: 250,
    pin: [45, 22],
    body:
      rect(30, 70, 30, 140, base, 14) +
      oval(45, 218, 22, 23, base) +
      oval(63, 208, 8, 13, base) +
      path(
        `M14 24 C24 0 66 0 76 24 L68 ${end} C56 ${end + 8} 34 ${end + 8} 22 ${end} Z`,
        sleeve,
      ) +
      (kind === "kurta" || kind === "jacket"
        ? line(`M24 ${end - 10} L66 ${end - 10}`, trim, 9)
        : ""),
  };
}
