import type { ReelScript } from "@/lib/director/script";
import { STORIES } from "@/lib/stories/catalog";
import { at, type Canvas2D, put } from "./draw";
import {
  type Kit,
  type PieceName,
  type Puppet,
  placePiece,
  propPiece,
  puppetPieces,
} from "./kit";
import { clamp, lerp, onTwos, smooth, snap, swing } from "./motion";
import { type Act, drawPuppet } from "./puppet";
import { type Line, type Scene, sceneAt, type Timeline } from "./timeline";
import type { Mood, Place, Role } from "./vocabulary";
import { loudnessAt } from "./voice";

export const STAGE = { width: 1080, height: 1920 } as const;

/** Where the puppets stand. The stage front covers everything below. */
const FLOOR = 1290;
const CAPTION_Y = 1412;

const PAPER = "#fff6e2";
const INK = "#241a5e";
const NIGHT = "24, 18, 84";

/** A CSS font without its size. */
export interface Font {
  family: string;
  weight: number;
}

export interface Assets {
  kit: Kit;
  fonts: { sign: Font; caption: Font };
  /** The story film at a given moment, or null while it is still loading. */
  filmFrame: (t: number) => CanvasImageSource | null;
  /** Where the reel was made, written small under the last title. */
  address?: string;
}

export type Show = Pick<ReelScript, "story" | "title" | "tender" | "scene">;

/** Everything that has to be loaded before the show can start. */
export function piecesFor({ scene, story }: Show): PieceName[] {
  const people: Puppet[] = [scene.hero, STORIES[story].puppet];
  if (scene.other !== "nobody") people.push(scene.other);
  return [
    "apron",
    "crowd",
    "toran",
    "cover",
    "sign",
    placePiece(scene.place),
    ...(scene.prop === "none" ? [] : [propPiece(scene.prop)]),
    ...people.flatMap(puppetPieces),
  ];
}

const SMALL: Partial<Record<Puppet, number>> = {
  kid: 0.76,
  hamid: 0.76,
  chhota: 0.86,
};
const sizeOf = (who: Puppet) => SMALL[who] ?? 1;

/** What the body does with the joke, for each way of feeling about it. */
const REACTIONS: Record<Mood, Act> = {
  calm: "shrug",
  happy: "dance",
  sad: "slump",
  worried: "shake",
  angry: "shake",
  shocked: "jump",
  sleepy: "slump",
  proud: "point",
};

/** Talking with closed eyes looks like talking in one's sleep. */
const awake = (mood: Mood): Mood =>
  mood === "sleepy" ? "worried" : mood === "proud" ? "calm" : mood;

/** Draws the reel at one moment. The same moment always gives the same picture. */
export function drawReel(
  ctx: Canvas2D,
  assets: Assets,
  show: Show,
  timeline: Timeline,
  time: number,
) {
  const t = onTwos(clamp(time, 0, timeline.duration));
  const scene = sceneAt(timeline, t);
  switch (scene.kind) {
    case "opening":
      return drawOpening(ctx, assets, show, scene, t);
    case "film":
      return drawFilm(ctx, assets, scene.from + time - scene.start);
    case "aside":
      return drawAside(ctx, assets, show, scene, t);
    case "ending":
      return drawEnding(ctx, assets, show, scene, t);
  }
}

type SceneOf<K extends Scene["kind"]> = Extract<Scene, { kind: K }>;

const talkingIn = (line: Line, t: number) => {
  const level = loudnessAt(line.voice, t - line.start);
  return level > 0.12 ? clamp(level * 1.25) : 0;
};

function drawOpening(
  ctx: Canvas2D,
  assets: Assets,
  { scene: { place, hero, other, prop, mood }, story, title, tender }: Show,
  { day, bridge, turn, end }: SceneOf<"opening">,
  t: number,
) {
  const { kit } = assets;
  const alone = other === "nobody";
  const said = t >= turn;
  const book = t - (bridge.captions[0].from - 0.12);
  const dive = smooth((t - (end - 0.42)) / 0.42);

  // The camera leans in for the joke, then follows the book.
  const lean = smooth((t - turn) / 0.5) * (1 - smooth(book / 0.4));
  const zoom = 1 + 0.1 * lean + 2.4 * dive;
  const focus = {
    x: lerp(alone ? 420 : 380, 540, smooth(book / 0.4)),
    y: lerp(800, 760, dive),
  };

  at(ctx, { x: focus.x, y: focus.y, scale: zoom }, () => {
    ctx.translate(-focus.x, -focus.y);
    drawPlace(ctx, kit, place, t);

    const heroSize = sizeOf(hero) * (alone ? 1.14 : 1.02);
    const arrives = smooth(t / 0.5);
    drawPuppet(ctx, kit, {
      who: hero,
      x: lerp(210, alone ? 370 : 310, arrives),
      y: FLOOR,
      scale: heroSize,
      mood: book > 0 && !tender ? "shocked" : said ? mood : awake(mood),
      act:
        arrives < 1
          ? "walk"
          : said && !tender && book < 0
            ? REACTIONS[mood]
            : "stand",
      since: said && book < 0 ? t - turn : t,
      talk: talkingIn(day, t),
      look: book > 0 ? [0.8, -0.8] : undefined,
    });
    if (!alone) drawOther(ctx, kit, other, t - 0.45, said && !tender);
    if (prop !== "none") {
      hangOnString(ctx, kit, propPiece(prop), {
        x: alone ? 780 : 556,
        y: alone ? 500 : 400,
        scale: alone ? 1.2 : 0.86,
        since: t - 0.35,
        shaken: said && !tender ? t - turn : -1,
      });
    }
    drawFront(ctx, kit, t);
    drawSign(ctx, assets, title, t + 0.6);
    if (book > 0) {
      dim(ctx, 0.5 * smooth(book / 0.35));
      drawBook(ctx, assets, story, book);
    }
  });

  if (dive > 0) dim(ctx, dive * dive);
  drawCaption(ctx, assets, [day, bridge], t, dive);
}

function drawOther(
  ctx: Canvas2D,
  kit: Kit,
  who: Role,
  since: number,
  reacting: boolean,
) {
  if (since < 0) return;
  const arrives = smooth(since / 0.5);
  drawPuppet(ctx, kit, {
    who,
    x: lerp(1230, 800, arrives),
    y: FLOOR,
    scale: sizeOf(who),
    mood: reacting ? "proud" : "calm",
    act: arrives < 1 ? "walk" : "stand",
    since,
    look: [-0.8, 0],
  });
}

function drawAside(
  ctx: Canvas2D,
  assets: Assets,
  { scene: { hero, mood }, tender }: Show,
  { start, end, aside, frozenAt }: SceneOf<"aside">,
  t: number,
) {
  drawFilm(ctx, assets, frozenAt);
  const up = snap((t - start) / 0.3) * (1 - smooth((t - end + 0.26) / 0.26));
  dim(ctx, 0.34 * clamp(up));
  const size = sizeOf(hero) * 1.42;
  drawPuppet(ctx, assets.kit, {
    who: hero,
    x: 540,
    // Peeping over the stage front from below, like someone in the first row.
    y: FLOOR + 60 + 330 * size + (1 - up) * 1100,
    scale: size,
    mood: tender ? "calm" : t > aside.start + 0.9 ? awake(mood) : "shocked",
    act: tender ? "stand" : "shrug",
    since: t - start,
    talk: talkingIn(aside, t),
  });
  at(ctx, { x: 0, y: (1 - clamp(up)) * 640 }, () =>
    drawFront(ctx, assets.kit, t, false),
  );
  drawCaption(ctx, assets, [aside], t);
}

function drawEnding(
  ctx: Canvas2D,
  assets: Assets,
  { scene: { place, hero }, story, tender }: Show,
  { start, ending }: SceneOf<"ending">,
  t: number,
) {
  const { kit } = assets;
  const since = t - start;
  const guest = STORIES[story].puppet;
  const mood: Mood = tender ? "calm" : "happy";
  const arrives = smooth(since / 0.6);
  const zoom = 1 + 0.03 * smooth(since / 4);

  at(ctx, { x: 540, y: 900, scale: zoom }, () => {
    ctx.translate(-540, -900);
    drawPlace(ctx, kit, place, t);
    drawPuppet(ctx, kit, {
      who: hero,
      x: 330,
      y: FLOOR,
      scale: sizeOf(hero) * 1.06,
      mood,
      act: "stand",
      since,
      look: [0.8, 0],
    });
    drawPuppet(ctx, kit, {
      who: guest,
      x: lerp(1250, 760, arrives),
      y: FLOOR,
      scale: sizeOf(guest) * 1.06,
      mood,
      act: arrives < 1 ? "walk" : !tender && t > ending.end ? "dance" : "stand",
      since: arrives < 1 ? since : t - ending.end > 0 ? t - ending.end : since,
      look: [-0.8, 0],
    });
    drawFront(ctx, kit, t);
    const { title, year } = STORIES[story];
    drawSign(ctx, assets, `${title}, ${year}`, since);
  });
  if (t <= ending.end + 0.1) return drawCaption(ctx, assets, [ending], t);
  write(ctx, "प्रेमचंद पहले ही लिख गए", {
    x: 540,
    y: CAPTION_Y,
    size: 76,
    font: assets.fonts.sign,
    color: PAPER,
    scale: snap((t - ending.end) / 0.25),
  });
  if (!assets.address) return;
  write(ctx, assets.address, {
    x: 540,
    y: CAPTION_Y + 84,
    size: 40,
    font: { ...assets.fonts.caption, weight: 500 },
    color: "#ffc23a",
    scale: smooth((t - ending.end - 0.3) / 0.3),
  });
}

function drawFilm(ctx: Canvas2D, { filmFrame }: Assets, t: number) {
  const frame = filmFrame(t);
  if (frame) {
    ctx.drawImage(frame, 0, 0, STAGE.width, STAGE.height);
    return;
  }
  ctx.fillStyle = `rgb(${NIGHT})`;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
}

function drawPlace(ctx: Canvas2D, kit: Kit, place: Place, t: number) {
  const drift = 1.04 + 0.008 * Math.sin(t * 0.7);
  at(ctx, { x: 540, y: 960, scale: drift }, () =>
    put(ctx, kit, placePiece(place), { x: -540, y: -960 }),
  );
}

function drawFront(ctx: Canvas2D, kit: Kit, t: number, garland = true) {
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

function string(ctx: Canvas2D, x: number, y: number) {
  ctx.beginPath();
  ctx.moveTo(x, -40);
  ctx.lineTo(x, y);
  ctx.lineWidth = 5;
  ctx.strokeStyle = PAPER;
  ctx.stroke();
}

function hangOnString(
  ctx: Canvas2D,
  kit: Kit,
  name: PieceName,
  {
    x,
    y,
    scale,
    since,
    shaken,
  }: { x: number; y: number; scale: number; since: number; shaken: number },
) {
  if (since < 0) return;
  const drop = lerp(-420, y, snap(since / 0.32));
  // The whole string swings from above the stage.
  at(
    ctx,
    {
      x,
      y: -40,
      rotate: swing(since, 5) + (shaken >= 0 ? swing(shaken, 7) : 0),
    },
    () => {
      ctx.translate(0, 40);
      string(ctx, 0, drop);
      put(ctx, kit, name, { x: 0, y: drop, scale });
    },
  );
}

function drawSign(ctx: Canvas2D, assets: Assets, text: string, since: number) {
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

function drawBook(
  ctx: Canvas2D,
  assets: Assets,
  story: Show["story"],
  since: number,
) {
  const { title, year } = STORIES[story];
  const y = lerp(-900, 400, snap(since / 0.4));
  at(ctx, { x: 540, y, rotate: swing(since, 6) }, () => {
    for (const x of [-190, 190]) string(ctx, x, 16);
    put(ctx, assets.kit, "cover", { x: 0, y: 0 });
    const lines = wrapTitle(title);
    lines.forEach((line, i) => {
      write(ctx, line, {
        x: 18,
        y: 210 + (i - (lines.length - 1) / 2) * 104,
        size: 104,
        font: assets.fonts.sign,
        color: "#ffd76a",
        width: 360,
      });
    });
    write(ctx, "प्रेमचंद", {
      x: 18,
      y: 392,
      size: 62,
      font: assets.fonts.sign,
      color: PAPER,
    });
    write(ctx, String(year), {
      x: 18,
      y: 676,
      size: 42,
      font: assets.fonts.caption,
      color: "#ffd76a",
    });
  });
}

/** Two short lines read better on a book cover than one long one. */
function wrapTitle(title: string) {
  const words = title.split(" ");
  if (words.length < 2) return [title];
  const half = Math.ceil(words.length / 2);
  return [words.slice(0, half).join(" "), words.slice(half).join(" ")];
}

function drawCaption(
  ctx: Canvas2D,
  assets: Assets,
  lines: Line[],
  t: number,
  fade = 0,
) {
  const caption = lines
    .flatMap((line) => line.captions)
    .find(({ from, to }) => t >= from - 0.04 && t < to);
  if (!caption || fade > 0.5) return;
  write(ctx, caption.text, {
    x: 540,
    y: CAPTION_Y,
    size: 80,
    font: assets.fonts.caption,
    color: PAPER,
    width: 940,
    scale: lerp(0.86, 1, snap((t - caption.from + 0.08) / 0.16)),
  });
}

function dim(ctx: Canvas2D, amount: number) {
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

function write(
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
