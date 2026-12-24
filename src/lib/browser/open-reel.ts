import type { ReelScript } from "@/lib/director/script";
import { mixReel } from "@/lib/reel/sound";
import { type Assets, piecesFor } from "@/lib/reel/stage";
import { buildTimeline, type Timeline } from "@/lib/reel/timeline";
import { measureVoice } from "@/lib/reel/voice";
import { filmOf, type StoryFilm } from "@/lib/stories/films";
import type { Directions } from "./ask";
import { decode, fromBase64, RATE, toAudioBuffer } from "./audio";
import { stageFonts } from "./fonts";
import { loadKit } from "./kit";

/** A reel with everything loaded: it can be played, or saved as a video. */
export interface Reel {
  script: ReelScript;
  film: StoryFilm;
  timeline: Timeline;
  sound: AudioBuffer;
  assets: Omit<Assets, "filmFrame">;
}

/** Starts loading everything that depends only on the story and the scene. */
export function setStage(script: ReelScript) {
  const film = filmOf(script.story);
  const sound = fetch(film.sound)
    .then((response) => response.arrayBuffer())
    .then(decode);
  const loading = Promise.all([
    loadKit(piecesFor(script)),
    stageFonts(),
    sound,
  ]);
  // Awaited later, in `openReel`; until then a failure must not go unhandled.
  loading.catch(() => {});
  return { film, loading };
}

/** Adds the voices to a set stage. */
export async function openReel(
  { script, voices }: Directions,
  { film, loading }: ReturnType<typeof setStage>,
): Promise<Reel> {
  const hear = (part: keyof typeof voices) => decode(fromBase64(voices[part]));
  const [[kit, fonts, filmSound], day, bridge, aside, ending] =
    await Promise.all([
      loading,
      hear("day"),
      hear("bridge"),
      hear("aside"),
      hear("ending"),
    ]);
  const measure = (samples: Float32Array) => measureVoice(samples, RATE);
  const timeline = buildTimeline(
    script,
    {
      day: measure(day),
      bridge: measure(bridge),
      aside: measure(aside),
      ending: measure(ending),
    },
    film,
  );
  const mix = mixReel(
    timeline,
    {
      voices: { day, bridge, aside, ending },
      film: filmSound,
      tender: script.tender,
    },
    RATE,
  );
  return {
    script,
    film,
    timeline,
    sound: toAudioBuffer(mix),
    assets: { kit, fonts, address: window.location.host },
  };
}
