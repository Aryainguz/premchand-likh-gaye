import type {
  Part,
  ReelEvent,
  ReelScript,
  StopReason,
} from "@/lib/director/script";
import type { Answer, TalkEvent, Turn } from "@/lib/munshi/script";
import type { StoryId } from "@/lib/stories/catalog";

/** The day could not be made into a reel, and the page should say why. */
export class Stopped extends Error {
  constructor(readonly reason: StopReason) {
    super(reason);
  }
}

/** Sends the visitor's recording to Saaras and brings back their words. */
export async function askSaaras(recording: Blob, signal: AbortSignal) {
  const response = await fetch("/api/listen", {
    method: "POST",
    headers: { "content-type": recording.type },
    body: recording,
    signal,
  });
  if (!response.ok) {
    throw new Stopped(response.status === 429 ? "busy" : "failed");
  }
  const { text } = (await response.json()) as { text: string };
  return text;
}

async function* linesOf(body: ReadableStream<Uint8Array>) {
  const reader = body.pipeThrough(new TextDecoderStream() as never).getReader();
  let rest = "";
  for (;;) {
    const { done, value } = (await reader.read()) as {
      done: boolean;
      value: string;
    };
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    yield* lines;
  }
  if (rest) yield rest;
}

/** Posts a question and reads the events that come back, until one says stop. */
async function* post<Event extends { type: string }>(
  path: string,
  question: object,
  signal: AbortSignal,
) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(question),
    signal,
  });
  if (!response.ok || !response.body) throw new Stopped("failed");
  for await (const line of linesOf(response.body)) {
    const event = JSON.parse(line) as
      | Exclude<Event, { type: "stop" }>
      | { type: "stop"; reason: StopReason };
    if (event.type === "stop")
      throw new Stopped((event as { reason: StopReason }).reason);
    yield event as Exclude<Event, { type: "stop" }>;
  }
}

/**
 * Says something to Munshi ji. `onAnswer` is called as soon as he has the words;
 * his voice, as base64 MP3, comes a moment later.
 */
export async function askMunshi(
  message: {
    words: string;
    past: Turn[];
    heard: StoryId[];
    asking?: StoryId;
  },
  signal: AbortSignal,
  onAnswer: (answer: Answer) => void,
) {
  for await (const event of post<TalkEvent>("/api/talk", message, signal)) {
    if (event.type === "answer") onAnswer(event.answer);
    else return event.audio;
  }
  throw new Stopped("failed");
}

export interface Directions {
  script: ReelScript;
  /** Each spoken line, as base64 MP3. */
  voices: Record<Part, string>;
}

/** Sends the day to the director. `onScript` is called as soon as the story is known. */
export async function askDirector(
  day: string,
  signal: AbortSignal,
  onScript: (script: ReelScript) => void,
): Promise<Directions> {
  let script: ReelScript | undefined;
  const voices: Partial<Record<Part, string>> = {};
  for await (const event of post<ReelEvent>("/api/reel", { day }, signal)) {
    if (event.type === "voice") voices[event.part] = event.audio;
    if (event.type === "script") {
      script = event.script;
      onScript(script);
    }
  }
  const { day: event, bridge, aside, ending } = voices;
  if (!script || !event || !bridge || !aside || !ending) {
    throw new Stopped("failed");
  }
  return { script, voices: { day: event, bridge, aside, ending } };
}
