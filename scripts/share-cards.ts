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

/** The first letter anyone sees: a postcard with a microphone for a stamp. */
function postcard(ctx: Canvas2D) {
  const [w, h] = [580, 286];
  at(ctx, { x: W / 2, y: 448, rotate: -2 }, () => {
    ctx.translate(-w / 2, -h / 2);
    ctx.save();
    ctx.shadowColor = "#120e3c66";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#fff6dd";
    ctx.beginPath();
    ctx.roundRect(-4, -4, w + 8, h + 8, 12);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 9);
    ctx.fillStyle = "#ffe3a3";
    ctx.fill();
    texture(ctx, w, h);

    ctx.strokeStyle = "#2b2a8655";
    ctx.lineWidth = 2;
    for (const y of [122, 176, 230]) {
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(396, y);
      ctx.stroke();
    }
    const hand = "400 34px Kalam";
    const blue = "#2b2a86";
    write(ctx, "Dear Munshi ji,", {
      x: 30,
      y: 56,
      font: hand,
      color: "#a3174f",
    });
    write(ctx, "Salary came today,", {
      x: 30,
      y: 112,
      font: hand,
      color: blue,
    });
    write(ctx, "gone by evening.", {
      x: 30,
      y: 166,
      font: hand,
      color: blue,
    });

    at(ctx, { x: 488, y: 84, rotate: 4 }, () => {
      ctx.fillStyle = WHITE;
      ctx.fillRect(-58, -64, 116, 128);
      ctx.fillStyle = "#ff7a1a";
      ctx.fillRect(-48, -54, 96, 108);
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(0, 0, 39, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(-10, -27, 20, 34, 10);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, -4, 18, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.moveTo(0, 14);
      ctx.lineTo(0, 24);
      ctx.stroke();
    });
    ctx.fillStyle = "#e0367a";
    ctx.beginPath();
    ctx.roundRect(420, 212, 136, 48, 9);
    ctx.fill();
    ctx.textAlign = "center";
    write(ctx, "Post the letter", {
      x: 488,
      y: 244,
      font: "700 19px Anek",
      color: WHITE,
    });
  });
}

const home = (ctx: Canvas2D) => {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.4, "#b7c1ff");
  sky.addColorStop(0.9, "#ffd9b0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(sun, W / 2 - 430, 215, 860, 860);
  ctx.drawImage(disc, W / 2 - 300, 345, 600, 600);
  ctx.drawImage(hills, 0, 520, W, W * (372 / 2452));
  garland(ctx, 54);
  stand(ctx, 618, [
    { who: "woman", x: 92, scale: 0.4 },
    { who: "halku", x: 236, scale: 0.4 },
    { who: "kaki", x: 964, scale: 0.4, mood: "calm" },
    { who: "hamid", x: 1112, scale: 0.35 },
  ]);
  postcard(ctx);
  ctx.textAlign = "center";
  const font = "400 72px Rozha";
  write(ctx, "आज जो आपके साथ हुआ,", { x: W / 2, y: 132, font, color: INK });
  write(ctx, "प्रेमचंद पहले ही लिख गए।", { x: W / 2, y: 216, font, color: INK });
  write(ctx, "Whatever happened to you today, Premchand already wrote it.", {
    x: W / 2,
    y: 262,
    font: "600 26px Anek",
    color: INK,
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
