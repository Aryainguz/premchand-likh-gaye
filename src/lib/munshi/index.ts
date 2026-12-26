import "server-only";
import type { StoryId } from "@/lib/stories/catalog";
import { inHindi } from "./in-hindi";
import { readMessage } from "./read-message";
import type { TalkEvent, Turn } from "./script";
import { sayAloud } from "./voice";
import { quotes, writeAnswer } from "./write-answer";

/**
 * One message to Munshi ji. Prism decides what he should do, 105B finds his words and
 * Bulbul says them. The words are sent first, so there is something to read while
 * his voice is on its way.
 */
export async function* talk(
  words: string,
  past: Turn[],
  heard: StoryId[],
  signal?: AbortSignal,
): AsyncGenerator<TalkEvent> {
  const hindi = await inHindi(words, signal);
  const hint = await readMessage(hindi, heard, signal);
  if (!hint) {
    yield { type: "stop", reason: "danger" };
    return;
  }
  const { story, line, happened } = hint;
  const said = await writeAnswer(hindi, hint, past, signal);
  yield {
    type: "answer",
    answer: {
      ...said,
      story,
      line: quotes(said.hindi, line) ? line : undefined,
      happened,
    },
  };
  const audio = await sayAloud(said.hindi, signal);
  yield { type: "voice", audio };
}
