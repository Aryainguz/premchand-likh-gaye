/**
 * Sends one sample letter through the real director and writes down what every
 * Sarvam model answered, for the "backstage" part of the page: `pnpm backstage`.
 * It watches the network calls, so the director itself knows nothing about it.
 */
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { directReel } from "@/lib/director";
import type { ReelScript } from "@/lib/director/script";
import { parseDraft } from "@/lib/director/write-day";
import { measureVoice } from "@/lib/reel/voice";
import { speak, transcribe } from "@/lib/sarvam";
import { ANGLES, type AngleId } from "@/lib/stories/angles";

const LETTER = process.argv[2] ?? "बॉस ने शुक्रवार रात को बोला, बस छोटा सा काम है।";
const SOUNDS = new URL("../public/backstage/", import.meta.url);
const TRACE = new URL(
  "../src/components/backstage/trace.json",
  import.meta.url,
);

interface Call {
  path: string;
  ms: number;
  // biome-ignore lint/suspicious/noExplicitAny: whatever the API answered
  answer: any;
}
const calls: Call[] = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const began = performance.now();
  const response = await realFetch(input, init);
  const answer = await response.clone().json();
  calls.push({
    path: new URL(String(input)).pathname,
    ms: Math.round(performance.now() - began),
    answer,
  });
  return response;
};
const made = (path: string) => calls.filter((call) => call.path === path);
const slowest = (some: Call[]) => Math.max(...some.map(({ ms }) => ms));

await mkdir(SOUNDS, { recursive: true });

/** Each recording's shape, to draw it on the page before anybody presses play. */
const waves: Record<string, { seconds: number; wave: number[] }> = {};
const BARS = 56;

async function keep(name: string, audio: string) {
  const mp3 = Buffer.from(audio, "base64");
  await writeFile(new URL(`${name}.mp3`, SOUNDS), mp3);
  const raw = execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", "-", "-ac", "1", "-ar", "8000", "-f", "f32le", "-"],
    { input: mp3 },
  );
  const samples = new Float32Array(new Uint8Array(raw).buffer);
  const { duration, loudness } = measureVoice(samples, 8000);
  const share = loudness.length / BARS;
  waves[name] = {
    seconds: Number(duration.toFixed(2)),
    wave: Array.from({ length: BARS }, (_, i) => {
      const part = loudness.slice(i * share, (i + 1) * share + 1);
      return Number(Math.max(...part).toFixed(2));
    }),
  };
}

// The sample visitor is Bulbul too; Saaras does not know that.
const spoken = await speak(LETTER, {
  speaker: "kabir_hi_conversational",
  pace: 1,
});
await keep("letter", spoken);
calls.length = 0;
const heard = await transcribe(
  new Blob([Buffer.from(spoken, "base64")], { type: "audio/mpeg" }),
);
const listening = calls[0].ms;
calls.length = 0;

let script: ReelScript | undefined;
for await (const event of directReel(heard)) {
  if (event.type === "stop") throw new Error(event.reason);
  if (event.type === "script") script = event.script;
  if (event.type === "voice") await keep(event.part, event.audio);
}
if (!script) throw new Error("The director wrote no script");

const [reading, judging] = made("/v2/systemone");
const writing = made("/v2/chat/completions");
const odds = Object.entries(
  reading.answer.answers.angle.probabilities as Record<AngleId, number>,
)
  .map(([id, share]) => ({ story: ANGLES[id as AngleId].story, id, share }))
  .sort((a, b) => b.share - a.share);
const chosen = script.lines.day.join(" ");
const drafts = writing
  .map(({ answer }) => parseDraft(answer.choices[0]?.message.content ?? ""))
  .filter((lines) => lines !== null)
  .map((lines) => lines.join(" "));

const trace = {
  letter: LETTER,
  heard,
  odds: odds.map((o) => ({ ...o, share: Number(o.share.toFixed(4)) })),
  questions: Object.keys(reading.answer.answers).length,
  drafts: [...new Set(drafts)].map((text) => ({
    text,
    chosen: text === chosen,
  })),
  script,
  waves,
  ms: {
    saaras: listening,
    prism: reading.ms,
    writer: slowest(writing),
    judge: judging?.ms ?? 0,
    bulbul: slowest(made("/text-to-speech")),
  },
};
await writeFile(TRACE, `${JSON.stringify(trace, null, 2)}\n`);
console.log(trace.ms, trace.script.title, trace.drafts);
