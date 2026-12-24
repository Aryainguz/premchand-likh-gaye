import { restsOf, spokenRange, type Voice } from "./voice";

export interface Caption {
  text: string;
  from: number;
  to: number;
}

const MAX_WORDS = 5;
const MAX_LETTERS = 26;
/** How far a phrase may be moved to begin exactly after a rest in the voice. */
const REACH = 0.4;

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean);
const fits = (text: string) =>
  wordsIn(text).length <= MAX_WORDS && text.length <= MAX_LETTERS;

/** Breaks a line where a speaker would breathe, into phrases short enough to read at a glance. */
export function splitPhrases(line: string) {
  const phrases: string[] = [];
  for (const clause of joinShort(line.split(/(?<=[,।!?])\s+/))) {
    const words = wordsIn(clause);
    const parts = Math.max(
      Math.ceil(words.length / MAX_WORDS),
      Math.ceil(clause.length / MAX_LETTERS),
    );
    // Even parts read better than a full one followed by a single left-over word.
    let taken = 0;
    for (let part = 1; part <= Math.min(parts, words.length); part++) {
      const upTo = Math.round((words.length * part) / parts);
      if (upTo > taken) phrases.push(words.slice(taken, upTo).join(" "));
      taken = upTo;
    }
  }
  return phrases;
}

/** A lone word flashes by too fast to read, so it joins the clause after it. */
function joinShort(clauses: string[]) {
  const joined: string[] = [];
  for (const clause of clauses) {
    const last = joined[joined.length - 1];
    const both = `${last} ${clause}`;
    const short = last && wordsIn(last).length < 2 && !/[।!?]$/.test(last);
    if (short && fits(both)) joined[joined.length - 1] = both;
    else joined.push(clause);
  }
  return joined;
}

/** Roughly how long a phrase takes to say: one for each Devanagari syllable. */
const weight = (phrase: string) =>
  phrase.replace(/[^\u0904-\u0939\u0958-\u0961a-z0-9]|(?:.\u094D)/gi, "")
    .length || 1;

/**
 * Bulbul returns no word times, so they are worked out from the sound itself:
 * share the line out by syllables, then move each cut to the nearest rest.
 */
export function timeCaptions(line: string, voice: Voice): Caption[] {
  const phrases = splitPhrases(line);
  const [from, to] = spokenRange(voice);
  const rests = restsOf(voice);
  const total = phrases.reduce((sum, phrase) => sum + weight(phrase), 0);

  const cuts = [from];
  let said = 0;
  for (const phrase of phrases.slice(0, -1)) {
    said += weight(phrase);
    const guess = from + ((to - from) * said) / total;
    const rest = rests
      .filter((t) => t > cuts[cuts.length - 1] + 0.15)
      .sort((a, b) => Math.abs(a - guess) - Math.abs(b - guess))[0];
    const near = rest !== undefined && Math.abs(rest - guess) <= REACH;
    cuts.push(near ? rest : Math.max(guess, cuts[cuts.length - 1] + 0.1));
  }
  return phrases.map((text, i) => ({
    text,
    from: cuts[i],
    to: cuts[i + 1] ?? Math.min(to + 0.2, voice.duration),
  }));
}
