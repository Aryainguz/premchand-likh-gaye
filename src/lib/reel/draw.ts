import { KIT_SCALE, type Kit, type PieceName } from "./kit";

export type Canvas2D = CanvasRenderingContext2D;

export interface Placing {
  x: number;
  y: number;
  /** Degrees, around the piece's pin. */
  rotate?: number;
  scale?: number;
  alpha?: number;
  flip?: boolean;
}

const RAD = Math.PI / 180;

/** Runs `draw` with the canvas moved to a spot, then puts the canvas back. */
export function at(
  ctx: Canvas2D,
  { x, y, rotate = 0, scale = 1, alpha = 1, flip = false }: Placing,
  draw: () => void,
) {
  ctx.save();
  ctx.translate(x, y);
  if (rotate) ctx.rotate(rotate * RAD);
  ctx.scale(flip ? -scale : scale, scale);
  if (alpha < 1) ctx.globalAlpha *= alpha;
  draw();
  ctx.restore();
}

/** Draws one cut-out with its pin at the given spot. */
export function put(
  ctx: Canvas2D,
  kit: Kit,
  name: PieceName,
  placing: Placing,
) {
  const piece = kit.get(name);
  if (!piece || placing.alpha === 0) return;
  const { image, width, height, pin } = piece;
  at(ctx, placing, () => {
    ctx.scale(1 / KIT_SCALE, 1 / KIT_SCALE);
    ctx.drawImage(image, -pin[0], -pin[1], width, height);
  });
}
