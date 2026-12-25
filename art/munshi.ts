import type { Look } from "./people";
import { type Cutout, line, oval, path, rect } from "./svg";

/** Munshi Premchand himself, for the Mac: a plain kurta, a shawl and a pen. */
export const MUNSHI: Look = {
  skin: "wheat",
  face: "long",
  hair: "#3d333b",
  style: "quiff",
  moustache: "neat",
  top: { kind: "kurta", color: "#f3e2bd", trim: "#b98a4a" },
  bottom: { kind: "dhoti", color: "#fffaf0" },
  shoes: "#6b4327",
};

const SHAWL = "#8f2f45";
const GOLD = "#ffc23a";

/** Lays the shawl over one shoulder and puts the pen in the pocket. */
export const dressed = (body: Cutout): Cutout => ({
  ...body,
  body:
    body.body +
    rect(210, 132, 46, 50, "#0000001c", 5) +
    rect(224, 106, 9, 48, "#2b2a86", 4) +
    oval(228.5, 106, 6, 6, GOLD) +
    path(
      "M150 30 C124 30 96 42 84 66 C74 120 82 250 66 392 L142 408 C150 280 140 150 168 52 Z",
      SHAWL,
    ) +
    line("M158 48 C130 150 140 280 132 400", GOLD, 7) +
    line("M70 374 L138 388", GOLD, 9) +
    line(
      "M72 396 L70 418 M90 400 L89 422 M108 403 L108 426 M126 406 L127 428",
      SHAWL,
      6,
    ),
});
