import { expect, it } from "vitest";
import { persona, QUESTIONS, TO_HINDI } from "@/lib/munshi/persona";
import { STORY_IDS } from "@/lib/stories/catalog";
import { LINES } from "@/lib/stories/lines";
import character from "../mac/Sources/MunshiJi/Resources/persona.json";
import quotes from "../mac/Sources/MunshiJi/Resources/quotes.json";
import stories from "../mac/Sources/MunshiJi/Resources/stories.json";

/** The app carries copies. After a change here, `pnpm mascot` brings them up to date. */
it("Munshi ji is the same on the Mac as on the website", () => {
  expect(character).toEqual({
    system: persona("mac"),
    toHindi: TO_HINDI,
    questions: QUESTIONS,
  });
  expect(quotes).toEqual(LINES);
  expect(stories.map(({ id }) => id)).toEqual(STORY_IDS);
});
