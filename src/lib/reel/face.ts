import type { Canvas2D } from "./draw";
import type { Mood } from "./vocabulary";

/**
 * Faces are drawn live on the blank heads, in the head's own coordinates with the
 * neck pin at 0,0. The numbers match the drawings in art/people.ts.
 */
const EYE_X = 41;
const EYE_Y = -112;
const BROW_Y = -152;
const MOUTH_Y = -46;
const INK = "#241826";
const LIP = "#5e1f1d";
const WHITE = "#fdf5e6";

interface Expression {
  eyes: "open" | "smiling" | "closed" | "wide";
  /** Where the pupils look, from -1 to 1. */
  gaze: [x: number, y: number];
  /** Brow slant: positive is worried, negative is angry. */
  brow: number;
  mouth: "smile" | "frown" | "flat" | "round" | "smirk";
}

const EXPRESSIONS: Record<Mood, Expression> = {
  calm: { eyes: "open", gaze: [0, 0], brow: 0, mouth: "smile" },
  happy: { eyes: "smiling", gaze: [0, 0], brow: 0, mouth: "smile" },
  sad: { eyes: "open", gaze: [0, 0.8], brow: 10, mouth: "frown" },
  worried: { eyes: "open", gaze: [0.6, -0.3], brow: 9, mouth: "flat" },
  angry: { eyes: "open", gaze: [0, 0.2], brow: -11, mouth: "frown" },
  shocked: { eyes: "wide", gaze: [0, 0], brow: 3, mouth: "round" },
  sleepy: { eyes: "closed", gaze: [0, 0], brow: 5, mouth: "flat" },
  proud: { eyes: "closed", gaze: [0, 0], brow: -3, mouth: "smirk" },
};

export interface FaceState {
  mood: Mood;
  /** How far the mouth is open, 0 to 1, from the loudness of the voice. */
  talk?: number;
  blink?: boolean;
  /** Turns the pupils, for looking at something on stage. */
  look?: [x: number, y: number];
}

function stroke(ctx: Canvas2D, width: number, color = INK) {
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.strokeStyle = color;
  ctx.stroke();
}

function dot(
  ctx: Canvas2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A shallow curve: positive `bend` sags like a smile, negative arches. */
function curve(
  ctx: Canvas2D,
  x: number,
  y: number,
  half: number,
  bend: number,
) {
  ctx.beginPath();
  ctx.moveTo(x - half, y);
  ctx.quadraticCurveTo(x, y + bend, x + half, y);
}

function drawEye(
  ctx: Canvas2D,
  x: number,
  kind: Expression["eyes"],
  gaze: [number, number],
) {
  if (kind === "closed") {
    curve(ctx, x, EYE_Y, 19, 15);
    return stroke(ctx, 8);
  }
  if (kind === "smiling") {
    curve(ctx, x, EYE_Y + 6, 19, -24);
    return stroke(ctx, 9);
  }
  const size = kind === "wide" ? 1.28 : 1;
  dot(ctx, x, EYE_Y, 21 * size, 19 * size, WHITE);
  const [px, py] = [x + gaze[0] * 8, EYE_Y + gaze[1] * 7];
  dot(ctx, px, py, 9.5, 10, INK);
  dot(ctx, px + 3.5, py - 3.5, 3, 3, "#fff");
}

function drawMouth(ctx: Canvas2D, shape: Expression["mouth"], talk: number) {
  if (talk > 0.12) {
    const open = 7 + talk * 20;
    const wide = shape === "round" ? 17 : 25 - talk * 5;
    dot(ctx, 0, MOUTH_Y, wide, open, LIP);
    ctx.save();
    ctx.clip();
    dot(ctx, 0, MOUTH_Y - open, wide * 0.8, open * 0.55, WHITE);
    dot(ctx, 0, MOUTH_Y + open * 1.05, wide * 0.7, open * 0.6, "#d9645a");
    ctx.restore();
    return;
  }
  switch (shape) {
    case "round":
      return dot(ctx, 0, MOUTH_Y + 2, 14, 18, LIP);
    case "smirk":
      ctx.beginPath();
      ctx.moveTo(-18, MOUTH_Y + 3);
      ctx.quadraticCurveTo(8, MOUTH_Y + 14, 26, MOUTH_Y - 8);
      return stroke(ctx, 7, LIP);
    default:
      curve(ctx, 0, MOUTH_Y, 23, { smile: 20, frown: -18, flat: 0 }[shape]);
      return stroke(ctx, 7, LIP);
  }
}

export function drawFace(
  ctx: Canvas2D,
  { mood, talk = 0, blink, look }: FaceState,
) {
  const { eyes, gaze, brow, mouth } = EXPRESSIONS[mood];
  for (const side of [-1, 1]) {
    drawEye(
      ctx,
      side * EYE_X,
      blink && eyes !== "smiling" ? "closed" : eyes,
      look ?? gaze,
    );
    ctx.beginPath();
    ctx.moveTo(side * (EYE_X + 20), BROW_Y + brow * 0.8);
    ctx.quadraticCurveTo(
      side * EYE_X,
      BROW_Y - 9,
      side * (EYE_X - 20),
      BROW_Y - brow,
    );
    stroke(ctx, 8);
  }
  drawMouth(ctx, mouth, talk);
}
