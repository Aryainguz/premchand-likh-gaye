/**
 * Cuts everything out of paper: `pnpm kit`.
 * Writes the theatre to public/kit, with each cut-out's size and the point it is
 * pinned at in src/lib/reel/kit.json, and the page's own scenery to public/site.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import sharp from "sharp";
import { dressed, MUNSHI } from "./munshi";
import { grainTile, paper, SCALE, stack } from "./paper";
import { arm, body, head, LATECOMERS, type Look, ox, PEOPLE } from "./people";
import { APRON, COVER, CROWD, PLACE_ART, SIGN, TORAN } from "./places";
import { PROP_ART } from "./props";
import { CURTAIN_ART, SITE_ART } from "./site";
import type { Cutout } from "./svg";

const OUT = new URL("../public/kit/", import.meta.url);
const SITE = new URL("../public/site/", import.meta.url);
const MANIFEST = new URL("../src/lib/reel/kit.json", import.meta.url);

interface Entry {
  width: number;
  height: number;
  pin: [number, number];
}

const cutouts: Record<string, Cutout> = {
  apron: APRON,
  toran: TORAN,
  cover: COVER,
  crowd: CROWD,
  sign: SIGN,
};
const cast = (who: string, look: Look) => {
  cutouts[`${who}-head`] = head(look);
  cutouts[`${who}-body`] = body(look);
  cutouts[`${who}-arm`] = arm(look);
};
for (const [who, look] of Object.entries<Look>(PEOPLE)) cast(who, look);
const oxen = {
  heera: ox("#f0e6d6", "#c9b79c", "#e5432f"),
  moti: ox("#b5744a", "#8a5433", "#4a5fd0"),
};
for (const [name, art] of Object.entries(oxen)) {
  cutouts[`${name}-head`] = art.head;
  cutouts[`${name}-body`] = art.body;
}
for (const [id, cut] of Object.entries(PROP_ART)) cutouts[`prop-${id}`] = cut;
for (const [who, look] of Object.entries<Look>(LATECOMERS)) cast(who, look);
cast("munshi", MUNSHI);
cutouts["munshi-body"] = dressed(cutouts["munshi-body"]);

const kit: Record<string, Entry> = {};

async function cut(name: string, cutout: Cutout, seed: number) {
  const { data, width, height, pin } = await paper(cutout, { seed });
  await sharp(data, { raw: { width, height, channels: 4 } })
    .webp({ quality: 84, alphaQuality: 90, effort: 5 })
    .toFile(new URL(`${name}.webp`, OUT).pathname);
  kit[name] = { width, height, pin };
}

async function hangBackdrop(name: string, layers: string[]) {
  const [width, height] = [1080 * SCALE, 1920 * SCALE];
  const sheet = await stack(layers, 1080, 1920);
  await sheet
    .webp({ quality: 78, effort: 5 })
    .toFile(new URL(`${name}.webp`, OUT).pathname);
  kit[name] = { width, height, pin: [0, 0] };
}

const forSite = (name: string) => new URL(`${name}.webp`, SITE).pathname;

async function cutForSite(name: string, cutout: Cutout, seed: number) {
  const { data, width, height } = await paper(cutout, { seed, scale: 1 });
  await sharp(data, { raw: { width, height, channels: 4 } })
    .webp({ quality: 74, alphaQuality: 80, effort: 5 })
    .toFile(forSite(name));
}

async function hangCurtain() {
  const { folds, width, height } = CURTAIN_ART;
  const curtain = await stack(folds, width, height, {
    scale: 1,
    seeThrough: true,
  });
  await curtain
    .webp({ quality: 76, alphaQuality: 80, effort: 5 })
    .toFile(forSite("curtain"));
}

async function layGrain() {
  const tile = await grainTile(340);
  await tile
    .webp({ quality: 60, alphaQuality: 60, effort: 5 })
    .toFile(forSite("grain"));
}

for (const folder of [OUT, SITE]) {
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
}

const jobs = [
  ...Object.entries(cutouts).map(
    ([name, cutout], i) =>
      () =>
        cut(name, cutout, i + 1),
  ),
  ...Object.entries(PLACE_ART).map(
    ([name, layers]) =>
      () =>
        hangBackdrop(`place-${name}`, layers),
  ),
  ...Object.entries(SITE_ART).map(
    ([name, cutout], i) =>
      () =>
        cutForSite(name, cutout, i + 200),
  ),
  hangCurtain,
  layGrain,
];
const cutter = async () => {
  for (let job = jobs.pop(); job; job = jobs.pop()) await job();
};
await Promise.all(Array.from({ length: availableParallelism() }, cutter));

const sorted = Object.fromEntries(
  Object.entries(kit).sort(([a], [b]) => a.localeCompare(b)),
);
await writeFile(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`Cut ${Object.keys(kit).length} pieces of paper.`);
