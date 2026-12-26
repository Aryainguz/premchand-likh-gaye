import type { ReelScript } from "@/lib/director/script";
import type { Canvas2D } from "@/lib/reel/draw";
import {
  drawSaying,
  mixSaying,
  piecesForSaying,
  type Saying,
  timeSaying,
} from "@/lib/reel/saying";
import { drawFilm } from "@/lib/reel/set";
import { mixReel } from "@/lib/reel/sound";
import { drawReel, piecesFor } from "@/lib/reel/stage";
import { buildTimeline, sceneAt } from "@/lib/reel/timeline";
import { measureVoice } from "@/lib/reel/voice";
import { STORIES, type StoryId } from "@/lib/stories/catalog";
import { filmOf } from "@/lib/stories/films";
import type { Directions } from "./ask";
import { decode, fetchSound, fromBase64, RATE, toAudioBuffer } from "./audio";
import { stageFonts } from "./fonts";
import { loadKit } from "./kit";

/** What a story film shows at one moment of a reel. */
export interface FilmMoment {
  /** Seconds into the film. */
  at: number;
  /** The film stands still while somebody speaks over it. */
  frozen: boolean;
}

/** A reel with everything loaded: it can be played, or saved as a video. */
interface Playable {
  /** What the saved file is called, without its ending. */
  name: string;
  duration: number;
  sound: AudioBuffer;
  film?: { src: string; momentAt: (t: number) => FilmMoment | null };
  /** Draws one moment. `frame` is the film's picture for it, if it has one yet. */
  draw: (ctx: Canvas2D, t: number, frame: CanvasImageSource | null) => void;
}

/** The three things the theatre shows, each with what is written beside it. */
export type Reel = Playable &
  (
    | { kind: "day"; script: ReelScript }
    | { kind: "saying"; saying: Saying }
    | { kind: "film"; story: StoryId }
  );

/** Starts loading everything that depends only on the story and the scene. */
export function setStage(script: ReelScript) {
  const film = filmOf(script.story);
  const loading = Promise.all([
    loadKit(piecesFor(script)),
    stageFonts(),
    fetchSound(film.sound),
  ]);
  // Awaited later, in `openDay`; until then a failure must not go unhandled.
  loading.catch(() => {});
  return { film, loading };
}

/** The visitor's day: adds the voices to a set stage. */
export async function openDay(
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
  const assets = { kit, fonts, address: window.location.host };
  return {
    kind: "day",
    script,
    name: STORIES[script.story].slug,
    duration: timeline.duration,
    sound: toAudioBuffer(mix),
    film: {
      src: film.src,
      momentAt(t) {
        const scene = sceneAt(timeline, t);
        if (scene.kind === "aside") return { at: scene.frozenAt, frozen: true };
        return scene.kind === "film"
          ? { at: scene.from + t - scene.start, frozen: false }
          : null;
      },
    },
    draw: (ctx, t, frame) =>
      drawReel(ctx, { ...assets, filmFrame: () => frame }, script, timeline, t),
  };
}

/** Something Munshi ji said. It is drawn and mixed here, so sharing it costs nothing. */
export async function openSaying(
  saying: Saying,
  voice: Float32Array,
): Promise<Reel> {
  const [kit, fonts] = await Promise.all([
    loadKit(piecesForSaying(saying)),
    stageFonts(),
  ]);
  const timeline = timeSaying(saying, measureVoice(voice, RATE));
  const assets = { kit, fonts, address: window.location.host };
  return {
    kind: "saying",
    saying,
    name: "munshi-ji",
    duration: timeline.duration,
    sound: toAudioBuffer(mixSaying(timeline, voice, RATE)),
    draw: (ctx, t) => drawSaying(ctx, assets, saying, timeline, t),
  };
}

/** A story film just as it is. */
export async function openFilm(story: StoryId): Promise<Reel> {
  const { src, sound } = filmOf(story);
  const samples = await fetchSound(sound);
  return {
    kind: "film",
    story,
    name: STORIES[story].slug,
    duration: samples.length / RATE,
    sound: toAudioBuffer(samples),
    film: { src, momentAt: (t) => ({ at: t, frozen: false }) },
    draw: (ctx, _, frame) => drawFilm(ctx, frame),
  };
}
