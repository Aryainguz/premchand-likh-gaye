import "server-only";
import { chat, SarvamError } from "@/lib/sarvam";
import { STORIES, type StoryId } from "@/lib/stories/catalog";
import type { Line } from "@/lib/stories/lines";
import { RECALL } from "@/lib/stories/recall";
import { knows, type Verdict } from "./memory";
import { persona, RECALLING, TO_ENGLISH, TWO_LINES } from "./persona";
import type { Hint } from "./read-message";
import type { Turn } from "./script";

const SYSTEM = persona("site");

const TASKS: Record<Hint["task"], string> = {
  talk: "बात",
  story: "कहानी सुनाओ",
  courage: "हिम्मत दो",
  grief: "साथ बैठो",
  recall: "याद परखो",
};

const RESULTS: Record<Verdict, string> = {
  right: "सही",
  partly: "आधा सही",
  wrong: "चूक गए",
  unsure: "याद नहीं",
};

/** Or else he comforts somebody who only wanted a story. */
const JUST_A_STORY =
  'शुरुआत: बात में सिर्फ़ कहानी माँगी गई हो, तो सीधे कहानी के नाम से शुरू करो। हौसला, उनका दिन या "आपकी बात सुनकर" मत कहो। मन उदास या थका बताया हो, तो पहले उस पर एक वाक्य।';

const DEVANAGARI = /\p{Script=Devanagari}/u;
/** Devanagari and ordinary punctuation, and nothing else: Bulbul has to read it. */
const READABLE =
  /^(?:[\p{Script=Devanagari}\d\s.,!?।…'"‘’“”%₹:;–—()-]|\u200c|\u200d)+$/u;
/** The names of his makers and his home may stay in English. */
const NAMES = /Sarvam|AI|Mac/g;

/** Sorts the lines by their label, or by their letters where the writer forgot it. */
export function parseAnswer(text: string) {
  const labelled: string[] = [];
  const hindi: string[] = [];
  const english: string[] = [];
  for (const raw of text.replaceAll("*", "").split("\n")) {
    const line = raw.trim();
    const said = line.match(/^(Hindi|हिंदी|English)\s*:\s*(.*)$/);
    if (said) (said[1] === "English" ? english : labelled).push(said[2]);
    else if (DEVANAGARI.test(line)) hindi.push(line);
    else if (line) english.push(line);
  }
  const spoken = labelled.at(-1) ?? hindi.join(" ");
  const readable =
    DEVANAGARI.test(spoken) && READABLE.test(spoken.replace(NAMES, ""));
  return readable ? { hindi: spoken, english: english.at(-1) ?? "" } : null;
}

const QUOTING =
  /(?:मुंशी|प्रेमचंद)(?: जी)?(?:(?: ने| तो| भी| ही| पहले)* (?:लिखा (?:है|था)|लिख गए|लिखते (?:हैं|थे)|कहा (?:है|था)|कह गए|कहते (?:हैं|थे))| की(?: यह| वह| एक)? पंक्ति)/;
const withoutEnd = (text: string) => text.replace(/[।!?\s]+$/, "");

export const quotes = (hindi: string, line?: Line) =>
  line !== undefined && hindi.includes(withoutEnd(line.hi));

/** He is a puppet, and must not say that he is the man himself. */
const PRETENDING = /मैं (?:ही )?(?:मुंशी )?प्रेमचंद(?: ही)? हूँ/;

/** He may say "Munshi ji wrote" only in front of words that Munshi ji wrote. */
export const isHonest = (hindi: string, line?: Line) =>
  !PRETENDING.test(hindi) && (!QUOTING.test(hindi) || quotes(hindi, line));

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\u093c/g, "")
    .replace(/-/g, " ");

/**
 * A story out of nowhere is confusing. He has to say which one it is, and why it came
 * to his mind, before he is halfway through.
 */
export function introduces(hindi: string, title: string) {
  const at = plain(hindi).indexOf(plain(title));
  return at >= 0 && at < plain(hindi).length / 2;
}

/** The first half of a story. He cannot give away an ending he was not told. */
export function openingOf(brief: string) {
  const sentences = brief.split(/(?<=।)\s+/);
  return sentences.slice(0, Math.ceil(sentences.length / 2)).join(" ");
}

/** His Hindi is good, so only the translation is asked for. Without it he still speaks. */
async function inEnglish(hindi: string, signal?: AbortSignal) {
  const ask = [
    { role: "system" as const, content: TO_ENGLISH },
    { role: "user" as const, content: hindi },
  ];
  try {
    const english = (await chat(ask, LONGEST, signal)).trim();
    return DEVANAGARI.test(english)
      ? ""
      : english.replace(/^English\s*:\s*/, "").replace(/\s+/g, " ");
  } catch (error) {
    if (signal?.aborted) throw error;
    return "";
  }
}

const TRIES = 3;
/** Tokens. A story of fifty words, in two languages, needs most of them. */
const LONGEST = 520;
/** Words. Beyond this he has started to repeat himself. */
const RAMBLING = 130;

/** Whoever has forgotten gets a hint. The writer cannot give away what it is not told. */
function recalling(story: StoryId, verdict: Verdict) {
  const { hi, truth, hint, thought } = RECALL[story];
  return [
    `सवाल: ${hi}`,
    `नतीजा: ${RESULTS[verdict]}`,
    ...(knows(verdict)
      ? [`सही जवाब: ${truth}`, `सोचने की बात: ${thought}`]
      : [`इशारा: ${hint}`]),
  ];
}

/** 105B sometimes uses the wrong letters, or makes up a quotation. Then it tries again. */
export async function writeAnswer(
  words: string,
  { task, story, line, happened, verdict }: Hint,
  past: Turn[],
  signal?: AbortSignal,
) {
  const told = story && STORIES[story];
  const open = task === "story" || (verdict && !knows(verdict));
  const brief = told && (open ? openingOf(told.brief) : told.brief);
  const letter = [
    `काम: ${TASKS[task]}`,
    `कहानी: ${told ? `${told.title} (${told.year}): ${brief}` : "नहीं"}`,
    ...(told && task === "story"
      ? [`हौसला: ${told.heart}`, `किस बारे में: ${told.about}`]
      : []),
    ...(story && verdict ? recalling(story, verdict) : []),
    `पंक्ति: ${line?.hi ?? "नहीं"}`,
    `बात: ${words}`,
    ...(task === "story" && !happened ? [JUST_A_STORY] : []),
    TWO_LINES,
  ].join("\n");
  const messages = [
    {
      role: "system" as const,
      content: verdict ? `${SYSTEM}\n\n${RECALLING}` : SYSTEM,
    },
    ...past.map(({ role, text }) => ({ role, content: text })),
    { role: "user" as const, content: letter },
  ];
  let spare: ReturnType<typeof parseAnswer> = null;
  for (let tries = 0; tries < TRIES; tries++) {
    const answer = parseAnswer(await chat(messages, LONGEST, signal));
    if (!answer || !isHonest(answer.hindi, line)) continue;
    if (answer.hindi.split(" ").length > RAMBLING) continue;
    // Without the name of the story it is worth another try, but not silence.
    spare ??= answer;
    if (task !== "story" || !told || introduces(answer.hindi, told.title)) {
      spare = answer;
      break;
    }
  }
  if (!spare)
    throw new SarvamError(502, "105B wrote nothing that may be said aloud");
  const english = spare.english || (await inEnglish(spare.hindi, signal));
  return { ...spare, english };
}
