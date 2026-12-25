import type { Film } from "@/lib/reel/timeline";
import { STORIES, type StoryId } from "./catalog";
import timings from "./films.json";

export interface StoryFilm extends Film {
  /** The film's sound on its own, small enough to load before the picture. */
  sound: string;
  poster: string;
}

const known: Record<StoryId, Pick<Film, "duration" | "pauseAt">> = timings;

export function filmOf(story: StoryId): StoryFilm {
  const file = `/films/${STORIES[story].slug}`;
  return {
    src: `${file}.mp4`,
    sound: `${file}.m4a`,
    poster: `${file}.webp`,
    ...known[story],
  };
}
