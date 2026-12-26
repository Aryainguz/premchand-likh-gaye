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
import {
  type Assets,
  dim,
  drawCaption,
  drawFarewell,
  drawFilm,
  drawFront,
  drawPlace,
  drawSign,
  FLOOR,
  PAPER,
  sizeOf,
  string,
  talkingIn,
  write,
} from "./set";
import { type Scene, sceneAt, type Timeline } from "./timeline";
import type { Mood, Role } from "./vocabulary";

interface FilmAssets extends Assets {
  /** The picture the film is showing, or null while it is still loading. */
  filmFrame: () => CanvasImageSource | null;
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
  assets: FilmAssets,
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
      return drawFilm(ctx, assets.filmFrame());
    case "aside":
      return drawAside(ctx, assets, show, scene, t);
    case "ending":
      return drawEnding(ctx, assets, show, scene, t);
  }
}

type SceneOf<K extends Scene["kind"]> = Extract<Scene, { kind: K }>;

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
  if (dive <= 0.5) drawCaption(ctx, assets, [day, bridge], t);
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
  assets: FilmAssets,
  { scene: { hero, mood }, tender }: Show,
  { start, end, aside }: SceneOf<"aside">,
  t: number,
) {
  drawFilm(ctx, assets.filmFrame());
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
  drawFarewell(ctx, assets, t - ending.end);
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
