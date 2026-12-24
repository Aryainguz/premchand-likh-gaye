/** What the stage needs to know about a recorded line: when it is loud, and when it rests. */
export interface Voice {
  duration: number;
  /** Loudness from 0 to 1, at `STEPS_PER_SECOND`. */
  loudness: number[];
}

export const STEPS_PER_SECOND = 50;
const SPEAKING = 0.09;

export function measureVoice(samples: Float32Array, sampleRate: number): Voice {
  const step = Math.floor(sampleRate / STEPS_PER_SECOND);
  const loudness: number[] = [];
  for (let start = 0; start < samples.length; start += step) {
    const end = Math.min(start + step, samples.length);
    let power = 0;
    for (let i = start; i < end; i++) power += samples[i] * samples[i];
    loudness.push(Math.sqrt(power / (end - start)));
  }
  const peak = Math.max(...loudness, 1e-6);
  return {
    duration: samples.length / sampleRate,
    loudness: loudness.map((level) => level / peak),
  };
}

export const loudnessAt = (voice: Voice, t: number) =>
  voice.loudness[Math.floor(t * STEPS_PER_SECOND)] ?? 0;

export const isSpeaking = (level: number) => level > SPEAKING;

/** Where the voice starts and stops, leaving out the silence at both ends. */
export function spokenRange({ loudness, duration }: Voice): [number, number] {
  const first = loudness.findIndex(isSpeaking);
  if (first < 0) return [0, duration];
  const last = loudness.findLastIndex(isSpeaking);
  return [first / STEPS_PER_SECOND, (last + 1) / STEPS_PER_SECOND];
}

/** The middle of every rest inside the line that lasts at least `least` seconds. */
export function restsOf(voice: Voice, least = 0.08) {
  const [from, to] = spokenRange(voice);
  const rests: number[] = [];
  let quietSince: number | null = null;
  voice.loudness.forEach((level, i) => {
    const t = i / STEPS_PER_SECOND;
    if (t < from || t > to) return;
    if (!isSpeaking(level)) {
      quietSince ??= t;
      return;
    }
    if (quietSince !== null && t - quietSince >= least) {
      rests.push((quietSince + t) / 2);
    }
    quietSince = null;
  });
  return rests;
}
