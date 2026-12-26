import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { STORIES, type StoryId } from "./catalog";
import { HARD_WORDS } from "./hard-words";

/** Part of a paragraph: plain text, or a word that needs explaining. */
export type Span = string | { word: string; meaning: string };

export interface Paragraph {
  /** Its place in the story. */
  id: number;
  spans: Span[];
  /** The film stops for the visitor at this point of the story. */
  stop: boolean;
}

export interface StoryText {
  parts: Paragraph[][];
  /** How long it takes to read. */
  minutes: number;
}

/** Where in Premchand's own text each film stops. */
export const STOPS: Record<StoryId, string> = {
  poos: "पूस की अँधेरी रात!",
  idgah: "अभागे के पास तीन पैसे हैं",
  kaki: "आहा! कैसी सुगंधि है?",
  bhai: "इतिहास में रावण का हाल",
  daroga: "चालीस लाख पर भी असंभव है",
  bail: "अब तो नहीं सहा जाता, हीरा",
  nasha: "एक दिन सचमुच यही बात हो गई",
  panch: "अलगू ने फैसला सुनाया",
  shatranj: "होगा, यह लीजिये शह",
  gehun: "कब गेहूँ लिये थे",
  pariksha: "मदद माँगने का साहस न हुआ",
  beti: "या तो वही घर में रहेगा",
  gulli: "न लगी होगी",
  mantra: "आज चैन की नींद सोऊँगा",
};

const WORDS_A_MINUTE = 190;
const LETTER = "[\\u0900-\\u0963\\u0970-\\u097F]";

/** Cuts a paragraph at the hard words that have not been explained yet. */
export function explain(
  paragraph: string,
  meanings: Map<string, string>,
): Span[] {
  const found = [...meanings.keys()]
    .map((word) => ({
      word,
      at: paragraph.search(RegExp(`(?<!${LETTER})${word}(?!${LETTER})`)),
    }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at);

  const spans: Span[] = [];
  let from = 0;
  for (const { word, at } of found) {
    spans.push(paragraph.slice(from, at), {
      word,
      meaning: meanings.get(word) ?? "",
    });
    meanings.delete(word);
    from = at + word.length;
  }
  return [...spans, paragraph.slice(from)].filter((span) => span !== "");
}

export function readStory(id: StoryId): StoryText {
  const file = join(
    process.cwd(),
    "content/stories",
    `${STORIES[id].slug}.txt`,
  );
  const text = readFileSync(file, "utf8").trim();
  const meanings = new Map(Object.entries(HARD_WORDS[id]));
  let count = 0;
  const parts = text.split(/\n\n#\n\n/).map((part) =>
    part.split("\n\n").map((paragraph) => ({
      id: count++,
      spans: explain(paragraph, meanings),
      stop: paragraph.includes(STOPS[id]),
    })),
  );
  return {
    parts,
    minutes: Math.round(text.split(/\s+/).length / WORDS_A_MINUTE),
  };
}
