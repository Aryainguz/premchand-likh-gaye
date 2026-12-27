import { expect, it } from "vitest";
import {
  AHEAD,
  CAREFULLY,
  day,
  EXPLAINING,
  LATER,
  OPENING,
  READER,
  TRUTH,
} from "@/lib/munshi/companion";
import {
  persona,
  QUESTIONS,
  RECALL_QUESTIONS,
  RECALL_STATE,
  RECALLING,
  TO_ENGLISH,
  TO_HINDI,
  TWO_LINES,
} from "@/lib/munshi/persona";
import { STORY_IDS } from "@/lib/stories/catalog";
import { LINES } from "@/lib/stories/lines";
import { RECALL } from "@/lib/stories/recall";
import books from "../mac/Sources/MunshiJi/Resources/books.json";
import character from "../mac/Sources/MunshiJi/Resources/persona.json";
import quotes from "../mac/Sources/MunshiJi/Resources/quotes.json";
import stories from "../mac/Sources/MunshiJi/Resources/stories.json";

/** The app carries copies. After a change here, `pnpm mascot` brings them up to date. */
it("Munshi ji is the same on the Mac as on the website", () => {
  expect(character).toEqual({
    system: persona("mac"),
    recalling: RECALLING,
    twoLines: TWO_LINES,
    toEnglish: TO_ENGLISH,
    toHindi: TO_HINDI,
    questions: QUESTIONS,
    recallQuestions: RECALL_QUESTIONS,
    recallState: RECALL_STATE,
    ahead: AHEAD,
    day: day(books.map(({ title }) => title)),
    reader: READER,
    opening: OPENING,
    explaining: EXPLAINING,
    carefully: CAREFULLY,
    later: LATER,
    truth: TRUTH,
  });
  expect(quotes).toEqual(LINES);
  expect(stories.map(({ id }) => id)).toEqual(STORY_IDS);
  expect(stories.map(({ recall }) => recall)).toEqual(
    STORY_IDS.map((id) => RECALL[id]),
  );
});
