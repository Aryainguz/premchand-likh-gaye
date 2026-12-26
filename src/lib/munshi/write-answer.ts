import "server-only";
import { chat, SarvamError } from "@/lib/sarvam";
import { STORIES } from "@/lib/stories/catalog";
import type { Line } from "@/lib/stories/lines";
import { persona } from "./persona";
import type { Hint } from "./read-message";
import type { Turn } from "./script";

const SYSTEM = persona("site");

const TASKS: Record<Hint["task"], string> = {
  talk: "बात",
  story: "कहानी सुनाओ",
  courage: "हिम्मत दो",
  grief: "साथ बैठो",
};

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

const TRIES = 3;
/** Tokens. A story of fifty words, in two languages, needs most of them. */
const LONGEST = 520;
/** Words. Beyond this he has started to repeat himself. */
const RAMBLING = 130;

/** 105B sometimes uses the wrong letters, or makes up a quotation. Then it tries again. */
export async function writeAnswer(
  words: string,
  { task, story, line }: Hint,
  past: Turn[],
  signal?: AbortSignal,
) {
  const told = story && STORIES[story];
  const brief = told && (task === "story" ? openingOf(told.brief) : told.brief);
  const letter = [
    `काम: ${TASKS[task]}`,
    `कहानी: ${told ? `${told.title} (${told.year}): ${brief}` : "नहीं"}`,
    ...(told && task === "story"
      ? [`हौसला: ${told.heart}`, `किस बारे में: ${told.about}`]
      : []),
    `पंक्ति: ${line?.hi ?? "नहीं"}`,
    `बात: ${words}`,
  ].join("\n");
  const messages = [
    { role: "system" as const, content: SYSTEM },
    ...past.map(({ role, text }) => ({ role, content: text })),
    { role: "user" as const, content: letter },
  ];
  let spare: ReturnType<typeof parseAnswer> = null;
  for (let tries = 0; tries < TRIES; tries++) {
    const answer = parseAnswer(await chat(messages, LONGEST, signal));
    if (!answer || !isHonest(answer.hindi, line)) continue;
    if (answer.hindi.split(" ").length > RAMBLING) continue;
    // Without the English, or the name of the story, it is worth another try, but not silence.
    const whole =
      answer.english &&
      (task !== "story" || !told || introduces(answer.hindi, told.title));
    if (whole) return answer;
    spare ??= answer;
  }
  if (spare) return spare;
  throw new SarvamError(502, "105B wrote nothing that may be said aloud");
}
