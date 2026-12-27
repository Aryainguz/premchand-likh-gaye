import "server-only";
import { decide } from "@/lib/sarvam";
import { STORY_IDS, type StoryId } from "@/lib/stories/catalog";
import { LINES, type Line } from "@/lib/stories/lines";
import { RECALL } from "@/lib/stories/recall";
import { knows, type Verdict } from "./memory";
import { QUESTIONS, RECALL_QUESTIONS, RECALL_STATE } from "./persona";

/** What he is about to do, and the only story and line he may use for it. */
export interface Hint {
  task: "talk" | "story" | "courage" | "grief" | "recall";
  story?: StoryId;
  line?: Line;
  happened: boolean;
  /** How well the visitor remembered the story he had asked about. */
  verdict?: Verdict;
}

export type Odds = {
  kind: Record<keyof typeof QUESTIONS.kind.criteria, number>;
  story: Record<StoryId | "none", number>;
  line: Record<string, number>;
  happened: number;
};
export type Recalled = Record<Verdict | "other", number>;

/** Better to show a helpline once too often than once too rarely. */
const DANGER = 0.3;
/** A story or a line has to fit this well before he brings it up unasked. */
const FITS = 0.45;
/** For courage, or when a story was asked for, a looser match is good enough. */
const HELPS = 0.12;
/** A story was asked for by its subject if it is this many times likelier than the next. */
const CLEARLY = 2;
/** A sad day with this much of a wish for a story in it is answered with a story. */
const WISHES = 0.25;

function best<T extends string, Not extends T>(
  odds: Record<T, number>,
  not: Not,
) {
  return (Object.entries(odds) as [T, number][])
    .filter((entry): entry is [Exclude<T, Not>, number] => entry[0] !== not)
    .reduce((top, next) => (next[1] > top[1] ? next : top));
}

/** Somebody who needs courage only hears lines that give some. */
const lifting = (odds: Odds["line"], story?: StoryId) =>
  Object.fromEntries(
    LINES.flatMap((line, i) =>
      line.lifts && (!story || line.story === story)
        ? [[String(i), odds[i] ?? 0]]
        : [],
    ),
  );

/**
 * Asked for a story about friendship, Prism is sure of one. Asked for any story, it is
 * sure of none, and he picks: more often one that Prism likes, never one they have heard.
 */
function choose(odds: Odds["story"], heard: StoryId[], chance: number) {
  const [likely, fit] = best(odds, "none");
  const others = STORY_IDS.filter((id) => id !== likely);
  const isClear = others.every((id) => fit > CLEARLY * odds[id]);
  if (isClear && fit > (heard.includes(likely) ? FITS : HELPS)) return likely;

  const fresh = STORY_IDS.filter((id) => !heard.includes(id));
  const pool = fresh.length ? fresh : STORY_IDS;
  let left = chance * pool.reduce((sum, id) => sum + odds[id], 0);
  for (const id of pool) {
    left -= odds[id];
    if (left < 0) return id;
  }
  return pool[Math.floor(chance * pool.length)];
}

/** Turns Prism's odds into what he should do, or null for somebody in danger. */
export function hintFrom(
  { kind, story, line, happened }: Odds,
  heard: StoryId[],
  chance = Math.random(),
): Hint | null {
  if (kind.danger > DANGER) return null;
  const [wish] = best(kind, "danger");
  if (wish === "grief") return { task: "grief", happened: false };
  const [likely, fit] = best(story, "none");
  const [quote, suits] = best(
    wish === "courage" ? lifting(line) : line,
    "none",
  );

  if (wish === "story" || (wish === "courage" && kind.story > WISHES)) {
    return {
      task: "story",
      story: choose(story, heard, chance),
      happened: happened > 0.5,
    };
  }
  const enough = wish === "line" ? 0 : wish === "courage" ? HELPS : FITS;
  const near = LINES[Number(quote)];
  // A line from one story must not push out another story that fits much better.
  const belongs = wish === "line" || near?.story === likely || suits > fit;
  const quoted = suits > enough && belongs ? near : undefined;
  const told = fit > (wish === "courage" ? HELPS : FITS) ? likely : undefined;
  if (wish === "courage" && told && !quoted) {
    const own = Object.entries(lifting(line, told));
    const [first] = own.sort(([, a], [, b]) => b - a);
    return {
      task: "courage",
      line: first && LINES[Number(first[0])],
      story: told,
      happened: happened > 0.5,
    };
  }
  return {
    task: wish === "courage" ? "courage" : "talk",
    line: quoted,
    // A line and a story together only fit if they belong together.
    story: quoted ? quoted.story : told,
    happened: happened > 0.5,
  };
}

/**
 * People die in these stories, so an answer about one can sound a little dangerous. It
 * never sounds this dangerous, and above it nothing else counts.
 */
const REAL_DANGER = 0.5;
/** This much of an answer has to be about the story before a little danger is let pass. */
const ABOUT_IT = 0.7;
/** "He bought a toy" also sounds a little like news. The visitor's own news sounds more so. */
const THEIR_OWN = 0.7;

/**
 * How well somebody remembered the story he asked about, or undefined if they were not
 * talking about it. A bad day or a death in the family is never a wrong answer.
 */
export function verdictFrom(
  recalled: Recalled,
  { kind, happened }: Pick<Odds, "kind" | "happened">,
) {
  const [verdict, sure] = best(recalled, "other");
  const about = recalled.right + recalled.partly + recalled.wrong;
  if (kind.danger > REAL_DANGER) return;
  if (kind.danger > DANGER && about < ABOUT_IT) return;
  const [wish] = best(kind, "danger");
  // Nor is "tell me a new one".
  if (!knows(verdict) && (wish === "grief" || wish === "story")) return;
  const isNews = happened > (about < ABOUT_IT ? 0.5 : THEIR_OWN);
  if (!knows(verdict) && isNews) return;
  return sure > recalled.other ? verdict : undefined;
}

/** What Prism reads: his question, the right answer, and what the visitor said. */
export const recallState = (story: StoryId, words: string) =>
  RECALL_STATE.replace("{ask}", RECALL[story].hi)
    .replace("{truth}", RECALL[story].truth)
    .replace("{words}", () => words);

export async function readMessage(
  words: string,
  heard: StoryId[],
  signal?: AbortSignal,
  asking?: StoryId,
): Promise<Hint | null> {
  const [odds, judged] = await Promise.all([
    decide(words, QUESTIONS, signal),
    asking && decide(recallState(asking, words), RECALL_QUESTIONS, signal),
  ]);
  const verdict = judged && verdictFrom(judged.recalled, odds);
  if (!verdict) {
    const hint = hintFrom(odds, heard);
    // The question was about this one, and he might give the ending away.
    return hint && asking && hint.story === asking
      ? { ...hint, story: undefined, line: undefined }
      : hint;
  }
  return { task: "recall", story: asking, verdict, happened: false };
}
