/**
 * Makes the story films: `pnpm films`, or `pnpm films nasha bail` for some.
 * Bulbul reads the lines once (the recordings are kept in .cache), the puppets are
 * drawn picture by picture, and ffmpeg packs it all into public/films.
 */
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import sharp from "sharp";
import { timeCaptions } from "@/lib/reel/captions";
import type { Canvas2D } from "@/lib/reel/draw";
import { POSES_PER_SECOND as FPS } from "@/lib/reel/motion";
import { playTune } from "@/lib/reel/music";
import { drum, evenOut, lay, score } from "@/lib/reel/sound";
import { measureVoice, spokenRange } from "@/lib/reel/voice";
import { speak } from "@/lib/sarvam";
import { STORIES } from "@/lib/stories/catalog";
import { gather } from "./company";
import { drawFilm, type Take } from "./projector";
import type { Recipe } from "./recipe";
import { badeBhaiSahab } from "./recipes/bade-bhai-sahab";
import { badeGharKiBeti } from "./recipes/bade-ghar-ki-beti";
import { doBailonKiKatha } from "./recipes/do-bailon-ki-katha";
import { gulliDanda } from "./recipes/gulli-danda";
import { mantra } from "./recipes/mantra";
import { namakKaDaroga } from "./recipes/namak-ka-daroga";
import { nasha } from "./recipes/nasha";
import { panchParmeshwar } from "./recipes/panch-parmeshwar";
import { pariksha } from "./recipes/pariksha";
import { sawaSerGehun } from "./recipes/sawa-ser-gehun";
import { shatranjKeKhiladi } from "./recipes/shatranj-ke-khiladi";

const RECIPES = [
  badeBhaiSahab,
  namakKaDaroga,
  doBailonKiKatha,
  nasha,
  panchParmeshwar,
  shatranjKeKhiladi,
  sawaSerGehun,
  pariksha,
  badeGharKiBeti,
  gulliDanda,
  mantra,
];
const RATE = 44_100;
const SIZE = { width: 720, height: 1280 };
const TIMINGS = "src/lib/stories/films.json";
const CACHE = ".cache/voices";

GlobalFonts.registerFromPath("art/fonts/RozhaOne-Regular.ttf", "Rozha");
GlobalFonts.registerFromPath("art/fonts/AnekDevanagari.ttf", "Anek");
GlobalFonts.registerFromPath(
  "art/fonts/TiroDevanagariHindi-Regular.ttf",
  "Tiro",
);

/** Bulbul's reading of a line, as samples. Paid for once, then read from disk. */
async function recorded(text: string, voice: Recipe["voices"][string]) {
  const key = createHash("sha1")
    .update(JSON.stringify([text, voice]))
    .digest("hex")
    .slice(0, 16);
  const file = `${CACHE}/${key}.mp3`;
  const mp3 = await readFile(file).catch(async () => {
    const audio = Buffer.from(await speak(text, voice), "base64");
    await writeFile(file, audio);
    return audio;
  });
  const raw = execFileSync(
    "ffmpeg",
    `-v error -i - -ac 1 -ar ${RATE} -f f32le -`.split(" "),
    { input: mp3, maxBuffer: 1e9 },
  );
  return new Float32Array(new Uint8Array(raw).buffer);
}

const toFrame = (t: number) => Math.round(t * FPS) / FPS;

/** Hears every line, and sets the shots one after another around them. */
async function rehearse({ shots, voices }: Recipe) {
  const recordings = await Promise.all(
    shots.map(({ says, by }) => recorded(says, voices[by])),
  );
  const takes: Take[] = [];
  let start = 0;
  shots.forEach((shot, i) => {
    const voice = measureVoice(recordings[i], RATE);
    const [first, last] = spokenRange(voice);
    const voiceAt = start + 0.08 - first;
    const end = toFrame(voiceAt + last + (shot.rest ?? 0.2));
    const captions = timeCaptions(shot.says, voice).map((caption) => ({
      ...caption,
      from: caption.from + voiceAt,
      to: Math.min(caption.to + voiceAt, end),
    }));
    takes.push({ ...shot, start, end, voiceAt, voice, captions });
    start = end;
  });
  return { takes, recordings };
}

function mix(takes: Take[], recordings: Float32Array[], pauseAt: number) {
  const { end } = takes[takes.length - 1];
  const sound = new Float32Array(Math.ceil(end * RATE));
  takes.forEach(({ voiceAt }, i) => {
    lay(sound, evenOut(recordings[i]), RATE, voiceAt);
  });
  // The film stops here for the visitor, so the music has to come to rest as well.
  score(sound, playTune("soft", pauseAt, RATE), RATE, 0);
  score(sound, playTune("soft", end - pauseAt, RATE), RATE, pauseAt);
  for (const { burst, start } of takes)
    if (burst) lay(sound, drum(RATE), RATE, start + burst.at, 0.5);
  return sound;
}

async function shoot(recipe: Recipe) {
  const { slug, title, year } = STORIES[recipe.story];
  const [{ takes, recordings }, kit] = await Promise.all([
    rehearse(recipe),
    gather(recipe),
  ]);
  const duration = takes[takes.length - 1].end;
  const pauseAt = takes[recipe.pauseAfter - 1].end;
  const file = `public/films/${slug}`;
  const track = `.cache/${slug}.f32`;
  await writeFile(
    track,
    new Uint8Array(mix(takes, recordings, pauseAt).buffer),
  );

  const canvas = createCanvas(SIZE.width, SIZE.height);
  const ctx = canvas.getContext("2d") as unknown as Canvas2D;
  ctx.scale(SIZE.width / 1080, SIZE.height / 1920);
  const film = { kit, name: `${title}, ${year}`, takes, book: recipe.book };

  const encoder = spawn(
    "ffmpeg",
    [
      `-v error -y -f rawvideo -pix_fmt rgba -s ${SIZE.width}x${SIZE.height} -r ${FPS} -i -`,
      `-f f32le -ar ${RATE} -ac 1 -i ${track}`,
      "-c:v libx264 -preset slow -crf 28 -tune animation -pix_fmt yuv420p -g 24",
      `-af loudnorm=I=-15:TP=-1.5:LRA=11 -ar ${RATE} -c:a aac -b:a 96k`,
      `-movflags +faststart -t ${duration} ${file}.mp4`,
    ].flatMap((part) => part.split(" ")),
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const finished = once(encoder, "close");
  for (let i = 0; i < Math.round(duration * FPS); i++) {
    drawFilm(ctx, film, i / FPS);
    if (!encoder.stdin.write(canvas.data())) await once(encoder.stdin, "drain");
  }
  encoder.stdin.end();
  const [code] = await finished;
  if (code !== 0) throw new Error(`ffmpeg stopped with ${code} on ${slug}`);

  drawFilm(ctx, film, pauseAt - 0.5);
  await sharp(canvas.toBuffer("image/png"))
    .resize(540)
    .webp({ quality: 78 })
    .toFile(`${file}.webp`);
  execFileSync(
    "ffmpeg",
    `-v error -y -i ${file}.mp4 -vn -c:a copy ${file}.m4a`.split(" "),
  );
  await rm(track);
  console.log(
    `${title}: ${duration.toFixed(1)} s, stops at ${pauseAt.toFixed(1)} s`,
  );
  return [recipe.story, { duration: round(duration), pauseAt: round(pauseAt) }];
}

const round = (t: number) => Number(t.toFixed(3));

await mkdir(CACHE, { recursive: true });
const wanted = process.argv.slice(2);
const chosen = RECIPES.filter(
  ({ story }) => !wanted.length || wanted.includes(story),
);
const timings = await Promise.all(chosen.map(shoot));
const known = JSON.parse(await readFile(TIMINGS, "utf8"));
await writeFile(
  TIMINGS,
  `${JSON.stringify({ ...known, ...Object.fromEntries(timings) }, null, 2)}\n`,
);
