import { at, type Canvas2D, put } from "./draw";
import { type Kit, type Puppet, placePiece } from "./kit";
import { clamp, lerp, smooth, snap, swing } from "./motion";
import type { Speech } from "./timeline";
import type { Place } from "./vocabulary";
import { loudnessAt } from "./voice";

/** The parts of the paper theatre that every reel is played in. */

export const STAGE = { width: 1080, height: 1920 } as const;

/** Where the puppets stand. The stage front covers everything below. */
export const FLOOR = 1290;
export const CAPTION_Y = 1420;

export const PAPER = "#fff6e2";
export const INK = "#241a5e";
export const GOLD = "#ffc23a";
const NIGHT = "24, 18, 84";

/** A CSS font without its size. */
export interface Font {
  family: string;
  weight: number;
}

export interface Assets {
  kit: Kit;
  fonts: { sign: Font; caption: Font };
  /** Where the reel was made, written small under the last title. */
  address?: string;
}

const SMALL: Partial<Record<Puppet, number>> = {
  kid: 0.76,
  hamid: 0.76,
  chhota: 0.86,
};
export const sizeOf = (who: Puppet) => SMALL[who] ?? 1;

export function drawFilm(ctx: Canvas2D, frame: CanvasImageSource | null) {
  if (frame) {
    ctx.drawImage(frame, 0, 0, STAGE.width, STAGE.height);
    return;
  }
  ctx.fillStyle = `rgb(${NIGHT})`;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
}

/** How far a mouth is open for a line that is being said. */
export function talkingIn({ voice, start }: Speech, t: number) {
  const level = loudnessAt(voice, t - start);
  return level > 0.12 ? clamp(level * 1.25) : 0;
}

export function drawPlace(ctx: Canvas2D, kit: Kit, place: Place, t: number) {
  const drift = 1.04 + 0.008 * Math.sin(t * 0.7);
  at(ctx, { x: 540, y: 960, scale: drift }, () =>
    put(ctx, kit, placePiece(place), { x: -540, y: -960 }),
  );
}

export function drawFront(ctx: Canvas2D, kit: Kit, t: number, garland = true) {
  put(ctx, kit, "apron", { x: 540, y: FLOOR + 14 });
  // The front row: always there, never quite still.
  put(ctx, kit, "crowd", {
    x: 540,
    y: 1935 + 7 * Math.sin(t * 2.1),
    rotate: 0.35 * Math.sin(t * 1.4),
  });
  if (garland)
    put(ctx, kit, "toran", { x: 540, y: -14, rotate: 0.5 * Math.sin(t * 1.3) });
}

export function string(ctx: Canvas2D, x: number, y: number) {
  ctx.beginPath();
  ctx.moveTo(x, -40);
  ctx.lineTo(x, y);
  ctx.lineWidth = 5;
  ctx.strokeStyle = PAPER;
  ctx.stroke();
}

export function drawSign(
  ctx: Canvas2D,
  assets: Assets,
  text: string,
  since: number,
) {
  at(
    ctx,
    { x: 540, y: lerp(-360, 150, snap(since / 0.35)), rotate: swing(since, 4) },
    () => {
      for (const x of [-320, 320]) string(ctx, x, 30);
      put(ctx, assets.kit, "sign", { x: 0, y: 0 });
      write(ctx, text, {
        x: 0,
        y: 112,
        size: 88,
        font: assets.fonts.sign,
        color: INK,
        width: 740,
      });
    },
  );
}

export function drawCaption(
  ctx: Canvas2D,
  assets: Assets,
  lines: Pick<Speech, "captions">[],
  t: number,
  { y = CAPTION_Y, size = 80 } = {},
) {
  const caption = lines
    .flatMap((line) => line.captions)
    .find(({ from, to }) => t >= from - 0.04 && t < to);
  if (!caption) return;
  write(ctx, caption.text, {
    x: 540,
    y,
    size,
    font: assets.fonts.caption,
    color: PAPER,
    width: 940,
    scale: lerp(0.86, 1, snap((t - caption.from + 0.08) / 0.16)),
  });
}

/** The last thing on every reel: what Premchand did, and where the reel was made. */
export function drawFarewell(
  ctx: Canvas2D,
  { fonts, address }: Assets,
  since: number,
) {
  write(ctx, "प्रेमचंद पहले ही लिख गए", {
    x: 540,
    y: CAPTION_Y - 16,
    size: 70,
    font: fonts.sign,
    color: PAPER,
    scale: snap(since / 0.25),
  });
  if (!address) return;
  write(ctx, address, {
    x: 540,
    y: CAPTION_Y + 42,
    size: 38,
    font: { ...fonts.caption, weight: 500 },
    color: GOLD,
    scale: smooth((since - 0.3) / 0.3),
  });
}

export function dim(ctx: Canvas2D, amount: number) {
  if (amount <= 0) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(${NIGHT}, ${clamp(amount)})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

interface Writing {
  x: number;
  y: number;
  size: number;
  font: Font;
  color: string;
  /** Text wider than this is made smaller until it fits. */
  width?: number;
  scale?: number;
}

export function write(
  ctx: Canvas2D,
  text: string,
  { x, y, size, font, color, width, scale = 1 }: Writing,
) {
  at(ctx, { x, y, scale }, () => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    const css = (px: number) => `${font.weight} ${px}px ${font.family}`;
    ctx.font = css(size);
    if (width) {
      const wide = ctx.measureText(text).width;
      if (wide > width) ctx.font = css(Math.floor((size * width) / wide));
    }
    ctx.fillText(text, 0, 0);
  });
}
