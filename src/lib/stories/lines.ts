import type { StoryId } from "./catalog";
import quotes from "./lines.json";

/** One sentence of Premchand's, word for word as it stands in the story. */
export interface Line {
  story: StoryId;
  hi: string;
  en: string;
  /** It gives heart, so he may say it to somebody who is tired. */
  lifts?: true;
}

export const LINES = quotes as Line[];

/** Bulbul has read every line once, so hearing one costs nothing. */
export const voiceOf = (line: Line) => `/lines/${LINES.indexOf(line)}.mp3`;

/** The same line for everyone on one day, and another tomorrow. */
export const lineFor = (day: Date) =>
  LINES[Math.floor(day.getTime() / 86_400_000) % LINES.length];
