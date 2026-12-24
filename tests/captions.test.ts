import { describe, expect, it } from "vitest";
import { splitPhrases, timeCaptions } from "@/lib/reel/captions";
import { ANGLES } from "@/lib/stories/angles";
import { hum } from "./voices";

describe("splitPhrases", () => {
  it("breaks where a speaker would breathe", () => {
    expect(splitPhrases("सैलरी आई, किराया ले गया। सुबह हो गई।")).toEqual([
      "सैलरी आई,",
      "किराया ले गया।",
      "सुबह हो गई।",
    ]);
  });

  it("does not leave one word alone on the screen", () => {
    expect(splitPhrases("भाई, मुझे भी दे दो।")).toEqual(["भाई, मुझे भी दे दो।"]);
  });

  it("keeps every word of every line we wrote, in phrases that fit", () => {
    for (const { bridge, aside, ending } of Object.values(ANGLES)) {
      for (const line of [bridge, aside, ending]) {
        const phrases = splitPhrases(line);
        expect(phrases.join(" ")).toBe(line.replace(/\s+/g, " ").trim());
        for (const phrase of phrases) {
          expect(phrase.split(" ").length).toBeLessThanOrEqual(6);
        }
      }
    }
  });
});

describe("timeCaptions", () => {
  it("changes the caption in the rest between two phrases", () => {
    const voice = hum(-0.2, 1, -0.3, 1.2, -0.3);
    const [first, second] = timeCaptions("सैलरी आई थी, किराया ले गया।", voice);
    expect(first.from).toBeCloseTo(0.2, 1);
    expect(first.to).toBeGreaterThan(1.2);
    expect(first.to).toBeLessThan(1.5);
    expect(second.from).toBe(first.to);
  });

  it("always moves forward, even when the voice never rests", () => {
    const captions = timeCaptions(
      "आज सुबह बस छूट गई, फिर बारिश हुई, फिर छाता टूट गया, और बॉस ने देख लिया।",
      hum(4),
    );
    for (const { from, to } of captions) expect(to).toBeGreaterThan(from);
  });
});
