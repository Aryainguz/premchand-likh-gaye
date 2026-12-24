import { describe, expect, it } from "vitest";
import { drum, evenOut, lay, mixReel, score } from "@/lib/reel/sound";
import { buildTimeline } from "@/lib/reel/timeline";
import { measureVoice } from "@/lib/reel/voice";

const RATE = 8000;
const tone = (seconds: number, loud: number) =>
  Float32Array.from(
    { length: seconds * RATE },
    (_, i) => Math.sin(i / 3) * loud,
  );
const power = (samples: Float32Array) =>
  Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);

describe("evenOut", () => {
  it("brings a quiet and a loud voice to the same level", () => {
    const [quiet, loud] = [evenOut(tone(1, 0.1)), evenOut(tone(1, 0.8))];
    expect(power(quiet)).toBeCloseTo(power(loud), 1);
  });

  it("leaves silence alone", () => {
    expect(power(evenOut(new Float32Array(100)))).toBe(0);
  });
});

describe("lay", () => {
  it("never writes outside the mix", () => {
    const mix = new Float32Array(RATE);
    lay(mix, tone(1, 0.5), RATE, 0.5);
    lay(mix, tone(1, 0.5), RATE, -0.5);
    expect(mix.length).toBe(RATE);
    expect(mix.every(Number.isFinite)).toBe(true);
  });
});

describe("score", () => {
  it("plays the music lower while somebody is speaking", () => {
    const music = tone(2, 0.1);
    const alone = new Float32Array(2 * RATE);
    score(alone, music, RATE, 0);
    const spoken = tone(2, 0.5);
    const under = spoken.slice();
    score(under, music, RATE, 0);
    const added = under.map((s, i) => s - spoken[i]);
    expect(power(added.subarray(RATE))).toBeLessThan(
      power(alone.subarray(RATE)) / 2,
    );
  });
});

describe("mixReel", () => {
  const recording = tone(1, 0.5);
  const voice = measureVoice(recording, RATE);
  const timeline = buildTimeline(
    {
      lines: {
        day: ["आज सैलरी आई।", "चली गई।"],
        bridge: "हल्कू के साथ भी यही हुआ।",
        aside: "ये तो मैं हूँ!",
        ending: "नींद तो आएगी।",
      },
    },
    { day: voice, bridge: voice, aside: voice, ending: voice },
    { duration: 6, pauseAt: 2 },
  );
  const voices = {
    day: recording,
    bridge: recording,
    aside: recording,
    ending: recording,
  };

  it.each([
    true,
    false,
  ])("fills the reel and never clips (tender: %s)", (tender) => {
    const film = tone(6, 0.4);
    const mix = mixReel(timeline, { voices, film, tender }, RATE);
    expect(mix.length).toBe(Math.ceil(timeline.duration * RATE));
    expect(mix.every((s) => Math.abs(s) < 1)).toBe(true);
    for (const { start, end } of timeline.scenes) {
      const part = mix.subarray(start * RATE, end * RATE);
      expect(power(part)).toBeGreaterThan(0.01);
    }
  });
});

describe("drum", () => {
  it("starts and ends in silence", () => {
    const hit = drum(RATE);
    expect(hit[0]).toBe(0);
    expect(Math.abs(hit[hit.length - 1])).toBeLessThan(0.02);
  });
});
