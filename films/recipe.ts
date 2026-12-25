import type { PieceName, Puppet } from "@/lib/reel/kit";
import type { Act } from "@/lib/reel/puppet";
import type { Mood } from "@/lib/reel/vocabulary";
import type { Voice } from "@/lib/sarvam";
import type { StoryId } from "@/lib/stories/catalog";
import type { FilmPerson, FilmPlace, FilmThing } from "./scenery";

/** Everything on stage is placed on a 1080x1920 sheet, with the floor at 1290. */

/** Somebody or something that arrives from another spot. */
interface Arrival {
  x: number;
  y?: number;
  /** Seconds after the shot begins. */
  at?: number;
  /** Seconds the way takes; half a second if left out. */
  takes?: number;
}

export interface Actor {
  who: Puppet | FilmPerson;
  x: number;
  y?: number;
  size?: number;
  mood: Mood;
  act?: Act;
  from?: Arrival;
  /** Moves its mouth to this shot's line. */
  talks?: boolean;
  look?: [x: number, y: number];
  flip?: boolean;
  /** What changes in the middle of the shot. */
  later?: { at: number; mood?: Mood; act?: Act; look?: [number, number] };
}

export interface Thing {
  what: PieceName | FilmThing;
  x: number;
  y: number;
  size?: number;
  tilt?: number;
  from?: Arrival;
  /** Hangs from above on a string, stands still, or floats on the wind. */
  hold?: "string" | "still" | "wind";
  /** In front of the puppets instead of behind them. */
  front?: boolean;
}

export interface Shot {
  says: string;
  by: string;
  place: FilmPlace;
  actors?: Actor[];
  things?: Thing[];
  /** Where the camera goes: the middle of its picture, and how close it is. */
  camera?: {
    from?: [x: number, y: number, zoom: number];
    to: [x: number, y: number, zoom: number];
  };
  /** A word that bursts out, like in a comic. */
  burst?: { text: string; x: number; y: number; at: number };
  /** Which passage of the book lies open. */
  page: number;
  /** Seconds of quiet after the line. */
  rest?: number;
}

export interface Recipe {
  story: StoryId;
  voices: Record<string, Voice>;
  /** Premchand's own words, as printed. `*` marks the line to underline. */
  book: string[];
  shots: Shot[];
  /** The film stops for the visitor after this many shots. */
  pauseAfter: number;
}
