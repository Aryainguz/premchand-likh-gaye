import { STORIES, type StoryId } from "@/lib/stories/catalog";
import type { Line } from "@/lib/stories/lines";
import { type Caption, timeCaptions } from "./captions";
import { at, type Canvas2D } from "./draw";
import { type PieceName, placePiece, puppetPieces } from "./kit";
import { clamp, lerp, onTwos, smooth, snap, swing } from "./motion";
import { playTune } from "./music";
import { drawPuppet } from "./puppet";
import {
  type Assets,
  CAPTION_Y,
  drawCaption,
  drawFarewell,
  drawFront,
  drawPlace,
  drawSign,
  FLOOR,
  GOLD,
  INK,
  PAPER,
  sizeOf,
  string,
  talkingIn,
  write,
} from "./set";
import { drum, evenOut, lay, score } from "./sound";
import { type Speech, say } from "./timeline";
import type { Place } from "./vocabulary";
import type { Voice } from "./voice";

/** Something Munshi ji says: his answer to a visitor, or a line from a story. */
export interface Saying {
  /** What the visitor told him. A line of the day answers nobody. */
  asked?: string;
  hindi: string;
  english: string;
  story?: StoryId;
  /** The sentence of Premchand's in it. */
  line?: Line;
}

export interface SayingTimeline {
  speech: Speech;
  english: Caption[];
  duration: number;
}

/** Where each story's people would feel at home. The rooms in the kit are of today. */
const PLACE: Record<StoryId, Place> = {
  poos: "night",
  idgah: "bazaar",
  kaki: "village",
  bhai: "classroom",
  daroga: "night",
  nasha: "party",
  panch: "village",
  bail: "village",
  shatranj: "village",
  gehun: "village",
  pariksha: "road",
  beti: "village",
  gulli: "village",
  mantra: "night",
};

const LAST_LOOK = 2.2;

/** Long enough to read what the visitor said, and never long enough to scroll on. */
const readingTime = (asked: string) =>
  clamp(1.1 + asked.split(/\s+/).length * 0.2, 1.7, 3.4);

export function timeSaying(saying: Saying, voice: Voice): SayingTimeline {
  const { asked, hindi, english } = saying;
  const speech = say(hindi, voice, asked ? readingTime(asked) : 0.5);
  return {
    speech,
    english: timeCaptions(english, voice).map(({ text, from, to }) => ({
      text,
      from: speech.start + from,
      to: speech.start + to,
    })),
    duration: speech.end + LAST_LOOK,
  };
}

export const piecesForSaying = ({ story }: Saying): PieceName[] => [
  "apron",
  "crowd",
  "toran",
  "sign",
  placePiece(story ? PLACE[story] : "village"),
  ...puppetPieces("munshi"),
  ...(story ? puppetPieces(STORIES[story].puppet) : []),
];

/** Munshi ji on the stage, with the visitor's words over him and someone from the story beside him. */
export function drawSaying(
  ctx: Canvas2D,
  assets: Assets,
  { asked, story }: Saying,
  { speech, english, duration }: SayingTimeline,
  time: number,
) {
  const { kit } = assets;
  const t = onTwos(clamp(time, 0, duration));
  const begins = asked ? speech.captions[0].from - 0.25 : 0;
  const answering = t - begins;
  const guest = story && STORIES[story].puppet;
  const enters = guest ? smooth((answering - 0.5) / 0.6) : 0;
  const lean = 0.05 * smooth(answering / 0.5) + 0.03 * smooth(t / duration);

  at(ctx, { x: 540, y: 860, scale: 1 + lean }, () => {
    ctx.translate(-540, -860);
    drawPlace(ctx, kit, story ? PLACE[story] : "village", t);
    drawPuppet(ctx, kit, {
      who: "munshi",
      x: lerp(540, 330, enters),
      y: FLOOR,
      // Smaller while the slip hangs over his head, so that it never hides his face.
      scale: asked ? lerp(0.8, 1.06, smooth(answering / 0.45)) : 1.06,
      mood: "calm",
      act: answering > 0 && t < speech.end ? "shrug" : "stand",
      since: answering > 0 ? answering : t,
      talk: talkingIn(speech, t),
      // He reads the slip first, and then he looks at whoever is watching.
      look: answering < 0 ? [0, -0.9] : undefined,
    });
    if (guest && enters > 0) {
      drawPuppet(ctx, kit, {
        who: guest,
        x: lerp(1250, 770, enters),
        y: FLOOR,
        scale: sizeOf(guest),
        mood: "calm",
        act: enters < 1 ? "walk" : "stand",
        since: t,
        look: [-0.8, 0],
      });
    }
    drawFront(ctx, kit, t);
  });

  if (asked) drawSlip(ctx, assets, asked, t, answering);
  if (answering > 0) {
    const sign = story
      ? `${STORIES[story].title}, ${STORIES[story].year}`
      : "मुंशी जी कहते हैं";
    drawSign(ctx, assets, sign, answering - 0.15);
  }
  if (t > speech.end + 0.15) return drawFarewell(ctx, assets, t - speech.end);
  // Two languages share the strip between the stage and the flowers.
  drawCaption(ctx, assets, [speech], t, { y: CAPTION_Y - 6, size: 64 });
  const translated = english.find(({ from, to }) => t >= from && t < to);
  if (!translated) return;
  write(ctx, translated.text, {
    x: 540,
    y: CAPTION_Y + 50,
    size: 38,
    font: { ...assets.fonts.caption, weight: 500 },
    color: GOLD,
    width: 940,
  });
}

const SLIP = { width: 860, padding: 56, lines: 4 } as const;

/** The visitor's own words on a slip of paper, pulled up when he has read them. */
function drawSlip(
  ctx: Canvas2D,
  { fonts }: Assets,
  asked: string,
  t: number,
  answering: number,
) {
  const gone = smooth(answering / 0.3);
  if (gone >= 1) return;
  const font = { ...fonts.caption, weight: 600 };
  const { lines, size } = fitText(ctx, asked, font.family);
  const height = lines.length * size * 1.35 + SLIP.padding * 2;
  const y = lerp(lerp(-height, 160, snap(t / 0.35)), -height - 80, gone);
  at(ctx, { x: 540, y, rotate: swing(t, 3) }, () => {
    for (const x of [-300, 300]) string(ctx, x, 12);
    ctx.fillStyle = PAPER;
    ctx.shadowColor = "rgba(18, 14, 60, 0.4)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 14;
    ctx.fillRect(-SLIP.width / 2, 0, SLIP.width, height);
    ctx.shadowColor = "transparent";
    lines.forEach((text, i) => {
      write(ctx, text, {
        x: 0,
        y: SLIP.padding + (i + 0.55) * size * 1.35,
        size,
        font,
        color: INK,
      });
    });
  });
}

/** Breaks a text into lines, smaller and smaller until there are few enough of them. */
function fitText(ctx: Canvas2D, text: string, family: string) {
  const room = SLIP.width - SLIP.padding * 2;
  for (let size = 66; ; size -= 6) {
    ctx.font = `600 ${size}px ${family}`;
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      const longer = `${lines[lines.length - 1]} ${word}`.trim();
      if (ctx.measureText(longer).width <= room)
        lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    const wide = lines.some((line) => ctx.measureText(line).width > room);
    if ((lines.length <= SLIP.lines && !wide) || size <= 36)
      return { lines: lines.filter(Boolean), size };
  }
}

export function mixSaying(
  { speech, duration }: SayingTimeline,
  voice: Float32Array,
  rate: number,
) {
  const mix = new Float32Array(Math.ceil(duration * rate));
  lay(mix, evenOut(voice), rate, speech.start);
  score(mix, playTune("soft", duration, rate), rate, 0);
  lay(mix, drum(rate, 84), rate, speech.end + 0.1, 0.4);
  return mix.map((sample) => Math.tanh(sample * 1.15) / 1.02);
}
