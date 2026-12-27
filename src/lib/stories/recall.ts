import type { StoryId } from "./catalog";
import questions from "./recall.json";

/** What he asks about a story the next day: always the part he had left open. */
export interface Recall {
  hi: string;
  en: string;
  /** The answer, as the story has it. Prism and 105B see it, the visitor does not. */
  truth: string;
  /** For somebody who has forgotten. It does not give the answer away. */
  hint: string;
  /** What to take home from it, for somebody who remembers. */
  thought: string;
}

export const RECALL: Record<StoryId, Recall> = questions;

/** Bulbul has read every question once, so being asked costs nothing. */
export const askedAloud = (story: StoryId) => `/asks/${story}.mp3`;
