import { describe, expect, it } from "vitest";
import { ANGLE_IDS, ANGLES, inflect } from "@/lib/stories/angles";
import { STORY_IDS, storyBySlug } from "@/lib/stories/catalog";

describe("the hand-written lines", () => {
  it("give every story at least three ways in", () => {
    for (const story of STORY_IDS) {
      const ways = ANGLE_IDS.filter((id) => ANGLES[id].story === story);
      expect(ways.length, story).toBeGreaterThanOrEqual(3);
      expect(ways.every((id) => id.startsWith(`${story}.`))).toBe(true);
    }
  });

  it("are short enough to say in one breath", () => {
    for (const id of ANGLE_IDS) {
      const { bridge, aside, ending } = ANGLES[id];
      for (const line of [bridge, inflect(aside, true), ending]) {
        expect(line.split(" ").length, line).toBeLessThanOrEqual(22);
      }
    }
  });

  it("are written in Devanagari only", () => {
    for (const id of ANGLE_IDS) {
      const { title, bridge, aside, ending } = ANGLES[id];
      expect(`${title}${bridge}${aside}${ending}`).not.toMatch(/[a-z]/i);
    }
  });
});

describe("inflect", () => {
  it("follows the puppet that is speaking", () => {
    const line = "मैं {होता|होती}, तो गिन {लेता|लेती}।";
    expect(inflect(line, false)).toBe("मैं होता, तो गिन लेता।");
    expect(inflect(line, true)).toBe("मैं होती, तो गिन लेती।");
  });
});

it("finds a story by the last part of its address", () => {
  expect(storyBySlug("idgah")?.id).toBe("idgah");
  expect(storyBySlug("gaban")).toBeUndefined();
});
