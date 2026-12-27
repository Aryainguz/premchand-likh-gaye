import type { StoryId } from "@/lib/stories/catalog";

/**
 * Which stories he told somebody, and when he asks about them again. Something is kept
 * best if it is recalled just before it would be forgotten, so the pauses grow longer.
 * The same rules as `Memory` in mac/Sources/MunshiJi/Memory.swift.
 */
export interface Told {
  story: StoryId;
  /** How often it has been remembered. */
  right: number;
  /** The day on which he asks again, or null once it is safely kept. */
  due: number | null;
}

/** How an answer to his question went. */
export type Verdict = "right" | "partly" | "wrong" | "unsure";

/** Days until he asks for the first, second and third time. */
export const PAUSES = [1, 3, 7] as const;

/** Days are counted by the visitor's own clock: "tomorrow" begins at their midnight. */
export const dayOf = (now: Date) =>
  Math.floor((now.getTime() / 60_000 - now.getTimezoneOffset()) / 1440);

export const knows = (verdict: Verdict) =>
  verdict === "right" || verdict === "partly";

/** He told this story, so tomorrow he will ask about it. */
export function tell(memory: Told[], story: StoryId, today: number): Told[] {
  if (memory.some((told) => told.story === story)) return memory;
  return [...memory, { story, right: 0, due: today + PAUSES[0] }];
}

/** Remembered: a longer pause. Forgotten: he asks again tomorrow. */
export function answered(
  memory: Told[],
  story: StoryId,
  verdict: Verdict,
  today: number,
): Told[] {
  return tell(memory, story, today).map((told) => {
    if (told.story !== story) return told;
    if (!knows(verdict)) return { ...told, due: today + PAUSES[0] };
    const right = told.right + 1;
    return {
      ...told,
      right,
      due: right in PAUSES ? today + PAUSES[right] : null,
    };
  });
}

/** The story he should ask about now: the one that has waited longest. */
export function dueOn(memory: Told[], today: number): StoryId | undefined {
  const waiting = memory.flatMap(({ story, due }) =>
    due !== null && due <= today ? [{ story, due }] : [],
  );
  return waiting.sort((a, b) => a.due - b.due)[0]?.story;
}
