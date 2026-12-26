import "server-only";
import { chat } from "@/lib/sarvam";
import { TO_HINDI } from "./persona";

/** Letters that are neither Devanagari nor English: ಕನ್ನಡ, தமிழ், বাংলা, اردو and so on. */
const OTHER_LETTERS =
  /(?![\p{Script=Devanagari}\p{Script=Latin}])\p{Alphabetic}/u;
const DEVANAGARI = /\p{Script=Devanagari}/u;

/** Tokens, for the longest message he takes. */
const LONGEST = 400;

export const needsHindi = (words: string) => OTHER_LETTERS.test(words);

/**
 * He is written in Hindi, and asked something in Kannada he would answer in Kannada,
 * which his Hindi voice cannot read. So 105B puts the message into Hindi first. It takes
 * a tenth of a second. If it fails he still has the visitor's own words to go by.
 */
export async function inHindi(words: string, signal?: AbortSignal) {
  if (!needsHindi(words)) return words;
  const ask = [
    { role: "system" as const, content: TO_HINDI },
    { role: "user" as const, content: words },
  ];
  try {
    const hindi = (await chat(ask, LONGEST, signal)).trim();
    return DEVANAGARI.test(hindi) && !needsHindi(hindi) ? hindi : words;
  } catch (error) {
    if (signal?.aborted) throw error;
    return words;
  }
}
