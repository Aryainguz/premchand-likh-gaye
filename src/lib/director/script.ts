import type { Mood, Place, Prop, Role } from "@/lib/reel/vocabulary";
import type { StoryId } from "@/lib/stories/catalog";

/** Which voice says a line: the storyteller, or the visitor's own puppet. */
export type Speaker = "narrator" | "hero";

/** The four things that are said, in order. The film plays around the third. */
export const PARTS = ["day", "bridge", "aside", "ending"] as const;
export type Part = (typeof PARTS)[number];

export const SPEAKER: Record<Part, Speaker> = {
  day: "hero",
  bridge: "narrator",
  aside: "hero",
  ending: "narrator",
};

/** Everything the theatre needs to stage one visitor's reel. */
export interface ReelScript {
  story: StoryId;
  /** How close each story came, best first, 0 to 1. */
  matches: { story: StoryId; share: number }[];
  title: string;
  tender: boolean;
  scene: {
    place: Place;
    hero: Role;
    other: Role | "nobody";
    prop: Prop;
    mood: Mood;
  };
  lines: {
    /** What happened, then the turn on it. */
    day: [string, string];
    bridge: string;
    aside: string;
    ending: string;
  };
}

export type StopReason = "danger" | "unclear" | "busy" | "failed";

/** What `/api/reel` sends, one JSON object per line. */
export type ReelEvent =
  | { type: "script"; script: ReelScript }
  | { type: "voice"; part: Part; audio: string }
  /** The day could not be made into a reel, and the page should say why. */
  | { type: "stop"; reason: StopReason };
