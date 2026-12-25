import type { Caption } from "@/lib/reel/captions";
import { at, type Canvas2D, put } from "@/lib/reel/draw";
import type { Kit, PieceName, Puppet } from "@/lib/reel/kit";
import { clamp, lerp, onTwos, smooth, snap, swing } from "@/lib/reel/motion";
import { drawPuppet } from "@/lib/reel/puppet";
import { loudnessAt, type Voice } from "@/lib/reel/voice";
import { WINDOW } from "./company";
import type { Actor, Shot, Thing } from "./recipe";

/** Draws a film, one picture at a time. */

const FLOOR = 1290;
const BOOK_Y = 1476;
const CAPTION_Y = 1392;
const INK = "#241a5e";
const CENTRE = { x: 540, y: 830 };

/** A shot with its voice, once it is known when everything is said. */
export interface Take extends Shot {
  start: number;
  end: number;
  /** When the recording begins, in film time. */
  voiceAt: number;
  voice: Voice;
  /** In film time. */
  captions: Caption[];
}

/** Film-only cut-outs have names the kit's list does not know. */
const piece = (name: string) => name as PieceName;

const arrive = (
  from: { at?: number; takes?: number } | undefined,
  t: number,
) => (from ? clamp((t - (from.at ?? 0)) / (from.takes ?? 0.5)) : 1);

function drawActor(
  ctx: Canvas2D,
  kit: Kit,
  actor: Actor,
  take: Take,
  t: number,
) {
  const { who, x, y = FLOOR, size = 1, from, later, talks, flip } = actor;
  const way = arrive(from, t);
  const walking = way > 0 && way < 1;
  const changed = later && t >= later.at;
  const act = (changed && later.act) || actor.act || "stand";
  const level = talks
    ? loudnessAt(take.voice, t + take.start - take.voiceAt)
    : 0;
  drawPuppet(ctx, kit, {
    who: who as Puppet,
    x: from ? lerp(from.x, x, (from.takes ?? 0) > 1.5 ? way : smooth(way)) : x,
    y: from?.y ? lerp(from.y, y, snap(way)) : y,
    scale: size,
    mood: (changed && later.mood) || actor.mood,
    act: walking && act !== "dance" ? "walk" : act,
    since: changed && later.act ? t - later.at : t + x / 300,
    look: (changed && later.look) || actor.look,
    talk: level > 0.12 ? clamp(level * 1.2) : 0,
    flip,
  });
}

function drawThing(ctx: Canvas2D, kit: Kit, thing: Thing, t: number) {
  const { what, size = 1, tilt = 0, from, hold = "string" } = thing;
  const way = arrive(from, t);
  if (from && way === 0 && from.at) return;
  const eased = hold === "wind" ? smooth(way) : snap(way);
  const x = from ? lerp(from.x, thing.x, eased) : thing.x;
  const y = from?.y !== undefined ? lerp(from.y, thing.y, eased) : thing.y;
  const since = t - (from?.at ?? 0);
  if (hold === "string") {
    at(ctx, { x, y: 0, rotate: swing(since, 5) }, () => {
      for (const side of [-26, 26]) {
        ctx.beginPath();
        ctx.moveTo(side, -200);
        ctx.lineTo(side, y + 8);
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#fff6e2";
        ctx.stroke();
      }
      put(ctx, kit, piece(what), { x: 0, y, scale: size, rotate: tilt });
    });
    return;
  }
  const breeze = hold === "wind" ? 1 : 0;
  put(ctx, kit, piece(what), {
    x: x + breeze * 12 * Math.sin(t * 2.3),
    y: y + breeze * 16 * Math.sin(t * 1.7 + x),
    scale: size,
    rotate: tilt + breeze * 7 * Math.sin(t * 1.9),
  });
}

function drawBurst(
  ctx: Canvas2D,
  { text, x, y, at: when }: NonNullable<Shot["burst"]>,
  t: number,
) {
  const since = t - when;
  if (since < 0 || since > 1.5) return;
  const scale = snap(since / 0.2) * (1 - smooth((since - 1.32) / 0.18));
  at(ctx, { x, y, scale, rotate: -7 + swing(since, 6) }, () => {
    for (const [reach, color] of [
      [1.1, "#fff6e2"],
      [1, "#e0367a"],
    ] as const) {
      ctx.beginPath();
      for (let i = 0; i < 28; i++) {
        const far = (i % 2 ? 0.72 : 1) * reach;
        const turn = (i / 28) * Math.PI * 2;
        ctx.lineTo(Math.cos(turn) * 230 * far, Math.sin(turn) * 140 * far);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.font = "400 104px Rozha";
    ctx.fillStyle = "#fff6e2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 8);
  });
}

function drawScene(ctx: Canvas2D, kit: Kit, take: Take, now: number) {
  const t = onTwos(now - take.start);
  const { actors = [], things = [], camera, burst } = take;
  const to = camera?.to ?? [540, 900, 1.05];
  const from = camera?.from ?? [540, 900, 1];
  const move = smooth(t / (take.end - take.start));
  const [x, y, zoom] = to.map((end, i) => lerp(from[i], end, move));

  at(ctx, { ...CENTRE, scale: zoom }, () => {
    ctx.translate(-x, -y);
    put(ctx, kit, piece(take.place), { x: 0, y: 0 });
    for (const thing of things) if (!thing.front) drawThing(ctx, kit, thing, t);
    for (const actor of actors) drawActor(ctx, kit, actor, take, t);
    for (const thing of things) if (thing.front) drawThing(ctx, kit, thing, t);
  });
  if (burst) drawBurst(ctx, burst, t);
}

function drawCaption(ctx: Canvas2D, take: Take, now: number) {
  const caption = take.captions.find(
    ({ from, to }) => now >= from - 0.04 && now < to,
  );
  if (!caption) return;
  const own = take.by === "narrator" || take.by === "main";
  const tilt = (Math.round(caption.from * 7) % 3) - 1;
  const scale = lerp(0.9, 1, snap((now - caption.from + 0.08) / 0.16));
  at(ctx, { x: 540, y: CAPTION_Y, rotate: tilt * 0.9, scale }, () => {
    ctx.font = "700 70px Anek";
    const half = ctx.measureText(caption.text).width / 2 + 34;
    ctx.shadowColor = "rgba(18, 14, 60, 0.45)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 7;
    ctx.beginPath();
    ctx.moveTo(-half, -56);
    ctx.lineTo(half - 5, -60);
    ctx.lineTo(half, 54);
    ctx.lineTo(-half + 7, 58);
    ctx.closePath();
    ctx.fillStyle = own ? "#fff6e2" : "#ffc23a";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(caption.text, 0, 7);
  });
}

interface Word {
  text: string;
  marked: boolean;
}

const COLUMN = 408;
const LINES_ON_PAGE = 5;

/** Breaks a passage into lines that fit half a page. */
function typeset(ctx: Canvas2D, passage: string) {
  const words: Word[] = passage.split("*").flatMap((part, i) =>
    part
      .split(" ")
      .filter(Boolean)
      .map((text) => ({ text, marked: i % 2 === 1 })),
  );
  const lines: Word[][] = [[]];
  let wide = 0;
  for (const word of words) {
    const width = ctx.measureText(`${word.text} `).width;
    if (wide + width > COLUMN && lines[lines.length - 1].length) {
      lines.push([]);
      wide = 0;
    }
    lines[lines.length - 1].push(word);
    wide += width;
  }
  return lines;
}

/** Premchand's own page lies open under the scene, and the line being told is marked. */
function drawBook(ctx: Canvas2D, kit: Kit, passage: string, told: number) {
  put(ctx, kit, piece("pages"), { x: 540, y: BOOK_Y });
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let size = 40;
  let lines: Word[][];
  do {
    ctx.font = `400 ${--size}px Tiro`;
    lines = typeset(ctx, passage);
  } while (lines.length > LINES_ON_PAGE * 2);
  const left = Math.ceil(lines.length / 2);
  const marked = lines.flat().filter((word) => word.marked).length;
  let seen = 0;
  lines.forEach((line, i) => {
    const second = i >= left;
    let x = second ? 566 : 104;
    const y = BOOK_Y + 84 + (second ? i - left : i) * size * 1.26;
    for (const { text, marked: isMarked } of line) {
      const width = ctx.measureText(`${text} `).width;
      if (isMarked) {
        const painted = clamp(told * marked - seen);
        seen += 1;
        ctx.fillStyle = "#ffd257";
        ctx.fillRect(x - 3, y - size * 0.92, width * painted, size * 1.24);
      }
      ctx.fillStyle = "#3b2a22";
      ctx.fillText(text, x, y);
      x += width;
    }
  });
}

function drawFrame(ctx: Canvas2D, kit: Kit, name: string) {
  put(ctx, kit, piece("cardboard"), { x: 0, y: 0 });
  put(ctx, kit, piece("strip"), { x: 540, y: 104 });
  put(ctx, kit, piece("tag"), { x: 796, y: 262, rotate: -2 });
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "400 62px Rozha";
  ctx.fillText("प्रेमचंद पहले ही लिख गए", 540, 108);
  at(ctx, { x: 796, y: 262, rotate: -2 }, () => {
    let size = 50;
    do ctx.font = `400 ${size--}px Rozha`;
    while (ctx.measureText(name).width > 336);
    ctx.fillText(name, 0, 4);
  });
}

interface Film {
  kit: Kit;
  name: string;
  takes: Take[];
  book: string[];
}

/** How long one shot takes to turn into the next. */
const DISSOLVE = 2 / 12;

export function drawFilm(
  ctx: Canvas2D,
  { kit, name, takes, book }: Film,
  now: number,
) {
  const index = Math.max(
    0,
    takes.findIndex(({ end }) => now < end),
  );
  const take = takes[index];
  const before = takes[index - 1];
  const { x, y, width, height } = WINDOW;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 8, y - 8, width + 16, height + 16);
  ctx.clip();
  const fresh = (now - take.start + 1 / 12) / DISSOLVE;
  if (before && fresh < 1) {
    drawScene(ctx, kit, before, before.end - 0.01);
    ctx.globalAlpha = fresh;
  }
  drawScene(ctx, kit, take, now);
  ctx.globalAlpha = 1;
  const same = before?.page === take.page;
  const length = (take.end - take.start) * 0.8;
  drawBook(ctx, kit, book[take.page], same ? 1 : (now - take.start) / length);
  drawCaption(ctx, take, now);
  ctx.restore();
  drawFrame(ctx, kit, name);
}
