import "server-only";
import { decide } from "@/lib/sarvam";
import { STORY_IDS, type StoryId } from "@/lib/stories/catalog";
import { LINES, type Line } from "@/lib/stories/lines";
import { QUESTIONS } from "./persona";

/** What he is about to do, and the only story and line he may use for it. */
export interface Hint {
  task: "talk" | "story" | "courage" | "grief";
  story?: StoryId;
  line?: Line;
  happened: boolean;
}

export type Odds = {
  kind: Record<keyof typeof QUESTIONS.kind.criteria, number>;
  story: Record<StoryId | "none", number>;
  line: Record<string, number>;
  happened: number;
};

/** Better to show a helpline once too often than once too rarely. */
const DANGER = 0.3;
/** A story or a line has to fit this well before he brings it up unasked. */
const FITS = 0.45;
/** For courage, or when a story was asked for, a looser match is good enough. */
const HELPS = 0.12;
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
    // Nobody wants the same story twice; "tell me one" may be any of the others.
    const fresh = STORY_IDS.filter((id) => !heard.includes(id));
    const pool = fresh.length ? fresh : STORY_IDS;
    const any = pool[Math.floor(chance * pool.length)];
    const enough = heard.includes(likely) ? FITS : HELPS;
    return {
      task: "story",
      story: fit > enough ? likely : any,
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

export async function readMessage(
  words: string,
  heard: StoryId[],
  signal?: AbortSignal,
) {
  return hintFrom(await decide(words, QUESTIONS, signal), heard);
}
