import { describe, expect, it } from "vitest";
import { playTune } from "@/lib/reel/music";

describe("playTune", () => {
  it.each(["light", "soft"] as const)("fits a %s tune exactly", (name) => {
    const tune = playTune(name, 3, 8000);
    expect(tune.length).toBe(24000);
    const peak = tune.reduce((top, s) => Math.max(top, Math.abs(s)), 0);
    expect(peak).toBeGreaterThan(0.05);
    expect(peak).toBeLessThan(1);
    expect(Math.abs(tune[tune.length - 1])).toBeLessThan(0.01);
  });
});
