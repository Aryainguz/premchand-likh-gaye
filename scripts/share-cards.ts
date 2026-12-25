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
import { STORIES, STORY_IDS, type StoryId } from "@/lib/stories/catalog";
import { fromKit } from "../films/company";

GlobalFonts.registerFromPath("art/fonts/RozhaOne-Regular.ttf", "Rozha");
GlobalFonts.registerFromPath("art/fonts/AnekDevanagari.ttf", "Anek");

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

function texture(ctx: Canvas2D) {
  const paper = ctx.createPattern(grain, "repeat");
  if (!paper) return;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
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
      : canvas.toBuffer("image/jpeg", 86),
  );
}

const home = (ctx: Canvas2D) => {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.4, "#b7c1ff");
  sky.addColorStop(0.9, "#ffd9b0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(sun, W / 2 - 430, 170, 860, 860);
  ctx.drawImage(disc, W / 2 - 300, 300, 600, 600);
  ctx.drawImage(hills, 0, 505, W, W * (372 / 2452));
  stand(ctx, 612, [
    { who: "woman", x: 105, scale: 0.42 },
    { who: "halku", x: 275, scale: 0.42 },
    { who: "kaki", x: 440, scale: 0.4, mood: "calm" },
    { who: "hamid", x: 600, scale: 0.35 },
    { who: "bhaisahab", x: 760, scale: 0.42, mood: "proud" },
    { who: "alopidin", x: 930, scale: 0.42, mood: "proud" },
    { who: "man", x: 1100, scale: 0.42, mood: "shocked" },
  ]);
  ctx.textAlign = "center";
  const font = "400 84px Rozha";
  write(ctx, "आज जो आपके साथ हुआ,", { x: W / 2, y: 112, font, color: INK });
  write(ctx, "प्रेमचंद पहले ही लिख गए।", { x: W / 2, y: 220, font, color: INK });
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
  write(ctx, title, { x, y: 318, font: ctx.font, color: letters });
  write(ctx, hook, { x, y: 402, font: "600 38px Anek", color: letters });
  write(ctx, `मुंशी प्रेमचंद, ${year}`, {
    x,
    y: 180,
    font: "700 34px Anek",
    color: letters,
  });
  write(ctx, "पूरी कहानी पढ़िए, फ़िल्म देखिए", {
    x,
    y: 570,
    font: "700 30px Anek",
    color: letters,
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
