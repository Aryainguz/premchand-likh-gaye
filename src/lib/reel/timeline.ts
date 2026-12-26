import type { Part, ReelScript } from "@/lib/director/script";
import { type Caption, timeCaptions } from "./captions";
import { POSES_PER_SECOND } from "./motion";
import { spokenRange, type Voice } from "./voice";

/** A finished story film, and the moment where it stops for the visitor. */
export interface Film {
  src: string;
  duration: number;
  pauseAt: number;
}

/** One recording, set to be heard at a certain moment. */
export interface Speech {
  /** When the recording starts, in reel time. */
  start: number;
  end: number;
  voice: Voice;
  /** In reel time. */
  captions: Caption[];
}

export interface Line extends Speech {
  part: Part;
}

interface Span {
  start: number;
  end: number;
}

export type Scene =
  | (Span & {
      kind: "opening";
      day: Line;
      bridge: Line;
      /** When the joke begins: the second sentence of the day. */
      turn: number;
    })
  | (Span & { kind: "film"; from: number })
  | (Span & { kind: "aside"; aside: Line; frozenAt: number })
  | (Span & { kind: "ending"; ending: Line });

export interface Timeline {
  scenes: Scene[];
  lines: Line[];
  duration: number;
}

const BEFORE_FIRST_WORD = 0.2;
const BEFORE_BRIDGE = 0.16;
const INTO_THE_BOOK = 0.45;
/** At `pauseAt` the film already turns to its next shot, so it stops in the picture before. */
const BEFORE_NEXT_SHOT = 0.5 / POSES_PER_SECOND;
const POP_UP = 0.28;
const DUCK_DOWN = 0.3;
const WALK_IN = 0.35;
const LAST_LOOK = 2;

/** Sets a line so that its first sound, not its silence, falls on `at`. */
export function say(text: string, voice: Voice, at: number): Speech {
  const [first, last] = spokenRange(voice);
  const start = Math.max(0, at - first);
  return {
    start,
    end: start + last,
    voice,
    captions: timeCaptions(text, voice).map(({ text, from, to }) => ({
      text,
      from: start + from,
      to: start + to,
    })),
  };
}

export function buildTimeline(
  { lines }: Pick<ReelScript, "lines">,
  voices: Record<Part, Voice>,
  film: Pick<Film, "duration" | "pauseAt">,
): Timeline {
  const line = (part: Part, at: number): Line => ({
    part,
    ...say([lines[part]].flat().join(" "), voices[part], at),
  });
  const day = line("day", BEFORE_FIRST_WORD);
  const bridge = line("bridge", day.end + BEFORE_BRIDGE);
  const opening = { start: 0, end: bridge.end + INTO_THE_BOOK };
  const frozenAt = film.pauseAt - BEFORE_NEXT_SHOT;
  const before = { start: opening.end, end: opening.end + frozenAt };
  const aside = line("aside", before.end + POP_UP);
  const stop = { start: before.end, end: aside.end + DUCK_DOWN };
  const after = {
    start: stop.end,
    end: stop.end + film.duration - film.pauseAt,
  };
  const ending = line("ending", after.end + WALK_IN);
  const close = { start: after.end, end: ending.end + LAST_LOOK };

  return {
    scenes: [
      {
        kind: "opening",
        ...opening,
        day,
        bridge,
        turn: turnOf(lines.day, day),
      },
      { kind: "film", ...before, from: 0 },
      { kind: "aside", ...stop, aside, frozenAt },
      { kind: "film", ...after, from: film.pauseAt },
      { kind: "ending", ...close, ending },
    ],
    lines: [day, bridge, aside, ending],
    duration: close.end,
  };
}

/** The first caption that belongs to the second sentence. */
function turnOf([event]: [string, string], day: Line) {
  let left = event.replace(/\s+/g, " ").length;
  for (const caption of day.captions) {
    if (left <= 0) return caption.from;
    left -= caption.text.length + 1;
  }
  return day.start + (day.end - day.start) / 2;
}

export function sceneAt({ scenes }: Timeline, t: number) {
  return scenes.find((scene) => t < scene.end) ?? scenes[scenes.length - 1];
}
