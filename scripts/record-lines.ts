/**
 * Has Munshi ji read out every line in lines.json: `pnpm lines`. A line that has not
 * changed is not read again, so this costs a few rupees once and nothing after.
 */
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { MUNSHI, sayAloud } from "@/lib/munshi/voice";
import { LINES, voiceOf } from "@/lib/stories/lines";

const CACHE = ".cache/voices";
await mkdir(CACHE, { recursive: true });
await mkdir("public/lines", { recursive: true });

// One after another: thirty at once is more than Bulbul likes.
for (const line of LINES) {
  const key = createHash("sha1")
    .update(JSON.stringify([line.hi, MUNSHI]))
    .digest("hex")
    .slice(0, 16);
  const kept = `${CACHE}/${key}.mp3`;
  await readFile(kept).catch(async () =>
    writeFile(kept, Buffer.from(await sayAloud(line.hi), "base64")),
  );
  await copyFile(kept, `public${voiceOf(line)}`);
}
console.log(`${LINES.length} lines are in public/lines`);
