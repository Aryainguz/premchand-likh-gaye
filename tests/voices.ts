import { measureVoice } from "@/lib/reel/voice";

export const RATE = 8000;

/** A fake recording: sound where a number is positive, silence where it is negative. */
export function hum(...seconds: number[]) {
  const samples = seconds.flatMap((s) =>
    Array.from({ length: Math.abs(s) * RATE }, (_, i) =>
      s > 0 ? Math.sin(i / 3) * 0.5 : 0,
    ),
  );
  return measureVoice(Float32Array.from(samples), RATE);
}
