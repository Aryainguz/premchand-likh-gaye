import { STORY_IDS, type StoryId } from "@/lib/stories/catalog";
import type { Line } from "@/lib/stories/lines";
import type { Verdict } from "./memory";

/** The shortest and the longest thing one can say to him. */
export const WORDS_LIMIT = { min: 2, max: 400 } as const;

/** How many messages back he remembers, his own included. */
export const MEMORY = 6;

/** One thing said, by the visitor or by him. */
export interface Turn {
  role: "user" | "assistant";
  text: string;
}

/** What he says, and what the page can offer under it. */
export interface Answer {
  hindi: string;
  english: string;
  /** The story he brought up. */
  story?: StoryId;
  /** The sentence of Premchand's that he quoted. */
  line?: Line;
  /** The visitor told him about their day, so a reel can be made of it. */
  happened: boolean;
  /** He told the story, and did not only mention it. He will ask about it tomorrow. */
  told: boolean;
  /** The visitor had just answered his question about the story. */
  verdict?: Verdict;
}

/** Why he does not answer. `danger` shows a helpline instead. */
export type Silence = "danger" | "busy" | "failed";

/** What `/api/talk` sends, one JSON object per line. */
export type TalkEvent =
  | { type: "answer"; answer: Answer }
  | { type: "voice"; audio: string }
  | { type: "stop"; reason: Silence };

const ROLES = new Set<unknown>(["user", "assistant"]);
const KNOWN = new Set<unknown>(STORY_IDS);

const tidy = (text: unknown) =>
  typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";

/** A message from a request body, or null if there is nothing to answer. */
export function cleanMessage(body: unknown) {
  if (typeof body !== "object" || body === null) return null;
  const { words, past, heard, asking } = body as Record<string, unknown>;
  const said = tidy(words);
  if (said.length < WORDS_LIMIT.min || said.length > WORDS_LIMIT.max)
    return null;
  const turns = (Array.isArray(past) ? past : [])
    .filter((turn) => ROLES.has(turn?.role) && tidy(turn.text))
    .slice(-MEMORY)
    .map(({ role, text }) => ({
      role,
      text: tidy(text).slice(0, WORDS_LIMIT.max),
    })) as Turn[];
  const stories = (Array.isArray(heard) ? heard : []).filter((id) =>
    KNOWN.has(id),
  ) as StoryId[];
  return {
    words: said,
    past: turns,
    heard: stories,
    asking: KNOWN.has(asking) ? (asking as StoryId) : undefined,
  };
}
