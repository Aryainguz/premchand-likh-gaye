import { chance } from "./motion";

/**
 * The music is played by this file, not by a recording: plucked strings over a
 * low drone, in a five-note scale. It costs nothing, and it always fits exactly.
 */
interface Tune {
  /** The lowest note, in hertz. */
  root: number;
  notes: number[];
  melody: number[];
  /** Seconds from one note to the next, repeated. */
  rhythm: number[];
}

const TUNES = {
  light: {
    root: 220,
    notes: [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4],
    melody: [0, 2, 3, 4, 3, 2, 3, 5, 4, 3, 2, 1, 2, 0, 1, 2],
    rhythm: [0.44, 0.22, 0.22, 0.44],
  },
  soft: {
    root: 185,
    notes: [1, 9 / 8, 6 / 5, 3 / 2, 5 / 3, 2, 9 / 4],
    melody: [3, 2, 1, 0, 2, 1, 0, 4, 3, 2, 3, 5, 4, 3, 2, 1],
    rhythm: [0.92, 0.92, 0.92, 1.35],
  },
} satisfies Record<string, Tune>;

export type TuneName = keyof typeof TUNES;

/** Adds one plucked string to `out`: a short burst of noise, averaged until it rings. */
function pluck(
  out: Float32Array,
  rate: number,
  at: number,
  hertz: number,
  gain: number,
) {
  const period = Math.round(rate / hertz);
  const string = Float32Array.from(
    { length: period },
    (_, i) => chance(i + period) * 2 - 1,
  );
  const start = Math.round(at * rate);
  const length = Math.min(out.length - start, Math.round(rate * 2.4));
  const attack = rate * 0.003;
  for (let i = 0; i < length; i++) {
    const here = i % period;
    out[start + i] += string[here] * gain * Math.min(1, i / attack);
    string[here] = 0.4985 * (string[here] + string[(here + 1) % period]);
  }
}

export function playTune(name: TuneName, seconds: number, rate: number) {
  const { root, notes, melody, rhythm }: Tune = TUNES[name];
  const out = new Float32Array(Math.ceil(seconds * rate));
  let at = 0.05;
  for (let i = 0; at < seconds - 0.6; i++) {
    const strong = i % rhythm.length === 0;
    pluck(
      out,
      rate,
      at,
      root * notes[melody[i % melody.length]],
      strong ? 0.3 : 0.2,
    );
    if (strong) pluck(out, rate, at, root / 2, 0.22);
    at += rhythm[i % rhythm.length];
  }
  const fade = Math.min(1.2, seconds / 3) * rate;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const turn = 2 * Math.PI * root * t;
    const breath = 0.75 + 0.25 * Math.sin(t * 0.55);
    const drone =
      Math.sin(turn / 2) + 0.5 * Math.sin(turn * 0.75) + 0.3 * Math.sin(turn);
    out[i] =
      (out[i] + 0.035 * breath * drone) *
      Math.min(1, i / (rate * 0.3), (out.length - i) / fade);
  }
  return out;
}
