/**
 * Cuts the whole kit out of paper: `pnpm kit`.
 * Writes public/kit/*.webp, and src/lib/reel/kit.json with each cut-out's size and
 * the point it is pinned at.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import sharp from "sharp";
import { paper, SCALE, stack } from "./paper";
import { arm, body, head, type Look, ox, PEOPLE } from "./people";
import { APRON, COVER, CROWD, PLACE_ART, SIGN, TORAN } from "./places";
import { PROP_ART } from "./props";
import type { Cutout } from "./svg";

const OUT = new URL("../public/kit/", import.meta.url);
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
for (const [who, look] of Object.entries<Look>(PEOPLE)) {
  cutouts[`${who}-head`] = head(look);
  cutouts[`${who}-body`] = body(look);
  cutouts[`${who}-arm`] = arm(look);
}
const oxen = {
  heera: ox("#f0e6d6", "#c9b79c", "#e5432f"),
  moti: ox("#b5744a", "#8a5433", "#4a5fd0"),
};
for (const [name, art] of Object.entries(oxen)) {
  cutouts[`${name}-head`] = art.head;
  cutouts[`${name}-body`] = art.body;
}
for (const [id, cut] of Object.entries(PROP_ART)) cutouts[`prop-${id}`] = cut;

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

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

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
