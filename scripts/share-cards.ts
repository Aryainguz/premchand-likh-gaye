/**
 * Draws the pictures that show up when a link is shared, and the site's icons:
 * `pnpm cards`. Same puppets, same paper as everywhere else.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { at, type Canvas2D } from "@/lib/reel/draw";
import { openKit, type Puppet } from "@/lib/reel/kit";
import manifest from "@/lib/reel/kit.json";
import { drawHead, drawPuppet } from "@/lib/reel/puppet";
import type { Mood } from "@/lib/reel/vocabulary";
import {
  romanTitle,
  STORIES,
  STORY_IDS,
  type StoryId,
} from "@/lib/stories/catalog";
import { fromKit } from "../films/company";

GlobalFonts.registerFromPath("art/fonts/RozhaOne-Regular.ttf", "Rozha");
GlobalFonts.registerFromPath("art/fonts/AnekDevanagari.ttf", "Anek");
GlobalFonts.registerFromPath("art/fonts/Kalam-Regular.ttf", "Kalam");

const W = 1200;
const H = 630;
const INK = "#1b1650";
const WHITE = "#fffaf0";
const GOLD = "#ffc23a";

const picture = async (file: string) =>
  (await loadImage(`public/${file}`)) as unknown as CanvasImageSource;

const [sun, disc, hills, grain, border] = await Promise.all(
  [
    "site/sun-rays.webp",
    "site/sun-disc.webp",
    "site/hills-near.webp",
    "site/grain.webp",
    "border.svg",
  ].map(picture),
);
const kit = await openKit(
  Object.keys(manifest).filter((name) =>
    /-(head|body|arm)$/.test(name),
  ) as (keyof typeof manifest)[],
  fromKit,
);

interface Standing {
  who: Puppet;
  x: number;
  scale: number;
  mood?: Mood;
}

function stand(ctx: Canvas2D, y: number, people: Standing[]) {
  for (const { who, x, scale, mood = "happy" } of people)
    drawPuppet(ctx, kit, { who, x, y, scale, mood, act: "stand", since: 0 });
}

function write(
  ctx: Canvas2D,
  text: string,
  { x, y, font, color }: { x: number; y: number; font: string; color: string },
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function texture(ctx: Canvas2D, width = W, height = H) {
  const paper = ctx.createPattern(grain, "repeat");
  if (!paper) return;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
}

function garland(ctx: Canvas2D, height: number) {
  const { width: w, height: h } = border as unknown as DOMRect;
  const step = (w / h) * height;
  ctx.fillStyle = "#2b2a86";
  ctx.fillRect(0, 0, W, height);
  for (let x = 0; x < W; x += step) ctx.drawImage(border, x, 0, step, height);
}

async function save(
  file: string,
  [width, height]: [number, number],
  draw: (ctx: Canvas2D) => void,
) {
  const canvas = createCanvas(width, height);
  draw(canvas.getContext("2d") as unknown as Canvas2D);
  await writeFile(
    file,
    file.endsWith("png")
      ? canvas.toBuffer("image/png")
      : canvas.toBuffer("image/jpeg", 92),
  );
}

/** Munshi ji in front of the sun, and a letter for him. */
const home = (ctx: Canvas2D) => {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.4, "#b7c1ff");
  sky.addColorStop(0.9, "#ffd9b0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(sun, 480, 120, 860, 860);
  ctx.drawImage(disc, 610, 250, 600, 600);
  ctx.drawImage(hills, 0, 520, W, W * (372 / 2452));
  garland(ctx, 54);
  stand(ctx, 626, [{ who: "munshi", x: 850, scale: 0.62 }]);
  stand(ctx, 624, [
    { who: "halku", x: 1012, scale: 0.42, mood: "calm" },
    { who: "hamid", x: 1128, scale: 0.36 },
  ]);

  const x = 60;
  const font = "400 66px Rozha";
  write(ctx, "मुंशी जी से कहिए।", { x, y: 160, font, color: INK });
  write(ctx, "वो पहले ही लिख गए।", { x, y: 242, font, color: INK });
  write(ctx, "Tell Munshi ji about your day.", {
    x,
    y: 300,
    font: "700 33px Anek",
    color: INK,
  });
  write(ctx, "Premchand already wrote it.", {
    x,
    y: 342,
    font: "700 33px Anek",
    color: INK,
  });

  // X writes the page's title over the bottom left corner, so that stays empty.
  at(ctx, { x, y: 386, rotate: -1.5 }, () => {
    ctx.save();
    ctx.shadowColor = "#120e3c55";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 9;
    ctx.fillStyle = "#ffe3a3";
    ctx.beginPath();
    ctx.roundRect(0, 0, 500, 124, 10);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(0, 0, 500, 124, 10);
    texture(ctx, 500, 124);
    const hand = "400 31px Kalam";
    write(ctx, "Dear Munshi ji,", {
      x: 26,
      y: 50,
      font: hand,
      color: "#a3174f",
    });
    write(ctx, "my salary came, and it is gone.", {
      x: 26,
      y: 96,
      font: hand,
      color: "#2b2a86",
    });
  });
};

/** The colours of each story's own page, and who stands on its card. */
const CARDS: Record<
  StoryId,
  { wall: string; letters: string; people: Omit<Standing, "x">[] }
> = {
  poos: {
    wall: "#17155c",
    letters: WHITE,
    people: [{ who: "halku", scale: 0.66, mood: "worried" }],
  },
  idgah: {
    wall: "#1f7a66",
    letters: WHITE,
    people: [
      { who: "hamid", scale: 0.5 },
      { who: "elder", scale: 0.6 },
    ],
  },
  kaki: {
    wall: "#a32358",
    letters: WHITE,
    people: [{ who: "kaki", scale: 0.66, mood: "sad" }],
  },
  bhai: {
    wall: "#b7c1ff",
    letters: INK,
    people: [
      { who: "chhota", scale: 0.5 },
      { who: "bhaisahab", scale: 0.62, mood: "angry" },
    ],
  },
  daroga: {
    wall: "#ff7a1a",
    letters: INK,
    people: [
      { who: "vanshidhar", scale: 0.6, mood: "calm" },
      { who: "alopidin", scale: 0.6, mood: "proud" },
    ],
  },
  bail: {
    wall: "#ffb867",
    letters: INK,
    people: [
      { who: "heera", scale: 0.6 },
      { who: "moti", scale: 0.6 },
    ],
  },
  nasha: {
    wall: "#5a2a8c",
    letters: WHITE,
    people: [
      { who: "babu", scale: 0.6, mood: "worried" },
      { who: "ishwari", scale: 0.6, mood: "proud" },
    ],
  },
  panch: {
    wall: GOLD,
    letters: INK,
    people: [
      { who: "algu", scale: 0.6, mood: "calm" },
      { who: "jumman", scale: 0.6, mood: "calm" },
    ],
  },
  shatranj: {
    wall: "#7c2f38",
    letters: WHITE,
    people: [
      { who: "mirza", scale: 0.6, mood: "angry" },
      { who: "mir", scale: 0.6, mood: "proud" },
    ],
  },
  gehun: {
    wall: "#e9b44c",
    letters: INK,
    people: [{ who: "shankar", scale: 0.66, mood: "sad" }],
  },
  pariksha: {
    wall: "#2f4f8f",
    letters: WHITE,
    people: [{ who: "jankinath", scale: 0.66 }],
  },
  beti: {
    wall: "#b3213f",
    letters: WHITE,
    people: [
      { who: "anandi", scale: 0.6, mood: "calm" },
      { who: "lalbihari", scale: 0.6, mood: "sad" },
    ],
  },
  gulli: {
    wall: "#8fc06a",
    letters: INK,
    people: [
      { who: "babu", scale: 0.56, mood: "worried" },
      { who: "champion", scale: 0.62 },
    ],
  },
  mantra: {
    wall: "#28406b",
    letters: WHITE,
    people: [{ who: "bhagat", scale: 0.66, mood: "calm" }],
  },
};

const storyCard = (id: StoryId) => (ctx: Canvas2D) => {
  const { title, year, hook } = STORIES[id];
  const { wall, letters, people } = CARDS[id];
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);
  texture(ctx);
  ctx.fillStyle = letters === INK ? "#ffffff66" : "#ffffff26";
  ctx.beginPath();
  ctx.arc(900, 470, 290, 0, Math.PI * 2);
  ctx.fill();
  garland(ctx, 64);

  const middle = (people.length - 1) / 2;
  stand(
    ctx,
    H + 8,
    people.map((one, i) => ({ ...one, x: 900 + (i - middle) * 215 })),
  );

  const x = 70;
  let size = 128;
  do ctx.font = `400 ${--size}px Rozha`;
  while (ctx.measureText(title).width > 560);
  write(ctx, title, { x, y: 304, font: ctx.font, color: letters });
  let line = 39;
  do ctx.font = `600 ${--line}px Anek`;
  while (ctx.measureText(hook.en).width > (people.length > 1 ? 560 : 640));
  write(ctx, hook.en, { x, y: 388, font: ctx.font, color: letters });
  write(ctx, `${romanTitle(id)}, by Premchand (${year})`, {
    x,
    y: 166,
    font: "700 34px Anek",
    color: letters,
  });
  // X writes the page's title over the bottom left corner, so that stays empty.
  ctx.fillStyle = "#e0367a";
  ctx.beginPath();
  ctx.roundRect(x, 430, 440, 66, 14);
  ctx.fill();
  write(ctx, "Read the story, watch the film", {
    x: x + 26,
    y: 473,
    font: "700 29px Anek",
    color: WHITE,
  });
};

/** Halku's face in front of the sun. */
const icon = (side: number, round: number) => (ctx: Canvas2D) => {
  ctx.scale(side / 512, side / 512);
  ctx.beginPath();
  ctx.roundRect(0, 0, 512, 512, round);
  ctx.clip();
  ctx.fillStyle = "#ff7a1a";
  ctx.fillRect(0, 0, 512, 512);
  at(ctx, { x: 256, y: 470, scale: 1.45 }, () =>
    drawHead(ctx, kit, { who: "halku", mood: "happy", since: 0 }),
  );
};

await mkdir("public/cards", { recursive: true });
await Promise.all([
  save("src/app/opengraph-image.jpg", [W, H], home),
  save("src/app/icon.png", [96, 96], icon(96, 120)),
  save("src/app/apple-icon.png", [180, 180], icon(180, 0)),
  ...STORY_IDS.map((id) =>
    save(`public/cards/${STORIES[id].slug}.jpg`, [W, H], storyCard(id)),
  ),
]);
