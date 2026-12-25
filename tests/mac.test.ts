import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { STORIES, type StoryId } from "@/lib/stories/catalog";
import quotes from "../mac/Sources/MunshiJi/Resources/quotes.json";

it.each(quotes)("Munshi ji on the Mac quotes his own words: $hi", (quote) => {
  const { slug } = STORIES[quote.story as StoryId];
  expect(readFileSync(`content/stories/${slug}.txt`, "utf8")).toContain(
    quote.hi,
  );
});
