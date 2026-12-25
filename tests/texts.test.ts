import { describe, expect, it } from "vitest";
import { STORY_IDS } from "@/lib/stories/catalog";
import { HARD_WORDS } from "@/lib/stories/hard-words";
import { explain, readStory } from "@/lib/stories/text";

describe.each(STORY_IDS)("the full text of %s", (id) => {
  const { parts, minutes } = readStory(id);
  const paragraphs = parts.flat();

  it("is a whole story", () => {
    expect(paragraphs.length).toBeGreaterThan(10);
    expect(minutes).toBeGreaterThan(5);
  });

  it("stops where its film stops, once", () => {
    expect(paragraphs.filter(({ stop }) => stop)).toHaveLength(1);
  });

  it("explains every hard word, once", () => {
    const explained = paragraphs
      .flatMap(({ spans }) => spans)
      .flatMap((span) => (typeof span === "string" ? [] : [span.word]));
    expect(explained.sort()).toEqual(Object.keys(HARD_WORDS[id]).sort());
  });

  it("holds nothing but Hindi and its punctuation", () => {
    const text = paragraphs
      .flatMap(({ spans }) => spans)
      .map((span) => (typeof span === "string" ? span : span.word))
      .join(" ")
      .replace("What an idiot you are, Bir!", "");
    expect(text.match(/[^\u0900-\u097F\s,!?;:.…()‘’—-]/g)).toBeNull();
  });
});

describe("explain", () => {
  it("only cuts at whole words, in the order they are read", () => {
    const meanings = new Map([
      ["हार", "खेत"],
      ["ऊख", "गन्ना"],
    ]);
    expect(explain("आहार नहीं, ऊख हार में।", meanings)).toEqual([
      "आहार नहीं, ",
      { word: "ऊख", meaning: "गन्ना" },
      " ",
      { word: "हार", meaning: "खेत" },
      " में।",
    ]);
    expect(meanings.size).toBe(0);
  });
});
