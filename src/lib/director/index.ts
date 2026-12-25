import "server-only";
import type { Role } from "@/lib/reel/vocabulary";
import { speak, type Voice } from "@/lib/sarvam";
import { inflect } from "@/lib/stories/angles";
import { readDay } from "./read-day";
import {
  PARTS,
  type Part,
  type ReelEvent,
  type ReelScript,
  SPEAKER,
} from "./script";
import { writeDay } from "./write-day";

const NARRATOR: Voice = { speaker: "anand_hi_documentary", pace: 1.12 };

const VOICES: Record<Role, Voice> = {
  man: { speaker: "kabir_hi_conversational", pace: 1.1 },
  woman: { speaker: "kavya_hi_conversational", pace: 1.08 },
  kid: { speaker: "chhavi_hi_kids", pace: 1.05 },
  mother: { speaker: "kavya_hi_conversational", pace: 1.02 },
  father: { speaker: "ashok_hi_character", pace: 1.08 },
  boss: { speaker: "ashok_hi_character", pace: 1.1 },
  elder: { speaker: "roopa_hi_companion", pace: 1.0 },
  rider: { speaker: "advait_hi_character", pace: 1.1 },
};

const FEMININE = new Set<Role>(["woman", "mother", "elder"]);

function lineOf(script: ReelScript, part: Part) {
  return part === "day" ? script.lines.day.join(" ") : script.lines[part];
}

/**
 * One visitor's day, from a sentence to a script and its four voices.
 * The script is sent the moment it exists, so the stage can be set while Bulbul
 * is still speaking.
 */
export async function* directReel(
  day: string,
  signal?: AbortSignal,
): AsyncGenerator<ReelEvent> {
  const { kind, angle, matches, scene } = await readDay(day, signal);
  if (kind === "danger" || kind === "unclear") {
    yield { type: "stop", reason: kind };
    return;
  }

  const tender = kind === "grief" || angle.tender === true;
  const tone = tender ? "tender" : angle.warm ? "warm" : "funny";
  const feminine = FEMININE.has(scene.hero);
  const script: ReelScript = {
    story: angle.story,
    matches,
    title: angle.title,
    tender,
    scene,
    lines: {
      day: await writeDay(day, { tone, feminine }, signal),
      bridge: angle.bridge,
      aside: inflect(angle.aside, feminine),
      ending: angle.ending,
    },
  };
  yield { type: "script", script };

  const slower = tender ? 0.92 : 1;
  const voices = PARTS.map(async (part) => {
    const voice = SPEAKER[part] === "hero" ? VOICES[scene.hero] : NARRATOR;
    const audio = await speak(
      lineOf(script, part),
      { ...voice, pace: voice.pace * slower },
      signal,
    );
    return { type: "voice", part, audio } as const;
  });
  // Sent in the order they are heard. A later failure must not go unhandled
  // while an earlier voice is still being awaited.
  for (const voice of voices) voice.catch(() => {});
  for (const voice of voices) yield await voice;
}
