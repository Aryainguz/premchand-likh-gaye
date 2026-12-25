import type {
  Part,
  ReelEvent,
  ReelScript,
  StopReason,
} from "@/lib/director/script";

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

async function* readLines(body: ReadableStream<Uint8Array>) {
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
  const response = await fetch("/api/reel", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ day }),
    signal,
  });
  if (response.status === 429) throw new Stopped("busy");
  if (!response.ok || !response.body) throw new Stopped("failed");

  let script: ReelScript | undefined;
  const voices: Partial<Record<Part, string>> = {};
  for await (const line of readLines(response.body)) {
    const event = JSON.parse(line) as ReelEvent;
    if (event.type === "stop") throw new Stopped(event.reason);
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
