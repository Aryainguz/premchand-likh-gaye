import type { Part } from "@/lib/director/script";
import { playTune } from "./music";
import type { Timeline } from "./timeline";

/**
 * The whole soundtrack, mixed by hand into one long list of samples. Nothing here
 * needs a browser, so the same mixer scores a visitor's reel and the story films.
 */

/** Loudness that voices are brought to, so no line is louder than another. */
const VOICE_LEVEL = 0.17;
const AUDIBLE = 0.02;

/** How loud the music is on its own, and under a voice. */
const MUSIC = { alone: 0.62, under: 0.2 } as const;

/** Brings a recording to the same loudness as every other, ignoring its silences. */
export function evenOut(voice: Float32Array) {
  let power = 0;
  let count = 0;
  for (const sample of voice) {
    if (Math.abs(sample) < AUDIBLE) continue;
    power += sample * sample;
    count += 1;
  }
  const gain = count ? VOICE_LEVEL / Math.sqrt(power / count) : 1;
  return voice.map((sample) => sample * Math.min(gain, 6));
}

/** Adds a sound to the mix, with a few milliseconds of fade so that it never clicks. */
export function lay(
  mix: Float32Array,
  sound: Float32Array,
  rate: number,
  at: number,
  gain = 1,
) {
  const start = Math.round(at * rate);
  const fade = rate * 0.008;
  const length = Math.min(sound.length, mix.length - start);
  for (let i = Math.max(0, -start); i < length; i++) {
    const edge = Math.min(1, i / fade, (length - i) / fade);
    mix[start + i] += sound[i] * gain * edge;
  }
}

/** Lays music into the mix, dropping it quickly under a voice and lifting it slowly after. */
export function score(
  mix: Float32Array,
  music: Float32Array,
  rate: number,
  at: number,
) {
  const start = Math.round(at * rate);
  const down = 1 / (rate * 0.012);
  const up = 1 / (rate * 0.6);
  let speech = 0;
  for (let i = 0; i < music.length && start + i < mix.length; i++) {
    const speaking = Math.abs(mix[start + i]) > AUDIBLE ? 1 : 0;
    speech += (speaking - speech) * (speaking > speech ? down : up);
    const gain = MUSIC.alone + (MUSIC.under - MUSIC.alone) * speech;
    mix[start + i] += music[i] * gain;
  }
}

/** One stroke on a small drum: a falling tone with a slap at the front. */
export function drum(rate: number, low = 92) {
  const out = new Float32Array(Math.round(rate * 0.5));
  let turn = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    turn += (2 * Math.PI * (low + 90 * Math.exp(-t * 34))) / rate;
    const slap = Math.sin(turn * 5.3) * Math.exp(-t * 90) * 0.35;
    out[i] = (Math.sin(turn) * Math.exp(-t * 11) + slap) * Math.min(1, t * 900);
  }
  return out;
}

export interface Recordings {
  voices: Record<Part, Float32Array>;
  film: Float32Array;
  tender: boolean;
}

export function mixReel(
  { scenes, lines, duration }: Timeline,
  { voices, film, tender }: Recordings,
  rate: number,
) {
  const mix = new Float32Array(Math.ceil(duration * rate));
  for (const { part, start } of lines)
    lay(mix, evenOut(voices[part]), rate, start);

  const tune = tender ? "soft" : "light";
  const [high, low] = [drum(rate, 118), drum(rate, 84)];
  for (const scene of scenes) {
    const { start, end } = scene;
    if (scene.kind === "film") {
      const from = Math.round(scene.from * rate);
      const part = film.subarray(from, from + Math.ceil((end - start) * rate));
      lay(mix, part, rate, start);
      continue;
    }
    score(mix, playTune(tune, end - start, rate), rate, start);
    if (tender) continue;
    if (scene.kind === "opening") {
      // A stroke for the joke, and a deeper one when the book lands.
      lay(mix, high, rate, scene.turn - 0.05, 0.5);
      lay(mix, low, rate, scene.bridge.captions[0].from + 0.1, 0.6);
    }
    if (scene.kind === "aside") lay(mix, high, rate, start + 0.12, 0.45);
    if (scene.kind === "ending") lay(mix, low, rate, scene.ending.end, 0.6);
  }
  // Round off the peaks instead of clipping them.
  return mix.map((sample) => Math.tanh(sample * 1.15) / 1.02);
}
