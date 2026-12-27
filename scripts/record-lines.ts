/**
 * Has Munshi ji read out every line in lines.json and every question in recall.json:
 * `pnpm lines`. What has not changed is not read again, so this costs a few rupees once
 * and nothing after.
 */
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { MUNSHI, sayAloud } from "@/lib/munshi/voice";
import { STORY_IDS } from "@/lib/stories/catalog";
import { LINES, voiceOf } from "@/lib/stories/lines";
import { askedAloud, RECALL } from "@/lib/stories/recall";

const CACHE = ".cache/voices";
await mkdir(CACHE, { recursive: true });
await mkdir("public/lines", { recursive: true });
await mkdir("public/asks", { recursive: true });

const texts = [
  ...LINES.map((line) => ({ hi: line.hi, to: voiceOf(line) })),
  ...STORY_IDS.map((id) => ({ hi: RECALL[id].hi, to: askedAloud(id) })),
];

// One after another: thirty at once is more than Bulbul likes.
for (const { hi, to } of texts) {
  const key = createHash("sha1")
    .update(JSON.stringify([hi, MUNSHI]))
    .digest("hex")
    .slice(0, 16);
  const kept = `${CACHE}/${key}.mp3`;
  await readFile(kept).catch(async () =>
    writeFile(kept, Buffer.from(await sayAloud(hi), "base64")),
  );
  await copyFile(kept, `public${to}`);
}
console.log(`${texts.length} recordings are in public/lines and public/asks`);
