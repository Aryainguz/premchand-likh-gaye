import "server-only";
import { decide, embed } from "@/lib/sarvam";
import { search } from "./search";
import type { Passage } from "./shelf";

/** What to look for, in the words of 105B. */
export interface Wish {
  /** Who it is, what happened and how it feels. */
  situation: string;
  /** The stories it reminds him of, by title. He may be wrong: Prism decides. */
  stories?: string[];
}

const NONE = "none";
/** Prism reads this many passages, a few at a time, and then the best of each few. */
const CANDIDATES = 40;
const TOGETHER = 10;
const FROM_EACH = 2;
/** Below this he says that he has no page for it. A page that does not fit is worse. */
const SURE = 0.15;

/** Somebody who wants to give up was read pages about giving up, until this said not to. */
const PICK =
  'प्रेमचंद का कौन सा अंश पढ़कर इसे लगेगा कि "यह तो बिल्कुल मेरी ही बात है"? मुख्य इंसान के वही हालात और वही मन हो। सिर्फ़ एक जैसे शब्द होना काफ़ी नहीं। पर जो हार गया हो या सब छोड़ देना चाहता हो, उसके लिए वह अंश चुनो जहाँ ऐसे ही टूटे हुए को कोई हिम्मत दिलाता है या कोई फिर से ज़ोर लगाता है। वह अंश कभी नहीं, जहाँ इंसान हार मानकर रह जाता है।';

interface Judged {
  passage: Passage;
  sure: number;
}

/** How well each passage fits, best first. Those that fit worse than none are left out. */
async function judge(
  situation: string,
  passages: Passage[],
  signal?: AbortSignal,
): Promise<Judged[]> {
  const criteria: Record<string, string> = Object.fromEntries(
    passages.map(({ story, text }, i) => [
      String(i),
      `(${story}) ${text.slice(0, 700)}`,
    ]),
  );
  criteria[NONE] = "इनमें से कोई भी इस इंसान की बात से नहीं मिलता";
  const { page } = await decide(
    `इस इंसान ने अपने दिन के बारे में कहा: ${situation}`,
    { page: { type: "choice", instructions: PICK, criteria } },
    signal,
  );
  const odds = page as Record<string, number>;
  return passages
    .map((passage, i) => ({ passage, sure: odds[i] ?? 0 }))
    .sort((a, b) => b.sure - a.sure);
}

/** The page Premchand already wrote about this, or nothing if there is none. */
export async function findPage(
  { situation, stories = [] }: Wish,
  signal?: AbortSignal,
): Promise<Passage | undefined> {
  const [meaning] = await embed(
    [`task: search result | query: ${situation}`],
    signal,
  );
  const found = await search({ meaning, stories }, CANDIDATES, signal);
  const groups = Array.from(
    { length: Math.ceil(found.length / TOGETHER) },
    (_, i) =>
      found.filter((_, n) => n % Math.ceil(found.length / TOGETHER) === i),
  );
  const firsts = await Promise.all(
    groups.map((group) => judge(situation, group, signal)),
  );
  const [best] = await judge(
    situation,
    firsts.flatMap((group) =>
      group.slice(0, FROM_EACH).map(({ passage }) => passage),
    ),
    signal,
  );
  return best && best.sure >= SURE ? best.passage : undefined;
}
