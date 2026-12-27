/**
 * Films Munshi ji for the Mac app: `pnpm mascot`. Every act becomes one sheet of
 * poses, drawn by the same code that moves the puppets on the website. The app
 * only has to turn the pages. It also copies out who he is, what he knows of the stories
 * and the lines he quotes, so that he is the same Munshi ji in both places.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import sharp from "sharp";
import {
  AHEAD,
  ASKED,
  CAREFULLY,
  DICTIONARY,
  day,
  EXPLAINING,
  OPENING,
  READER,
  TRUTH,
} from "@/lib/munshi/companion";
import {
  persona,
  QUESTIONS,
  RECALL_QUESTIONS,
  RECALL_STATE,
  RECALLING,
  TO_ENGLISH,
  TO_HINDI,
  TWO_LINES,
} from "@/lib/munshi/persona";
import { at, type Canvas2D } from "@/lib/reel/draw";
import type { Kit, Piece, Puppet } from "@/lib/reel/kit";
import { POSES_PER_SECOND } from "@/lib/reel/motion";
import { type Act, drawHead, drawPuppet } from "@/lib/reel/puppet";
import type { Mood } from "@/lib/reel/vocabulary";
import { romanTitle, STORIES, STORY_IDS } from "@/lib/stories/catalog";
import { HARD_WORDS, OLD_WORDS } from "@/lib/stories/hard-words";
import { LINES } from "@/lib/stories/lines";
import { RECALL } from "@/lib/stories/recall";
import { dressed, MUNSHI } from "../art/munshi";
import { paper } from "../art/paper";
import { arm, body, head } from "../art/people";
import type { Cutout } from "../art/svg";

const OUT = new URL("../mac/Sources/MunshiJi/Resources/", import.meta.url);
/** One pose, in the theatre's own units, and how many pixels a unit gets. */
const FRAME = { width: 660, height: 920, ground: 880 };
const SCALE = 0.36;
const [W, H] = [FRAME.width * SCALE, FRAME.height * SCALE].map(Math.round);
const ACROSS = 12;

interface Scene {
  act: Act;
  mood: Mood;
  poses: number;
  /** Seconds into the act at which the first pose is taken. */
  from?: number;
  look?: [x: number, y: number];
  /** One row of the same poses for each opening of the mouth. */
  mouths?: number[];
}

const SCENES: Record<string, Scene> = {
  stand: { act: "stand", mood: "calm", poses: 48 },
  walk: { act: "walk", mood: "calm", poses: 15, look: [0.8, 0] },
  leap: { act: "dance", mood: "happy", poses: 11 },
  quote: { act: "point", mood: "happy", poses: 24, from: 0.1 },
  listen: { act: "stand", mood: "calm", poses: 24, look: [0, -0.9] },
  think: { act: "shrug", mood: "worried", poses: 24, from: 0.3 },
  talk: { act: "stand", mood: "calm", poses: 12, mouths: [0, 0.35, 0.7, 1] },
  sleep: { act: "slump", mood: "sleepy", poses: 24, from: 0.8 },
};

const cutouts: Record<string, Cutout> = {
  "munshi-head": head(MUNSHI),
  "munshi-body": dressed(body(MUNSHI)),
  "munshi-arm": arm(MUNSHI),
};
const pieces = await Promise.all(
  Object.entries(cutouts).map(async ([name, cutout], i) => {
    const { data, width, height, pin } = await paper(cutout, { seed: 700 + i });
    const png = await sharp(data, { raw: { width, height, channels: 4 } })
      .png()
      .toBuffer();
    const image = (await loadImage(png)) as unknown as CanvasImageSource;
    return [name, { image, width, height, pin }] as [string, Piece];
  }),
);
const kit = new Map(pieces) as unknown as Kit;
const who: Puppet = "munshi";

await mkdir(OUT, { recursive: true });

async function film(name: string, scene: Scene) {
  const { act, mood, poses, from = 0, look, mouths = [0] } = scene;
  const count = poses * mouths.length;
  const canvas = createCanvas(W * ACROSS, H * Math.ceil(count / ACROSS));
  const ctx = canvas.getContext("2d") as unknown as Canvas2D;
  for (let i = 0; i < count; i++) {
    const [column, row] = [i % ACROSS, Math.floor(i / ACROSS)];
    at(ctx, { x: column * W, y: row * H, scale: SCALE }, () => {
      ctx.beginPath();
      ctx.rect(0, 0, FRAME.width, FRAME.height);
      ctx.clip();
      drawPuppet(ctx, kit, {
        who,
        x: FRAME.width / 2,
        y: FRAME.ground,
        mood,
        act,
        since: from + (i % poses) / POSES_PER_SECOND,
        talk: mouths[Math.floor(i / poses)],
        look,
      });
    });
  }
  await sharp(canvas.toBuffer("image/png"))
    .webp({ quality: 88, alphaQuality: 92, effort: 5 })
    .toFile(new URL(`${name}.webp`, OUT).pathname);
  return [name, { poses, mouths: mouths.length }] as const;
}

/** His face alone: the app's icon, and the small one in the menu bar. */
async function portrait(name: string, side: number, card: boolean) {
  const canvas = createCanvas(side, side);
  const ctx = canvas.getContext("2d") as unknown as Canvas2D;
  ctx.scale(side / 1024, side / 1024);
  if (card) {
    ctx.beginPath();
    ctx.roundRect(100, 100, 824, 824, 185);
    ctx.clip();
    ctx.fillStyle = "#b7c1ff";
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.fillStyle = "#ff7a1a";
    ctx.beginPath();
    ctx.arc(512, 620, 330, 0, Math.PI * 2);
    ctx.fill();
  }
  if (card) {
    const pose = { who, mood: "calm", act: "stand", since: 0 } as const;
    drawPuppet(ctx, kit, { ...pose, x: 512, y: 1560, scale: 1.62 });
  } else {
    at(ctx, { x: 512, y: 1000, scale: 2.95 }, () =>
      drawHead(ctx, kit, { who, mood: "calm", since: 0 }),
    );
  }
  await writeFile(new URL(name, OUT), canvas.toBuffer("image/png"));
}

const acts = Object.fromEntries(
  await Promise.all(
    Object.entries(SCENES).map(([name, scene]) => film(name, scene)),
  ),
);
await Promise.all([
  portrait("icon.png", 1024, true),
  portrait("menu.png", 44, false),
]);
const book = (name: string, content: unknown) =>
  writeFile(
    new URL(`${name}.json`, OUT),
    `${JSON.stringify(content, null, 2)}\n`,
  );
const shelf: { title: string }[] = JSON.parse(
  await readFile(new URL("books.json", OUT), "utf8"),
);
const size = { width: W, height: H, across: ACROSS };
await Promise.all([
  book("acts", { ...size, posesPerSecond: POSES_PER_SECOND, acts }),
  book("quotes", LINES),
  book("persona", {
    system: persona("mac"),
    recalling: RECALLING,
    twoLines: TWO_LINES,
    toEnglish: TO_ENGLISH,
    toHindi: TO_HINDI,
    questions: QUESTIONS,
    recallQuestions: RECALL_QUESTIONS,
    recallState: RECALL_STATE,
    ahead: AHEAD,
    day: day(shelf.map(({ title }) => title)),
    reader: READER,
    opening: OPENING,
    explaining: EXPLAINING,
    carefully: CAREFULLY,
    dictionary: DICTIONARY,
    oldWords: { everywhere: OLD_WORDS, ...HARD_WORDS },
    asked: ASKED,
    truth: TRUTH,
  }),
  book(
    "stories",
    STORY_IDS.map((id) => {
      const { slug, title, year, about, heart, brief } = STORIES[id];
      return {
        id,
        slug,
        title,
        name: romanTitle(id),
        year,
        about,
        heart,
        brief,
        recall: RECALL[id],
      };
    }),
  ),
]);
for (const font of ["Kalam-Regular.ttf", "TiroDevanagariHindi-Regular.ttf"]) {
  await copyFile(
    new URL(`../art/fonts/${font}`, import.meta.url),
    new URL(font, OUT),
  );
}
